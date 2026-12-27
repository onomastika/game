global.matchMedia=()=>({matches:false,addEventListener(){},addListener(){}})
const fs=require('fs'),path=require('node:path'),{createCanvas,Image}=require('@napi-rs/canvas')
let seed=12345678;Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
global.Image=Image;global.window=global;global.innerWidth=1200;global.innerHeight=760;global.requestAnimationFrame=()=>{}
const nodes={}
function elem(){return Object.assign(createCanvas(1,1),{style:{},classList:{toggle(){},add(){},remove(){}},dataset:{},setAttribute(){},children:[],append(b){this.children.push(b)},addEventListener(){},setPointerCapture(){},releasePointerCapture(){},hasPointerCapture(){return true},getBoundingClientRect(){return {left:0,top:0,width:800,height:452}},value:'1'})}
global.document={createElement:elem,getElementById:id=>nodes[id]??=elem()}
Object.assign(global,{addEventListener(){},devicePixelRatio:1,localStorage:{getItem(){},setItem(){}},location:{search:''}})
Object.assign(document,{body:elem(),documentElement:elem(),querySelectorAll:()=>[],querySelector:()=>elem(),addEventListener(){}})
if(!process.argv[2])throw Error('Usage: node audit77-probe.cjs path/to/verified/index.html');
fs.mkdirSync('rest77b',{recursive:true});
let js=fs.readFileSync(process.argv[2],'utf8').split('id="metroEngine">')[1].split('</script>')[0]
new Function(js)
eval(js.split(';var ml=hr(')[0]+';Vo();global.run=async()=>{await Go();vl(100);'+fs.readFileSync(path.join(__dirname,'model-actions77b.js'),'utf8')+'};})();')
run().catch(e=>{console.error(e);process.exitCode=1})
