const {createCanvas,loadImage}=require('@napi-rs/canvas'),fs=require('fs')
;(async()=>{
const g=createCanvas(512,384).getContext('2d');g.drawImage(await loadImage('rest96.png'),0,0)
const meta=[]
for(let k=0;k<12;k++){
 const flat=k>=5&&k<=8, w=flat?128:80, x=k%4*128,y=(k>>2)*128, data=g.getImageData(x,y,w,128).data
 let l=w,t=128,r=0,b=0
 for(let i=0;i<w*128;i++)if(data[i*4+3]>128){let u=i%w,v=i/w|0;l=Math.min(l,u);t=Math.min(t,v);r=Math.max(r,u+1);b=Math.max(b,v+1)}
 const mask=Buffer.alloc(Math.ceil((r-l)*(b-t)/8))
 for(let v=t;v<b;v++)for(let u=l;u<r;u++)if(data[4*(v*w+u)+3]>128){
  const n=(v-t)*(r-l)+u-l;mask[n>>3]|=1<<(n&7)
 }
 let ax=flat?64:k===4?45:k<=2?50:40,ay=flat?76:k===2?79:k===4?104:k<=1?102:116
 meta.push({b:[l,t,r,b],a:[ax,ay],m:mask.toString('base64')})
}
fs.writeFileSync('rest77meta.json',JSON.stringify(meta))
})()
