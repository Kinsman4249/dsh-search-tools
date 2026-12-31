// Copy non-JS guest assets that tsdown does not bundle into lib/.
import { copyFileSync, existsSync, mkdirSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const source = join(root, 'src', 'browser', 'edge-reader.ps1')
const target = join(root, 'lib', 'edge-reader.ps1')
if (existsSync(source)) {
  mkdirSync(dirname(target), { recursive: true })
  copyFileSync(source, target)
}
