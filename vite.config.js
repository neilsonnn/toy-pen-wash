import { readFile } from 'node:fs/promises'
import { existsSync } from 'node:fs'
import { resolve } from 'node:path'
import { defineConfig, loadEnv, mergeConfig } from 'vite'
import { compileWash } from './shaders/tsl.js'

// Walk is local to an opted-in dev server. Never resolve or copy the
// separate GASP checkout in a production build, even on the same machine.
function walkConfig({command,mode,isPreview}){
  const root=process.cwd()
  const source=resolve(root,'../gasp-ts/src')
  const pack=resolve(root,'../gasp-ts/dist/mannequin/embedded-assets.js')
  const enabled=command==='serve'&&!isPreview&&loadEnv(mode,root,'PEN_WASH_').PEN_WASH_WALK==='1'
    &&existsSync(resolve(source,'character-controller.ts'))&&existsSync(pack)
  if(!enabled)return {
    define:{'import.meta.env.WALK_ENABLED':'false'},
    // Vite scans lazy imports before replacing the dev-only flag.
    optimizeDeps:{exclude:['@gasp']}
  }
  return {
    define:{'import.meta.env.WALK_ENABLED':'true'},
    resolve:{
      alias:{'@gasp':source,'./embedded-assets.js':pack},
      dedupe:['three','@dimforge/rapier3d-compat']
    },
    server:{fs:{allow:[root,source,pack]}}
  }
}

export default defineConfig(env=>mergeConfig(walkConfig(env),{
  base: './',
  plugins: [{
    name: 'watercolour-tsl',
    enforce: 'pre',
    async load(id) {
      if (!id.endsWith('/src/wash.wgsl?raw')) return
      const path = id.split('?')[0]
      this.addWatchFile(path)
      const wash = await readFile(path, 'utf8')
      return 'export default ' + JSON.stringify(compileWash() + '\n' + wash)
    }
  }],
  server: { port: 5327, strictPort: true },
  build: { target: 'es2022', chunkSizeWarningLimit: 1000 }
}))
