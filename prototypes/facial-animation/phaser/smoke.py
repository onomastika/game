from playwright.sync_api import sync_playwright
from pathlib import Path
from PIL import Image, ImageChops
import io,os,base64
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('CHROME') or None,args=['--no-sandbox','--disable-gpu'])
 p=b.new_page(viewport={'width':1050,'height':950});errors=[];p.on('pageerror',lambda e:errors.append(str(e)))
 p.goto(Path('../MetroPunk_F17.html').resolve().as_uri());p.wait_for_function('window.probe?.profiles===10',timeout=5000)
 def probe():
  p.wait_for_timeout(85)
  return p.evaluate('window.probe')
 def snap():
  return Image.open(io.BytesIO(base64.b64decode(p.evaluate('document.querySelector("canvas").toDataURL().split(",")[1]')))).convert('RGB')
 print('Chromium',b.version,p.locator('#status').inner_text())
 p.click('#pause');q=probe();assert q['paused'] and q['z']==.5 and not q['changed']
 p.select_option('#voice',index=1);p.click('#one')
 for _ in range(48):
  if probe()['changed']:break
  p.click('#step')
 assert probe()['changed']
 on=snap();p.check('#skip');assert not probe()['changed'];off=snap()
 diff=ImageChops.difference(on,off);print('1x pixel diff',diff.getbbox(),sum(v!=(0,0,0) for v in diff.getdata()));assert diff.getbbox()
 p.uncheck('#skip');probe();assert not ImageChops.difference(on,snap()).getbbox()
 p.click('#half');assert not probe()['changed'];half=snap();p.check('#skip');probe();assert not ImageChops.difference(half,snap()).getbbox()
 p.uncheck('#skip');p.click('#two');p.select_option('#mood',index=2)
 for i in range(10):
  p.select_option('#who',index=i);q=probe();assert q['changed'] and q['z']==2
 p.check('#reduce');assert not probe()['changed']
 p.uncheck('#reduce');p.click('#one');p.select_option('#mode',index=1);p.click('#pause')
 q=probe();assert q['drawn']==10 and probe()['time']>q['time']
 p.select_option('#mode',index=2);assert not probe()['drawn']
 p.select_option('#mode',index=0);assert probe()['drawn']==10
 print('PASS pause, restore, half, 2x focus 10, reduced, motion, original, return. Errors',errors)
 assert not errors
