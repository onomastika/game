from pathlib import Path
import base64,json,re
read=lambda p:Path(p).read_text()
banks={k:base64.b64encode(Path(k+'.png').read_bytes()).decode() for k in ['legacy','db','new10','f11']}
def inline(p):return re.sub('^import .*$', '',read(p),flags=re.M).replace('export ','')
parts=['motion.js','scene.js','../runtime/data.mjs','../runtime/face.mjs','../runtime/t63g.mjs','bridge.js']
bundle='const pictures='+json.dumps(banks)+',actors='+read('../source/actors.json')+';\n'+'\n'.join(map(inline,parts))
Path('../MetroPunk_F17.html').write_text(read('page.htm').replace('PHASER_JS','/*'+read('LICENSE.phaser')+'*/\n'+read('phaser.min.js')).replace('BUNDLE',bundle))
