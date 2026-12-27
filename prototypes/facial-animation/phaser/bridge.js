const el=id=>document.getElementById(id)
const bytes={},imgs={}
for(const [k,b64] of Object.entries(pictures)){
 bytes[k]=Uint8Array.from(atob(b64),x=>x.charCodeAt(0))
 const image=imgs[k]=new Image()
 image.src='data:image/png;base64,'+b64
 await image.decode()
}
const faces=await bindT63g(actors,bytes)
for(const a of actors)el('who').add(new Option(a.id+' · '+a.name))
let z=.5,paused=false,step=0
const selectZoom=v=>{z=v;['half','one','two'].forEach((k,i)=>el(k).classList.toggle('on',v===[.5,1,2][i]))}
;['half','one','two'].forEach((k,i)=>el(k).onclick=()=>selectZoom([.5,1,2][i]))
selectZoom(.5)
el('reduce').checked=matchMedia('(prefers-reduced-motion: reduce)').matches
const freeze=v=>{paused=v;el('pause').textContent=v?'Продолжить':'Пауза'}
el('pause').onclick=()=>freeze(!paused)
el('step').onclick=()=>{freeze(true);step=20}
const snapshot=Object.freeze({day:1,pop:500})
class TestPlatform extends MetroScene{
 create(){
  super.create()
  this.reducedMotion={get matches(){return el('reduce').checked}}
  this.layer=this.textures.createCanvas('actors',640,360)
  this.add.image(0,0,'actors').setOrigin(0).setDepth(3.2)
  this.timeline=0
 }
 pixelPerson(x,y,seed,mode,scale,dir,shadow,opacity){
  if(this.paint===this.foreground&&this.view!==2&&seed>=2&&seed<=13&&y>=260){
   if(this.view===1&&seed<=11)this.line.push({x:Math.round(x),y,i:seed-2,dir:dir>0?0:8,walk:mode})
   return
  }
  super.pixelPerson(x,y,seed,mode,scale,dir,shadow,opacity)
 }
 update(now,delta){
  const view=el('mode').selectedIndex,focus=el('who').selectedIndex,red=this.reducedMotion.matches
  const dt=paused?step:Math.min(delta,50);step=0
  if(!red)this.timeline+=dt
  if(view!==this.view||red)this.rendered=false
  this.view=view;this.line=[]
  super.update(now,dt)
  if(view===0)this.line=actors.map((a,i)=>({i,x:50+i*60,y:267,dir:4,walk:false}))
  const time=red?0:this.timeline,selected=this.line.find(p=>p.i===focus)
  const cam=this.cameras.main
  cam.setZoom(z===2?2:1).centerOn(z===2?Math.min(480,Math.max(160,selected?.x??320)):320,z===2?211:180)
  const ctx=this.layer.context
  ctx.clearRect(0,0,640,360);ctx.imageSmoothingEnabled=false
  let changed=0
  for(const p of this.line){
   const {x,y,i,dir}=p,a=actors[i],k=p.walk?Math.floor(time*a.motion.hz/1000)%8:2
   if(z===2&&Math.abs(x-(cam.scrollX+320))>200)continue
   const size=z===.5?.5:1
   ctx.save();ctx.translate(x,y);ctx.scale(size,size)
   ctx.fillStyle='#120e1955';ctx.beginPath();ctx.ellipse(0,0,19,4,0,0,Math.PI*2);ctx.fill()
   ctx.drawImage(imgs[a.bank],k*80,(a.row*16+dir)*128,80,128,-a.origin[0],-a.origin[1],80,128)
   const voice=el('voice').selectedIndex,offset=time%18000-i*1800
   const since=voice===1&&focus===i?0:voice===0&&offset>=0&&offset<1540?time-offset:null
   if(z>=1&&!el('skip').checked&&faces.draw(ctx,i,dir,k,0,0,time,z,16*z*el('scene').clientWidth/640,since,el('mood').selectedIndex,red))changed++
   ctx.restore()
  }
  this.layer.refresh()
  el('status').textContent='Phaser '+Phaser.VERSION+' · Canvas　/　'+faces.enabled+' из 10 профилей　/　'+(view===2?'исходная сцена':red||z<1||el('skip').checked?'мимика выключена':'сейчас изменено лиц — '+changed)
  window.probe={time,changed,profiles:faces.enabled,view,z,drawn:this.line.length,paused,red}
 }
}
new Phaser.Game({type:Phaser.CANVAS,parent:'scene',width:640,height:360,pixelArt:true,roundPixels:true,banner:false,audio:{noAudio:true},scale:{mode:Phaser.Scale.FIT,autoCenter:Phaser.Scale.CENTER_BOTH},scene:[new TestPlatform(()=>snapshot)]})
