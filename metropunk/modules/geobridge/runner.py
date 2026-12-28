import argparse, datetime, json, pathlib, tempfile, math, urllib.parse, sys
from geobridge_g72 import acquire, bounds
from geobridge_g7 import compile_map
BASE=pathlib.Path(__file__).resolve().parent

def normalize_link(link):
    import re
    link=link.strip(); p=urllib.parse.urlsplit(link); host=p.hostname or ''; q=urllib.parse.parse_qs(p.query)
    if p.scheme!='https' or p.username or p.password: raise ValueError('Use a public HTTPS map link')
    if host in ('openstreetmap.org','www.openstreetmap.org','api.openstreetmap.org'):
        if 'bbox' in q: bounds(link); return link
        m=re.fullmatch(r'map=([^/]+)/([^/]+)/([^/]+)',p.fragment)
        if not m: raise ValueError('Copy an OSM map link or export bbox')
        zoom,lat,lon=map(float,m.groups())
        if not 0<=zoom<=22: raise ValueError('Invalid zoom')
    elif host in ('google.com','www.google.com','maps.google.com','google.co.uk','www.google.co.uk','google.de','www.google.de','google.ru','www.google.ru','google.com.vn','www.google.com.vn'):
        path=urllib.parse.unquote(p.path)
        m=re.search(r'@([+-]?[0-9.]+),([+-]?[0-9.]+)(?:,|/|$)',path)
        if m: lat,lon=map(float,m.groups())
        else:
            v=next((q[k][0] for k in ('center','query','q','ll') if k in q),'')
            if not re.fullmatch(r'[+-]?[0-9.]+,\s*[+-]?[0-9.]+',v): raise ValueError('Open the full Google Maps link with coordinates; place names and short links are not supported')
            lat,lon=map(float,v.split(','))
    elif host in ('yandex.ru','www.yandex.ru','yandex.com','www.yandex.com','yandex.kz','yandex.by','maps.yandex.ru'):
        v=next((q[k][0] for k in ('ll','pt') if k in q),'')
        m=re.fullmatch(r'([+-]?[0-9.]+),([+-]?[0-9.]+)(?:,[a-zA-Z0-9]+)?',v)
        if not m: raise ValueError('Open the full Yandex Maps link containing ll or pt coordinates')
        lon,lat=map(float,m.groups())
    else: raise ValueError('Use a full OSM, Google Maps or Yandex Maps link; short links must be opened first')
    if not all(map(math.isfinite,(lat,lon))) or not (-84<lat<84 and -180<lon<180): raise ValueError('Invalid map center')
    dy=300/111195; dx=dy/math.cos(math.radians(lat))
    b=(lon-dx,lat-dy,lon+dx,lat+dy)
    url='https://www.openstreetmap.org/export?bbox='+','.join(f'{v:.7f}' for v in b); bounds(url); return url

def run(link,local=None,output=None):
    link=normalize_link(link); parent=pathlib.Path(output or BASE/'output'); parent.mkdir(parents=True,exist_ok=True)
    with tempfile.TemporaryDirectory(dir=parent) as tmp:
        p=pathlib.Path(tmp); info=acquire(link,p/'map.osm',local); result=compile_map(p/'map.osm',BASE/'MetroPunk_G63.html',p/'MetroPunk.html')
        if not result['objects']: raise ValueError('No renderable features')
        (p/'report.json').write_text(json.dumps({'acquisition':info,'import':result,'attribution':'© OpenStreetMap contributors','license':'ODbL','source_link':link},ensure_ascii=False,indent=2),encoding='utf-8')
        # The template already contains visible OSM attribution. Never replace </body>
        # globally: it also occurs inside the embedded JavaScript engine.
        h=p/'MetroPunk.html'
        s=h.read_text(encoding='utf-8')
        marker='window.GB6Enabled=false;'
        if s.count(marker)!=1:
            raise ValueError('Incompatible GeoBridge startup marker')
        s=s.replace(marker,'window.GB6Enabled=true;',1)
        h.write_text(s,encoding='utf-8')
        dest=parent/('map-'+datetime.datetime.now().strftime('%Y%m%d-%H%M%S-%f')); p.rename(dest)
    return dest

if __name__=='__main__':
    p=argparse.ArgumentParser();p.add_argument('--link',required=True);p.add_argument('--local');p.add_argument('--output');a=p.parse_args()
    try: print(run(a.link,a.local,a.output))
    except OSError as e:
        print(str(e),file=sys.stderr); sys.exit(2 if not a.local else 1)
    except Exception as e:
        print(str(e),file=sys.stderr); sys.exit(1)
