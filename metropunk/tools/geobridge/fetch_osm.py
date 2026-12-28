"""Bounded OSM acquisition with fallback and diagnostics."""
import argparse
import hashlib
import json
import pathlib
import urllib.request
import urllib.parse
import xml.etree.ElementTree as ET

def main():
    p=argparse.ArgumentParser()
    p.add_argument("--bbox",required=True)
    p.add_argument("--out",default="geobridge-output")
    a=p.parse_args()
    w,s,e,n=map(float,a.bbox.split(","))
    if not (-180<=w<e<=180 and -90<=s<n<=90 and (e-w)*(n-s)<=.01):
        p.error("invalid bbox")
    out=pathlib.Path(a.out)
    out.mkdir(parents=True,exist_ok=True)
    (out/"source.osm").unlink(missing_ok=True)
    report={"bbox":[w,s,e,n],"attempts":[],"status":"failed","license":"ODbL","attribution":"© OpenStreetMap contributors"}
    query=f'[out:xml][timeout:20];(way["building"]({s},{w},{n},{e});way["highway"]({s},{w},{n},{e}););(._;>;);out body;'
    sources=[("osm","https://api.openstreetmap.org/api/0.6/map?bbox="+",".join(map(str,(w,s,e,n))),None),("overpass","https://overpass-api.de/api/interpreter",urllib.parse.urlencode({"data":query}).encode())]
    for name,url,body in sources:
        attempt={"source":name,"url":url}
        report["attempts"].append(attempt)
        try:
            req=urllib.request.Request(url,data=body,headers={"User-Agent":"MetroPunk-GeoBridge/0.2 (https://github.com/onomastika/game)"})
            with urllib.request.urlopen(req,timeout=30) as response:
                data=response.read(20_000_001)
            if len(data)>20_000_000: raise ValueError("response exceeds limit")
            root=ET.fromstring(data)
            if root.tag!="osm" or root.find("remark") is not None: raise ValueError("invalid or incomplete OSM XML")
            ways=root.findall("way")
            nodes={node.get("id") for node in root.findall("node")}
            def count(key):
                return sum(any(t.get("k")==key for t in way.findall("tag")) for way in ways)
            b,h=count("building"),count("highway")
            if not b or not h: raise ValueError("insufficient building or highway geometry")
            if any(nd.get("ref") not in nodes for way in ways for nd in way.findall("nd")): raise ValueError("missing way nodes")
            (out/"source.osm").write_bytes(data)
            report.update(status="ok",source=name,sha256=hashlib.sha256(data).hexdigest(),nodes=len(nodes),ways=len(ways),building_ways=b,highway_ways=h)
            attempt["status"]="ok"
            break
        except Exception as exc:
            attempt.update(status="failed",error=type(exc).__name__,message=str(exc))
        finally:
            (out/"report.json").write_text(json.dumps(report,indent=2),encoding="utf-8")
    print(json.dumps(report))
    return 0 if report["status"]=="ok" else 1

if __name__=="__main__":
    raise SystemExit(main())
