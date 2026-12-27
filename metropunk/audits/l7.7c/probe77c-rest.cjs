global.matchMedia=()=>({matches:false,addEventListener(){},addListener(){}})
const fs=require('fs'),path=require('node:path'),{createCanvas,Image}=require('@napi-rs/canvas')
global.Image=Image;global.window=global;global.innerWidth=1200;global.innerHeight=760;global.requestAnimationFrame=()=>{}
const nodes={}
function elem(){return Object.assign(createCanvas(1,1),{style:{},classList:{toggle(){},add(){},remove(){}},dataset:{},setAttribute(){},children:[],append(b){this.children.push(b)},addEventListener(){},setPointerCapture(){},releasePointerCapture(){},hasPointerCapture(){return true},getBoundingClientRect(){return {left:0,top:0,width:800,height:452}},value:'1'})}
global.document={createElement:elem,getElementById:id=>nodes[id]??=elem()}
Object.assign(global,{addEventListener(){},devicePixelRatio:1,localStorage:{getItem(){},setItem(){}},location:{search:''}})
Object.assign(document,{body:elem(),documentElement:elem(),querySelectorAll:()=>[],querySelector:()=>elem(),addEventListener(){}})
if(!process.argv[2])throw Error('Usage: node audit77-probe.cjs path/to/verified/index.html');
fs.mkdirSync('micro77c/regress-rest',{recursive:true});
let js=fs.readFileSync(process.argv[2],'utf8').split('id="metroEngine">')[1].split('</script>')[0]
new Function(js)
eval(js.split(';var ml=hr(')[0]+';Vo();global.run=async()=>{await Go();vl(100);'+fs.readFileSync(path.join(__dirname,'actions77c-rest.js'),'utf8')+'};})();')
run().catch(e=>{console.error(e);process.exitCode=1})
