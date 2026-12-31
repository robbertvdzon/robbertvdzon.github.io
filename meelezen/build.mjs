import {build} from 'esbuild'
import {fileURLToPath} from 'node:url'
import {createHash} from 'node:crypto'
import {readFile,writeFile,mkdir} from 'node:fs/promises'

const output=new URL('../docs/meelezen/',import.meta.url)
const read=path=>readFile(new URL(path,import.meta.url),'utf8')
const source=file=>read('src/'+file)
const write=(file,data)=>writeFile(new URL(file,output),data)
const bundle=await build({
  stdin:{contents:"import './compat.js'; import './app.js'; import './reader.js'",resolveDir:fileURLToPath(new URL('src/',import.meta.url))},
  bundle:true,format:'iife',target:'ios12',minify:true,write:false
})
const js=bundle.outputFiles[0].text
const css=(await source('style.css'))+'\n'+await source('key.css')+'\n'+await source('reader.css')
const revision=createHash('sha256').update(js).update(css).digest('hex').slice(0,12)
const html=(await source('index.html')).replace('<!-- reader -->',await source('reader.html'))
  .replace('<!-- key -->',await source('key.html')).replaceAll('REVISION',revision)
if(!html.includes('id="keyForm"')||!html.includes('id="dock"'))throw Error('Onvolledige pagina')
await mkdir(output,{recursive:true})
await write('index.html',html)
await write('meelezen.js',js)
await write('mic.js',await source('mic.js'))
await write('style.css',css)
await write('licenses.txt',await read('qr-generator-LICENSE.txt')+'\njsQR\n'+await read('node_modules/jsqr/LICENSE'))
