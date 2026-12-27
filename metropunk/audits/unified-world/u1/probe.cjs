const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const [gameFile,prFile]=process.argv.slice(2);
if(!gameFile||!prFile)throw Error('Usage: node probe.cjs L77c.html PR6.html');
const game=fs.readFileSync(gameFile,'utf8'),pr=fs.readFileSync(prFile,'utf8');
const hash=s=>crypto.createHash('sha256').update(s).digest('hex');
const engine=game.match(/<script type="text\/plain" id="metroEngine">([\s\S]*?)<\/script>/)[1];
const core=pr.match(/<script id="possession-p11-core">([\s\S]*?)<\/script>/)[1];
const sandbox={console,performance,Math,Date,Map,Set,Number,Array,Object,URL,TextEncoder,TextDecoder,Uint8Array,ArrayBuffer,atob,matchMedia:()=>({matches:false})};
vm.createContext(sandbox);
assert.equal(engine.split('ml();})();').length,2);
vm.runInContext(engine.replace('ml();})();','Ao();En();Er();globalThis.audit={Zt,xn,be,Es,Ae,Ee,xe,Qe,He,nh,yo,di,Ei,oa,Ji};})();'),sandbox,{timeout:5000});
vm.runInContext(core,sandbox);
const {Zt,xn,be,Es,Ae,Ee,xe,Qe,He,nh,yo,di,Ei,oa,Ji}=sandbox.audit;
const geo=sandbox.MetroPunkPossession.buildStationScene(Zt,xn,Es,Ae);
const result={
 inputs:{gameSha256:hash(game),prSha256:hash(pr)},
 platform:{id:Zt.id,width:Zt.width,depth:Zt.depth,columns:Zt.columns.length,rows:[...new Set(Zt.columns.map(c=>c.y))],first:Zt.columns[0],last:Zt.columns.at(-1),benches:xn.length,navigation:{...be}},
 transform:{x0:Ei(0),x82:Ei(82),x164:Ei(164),oneMeter:Ei(83)-Ei(82)},
 exits:{count:Es.length,primaryStairTreads:di(15,12.48,2.4).length,points:Es[2].points.length,platform:Es[2].points[0],landing:Es[2].points.find(p=>p.label==='Площадка'),vestibule:Es[2].points.find(p=>p.label==='Вестибюль'),halls:Ae,pavilion:Ee},
 train:{modelCarCount:Qe.length,modelRailZ:xe.rail,modelFloorAboveRail:xe.floor,modelCar0:{x:Qe[0].x,offset:Qe[0].offset},renderCar0:oa(0),renderCar7:oa(7),modelTrainStopX:Ji},
 actors:He.map(({id,slot})=>({id,slot,assetId:nh?.[id]||null})),
 p11Proxy:{faces:geo.scene.faces.length,mapMarkers:geo.scene.mapMarkers.length,landmarks:geo.scene.landmarks.length,bounds:geo.scene.bounds,revision:geo.scene.revision,roof:132/32}
};
assert.equal(Zt.columns.length,80);
assert.equal(geo.scene.mapMarkers.length,Zt.columns.length);
assert.ok(Zt.columns.every((col,i)=>col.x===geo.scene.mapMarkers[i].x&&col.y===geo.scene.mapMarkers[i].y));
assert.equal(Es.length,8);
assert.equal(Ei(83)-Ei(82),32);
assert.equal(He.length,5);
result.observation='P11 proxy accepts current L77c geometry inputs in Node; this does not integrate PR6 with L77c or verify rendering.';
console.log(JSON.stringify(result,null,2));
