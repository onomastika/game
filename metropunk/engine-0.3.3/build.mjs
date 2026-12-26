import {build} from 'esbuild'
import {readFileSync as read,writeFileSync as write,mkdirSync} from 'node:fs'
const result=await build({entryPoints:['src/main.ts'],loader:{'.webp':'dataurl','.png':'dataurl'},bundle:true,minify:true,write:false,legalComments:'inline',target:'es2022'})
mkdirSync('dist',{recursive:true})
write('dist/MetroPunk_Engine_0.3.3.html',read('src/index.html','utf8')+'<!--'+read('NOTICE.txt','utf8')+'--><script>'+result.outputFiles[0].text+'</script></html>')
