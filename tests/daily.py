from playwright.sync_api import sync_playwright, expect
from pathlib import Path
from os import environ
import json

base='http://127.0.0.1:'+environ.get('AOSORA_PORT','24680')+'/'
out=Path('output/playwright')
out.mkdir(exist_ok=True,parents=True)
books=json.loads(Path('preview/sample.json').read_text(encoding='utf-8'))['books']
with sync_playwright() as pw:
    browser=pw.chromium.launch(channel='chrome',headless=True)
    p=browser.new_page(viewport={'width':1280,'height':640},timezone_id='Asia/Shanghai',reduced_motion='reduce')
    p.set_default_timeout(5500)
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.clock.install(time='2026-12-28T00:03:00+08:00')
    p.add_init_script("""if(!localStorage.getItem('sky:preferences'))localStorage.setItem('sky:preferences',JSON.stringify({night:true,nightBg:'night'}))""")
    def fixture(rt):
        if rt.request.post_data_json['kind']!='vn':
            rt.fulfill(json={})
            return
        rows=[dict(b,title=b['title'],alttitle=b['orig'],developers=[{'name':b['dev'].split(' / ')[0]}],length_minutes=b['minutes'],
                   titles=[{'lang':'zh-Hans','title':b['title']+(' -Wish upon a shooting star' if b['id']=='v1474' else '')}]) for b in books]
        rt.fulfill(json={'results':rows,'count':len(rows),'more':False})
    p.route('**/api/query',fixture)
    p.goto(base)
    loc=p.locator
    expect(loc('[data-connected]')).to_have_count(1)
    def check():
        box=p.evaluate("""()=>Object.fromEntries(['.ao-bar','.ao-banner','.labelmini','h1','.metaline','.featureactions','.aoshelf'].map(sel=>{
            let e=document.querySelector(sel),r=e.getBoundingClientRect();return [sel,[Math.round(r.top),Math.round(r.bottom),parseFloat(getComputedStyle(e).fontSize)]]
        }))""")
        assert box['.labelmini'][0]>=box['.ao-bar'][1]+10, ('top bar hides label',box)
        assert box['.featureactions'][1]<=box['.ao-banner'][1]-10, ('actions protrude',box)
        assert box['.ao-banner'][1]<=box['.aoshelf'][0]+1
        assert box['h1'][2]<=52 and box['h1'][0]>box['.labelmini'][1],box
        assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
        if 700<=p.viewport_size['width']<=1100:
            assert loc('.ao-rail .navitem span:visible').count()==0, 'Rail label overflows the icon width'
        if p.viewport_size['width']<600:
            assert loc('.shelftitle .subnav').is_visible(), 'Shelf tabs are missing on mobile'
        assert p.evaluate("""()=>{
            const el=document.querySelector('.aoshelf h2'),art=document.querySelector('.heroart'),r=el.getBoundingClientRect()
            if(r.bottom>=innerHeight)return true
            art.style.pointerEvents='auto'
            const hit=document.elementFromPoint(r.left+r.width*.6,r.top+r.height*.5)
            art.style.pointerEvents=''
            return el.contains(hit)
        }"""),'Background covers the shelf heading'
        assert loc('.featurecopy').evaluate("""el=>[el,...el.querySelectorAll('h1, .subtitle, .metaline, p, .featureactions')].every(x=>x.scrollWidth<=x.clientWidth+1&&x.scrollHeight<=x.clientHeight+1)""")
    expect(loc('.aoshelf .warn')).to_be_visible()
    check()
    def current():
        return loc('.featureactions [data-open]').get_attribute('data-open')
    def covers():
        return loc('.coverstage [data-cover]').evaluate_all('(nodes)=>nodes.map(n=>n.dataset.cover)')
    def picks():
        return loc('.frontgrid [data-open]').evaluate_all('(nodes)=>nodes.map(n=>n.dataset.open)')
    def shot(name):
        p.evaluate("Promise.all([...document.querySelectorAll('.daily img')].map(e=>e.decode()))")
        p.screenshot(path=out/('daily-'+name+'.png'))
    expect(loc('.daily')).to_have_attribute('data-date','2026-12-28')
    assert current()=='v1474'
    expect(loc('.daily h1')).to_have_text('星空的记忆')
    expect(loc('.daily .subtitle')).to_contain_text('Wish upon a shooting star')
    ids=covers()
    assert len(ids)==len(set(ids))==3 and current()==ids[0]
    assert set(ids).isdisjoint(picks())
    assert loc('.coverstage img').evaluate_all('imgs=>imgs.length===3&&imgs.every(e=>e.src.includes("/covers/")&&e.naturalWidth>0)')
    assert not p.evaluate("performance.getEntriesByType('resource').some(e=>/\\/(day|night)\\.webp/.test(e.name))")
    for width,height in [(1588,790),(2542,1263),(1024,740),(768,860),(390,794),(320,728)]:
        p.set_viewport_size({'width':width,'height':height})
        check()
        if width in (1588,390):shot('long-'+str(width))
    p.set_viewport_size({'width':1440,'height':900})
    loc('.daily [aria-label="下一部封面"]').click()
    assert current()==ids[1]
    loc('.daily .mark').click()
    expect(loc('.daily .mark')).to_have_attribute('aria-pressed','true')
    p.get_by_role('button',name='退出沉浸模式').click()
    expect(loc('.day')).to_be_visible()
    assert current()==ids[1] and ids==covers()
    check()
    loc('.daily [aria-label="上一部封面"]').click()
    assert current()==ids[0]
    loc('.coverstage [data-cover="'+ids[2]+'"]').click()
    assert current()==ids[2]
    loc('.ao-rail [data-nav=top]').click()
    expect(loc('.rankrow').first).to_be_visible()
    loc('.ao-rail [data-nav=home]').first.click()
    assert current()==ids[2]
    p.reload()
    assert current()==ids[0] and covers()==ids
    first=picks()
    p.clock.fast_forward(24*3600000)
    expect(loc('.daily')).to_have_attribute('data-date','2026-12-29')
    assert current() not in ids and first!=picks()
    assert current()=='v562'
    check()
    shot('landscape')
    loc('[aria-label="自定义外观"]:visible').first.click()
    p.locator('input[type=file][accept^="image"]').first.set_input_files('preview/assets/v777.jpg')
    expect(loc('.daily .scene')).to_have_attribute('src',__import__('re').compile('blob:.*'))
    loc('.backchoices [data-bg=auto]').click()
    expect(loc('.daily .scene')).to_have_attribute('src','/covers/'+current()+'.jpg')
    p.keyboard.press('Escape')
    p.unroute('**/api/query',fixture)
    p.route('**/api/query',lambda rt:rt.abort())
    p.reload()
    expect(loc('.aoshelf .warn')).to_be_visible()
    assert current()=='v562' and set(picks()).isdisjoint(covers())
    assert not errors,errors
    print('PASS long title, book stack, selection, shelf, mode, same day, local midnight, custom wallpaper and offline')
    browser.close()
