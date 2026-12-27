from playwright.sync_api import sync_playwright,expect
from os import environ
from pathlib import Path
base='http://127.0.0.1:'+environ.get('AOSORA_PORT','24680')+'/'
out=Path('output/playwright')
with sync_playwright() as pw:
    b=pw.chromium.launch(channel='chrome')
    page=b.new_page(viewport={'width':1440,'height':850})
    q=page.locator
    page.set_default_timeout(35000)
    expect.set_options(timeout=40000)
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.goto(base+'#top')
    expect(q('.rankrow').first).to_be_visible()
    page.wait_for_timeout(600)
    start=q('.railglass').bounding_box()['y']
    dest=q('.ao-rail [data-nav=forum]').bounding_box()['y']
    page.evaluate("""()=>{
     const frame=document.querySelector('.railglass'),fixed=document.querySelector('.ao-rail [data-nav=top] span');
     window.points=[];
     const measure=()=>{points.push([frame.getBoundingClientRect().top,fixed.getBoundingClientRect().top]);if(points.length<50)requestAnimationFrame(measure)};
     measure();document.querySelector('.ao-rail [data-nav=forum]').click()}""")
    page.wait_for_timeout(1200)
    points=page.evaluate('points')
    assert any(start+1<pt[0]<dest-1 for pt in points),points
    assert max(t[1] for t in points)-min(t[1] for t in points)<0.1
    expect(q('.forumtools')).to_be_visible()
    page.get_by_label('搜索帖子').fill('https://vndb.org/t11868.119')
    page.get_by_label('搜索帖子').press('Enter')
    expect(q('[data-floor="119"]')).to_have_attribute('data-current','true')
    expect(q('.threadmeta')).to_contain_text('5 / 5')
    page.get_by_label('页码').fill('2')
    page.get_by_text('跳转',exact=True).click()
    expect(q('.threadpost').first).to_have_attribute('data-floor','26')
    expect(q('.threadmeta')).to_contain_text('2 / 5')
    expect(q('.readbar .ao-ext').first).to_have_attribute('href','https://vndb.org/t11868/5#last')
    q('[data-reader-back]').click()
    expect(q('.forumtools')).to_be_visible()
    page.goto(base+'#v17')
    expect(q('.vnbody .trtools button').first).to_have_text('翻译为中文')
    page.get_by_role('switch',name='自动汉化').click()
    expect(q('.vnbody .trtools button').first).to_have_text('切回原文',timeout=85000)
    assert any('\u4e00'<=c<='\u9fff' for c in q('.vnbody .translation p').first.inner_text())
    page.wait_for_timeout(800)
    page.screenshot(path=out/'read-translated.png')
    page.get_by_role('switch',name='自动汉化').click()
    assert len(page.context.pages)==1
    assert not errors,errors
    print('PASS glass slides without moving words, direct floor, page 5 → 2, reply link, live automatic Chinese translation')
    b.close()
