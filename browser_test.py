from playwright.sync_api import sync_playwright
from pathlib import Path
import os
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--disable-background-networking','--disable-gpu','--no-proxy-server'])
 for width in [1280,390]:
  page=browser.new_page(viewport={'width':width,'height':900},offline=True)
  errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
  page.set_default_timeout(3000);page.set_content((Path(__file__).parent/'public/index.html').read_text(),wait_until='domcontentloaded',timeout=10000)
  assert page.locator('h1').inner_text()=='Duke vs. Georgia'
  page.locator('#cards [data-card=box]').click();assert 'M. Millender' in page.locator('#reportPreview svg').text_content()
  page.locator('#game').select_option('401909562')
  assert '17 of 17' in page.locator('#lineupSub').inner_text()
  assert page.locator('#boxTable tbody tr').count()==12
  assert page.locator('#rotations tbody tr').count()==23
  assert page.locator('#rotations .rotation-track').count()==2
  assert page.locator('#cards [data-card]').count()==9
  for key in ['box','flow','shot','rotation','stints','2man','3man','4man','5man']:
   page.locator(f'#cards [data-card={key!r}]').click();assert page.locator('#reportPreview svg').count()==1
  page.locator('#cards [data-card=rotation]').click()
  page.get_by_role('button',name='2 man',exact=True).click();assert page.locator('#lineupTable tbody tr').count()>17
  page.locator('#find').fill('Boozer, Sarr');assert page.locator('#lineupTable tbody tr').count()==1
  page.locator('#min').fill('100');assert page.locator('#lineupTable tbody tr').count()==0
  page.locator('#min').fill('0');page.locator('#find').fill('');page.get_by_role('button',name='5 man',exact=True).click()
  page.locator('#scoreChart').click();assert 'Game flow / score' in page.locator('#flow h2').inner_text()
  page.locator('#chartRange').press('Home');assert 'Duke 0' in page.locator('#readout').inner_text()
  page.locator('#rotations [data-stint="0"]').click();assert '12–0 (+12)' in page.locator('#stintRead').inner_text()
  page.locator('#seasonTab').click();assert '8–2' in page.locator('.score').inner_text();assert '1/10 games with rotations' in page.locator('#lineupSub').inner_text()
  page.locator('#gameTab').click();page.locator('#game').select_option('seed-11-05');assert page.locator('h1').inner_text()=='Duke vs. Coastal Carolina';assert 'No data' in page.locator('#boxTable').inner_text();assert page.locator('#cards [data-card]').count()==9
  page.locator('#game').select_option('401909562');assert page.locator('h1').inner_text()=='Duke vs. Army'
  with page.expect_download() as dl: page.locator('#lineCSV').click()
  assert dl.value.suggested_filename=='duke-lineups.csv'
  page.locator('#season').select_option('2026');assert page.locator('h1').inner_text()=='Duke vs. UConn'
  assert 'ncaa tournament' in page.locator('#overview').inner_text().lower()
  assert page.locator('#game option').count()==38
  assert page.locator('#game option').filter(has_text='NCAA Tournament').count()==4
  assert page.locator('#boxTable tbody tr').count()==9
  assert page.locator('#reportPreview svg').count()==1
  assert page.locator('#rotations tbody tr').count()==28
  page.locator('#cards [data-card=shot]').click();assert '17-30' in page.locator('#reportPreview svg').text_content();assert '18-31' in page.locator('#reportPreview svg').text_content();assert page.get_by_role('link',name='Official Duke shot chart').get_attribute('href').endswith('#page=19')
  with page.expect_download() as shot: page.locator('#reportPNG').click()
  assert shot.value.suggested_filename=='duke-shot-2026-03-29.png'
  page.locator('#cards [data-card=box]').click();assert 'T. Reed Jr.' in page.locator('#reportPreview svg').text_content()
  page.locator('#cards [data-card=rotation]').click()
  with page.expect_download() as img: page.locator('#reportPNG').click()
  assert img.value.suggested_filename=='duke-rotation-2026-03-29.png'
  page.locator('#game').select_option(label='2026-03-19 · Siena · NCAA Tournament / First round · W 71–65');assert page.locator('#boxTable tbody tr').count()==7
  page.locator('#seasonTab').click();assert '35–3' in page.locator('.score').inner_text();assert '4/38 with box scores' in page.locator('#lineupSub').inner_text()
  page.locator('#season').select_option('2027');assert page.locator('#game option').count()==10
  assert page.evaluate('document.documentElement.scrollWidth <= window.innerWidth')
  assert not errors,errors
  if width==1280: page.screenshot(path='/tmp/duke-preview.png',full_page=False)
  print(f'PASS: offline Chromium {width}px: game, season, chart, filters, stints, CSV, responsive width, no JS exceptions')
  page.close()
 browser.close()
