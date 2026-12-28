import xml.etree.ElementTree as E, math,json,collections,sys
from pathlib import Path

def build(src):
 r=E.parse(src).getroot(); b=r.find('bounds').attrib; lon=(float(b['minlon'])+float(b['maxlon']))/2; lat=(float(b['minlat'])+float(b['maxlat']))/2
 def point(n): return [round(math.radians(float(n.get('lon'))-lon)*6371008.8*math.cos(math.radians(lat)),3),round(math.radians(float(n.get('lat'))-lat)*6371008.8,3)]
 nodes={n.get('id'):point(n) for n in r.findall('node')}; out=[]; skipped=[]
 def number(v):
  try:
   x=float(str(v).removesuffix(' m'));return x if math.isfinite(x) and x>0 else None
  except (ValueError,TypeError):return None
 for typ in ('node','way','relation'):
  for a in r.findall(typ):
   t={x.get('k'):x.get('v') for x in a.findall('tag')}; k=None
   for key in ('building','building:part','highway','natural','landuse','leisure','amenity','barrier'):
    if t.get(key) not in (None,'no'):
     k=key;break
   if not k:continue
   id=typ+'/'+a.get('id')
   if typ=='relation':skipped.append({'id':id,'reason':'relation not assembled'});continue
   try:
    if typ=='node': g={'type':'Point','coordinates':nodes[a.get('id')]}
    else:
     c=[nodes[n.get('ref')] for n in a.findall('nd')]; closed=len(c)>=4 and c[0]==c[-1]
     area=k in ('building','building:part','landuse','leisure','natural','amenity') and closed and t.get('area')!='no'
     if k in ('building','building:part') and not area:raise ValueError('unclosed building')
     if len(set(map(tuple,c)))<2:raise ValueError('degenerate way')
     if area and (len(set(map(tuple,c)))<3 or abs(sum(a[0]*b[1]-b[0]*a[1] for a,b in zip(c,c[1:])))<1e-6):raise ValueError('degenerate polygon')
     g={'type':'Polygon' if area else 'LineString','coordinates':[c] if area else c}
    h=number(t.get('height')); levels=number(t.get('building:levels')); hs='tag' if h else None
    if not h and levels and k in ('building','building:part'):h=round(levels*3,2);hs='estimated_3m_per_level'
    out.append({'id':id,'category':k,'subtype':t[k],'geometry':g,'tags':t,'height_m':h,'height_source':hs,'levels':levels,'surface_eligible':not(t.get('tunnel') not in (None,'no') or t.get('location')=='underground' or t.get('parking')=='underground' or t.get('layer','').startswith('-'))})
   except (KeyError,ValueError) as e:skipped.append({'id':id,'reason':str(e)})
 return {'format':'geobridge-g4.2','units':'m','axes':['east','north'],'origin':[lon,lat],'license':'ODbL','attribution':'© OpenStreetMap contributors','features':out,'skipped':skipped}
if __name__=='__main__':
 d=build(sys.argv[1]);Path(sys.argv[2]).write_text(json.dumps(d,ensure_ascii=False,indent=2));print(collections.Counter(f['category'] for f in d['features']));print('total',len(d['features']),'skipped',len(d['skipped']),'heights',collections.Counter(f['height_source'] for f in d['features'] if f['category']=='building'),'excluded',sum(not f['surface_eligible'] for f in d['features']))
