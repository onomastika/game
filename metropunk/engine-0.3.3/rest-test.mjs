import assert from 'node:assert/strict'
import {layout,paintRest} from './src/rest.js'
const base=Array.from({length:30},()=>[0,0,56,0])
for(const camp of [false,true])for(const stone of [false,true]){
 const cast=layout(base,camp,stone)
 assert.equal(cast.length,30)
 assert.equal(cast.filter(r=>r[4]?.lift).length,camp?4:0)
 assert.equal(cast[3][4].pose,stone?3:0)
 for(const [x,y,,,r] of cast)if(r)for(const dir of [-1,1]){
 let draws=0
 const noop=()=>{},g={save:noop,restore:noop,beginPath:noop,ellipse:noop,fill:noop,
 drawImage(_,u,v,w,h){assert(u>=0&&v>=0&&u+w<=1024&&v+h<=1152);draws++}}
 paintRest({g,tr:noop,X:()=>x,Y:()=>y},null,x,y,r,dir,.82)
 assert.equal(draws,1)
 }
}
