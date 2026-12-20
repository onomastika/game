import {readFileSync} from 'node:fs';
const registry=JSON.parse(readFileSync(new URL('../architecture.json',import.meta.url),'utf8'));
const [id,...paths]=process.argv.slice(2);
const node=registry.nodes.find(n=>n.id===id);
if(!node){console.error('Usage: npm run scope -- MET-UI [relative changed paths...]');process.exit(1);}
const matches=(candidate,scope)=>scope.endsWith('/')?candidate.startsWith(scope):candidate===scope;
const normalized=paths.map(p=>p.replace(/^last-station\//,''));
const denied=normalized.filter(p=>p.startsWith('/')||p.includes('..')||!node.paths.some(s=>matches(p,s)));
console.log(JSON.stringify({node:id,writePaths:node.paths,dependencies:node.dependencies,denied},null,2));
if(denied.length)process.exitCode=1;
