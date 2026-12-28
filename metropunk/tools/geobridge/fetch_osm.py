"""GeoBridge G1: bounded OSM XML acquisition probe; no game mutation."""
import argparse
import hashlib
import json
import pathlib
import urllib.request
import xml.etree.ElementTree as ET

def main():
    p = argparse.ArgumentParser()
    p.add_argument("--bbox", required=True, help="west,south,east,north")
    p.add_argument("--out", default="geobridge-output")
    a = p.parse_args()
    w,s,e,n = map(float,a.bbox.split(","))
    if not (-180 <= w < e <= 180 and -90 <= s < n <= 90 and (e-w)*(n-s) <= .01):
        p.error("invalid or excessive bbox")
    url = "https://api.openstreetmap.org/api/0.6/map?bbox=" + ",".join(map(str,(w,s,e,n)))
    req = urllib.request.Request(url,headers={"User-Agent":"MetroPunk-GeoBridge/0.1 (https://github.com/onomastika/game)"})
    with urllib.request.urlopen(req,timeout=45) as response:
        data = response.read(20_000_001)
    if len(data)>20_000_000:
        raise ValueError("response exceeds limit")
    root=ET.fromstring(data)
    if root.tag!="osm":
        raise ValueError("not OSM XML")
    ways=root.findall("way")
    def count(key):
        return sum(any(t.get("k")==key for t in way.findall("tag")) for way in ways)
    report={"source":url,"bbox":[w,s,e,n],"sha256":hashlib.sha256(data).hexdigest(),"nodes":len(root.findall("node")),"ways":len(ways),"building_ways":count("building"),"highway_ways":count("highway"),"license":"ODbL","attribution":"© OpenStreetMap contributors"}
    out=pathlib.Path(a.out)
    out.mkdir(parents=True,exist_ok=True)
    (out/"source.osm").write_bytes(data)
    (out/"report.json").write_text(json.dumps(report,indent=2),encoding="utf-8")
    print(json.dumps(report))
    if not report["building_ways"] or not report["highway_ways"]:
        raise ValueError("insufficient geometry")

if __name__=="__main__":
    main()
