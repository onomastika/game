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
global.__b5Save=(key,png)=>{fs.writeFileSync(process.argv[3]+'/'+key+'.png',png);return crypto.createHash('sha256').update(png).digest('hex')};
const test=`
;Vo();global.run=async()=>{
 await Go();vl(100);ui=false;
 const result=[];
 for(const side of [0,1])for(const sign of [-1,1])for(const mode of [0,2]){
  Mt=mode;Rt=2;fe=sign;Bt.exits=true;Bt.people=false;Bt.street=true;Bt.road=true;
  he(Ae[side][2],5,120,.8);tn();
  const png=ri.toBuffer("image/png"),raw=ri.getContext("2d").getImageData(0,0,ri.width,ri.height).data;
  let nonzero=0;for(let i=3;i<raw.length;i+=4)if(raw[i])nonzero++;
  assert(nonzero>0&&ri.width>10&&ri.height>10);
  const key=[side,sign,mode].join('_');
  result.push({side,sign,mode,width:ri.width,height:ri.height,nonzero,sha256:global.__b5Save(key,png)});
 }
 console.log(JSON.stringify(result,null,2));
};})();
`;
fs.mkdirSync(process.argv[3],{recursive:true});
assert.equal(source.split(';var ml=hr(').length,2);
eval(source.split(';var ml=hr(')[0]+test);
global.run().catch(e=>{console.error(e);process.exitCode=1});
