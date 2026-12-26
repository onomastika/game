import {build} from 'esbuild'
import fs from 'node:fs'
const r=await build({stdin:{contents:`import {load,advance} from './src/station.js';load().then(el=>{window.test=(x,start,n)=>{const slider=document.getElementById('range8');slider.value=x;slider.oninput();document.querySelector('#reset3').click();let t=100;advance(t);for(let i=0;i<start*4;i++)advance(t+=250);const a=[];for(let i=0;i<n+5;i++){let b=performance.now();advance(t+=34);el.getContext('2d').getImageData(0,0,1,1);if(i>=5)a.push(performance.now()-b)}window.output=el;return a}})`,resolveDir:process.cwd()},bundle:true,loader:{'.webp':'dataurl','.png':'dataurl'},minify:true,write:false})
fs.writeFileSync('benchmark.html',fs.readFileSync('src/index.html','utf8')+'<script>'+r.outputFiles[0].text+'</script></html>')
