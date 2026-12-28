"""Offline GeoBridge G2.1: OSM/GeoJSON to local metric features.
Intermediate data only; not a MetroPunk runtime contract.
"""
import argparse
import json
import math
from pathlib import Path
import xml.etree.ElementTree as ET

def normalize(features, lon0, lat0):
    if not (-180 <= lon0 <= 180 and -85 <= lat0 <= 85):
        raise ValueError("invalid origin")
    def point(p):
        lon,lat=map(float,p[:2])
        if not (-180<=lon<=180 and -90<=lat<=90):
            raise ValueError("invalid coordinate")
        x=math.radians(lon-lon0)*6371008.8*math.cos(math.radians(lat0))
        y=math.radians(lat-lat0)*6371008.8
        if abs(x)>10000 or abs(y)>10000:
            raise ValueError("outside local 10 km extent")
        return [round(x,3),round(y,3)]
    result=[]
    skipped=[]
    for f in features:
        try:
            props=f.get("properties") or {}
            kind="building" if props.get("building") not in (None,False,"no") else "road" if props.get("highway") else None
            if not kind: continue
            g=f["geometry"]
            typ=g["type"]
            if kind=="building" and typ=="Polygon":
                coords=[[point(p) for p in ring] for ring in g["coordinates"]]
                if not coords or any(len(r)<4 or r[0]!=r[-1] or len(set(map(tuple,r)))<3 or abs(sum(a[0]*b[1]-b[0]*a[1] for a,b in zip(r,r[1:])))<0.001 for r in coords):
                    raise ValueError("invalid polygon ring")
            elif kind=="road" and typ=="LineString":
                coords=[point(p) for p in g["coordinates"]]
                if len(set(map(tuple,coords)))<2: raise ValueError("degenerate line")
            else: raise ValueError("unsupported geometry")
            result.append({"id":f.get("id"),"kind":kind,"geometry":{"type":typ,"coordinates":coords},"tags":props})
        except (ValueError,KeyError,TypeError,IndexError) as exc:
            skipped.append({"id":f.get("id"),"reason":str(exc)})
    return {"format":"geobridge-intermediate-v0.1","units":"m","axes":["east","north"],"origin":[lon0,lat0],"projection":"local equirectangular approximation","features":result,"skipped":skipped}

def osm_features(path):
    root=ET.parse(path).getroot()
    if root.tag!="osm": raise ValueError("not OSM XML")
    nodes={n.attrib["id"]:[float(n.attrib["lon"]),float(n.attrib["lat"])] for n in root.findall("node")}
    for w in root.findall("way"):
        tags={t.attrib["k"]:t.attrib["v"] for t in w.findall("tag")}
        if "building" not in tags and "highway" not in tags: continue
        refs=[n.attrib["ref"] for n in w.findall("nd")]
        coords=[nodes[r] for r in refs if r in nodes]
        building=tags.get("building") not in (None,"no")
        yield {"id":"way/"+w.attrib["id"],"properties":tags,"geometry":{"type":"Polygon" if building else "LineString","coordinates":([coords] if building else coords) if len(coords)==len(refs) else []}}
    for r in root.findall("relation"):
        tags={t.attrib["k"]:t.attrib["v"] for t in r.findall("tag")}
        if "building" in tags or "highway" in tags:
            yield {"id":"relation/"+r.attrib["id"],"properties":tags,"geometry":{"type":"unsupported relation"}}

def main():
    p=argparse.ArgumentParser()
    p.add_argument("source",type=Path)
    p.add_argument("--origin",required=True,help="longitude,latitude")
    p.add_argument("--out",required=True,type=Path)
    a=p.parse_args()
    lon,lat=map(float,a.origin.split(","))
    if a.source.suffix.lower()==".osm":
        features=osm_features(a.source)
    else:
        data=json.loads(a.source.read_text(encoding="utf-8"))
        if data.get("type")!="FeatureCollection": raise ValueError("expected FeatureCollection")
        features=data["features"]
    result=normalize(features,lon,lat)
    a.out.write_text(json.dumps(result,ensure_ascii=False,indent=2,allow_nan=False),encoding="utf-8")
    return 0 if result["features"] else 1

if __name__=="__main__":
    raise SystemExit(main())
