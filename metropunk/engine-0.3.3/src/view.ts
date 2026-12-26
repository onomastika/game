export interface View {
 g: CanvasRenderingContext2D
 tr:(a:number,b:number,c:number,d:number,e:number,f:number)=>void
 X:(x:number,y:number)=>number
 Y:(x:number,y:number)=>number
}
