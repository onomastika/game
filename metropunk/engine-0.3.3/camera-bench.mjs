import {build} from 'esbuild'
import fs from 'node:fs'
const r=await build({stdin:{contents:`import {load,advance} from './src/station.js'
load().then(el=>{let time=100;window.runBench=(test)=>{
const id=x=>document.getElementById(x)
id('home8').click()
if(test==='combined')id('levels').children[0].click()
id('reset3').click()
advance(time+=34)
if(test==='combined')for(let i=0;i<36;i++)advance(time+=250)
const a=[],display=id('scene')
for(let i=0;i<35;i++){
const t=performance.now()
if(test==='zoom')display.dispatchEvent(new WheelEvent('wheel',{deltaY:test==='zoom'?(i<18?-8:8):0,clientX:display.getBoundingClientRect().left+display.clientWidth/2,clientY:display.getBoundingClientRect().top+display.clientHeight/2}))
if(test==='pan'){if(!i){display.setPointerCapture=()=>{};display.onpointerdown({pointerId:1,clientX:250,clientY:200})}display.onpointermove({pointerId:1,clientX:250+7*i,clientY:200})}
advance(time+=34)
el.getContext('2d').getImageData(0,0,1,1)
if(i>=5)a.push(performance.now()-t)
}
return a}})`,resolveDir:process.cwd()},bundle:true,loader:{'.webp':'dataurl','.png':'dataurl'},minify:true,write:false})
fs.writeFileSync('camera-bench.html',fs.readFileSync('src/index.html','utf8')+'<script>'+r.outputFiles[0].text+'</script></html>')
