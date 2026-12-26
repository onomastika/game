import Phaser from 'phaser'
import {load, advance} from './station.js'

class Station extends Phaser.Scene {
  private layer?: Phaser.GameObjects.Image
  private source?: HTMLCanvasElement

  private since=0
  private count=0
  private meter=document.getElementById('fps')!
  create() {
    load().then((surface:HTMLCanvasElement)=>{
      this.source=surface
      this.textures.addCanvas('station',surface)
      this.layer=this.add.image(0,0,'station').setOrigin(0)
      document.body.dataset.engine=Phaser.VERSION
    }).catch(error=>{document.getElementById('stat')!.textContent='Ошибка загрузки карты'; console.error(error)})
  }
  update(time:number) {
    if(!this.source || !this.layer) return
    const changed=advance(time)
    this.layer.setVisible(changed)
    if(!this.since)this.since=time
    if(changed)this.count++
    if(time-this.since>=1000){
      const fps=Math.round(1000*this.count/(time-this.since))
      this.meter.textContent=fps?fps+' FPS · карта':'Карта в покое'
      this.since=time
      this.count=0
    }
    const {width,height}=this.source
    if(this.scale.width!==width || this.scale.height!==height){
      this.scale.resize(width,height)
      const tex=this.textures.get('station') as Phaser.Textures.CanvasTexture
      tex.setSize(width,height)
      this.layer.setSizeToFrame()
    }
  }
}
new Phaser.Game({
 type:Phaser.CANVAS,clearBeforeRender:false,canvas:document.querySelector<HTMLCanvasElement>('#scene')!,
 width:1600,height:904,scene:Station,input:false,audio:{noAudio:true},
 fps:{target:30,forceSetTimeOut:true},banner:false,backgroundColor:'#101c26'
})
