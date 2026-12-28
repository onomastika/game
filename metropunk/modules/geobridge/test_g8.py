import unittest,tempfile,pathlib,json,re,subprocess,os
from runner import run
from geobridge_g72 import acquire
BASE=pathlib.Path(__file__).resolve().parent
FIXTURES=pathlib.Path(os.environ.get('GEOBRIDGE_FIXTURES',BASE/'fixtures'))
BBOX='10.068,48.135,10.071,48.137'
URL='https://www.openstreetmap.org/export?bbox='
def check_scripts(h,t):
    scripts=list(re.finditer(r'<script\b([^>]*)>(.*?)</script>',h,re.S|re.I))
    assert sum('id="metroEngine"' in m[1] for m in scripts)==1
    for i,m in enumerate(scripts):
        # The text/plain engine becomes executable on period selection.
        f=pathlib.Path(t)/f's{i}.js'; f.write_text(m[2],encoding='utf-8')
        r=subprocess.run(['node','--check',str(f)],capture_output=True,text=True)
        if r.returncode: raise AssertionError(f'Invalid script {i}: {r.stderr[-1200:]}')
    return len(scripts)
class Audit(unittest.TestCase):
 def check_import(self,source,bbox,t):
    p=run(URL+bbox,source,t);r=json.loads((p/'report.json').read_text());h=(p/'MetroPunk.html').read_text(encoding='utf-8')
    self.assertGreater(r['import']['objects'],0)
    self.assertIn('window.GB6Enabled=true;',h)
    self.assertIn('id="gb-startup"',h)
    self.assertIn("credit.textContent='© OpenStreetMap contributors · ODbL'",h)
    self.assertEqual(h.count("credit.textContent='© OpenStreetMap contributors · ODbL'"),1)
    self.assertNotIn('OpenStreetMap contributors</a></div></body>',h)
    # Preserve original embedded string; must not insert HTML there.
    self.assertIn('o.push("</body>")',h)
    n=check_scripts(h,t)
    print(source.name,r['import']['objects'],r['import']['kinds'],n,'scripts checked',flush=True)
    subprocess.run(['node',str(BASE/'test_startup.cjs'),str(p/'MetroPunk.html')],check=True)
 def test_synthetic(self):
    with tempfile.TemporaryDirectory() as t:
        p=pathlib.Path(t)/'fixture.osm'
        p.write_text('<osm version="0.6"><bounds minlon="10.068" minlat="48.135" maxlon="10.071" maxlat="48.137"/><node id="1" lat="48.1355" lon="10.0685"/><node id="2" lat="48.1365" lon="10.0705"/><way id="3"><nd ref="1"/><nd ref="2"/><tag k="highway" v="residential"/></way></osm>')
        self.check_import(p,BBOX,t)
 def test_real_small(self):
    name='planet_10.068,48.135_10.071,48.137.txt'
    if not (FIXTURES/name).exists():self.skipTest('External OSM fixture not provided')
    with tempfile.TemporaryDirectory() as t:self.check_import(FIXTURES/name,BBOX,t)
 def test_real_large(self):
    name='map.osm'
    if not (FIXTURES/name).exists():self.skipTest('External OSM fixture not provided')
    with tempfile.TemporaryDirectory() as t:self.check_import(FIXTURES/name,'37.5378400,55.6648300,37.5701700,55.6761800',t)
 def test_dtd(self):
    with tempfile.TemporaryDirectory() as t:
        p=pathlib.Path(t)/'x';p.write_text('<!DOCTYPE osm [<!ENTITY x "a">]><osm/>')
        with self.assertRaisesRegex(ValueError,'DTD'):acquire(URL+BBOX,p.with_suffix('.out'),p)
if __name__=='__main__':unittest.main()
