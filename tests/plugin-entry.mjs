// Layout-independent entry point so the same tests run from the authoring
// workspace (tests/ beside the package) and from the repository root.
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import { PLUGIN_DIR } from './helpers.mjs'

const mod = await import(pathToFileURL(path.join(PLUGIN_DIR, 'lib', 'index.js')).href)
export const apply = mod.apply
