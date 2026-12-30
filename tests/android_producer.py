"""Open the actual Android bundle without the network, matching the WebView's CSP."""
from pathlib import Path
from playwright.sync_api import sync_playwright, expect

site = Path("output/android/assets/site")
out = Path("output/android/relations")
out.mkdir(exist_ok=True, parents=True)
origin = "https://appassets.androidplatform.net/"
errors = []

def asset(route):
    name = route.request.url.removeprefix(origin).split("#")[0].split("?")[0]
    path = site/name
    if name in ("index.html", "app.css", "app.js", "wordmark.svg", "icon.svg") or name.startswith("covers/"):
        route.fulfill(path=path,headers={"Content-Security-Policy":"default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; connect-src 'none'; form-action 'none'"})
    else:
        route.abort()

with sync_playwright() as pw:
    browser = pw.chromium.launch(channel="chrome",headless=True)
    page = browser.new_page(viewport={"width":393,"height":835},is_mobile=True,has_touch=True,locale="zh-CN")
    page.set_default_timeout(3600)
    page.on("pageerror",lambda err:errors.append(str(err)))
    page.route("**/*", asset)
    page.goto(origin+"index.html")
    loc = page.locator
    query=loc('.phone-query input')
    query.fill("p24/rg")
    query.press("Enter")
    expect(loc('[data-center="p24"]')).to_be_visible(timeout=2600)
    expect(loc('.rg-direct [data-focus="p993"]')).to_contain_text('母公司')
    expect(loc('.rg-direct [data-focus="p49"]')).to_contain_text('源自')
    loc('.rg-direct [data-focus="p993"]').tap()
    expect(page).to_have_url(origin+'index.html#p24/rg?focus=p993')
    page.reload()
    expect(loc('[data-center="p993"]')).to_be_visible()
    print("PASS offline index and deep links")
    def shot(name):
        page.wait_for_timeout(450)
        page.screenshot(path=out/(name+'.png'))
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1'), name
    def back():
        assert page.evaluate('window.mobileReturn()')
        page.wait_for_timeout(340)
    session=page.context.new_cdp_session(page)
    def touch(kind,*points):
        session.send('Input.dispatchTouchEvent',dict(type='touch'+kind,touchPoints=[
          dict(x=x,y=y,id=i,force=1) for i,(x,y) in enumerate(points)]))
        page.wait_for_timeout(35)
    def swipe(el):
        b=el.bounding_box()
        x,y=b['x']+.78*b['width'], b['y']+.4*b['height']
        touch('Start',(x,y))
        for step in range(1,7):
            touch('Move',(x-b['width']*.1*step,y))
        touch('End')
        page.wait_for_timeout(280)
    expect(loc('.rg-direct [data-focus]')).to_have_count(4,timeout=1200)
    expect(loc('.rg-page')).to_contain_text('1 / 20')
    expect(loc('[data-works=p993]')).to_be_in_viewport()
    shot('direct')
    swipe(loc('.rg-tree'))
    expect(loc('.rg-page')).to_contain_text('2 / 20')
    loc('[aria-label="上一组关联"]').tap()
    expect(loc('.rg-page')).to_contain_text('1 / 20')
    loc('[data-mode=find]').tap()
    q=loc('.rg-dir input')
    q.fill('p26')
    expect(loc('.rg-item[data-focus=p26]')).to_be_visible()
    shot('find')
    loc('.rg-item[data-focus=p26]').tap()
    expect(loc('.rg-path')).to_contain_text('子公司')
    expect(loc('[data-center=p26]')).to_be_visible()
    back()
    expect(loc('[data-center=p993]')).to_be_visible()
    loc('[aria-label="回到起点"]').tap()
    expect(loc('[data-center=p24]')).to_be_visible()
    shot('key')
    loc('[data-mode=network]').tap()
    c=loc('.rg-map canvas')
    expect(c).to_be_visible()
    shot('network')
    box=c.bounding_box()
    x,y=box['x']+box['width']/2,box['y']+box['height']/2
    touch('Start',(x-25,y),(x+25,y))
    for n in range(1,6):
        touch('Move',(x-25-9*n,y+3*n),(x+25+9*n,y+3*n))
    touch('End')
    page.wait_for_timeout(160)
    zoomed=loc('.rg-zoom').inner_text().strip()
    assert 250<int(zoomed.rstrip('%'))<310,zoomed
    assert page.evaluate('window.visualViewport.scale')==1
    expect(loc('.rg-peek')).to_have_count(0)
    swipe(c)
    expect(c).to_be_visible()
    expect(loc('.rg-peek')).to_have_count(0)
    shot('zoom')
    loc('[aria-label="重置视图"]').tap()
    expect(loc('.rg-zoom')).to_contain_text('100%')
    page.touchscreen.tap(x,y)
    expect(loc('.rg-peek')).to_be_visible()
    shot('peek')
    back()
    expect(loc('.rg-peek')).to_have_count(0)
    expect(c).to_be_visible()
    loc('.phback').tap()
    expect(loc('.rg-direct')).to_be_visible()
    loc('[data-mode=find]').tap()
    q.fill('株式会社ビジュアルアーツ')
    expect(loc('.rg-item[data-focus=p993]')).to_be_visible()
    back()
    expect(loc('.rg-direct')).to_be_visible()
    loc('.phmode').tap()
    expect(loc('.ao-shell.dark')).to_be_visible()
    page.wait_for_function("!document.documentElement.classList.contains('mode-change')")
    loc('.rg-direct [data-focus=p993]').tap()
    for w,h in [(320,640),(360,710),(393,730),(393,830),(720,850),(800,385)]:
        page.set_viewport_size(dict(width=w,height=h))
        shot('night-'+str(w))
        if h>=640:
            bottom=loc('[data-works=p993]').bounding_box()
            nav=loc('.phone-tabs').bounding_box()
            assert bottom['y']+bottom['height']<=nav['y'], (w,h,bottom,nav)
        assert loc('.rg-mode button').evaluate_all("els=>els.every(n=>n.offsetHeight>=40&&n.scrollWidth<=n.clientWidth+1)")
        assert loc('.rg-direct .rg-card').evaluate_all("els=>els.every(n=>n.getBoundingClientRect().right<innerWidth)")
    page.set_viewport_size(dict(width=393,height=830))
    loc('[data-works=p993]').tap()
    assert page.evaluate("JSON.parse(decodeURIComponent(location.hash.split('?')[1])).f.dev")=='p993'
    back()
    expect(loc('[data-center=p993]')).to_be_visible()
    loc('.phone-tabs [data-nav=home]').tap()
    loc('.ph-quick [data-nav=library]').tap()
    loc('[data-open-graph]').tap()
    find=loc('[aria-label="搜索离线厂商"]')
    find.fill('Key')
    shot('lookup')
    loc('[data-graph=p24]').first.tap()
    expect(loc('[data-center=p24]')).to_be_visible()
    back()
    expect(find).to_have_value('Key')
    page.goto(origin+'index.html#p1/rg')
    expect(loc('.rg-direct [data-focus]')).to_have_count(1)
    shot('long')
    page.goto(origin+'index.html#p5/rg')
    expect(loc('.rg-explorer')).to_contain_text('暂无')
    assert not errors, errors
    print('PASS offline directory, swipe, search, paths, pinch, drag, preview, back, work filter, dark, widths, empty')
    browser.close()
