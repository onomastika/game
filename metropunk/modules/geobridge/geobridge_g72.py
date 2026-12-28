"""Acquire OSM by explicit bounding box or OSM map link; offline fallback."""
import argparse, math, re, urllib.parse as u, urllib.request as req, xml.etree.ElementTree as ET, pathlib, json, shutil
from geobridge_g7 import compile_map

def bounds(link):
 p=u.urlsplit(link); q=u.parse_qs(p.query)
 if p.scheme!='https' or p.hostname not in ('openstreetmap.org','www.openstreetmap.org','api.openstreetmap.org'): raise ValueError('Use an HTTPS OpenStreetMap link with explicit bbox')
 if 'bbox' in q: b=tuple(map(float,q['bbox'][0].split(',')))
 else: raise ValueError('Use Export link with bbox; map center alone does not define area')
 if len(b)!=4 or not all(map(math.isfinite,b)): raise ValueError('Invalid bbox')
 w,s,e,n=b
 if not (-180<=w<e<=180 and -85<=s<n<=85 and (e-w)*(n-s)<=0.25 and e-w<=0.5 and n-s<=0.5): raise ValueError('Invalid or oversized bbox')
 return b

def acquire(link,out,local=None,opener=req.urlopen):
 b=bounds(link); out=pathlib.Path(out); url='https://api.openstreetmap.org/api/0.6/map?'+u.urlencode({'bbox':','.join(map(str,b))})
 if local:
  with pathlib.Path(local).open('rb') as f: data=f.read(20_000_001)
  mode='local'
 else:
  with opener(req.Request(url,headers={'User-Agent':'MetroPunk-GeoBridge/0.7.2'}),timeout=20) as r: data=r.read(20_000_001)
  mode='network'
 if len(data)>20_000_000: raise ValueError('OSM exceeds 20 MB')
 if re.search(br'<!\s*(DOCTYPE|ENTITY)',data,re.I): raise ValueError('DTD/entity declarations forbidden')
 root=ET.fromstring(data)
 if root.tag!='osm' or not root.findall('node'): raise ValueError('Not a nonempty OSM document')
 bb=root.find('bounds')
 if bb is None or any(abs(float(bb.get(k))-v)>1e-6 for k,v in zip(('minlon','minlat','maxlon','maxlat'),b)): raise ValueError('Source bounds do not match requested bbox')
 out.write_bytes(data); return {'mode':mode,'url':url,'bytes':len(data),'bounds':b}
if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('link');p.add_argument('template');p.add_argument('output');p.add_argument('--local');a=p.parse_args(); source=str(pathlib.Path(a.output).with_suffix('.osm'))
 try: info=acquire(a.link,source,a.local)
 except OSError as e: p.exit(2,f'Network unavailable: {e}. Download https://api.openstreetmap.org/api/0.6/map?bbox={",".join(map(str,bounds(a.link)))} and rerun with --local FILE\n')
 print(json.dumps({'acquisition':info,'import':compile_map(source,a.template,a.output)},ensure_ascii=False,indent=2))
