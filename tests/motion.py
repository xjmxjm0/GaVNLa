from playwright.sync_api import sync_playwright, expect
from os import environ
base='http://127.0.0.1:'+environ.get('AOSORA_PORT','24680')+'/'
with sync_playwright() as pw:
    b=pw.chromium.launch(channel='chrome',headless=True)
    p=b.new_page(viewport={'width':1440,'height':870})
    failures=[]
    p.on('pageerror',lambda e:failures.append([e.name,e.message]))
    p.add_init_script("""window.motion=[];
        let start=document.startViewTransition.bind(document);
        document.startViewTransition=fn=>{
         motion.push([location.hash,performance.now()]);return start(fn)
        }""")
    p.goto(base)
    p.locator('.ao-rail').wait_for()
    positions="""()=>['.aomark','.wordmark','.ao-rail [data-nav=top]','.ao-search','.bar-end'].map(s=>{
     let r=document.querySelector(s).getBoundingClientRect();return [r.x,r.y,r.width,r.height]})"""
    first=p.evaluate(positions)
    p.locator('.ao-rail [data-nav=top]').click()
    expect(p.locator('[data-page=top]')).to_be_visible()
    p.wait_for_timeout(350)
    after=p.evaluate(positions)
    p.evaluate("""()=>['hot','tags','forum','search','shelf'].forEach(s=>document.querySelector('.ao-rail [data-nav='+s+']').click())""")
    p.wait_for_timeout(800)
    print('motion',p.evaluate('window.motion'),'errors',failures,'positions',first,after)
    expect(p.locator('.pagebody')).to_have_attribute('data-page','shelf')
    assert not failures,failures
    assert first==after, 'Navigation moved during route change'
    assert len(p.evaluate('motion'))>0
    # Chromium may drop the animation while a suspended tab is still rendering.
    p.evaluate("""()=>{const start=document.startViewTransition.bind(document);
     document.startViewTransition=fn=>start(async()=>{fn();await new Promise(resolve=>setTimeout(resolve,5300))})}""")
    p.locator('.ao-rail [data-nav=history]').click()
    expect(p.locator('[data-page=history]')).to_be_visible()
    p.wait_for_timeout(5600)
    assert not failures,failures
    p.emulate_media(reduced_motion='reduce')
    n=p.evaluate('motion.length')
    p.locator('.ao-rail [data-nav=top]').click()
    expect(p.locator('[data-page=top]')).to_be_visible()
    assert p.evaluate('motion.length')==n
    print('PASS consistent positions, rapid navigation, transitions and reduced motion')
    b.close()
