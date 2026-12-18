#!/usr/bin/env node
// DS Bot Lite workspace helper. It only prepares a folder and records the default
// team folder for the Lite plugin; it never edits bot state, sessions or messages.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const home = process.env.DSH_HOME?.trim() || join(homedir(), '.dsh')
const preference = join(home, 'bot-lite.json')
const here = dirname(fileURLToPath(import.meta.url))
const manifest = JSON.parse(readFileSync(join(here, '..', 'ds-bot', 'package.json'), 'utf8'))

function usage() {
  console.log(`DS Bot Lite ${manifest.version}

Usage:
  ds-bot-lite status
  ds-bot-lite init-workspace --mode dedicated --path <new-or-existing-folder>
  ds-bot-lite init-workspace --mode embedded --path <existing-workspace>

dedicated  The folder is DS Bot's own workspace.
embedded   DS Bot gets <existing-workspace>/.dsh/dsbot as its own area.

The chosen folder becomes the default team folder for Bots without their own
working directory. Existing Bot workDir values are left untouched.`)
}

function readPreference() {
  try { return JSON.parse(readFileSync(preference, 'utf8')) } catch { return null }
}

const [command, ...args] = process.argv.slice(2)
if (!command || command === '--help' || command === '-h') {
  usage()
  process.exit(0)
}

if (command === 'status') {
  const value = readPreference()
  console.log(JSON.stringify({
    version: manifest.version,
    surface: 'native-first (explicit opt-in for Bot surface)',
    dataHome: join(home, 'bot'),
    workspacePreference: preference,
    workspace: value?.workspace ?? join(home, 'bot', 'workspace'),
    mode: value?.mode ?? 'dedicated (upstream default)',
  }, null, 2))
  process.exit(0)
}

if (command === 'init-workspace') {
  const option = (name) => {
    const index = args.indexOf(name)
    return index === -1 ? undefined : args[index + 1]
  }
  const mode = option('--mode')
  const rawPath = option('--path')
  if (!['dedicated', 'embedded'].includes(mode) || !rawPath) {
    console.error('init-workspace needs --mode dedicated|embedded and --path <folder>')
    process.exit(2)
  }
  const existing = resolve(rawPath)
  let root = existing
  if (mode === 'embedded') {
    try {
      readFileSync(existing)
      console.error('Embedded mode expects an existing workspace directory:', existing)
      process.exit(2)
    } catch {
      // A directory (or a path not created yet) is what this mode expects.
    }
    root = join(existing, '.dsh', 'dsbot')
  }
  const dirs = ['archive', 'archive/private', 'archive/groups', 'exports', 'canvases']
  for (const dir of dirs) mkdirSync(join(root, dir), { recursive: true })
  mkdirSync(home, { recursive: true })
  const previous = readPreference() ?? {}
  writeFileSync(preference, JSON.stringify({ ...previous, mode, workspace: root }, null, 2) + '\n')
  console.log(`DS Bot Lite workspace is ready (${mode}): ${root}`)
  console.log('Archive folders:', dirs.join(', '))
  console.log('Reload the ds-bot plugin (toggle it in Plugins, or restart DSH) so new Bots use this default folder.')
  console.log('Existing Bots keep their own working directory; change those in DS Bot settings if desired.')
  process.exit(0)
}

console.error('Unknown command:', command)
usage()
process.exit(2)
