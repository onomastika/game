import json,sys,math,collections
from pathlib import Path

def build(d):
 out=[]; skipped=collections.Counter()
 for f in d['features']:
  if not f['surface_eligible']: skipped['non_surface']+=1;continue
  g=f['geometry']; typ=g['type']; c=f['category']; s=f['subtype']; t=f['tags']; o=dict(id=f['id'],geometry=g,category=c,subtype=s)
  if c=='building' and typ=='Polygon':
   h=f.get('height_m'); o.update(kind='building',height_m=h if h and h>0 else 9,height_source=f.get('height_source') if h and h>0 else 'placeholder')
  elif c=='building:part': skipped['building_part_overlap_unresolved']+=1;continue
  elif c=='building': skipped['building_without_footprint']+=1;continue
  elif c=='highway' and typ=='LineString':
   try: width=float(t.get('width','')); assert 0<width<100; source='tag'
   except (ValueError,AssertionError):
    try: lanes=int(t.get('lanes','')); assert 0<lanes<=20; width=lanes*3.2;source='lane_estimate'
    except (ValueError,AssertionError): width={'footway':1.8,'path':1.2,'steps':2,'cycleway':2,'service':4,'primary':12,'secondary':9,'tertiary':7}.get(s,5);source='type_default'
   o.update(kind='road',width_m=width,width_source=source)
  else: o.update(kind={'Point':'marker','Polygon':'area','LineString':'line'}.get(typ,'unknown'))
  out.append(o)
 return dict(format='geobridge-g4.3-preview',units='m',axes=d['axes'],origin=d['origin'],license=d['license'],attribution=d['attribution'],objects=out,skipped=dict(skipped))
if __name__=='__main__':
 d=build(json.loads(Path(sys.argv[1]).read_text()));Path(sys.argv[2]).write_text(json.dumps(d,ensure_ascii=False));print(collections.Counter(o['kind'] for o in d['objects']),d['skipped'])
