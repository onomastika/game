// L7.6c.3a. Each block of three rows belongs to 05, 06 or 10.
// 0–2 standing, 3–6 leaning, 7–10 bench, 11–16 floor, 17–20 lying.
const places = new Map([
 [0,[0,0,5.6,0]], [1,[1,-128,4.53,7]], [2,[2,-235,5.8,1]],
 [3,[0,-192,2.72,3]], [4,[2,-157,4.53,9]], [5,[1,-98,4.53,8]],
 [6,[2,-44,1.2,2]], [7,[0,-25,7,11]], [8,[1,47,2.8,12]],
 [9,[2,52,6.25,13]], [10,[0,108,5.2,19]], [11,[1,192,2.72,16]]
])
const beds = new Map([[15,[0,-141,1.05,17]],[16,[1,-141,2.46,18]],
 [17,[2,127,1.15,19]],[20,[0,128,2.55,20]]])
export function layout(base,camp,stone){
 return base.map((entry,i)=>{
   const bed=camp && beds.get(i)
   const p=bed || places.get(i)
   if(!p)return entry
   let [actor,x,y,pose]=p
   if(camp && i===10) pose=1
   if(!stone && (pose===16 || pose>=3 && pose<=6)) pose=pose===16?11:0
   const h=pose<7?51:pose<11?43:pose<17?31:24
   return [x,y,h,entry[3],{actor,pose,lift:bed?18:0,width:pose>=17?46:pose>=7?28:21}]
 })
}
export function paintRest({g,tr,X,Y},sheet,x,y,r,dir,c){
 const {actor,pose,lift}=r
 const lying=pose>=17, bench=pose>=7 && pose<11
 const w=lying?128:80
 const ax=lying?64:bench?50:pose===13?45:pose>=11?50:40
 const ay=lying?77:bench?79:pose===13?104:pose>=11?102:116
 g.save()
 tr(2*dir,0,0,2,Math.round(2*X(x,y)),Math.round(2*(Y(x,y)-lift*c)))
 g.imageSmoothingEnabled=false
 g.fillStyle='#20182044'
 g.beginPath()
 g.ellipse(0,bench?2:0,lying?23:10,lying?5:3,lying ? .51 : 0,0,Math.PI*2)
 g.fill()
 g.drawImage(sheet,pose%8*128,(3*actor+(pose>>3))*128,w,128,-ax/2,-ay/2,w/2,64)
 g.restore()
}
