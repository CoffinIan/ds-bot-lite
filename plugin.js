// The host entry DSH loads. It imports the host itself inside `apply`, so a host module
// that fails to load (a dependency the host resolves to another version, #1237) fails
// this entry's activation instead of its import. DSH leaves the browser half out for an
// entry that never imported; with DSH's own settings shell turned off by the bundle
// patch, nothing would then open Settings or switch back to the classic view. After a
// failed activation the browser half still loads: it says the Bot team did not start,
// and Settings and its Mode switch keep working.
import { existsSync, readFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'

export { name, inject } from './src/host/entry.js'

// DS Bot Lite keeps its workspace choice beside the existing DS Bot data, not in
// the source tree. Explicit plugin config always wins over this local preference.
function liteWorkspace() {
  try {
    const home = process.env.DSH_HOME?.trim() || join(homedir(), '.dsh')
    const value = JSON.parse(readFileSync(join(home, 'bot-lite.json'), 'utf8'))
    return typeof value?.workspace === 'string' && value.workspace.trim() ? value.workspace.trim() : undefined
  } catch {
    return undefined
  }
}

async function mountEmbeddedFeishu(ctx, config) {
  if (config.feishu === false) return
  try {
    const packaged = new URL('./vendor/dsh-im/lib/index.js', import.meta.url)
    const runtime = existsSync(packaged) ? packaged : new URL('../vendor/dsh-im/lib/index.js', import.meta.url)
    runtime.searchParams.set('build', Date.now().toString(36))
    const im = await import(runtime.href)
    const options = config.feishu && typeof config.feishu === 'object' ? config.feishu : {}
    await ctx.plugin({ name: 'ds-bot-lite-feishu-host', inject: im.inject, apply: im.apply }, options)
  } catch (error) {
    const logger = typeof ctx.logger === 'function' ? ctx.logger('ds-bot-lite') : ctx.logger
    logger?.warn?.('[ds-bot-lite] embedded Feishu host did not start: %s', error?.message ?? error)
    try {
      const { appendFileSync } = await import('node:fs')
      appendFileSync(join(process.env.DSH_HOME?.trim() || join(homedir(), '.dsh'), 'bot-lite-feishu-host-error.log'), `${new Date().toISOString()} ${String(error?.stack ?? error)}\n`)
    } catch {}
  }
}

export async function apply(ctx, config = {}) {
  const workspace = liteWorkspace()
  if (workspace !== undefined && config.workspace === undefined) config = { ...config, workspace }
  const hostUrl = new URL('./index.js', import.meta.url)
  hostUrl.searchParams.set('build', Date.now().toString(36))
  const host = await import(hostUrl.href)
  const explicitEnabled = config.codeMode?.enabled === true
  let codeMode
  let installBotCodeMode
  if (explicitEnabled) {
    ;[codeMode, { installBotCodeMode }] = await Promise.all([
      import('./code-mode.js'),
      import('./src/host/bot-code-mode.js'),
    ])
  } else {
    // Allow per-Bot `bot.codeMode` opt-in on compatible DSH hosts without failing older hosts.
    try {
      ;[codeMode, { installBotCodeMode }] = await Promise.all([
        import('./code-mode.js'),
        import('./src/host/bot-code-mode.js'),
      ])
    } catch {
      codeMode = undefined
    }
  }
  if (codeMode !== undefined && typeof ctx.plugin === 'function') {
    const { enabled: _enabled, ...options } = config.codeMode ?? {}
    const codeConfig = codeMode.Config(options)
    const rt = host.apply(ctx, config)
    const pending = ctx.plugin({
      name: 'ds-bot-code-mode-scopes',
      inject: codeMode.inject,
      apply(child) {
        installBotCodeMode(rt, {
          ctx: child,
          plugin: codeMode,
          config: codeConfig,
          defaultEnabled: explicitEnabled,
        })
      },
    })
    await pending
    await mountEmbeddedFeishu(ctx, config)
    return
  }
  host.apply(ctx, config)
  await mountEmbeddedFeishu(ctx, config)
}
