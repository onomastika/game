// Only extract previously prepared L7.5 artwork; no live transforms, re-rasterization, or head/garment edits.
const fs=require('node:fs'),{createCanvas,loadImage}=require('@napi-rs/canvas'),assert=require('node:assert/strict'),crypto=require('node:crypto')
const root=process.argv[2]||'../l75'
const actors=[['vera',3],['oleg',1],['nina',-1],['lev',6],['ira',5]]
;(async()=>{
 const sheets={},source={}
 for(const name of ['crowd','poses','special']){
  const path=root+'/'+name+'.png';source[name]=crypto.createHash('sha256').update(fs.readFileSync(path)).digest('hex');sheets[name]=await loadImage(path)
 }
 const work=createCanvas(80,128),g=work.getContext('2d'),entries=[],map={},unique=new Map
 let extracted=0,feetChecks=0
 function read(name,col,row){
  g.clearRect(0,0,80,128);g.drawImage(sheets[name],col*80,row*128,80,128,0,0,80,128)
  return g.getImageData(0,0,80,128)
 }
 function take(im,neutral,footRow=94){
  extracted++
  let left=80,top=128,right=0,bottom=0
  for(let y=0;y<128;y++)for(let x=0;x<80;x++)if(im.data[(y*80+x)*4+3]){
   left=Math.min(left,x);top=Math.min(top,y);right=Math.max(right,x+1);bottom=Math.max(bottom,y+1)
  }
  assert(right>left&&bottom>top)
  if(neutral){assert(Buffer.from(im.data.subarray(footRow*80*4)).equals(Buffer.from(neutral.data.subarray(footRow*80*4))),'foot contact changed');feetChecks++}
  const hash=crypto.createHash('sha256').update(im.data).digest('hex')
  if(unique.has(hash))return unique.get(hash)
  const id=entries.length,w=right-left,h=bottom-top
  const cell=createCanvas(w,h);cell.getContext('2d').putImageData(im,-left,-top)
  entries.push({id,left,top,w,h,cell});unique.set(hash,id);return id
 }
 for(const [who,row] of actors){
  map[who]=[]
  for(let d=0;d<16;d++){
   const n=who==='nina',sheet=n?'poses':'crowd',r=n?16+d:row*16+d,base=n?12:9
   const neutral=read(sheet,base,r),list=[take(neutral)]
   for(const k of n?[13,14,15,16,17,18]:[8,10])list.push(take(read(sheet,k,r),neutral))
   map[who].push(list)
  }
 }
 // The approved satchel gesture is drawn for Nina in direction 2 only.
 const n=read('poses',12,18),special=[]
 for(let k=4;k<8;k++)special.push(take(read('special',k,0),n,100))
 const width=1024,pad=1
 let x=pad,y=pad,h=0
 for(const e of [...entries].sort((a,b)=>b.h-a.h||b.w-a.w)){
  if(x+e.w+pad>width){x=pad;y+=h+pad;h=0}
  e.x=x;e.y=y;x+=e.w+pad;h=Math.max(h,e.h)
 }
 const height=y+h+pad,atlas=createCanvas(width,height),a=atlas.getContext('2d');a.imageSmoothingEnabled=false
 for(const e of entries)a.drawImage(e.cell,e.x,e.y)
 const rect=entries.map(e=>[e.x,e.y,e.w,e.h,e.left,e.top])
 // Pixel-exact verification of each packed source rectangle.
 for(const e of entries)assert(Buffer.from(a.getImageData(e.x,e.y,e.w,e.h).data).equals(Buffer.from(e.cell.getContext('2d').getImageData(0,0,e.w,e.h).data)))
 const png=atlas.toBuffer('image/png');fs.writeFileSync('micro77-atlas.png',png)
 const meta={version:1,source,map,special,rect,stats:{extracted,unique:entries.length,feetChecks,width,height,rgbaBytes:width*height*4,pngBytes:png.length}}
 fs.writeFileSync('micro77-atlas.json',JSON.stringify(meta));console.log(meta.stats)
})().catch(e=>{console.error(e);process.exitCode=1})
