const clamp=(v,a=0,b=255)=>Math.min(b,Math.max(a,v)),round=Math.round;
function canvas(w,h){let c=document.createElement('canvas');c.width=w;c.height=h;return c}
function rgb(hex){let n=parseInt(hex.slice(1),16);return [n>>16,(n>>8)&255,n&255]}
function color(a){return '#'+a.map(x=>clamp(round(x)).toString(16).padStart(2,'0')).join('')}
function mix(c,d,p){let b=rgb(d);return color(rgb(c).map((v,i)=>v*(1-p)+p*b[i]))}
export {clamp,canvas,mix,round,rgb,color}
