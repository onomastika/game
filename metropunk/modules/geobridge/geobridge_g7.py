"""Reusable offline OSM surface importer. Registration is explicit, in metres."""
import argparse, json, math, re, collections
from pathlib import Path
from geobridge_g42 import build as normalize
from geobridge_g43 import build as classify

def compile_map(source, template, output, x=82, y=5, angle=0, exclude=()):
    d=classify(normalize(source)); features=[]; excluded=set(exclude)
    c,s=math.cos(angle),math.sin(angle)
    for o in d['objects']:
        if o['id'] in excluded or o['kind'] not in ('road','area','building','line'): continue
        g=o['geometry']; pts=g['coordinates'][0] if g['type']=='Polygon' else g['coordinates']
        p=[[x+c*a-s*b,y+s*a+c*b] for a,b in pts]
        if not all(math.isfinite(v) for q in p for v in q): raise ValueError('nonfinite geometry')
        features.append([o['kind'],o['subtype'],o.get('width_m',1),o.get('height_m',9),p])
    html=Path(template).read_text(encoding="utf-8"); pattern=r'(const GB6=\(\(\)=>\{const data=).*?(;return data\.map\()'
    html,n=re.subn(pattern,lambda m:m[1]+json.dumps(features,separators=(',',':'),allow_nan=False)+m[2],html,count=1,flags=re.S)
    if n!=1: raise ValueError('incompatible G6.3 template')
    Path(output).write_text(html,encoding="utf-8")
    return dict(objects=len(features),kinds=dict(collections.Counter(f[0] for f in features)),origin=d['origin'],registration=[x,y,angle],skipped=d['skipped'],excluded=sorted(excluded),warning='Experimental surface only; authored station and malls remain. Review overlap and registration before use.')
if __name__=='__main__':
    p=argparse.ArgumentParser();p.add_argument('source');p.add_argument('template');p.add_argument('output');p.add_argument('--x',type=float,default=82);p.add_argument('--y',type=float,default=5);p.add_argument('--angle',type=float,default=0);p.add_argument('--exclude',action='append',default=[]);a=p.parse_args();print(json.dumps(compile_map(a.source,a.template,a.output,a.x,a.y,a.angle,a.exclude),ensure_ascii=False,indent=2))
