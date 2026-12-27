from playwright.sync_api import sync_playwright,expect
from os import environ
from pathlib import Path
import json
base='http://127.0.0.1:'+environ.get('AOSORA_PORT','24680')+'/'
out=Path('output/playwright')
with sync_playwright() as pw:
    b=pw.chromium.launch(channel="chrome",headless=True)
    p=b.new_page(viewport={'width':1440,'height':920})
    p.set_default_timeout(12000)
    expect.set_options(timeout=16000)
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    records=json.loads(Path('preview/sample.json').read_text(encoding='utf-8'))['books']
    def fixture(rt):
        req=rt.request.post_data_json
        if req['kind']=='vn':
            rows=[]
            for i,t in enumerate(records):
                v=dict(t,id='v'+str(100000+i),image={'url':'/covers/v2002.jpg','thumbnail':'/covers/v2002.jpg','sexual':1.55 if i==0 else 0,'violence':0})
                v.update(developers=[{'name':t['dev']}],votecount=t['votes'],tags=[])
                rows.append(v)
            rt.fulfill(json={'results':rows,'count':len(rows),'more':False})
        elif req['kind']=='forum':
            xml='<feed xmlns="http://www.w3.org/2005/Atom"><entry><id>https://vndb.org/t1.3</id><title>Display tags safely</title><author><name>A</name></author><published>2026-01-01</published><summary type="html">Hello &amp;amp; world &lt;img src="bad" onerror="alert(1)"&gt;</summary></entry><entry><id>https://example.org/test</id><title>Drop this link</title></entry></feed>'
            rt.fulfill(json={'xml':xml,'received':1})
        elif req['kind']=='stats':rt.fulfill(json={})
        else:rt.abort()
    p.route('**/api/query',fixture)
    p.goto(base)
    p.locator('.refreshpicks').click()
    expect(p.locator('.refreshpicks')).to_be_enabled()
    def front():return p.locator('.frontgrid [data-open]').evaluate_all('(a)=>a.map(x=>x.dataset.open)')
    before=front()
    assert any(len(v)>6 for v in before)
    p.locator('.ao-rail [data-nav=top]').click()
    expect(p.locator('.rankrow').first).to_be_visible()
    p.locator('.ao-rail [data-nav=home]').first.click()
    p.wait_for_timeout(480)
    assert front()==before,'Returning home should restore refreshed batch'
    p.locator('.ao-rail [data-nav=tags]').click()
    expect(p.locator('.genreresults').first).to_be_visible()
    expect(p.locator('.genreresults .showcover')).to_have_count(1)
    p.locator('.genreresults .showcover').click()
    expect(p.locator('.genreresults [data-open=v100000] img')).to_be_visible()
    p.locator('.ao-rail [data-nav=forum]').click()
    expect(p.locator('.postcard')).to_have_count(1)
    expect(p.locator('.postcard .translation p')).to_have_text('Hello & world')
    expect(p.locator('.postcard img')).to_have_count(0)
    assert not errors,errors
    print('PASS retained refresh, individual cover reveal, genre layout and safe feed text')
    b.close()
