const fs=require('node:fs'),crypto=require('node:crypto'),assert=require('node:assert/strict')
const source=fs.readFileSync(process.argv[2],'utf8'),dest=process.argv[3]||'l75'
const checks=require('./micro77-atlas.json').source
fs.mkdirSync(dest,{recursive:true})
for(const n of ['crowd','poses','special']){
 const m=source.match(new RegExp('"'+n+'":"([A-Za-z0-9+/=]+)"'))
 assert(m,'missing '+n)
 const b=Buffer.from(m[1],'base64');assert.equal(crypto.createHash('sha256').update(b).digest('hex'),checks[n]);fs.writeFileSync(dest+'/'+n+'.png',b)
}
