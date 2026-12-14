// Keep the private runtime out of this repository and use the studio's
// versions of Three and Rapier for both scenes.
import { copyFile, cp, mkdir, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

const from=resolve(process.argv[2]??'../gasp-ts')
const to=resolve('src/gasp')
// Use the upstream packager so loadMannequin() can fetch its own lazy
// chunk. Nothing from the pack is needed when viewing other studies.
await import(pathToFileURL(resolve(from,'scripts/embed-mannequin.mjs')))
await cp(resolve(from,'src'),to,{recursive:true})
await copyFile(resolve(from,'dist/mannequin/embedded-assets.js'),resolve(to,'mannequin/embedded-assets.js'))
await mkdir('public',{recursive:true})
await copyFile(resolve(from,'LICENSE'),'public/gasp-ts-LICENSE.txt')
await copyFile(resolve(from,'ASSET-LICENSE.md'),'public/gasp-ts-ASSET-LICENSE.md')
// Vite discovers this entry only when the optional runtime is installed.
await writeFile(resolve(to,'walk.js'),"export {createWalk} from '../walk.js'\n")
