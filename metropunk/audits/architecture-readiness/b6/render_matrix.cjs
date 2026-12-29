'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const {createCanvas,Image,Path2D}=require('@napi-rs/canvas');
const html=fs.readFileSync(process.argv[2],'utf8');
const source=html.match(/<script type="text\/plain" id="metroEngine">([\s\S]*?)<\/script>/)[1];
const core=html.match(/<script id="possession-p11-core">([\s\S]*?)<\/script>/)?.[1];
const nodes={};
function elem(){
 return Object.assign(createCanvas(1,1),{style:{},classList:{toggle(){},add(){},remove(){}},dataset:{},setAttribute(){},children:[],append(b){this.children.push(b)},addEventListener(){},setPointerCapture(){},releasePointerCapture(){},hasPointerCapture(){return true},getBoundingClientRect(){return {left:0,top:0,width:800,height:452}},value:'1'});
}
Object.assign(global,{Image,Path2D,window:global,innerWidth:1200,innerHeight:760,requestAnimationFrame:()=>{},matchMedia:()=>({matches:false,addEventListener(){},addListener(){}}),addEventListener(){},devicePixelRatio:1,localStorage:{getItem(){},setItem(){}},location:{search:''}});
global.document={createElement:elem,getElementById:id=>nodes[id]??=elem(),body:elem(),documentElement:elem(),querySelectorAll:()=>[],querySelector:()=>elem(),addEventListener(){}};
if(core)vm.runInThisContext(core);
global.__b6MaskSparse=process.argv.includes("--baseline-mask-sparse");
global.__b6Save=(key,png)=>{fs.writeFileSync(process.argv[3]+'/'+key+'.png',png);return crypto.createHash('sha256').update(png).digest('hex')};
// Fixed random source and time for the same input in both versions.
let seed=0x1234abcd;Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
Object.defineProperty(global,'performance',{value:{now:()=>1000},configurable:true});
const test=`
;Vo();global.run=async()=>{
 await Go();vl(100);ui=false;
 const result=[];
 for(const side of [0,1])for(const sign of [-1,1])for(const mode of [0,2,1])for(const camera of [0,1,2]){
  if(mode===1&&camera!==2)continue;
  Ls[mode].onclick();Rt=camera;fe=sign;Bt.exits=true;Bt.people=false;Bt.street=true;Bt.road=true;
  he(Ae[side][2],5,mode===1?220:120,.8);
  const key=[side,sign,mode,camera].join("_");
  if(global.__b6MaskSparse) for(let i=0;i<ci.length;i++) if(!ci[i])ci[i]=De(1,1);
  try{tn()}catch(e){throw Error(key+" cache="+JSON.stringify(Array.from(ci,x=>!!x))+" "+e.message)}
  const png=ri.toBuffer("image/png"),raw=ri.getContext("2d").getImageData(0,0,ri.width,ri.height).data;
  let nonzero=0;for(let i=3;i<raw.length;i+=4)if(raw[i])nonzero++;
  assert(nonzero>0&&ri.width>10&&ri.height>10);
  result.push({side,sign,mode,camera,width:ri.width,height:ri.height,nonzero,sha256:global.__b6Save(key,png)});
 }
 console.log(JSON.stringify(result,null,2));
};})();
`;
fs.mkdirSync(process.argv[3],{recursive:true});
assert.equal(source.split(';var ml=hr(').length,2);
eval(source.split(';var ml=hr(')[0]+test);
global.run().catch(e=>{console.error(e);process.exitCode=1});
