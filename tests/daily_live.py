from playwright.sync_api import sync_playwright, expect
from pathlib import Path
from os import environ
import json

base='http://127.0.0.1:'+environ.get('AOSORA_PORT','24680')+'/'
out=Path('output/playwright')
out.mkdir(exist_ok=True,parents=True)
sample={v['id'] for v in json.loads(Path('preview/sample.json').read_text(encoding='utf-8'))['books']}
with sync_playwright() as pw:
    b=pw.chromium.launch(channel='chrome',headless=True)
    p=b.new_page(viewport={'width':1588,'height':790},timezone_id='Asia/Shanghai')
    p.set_default_timeout(35000)
    expect.set_options(timeout=35000)
    errors=[];queries=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.on('request',lambda r:queries.append(r.post_data_json) if r.url.endswith('/api/query') else None)
    p.goto(base)
    find=p.locator
    def ids():
        return find('.coverstage [data-cover]').evaluate_all('(a)=>a.map(e=>e.dataset.cover)')
    def shot(name):
        p.evaluate("Promise.all([...document.querySelectorAll('.daily img')].map(e=>e.decode()))")
        p.wait_for_timeout(550)
        p.screenshot(path=out/('daily-'+name+'.png'))
    expect(find('[data-connected=yes]')).to_have_count(1)
    first=ids()
    print('today',first)
    assert len(first)==3 and not set(first).issubset(sample)
    assert find('.daily .featureactions [data-open]').get_attribute('data-open')==first[0]
    expect(find('.daily .coverstage img')).to_have_count(3)
    shot('light')
    find('[aria-label="切换沉浸模式"]').click()
    expect(find('.night')).to_be_visible()
    shot('dark')
    queries.clear()
    p.reload()
    expect(find('[data-connected=yes]')).to_have_count(1)
    p.wait_for_timeout(350)
    assert ids()==first and not any(q.get('kind')=='vn' for q in queries)
    find('[aria-label="重新抽取今日封面"]').click()
    expect(find('.coverstage [data-cover="'+first[0]+'"]')).to_have_count(0)
    expect(find('[data-connected=yes]')).to_have_count(1)
    second=ids()
    print('redraw',second)
    assert len(second)==3 and set(second).isdisjoint(first)
    shot('redrawn')
    p.reload()
    expect(find('[data-connected=yes]')).to_have_count(1)
    assert ids()==second
    assert not errors,errors
    print('PASS random VNDB covers, cache across reloads, manual redraw and both modes')
    b.close()
