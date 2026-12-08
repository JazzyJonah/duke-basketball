from playwright.sync_api import sync_playwright
from pathlib import Path
import os
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--disable-background-networking','--disable-gpu','--no-proxy-server'])
 for width in [1280,390]:
  page=browser.new_page(viewport={'width':width,'height':900},offline=True)
  errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
  page.set_default_timeout(3000);page.set_content((Path(__file__).parent/'public/index.html').read_text(),wait_until='domcontentloaded',timeout=10000)
  assert page.locator('h1').inner_text()=='Duke vs. Army'
  assert '17 of 17' in page.locator('#lineupSub').inner_text()
  assert page.locator('#boxTable tbody tr').count()==12
  assert page.locator('#rotations tbody tr').count()==22
  page.get_by_role('button',name='2 man',exact=True).click();assert page.locator('#lineupTable tbody tr').count()>17
  page.locator('#find').fill('Boozer, Sarr');assert page.locator('#lineupTable tbody tr').count()==1
  page.locator('#min').fill('100');assert page.locator('#lineupTable tbody tr').count()==0
  page.locator('#min').fill('0');page.locator('#find').fill('');page.get_by_role('button',name='5 man',exact=True).click()
  page.locator('#scoreChart').click();assert 'Game flow / score' in page.locator('#flow h2').inner_text()
  page.locator('#chartRange').press('Home');assert 'Duke 0' in page.locator('#readout').inner_text()
  page.locator('#rotations [data-stint="0"]').click();assert '12–0 (+12)' in page.locator('#stintRead').inner_text()
  page.locator('#seasonTab').click();assert '7–2' in page.locator('.score').inner_text();assert '1/9 games with rotations' in page.locator('#lineupSub').inner_text()
  page.locator('#gameTab').click();page.locator('#game').select_option('seed-11-05');assert page.locator('h1').inner_text()=='Duke vs. Coastal Carolina';assert 'No data' in page.locator('#boxTable').inner_text()
  page.locator('#game').select_option('401909562');assert page.locator('h1').inner_text()=='Duke vs. Army'
  with page.expect_download() as dl: page.locator('#lineCSV').click()
  assert dl.value.suggested_filename=='duke-lineups.csv'
  assert page.evaluate('document.documentElement.scrollWidth <= window.innerWidth')
  assert not errors,errors
  if width==1280: page.screenshot(path='/tmp/duke-preview.png',full_page=False)
  print(f'PASS: offline Chromium {width}px: game, season, chart, filters, stints, CSV, responsive width, no JS exceptions')
  page.close()
 browser.close()
