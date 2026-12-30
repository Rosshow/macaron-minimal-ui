import asyncio, json
from urllib.parse import urlsplit, parse_qs
from lovable_playwright_defaults import signed_in_context
from playwright.async_api import async_playwright, expect
# 编辑需要登录：先运行 lovable auth-session --json --self

async def main():
 async with async_playwright() as p:
  browser = await p.chromium.launch(headless=True)
  context = await signed_in_context(browser, viewport={"width":1280,"height":1800})
  errors=[]
  def attach(page):
   page.on('pageerror', lambda e: errors.append(str(e)))
   page.on('console', lambda m: print('CONSOLE ERROR:', m.text) if m.type == 'error' else None)
   page.on('response', lambda r: errors.append(f'HTTP {r.status}: {r.url}') if r.status >= 400 and urlsplit(r.url).netloc == 'localhost:8080' and not (r.status == 504 and '/node_modules/.vite/' in r.url) else None)
   page.on('requestfailed', lambda r: errors.append(f'Failed request: {r.url}') if urlsplit(r.url).netloc == 'localhost:8080' and 'ERR_ABORTED' not in (r.failure or '') else None)
  context.on('page', attach)
  writes=[]
  async def release_api(route):
   request=route.request
   if request.method == 'GET':
    version=parse_qs(urlsplit(request.url).query).get('version',['eq.unknown'])[0].removeprefix('eq.')
    await route.fulfill(status=200, content_type='application/json', body=json.dumps({'content':f'Release for {version}'}))
   else:
    writes.append(request.post_data_json)
    await route.fulfill(status=201, content_type='application/json', body='')
  await context.route('**/rest/v1/usp_version_release*', release_api)
  async def team_api(route):
   await route.fulfill(status=200, content_type='application/json', body=json.dumps([{'role':'member'}]))
  await context.route('**/rest/v1/team_members*', team_api)
  page=await context.new_page()
  try:
   await page.goto('http://localhost:8080/usp',wait_until='domcontentloaded')
   card=page.locator('section').filter(has=page.get_by_role('heading',name='Release 与版本 tip',exact=True))
   await expect(card.get_by_text('已编辑',exact=True)).to_be_visible()
   select=page.get_by_label('选择版本',exact=True)
   await select.select_option('2.11.0')
   await expect(card.get_by_text('Release for 2.11.0',exact=True)).to_be_visible()
   await card.get_by_role('button',name='编辑',exact=True).click()
   await card.get_by_placeholder('每行一条 Release 说明…',exact=True).fill('Draft only for 2.11.0')
   await card.get_by_placeholder('写一条版本 tip…',exact=True).fill('Tip only for 2.11.0')
   await card.get_by_label('负责模块',exact=True).select_option('地图')
   await select.select_option('2.10.3')
   await expect(card.get_by_placeholder('每行一条 Release 说明…',exact=True)).to_have_count(0)
   await expect(card.get_by_role('button',name='保存',exact=True)).to_have_count(0)
   await expect(card.get_by_text('Release for 2.10.3',exact=True)).to_be_visible()
   await expect(card.get_by_placeholder('写一条版本 tip…',exact=True)).to_have_value('')
   await expect(card.get_by_label('负责模块',exact=True)).to_have_value('首页')
   await card.get_by_role('button',name='编辑',exact=True).click()
   await expect(card.get_by_placeholder('每行一条 Release 说明…',exact=True)).to_have_value('Release for 2.10.3')
   await card.get_by_placeholder('每行一条 Release 说明…',exact=True).fill('Correct version draft')
   await card.get_by_role('button',name='保存',exact=True).click()
   await expect(card.get_by_role('button',name='编辑',exact=True)).to_be_visible()
   assert writes == [{'version':'2.10.3','content':'Correct version draft','updated_at':writes[0]['updated_at']}]
   await select.select_option('2.11.0')
   await expect(card.get_by_text('Release for 2.11.0',exact=True)).to_be_visible()
   await expect(card.get_by_placeholder('写一条版本 tip…',exact=True)).to_have_value('')
   print('Passed: version switch clears Release and tip drafts; fresh edit saves only to selected version.')
   assert not errors, errors
  except Exception:
   print(await page.locator('body').aria_snapshot())
   await page.screenshot(path='/tmp/browser/usp-release-version/failure.png')
   raise
  finally:
   await browser.close()
asyncio.run(main())
