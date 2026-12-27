from playwright.sync_api import sync_playwright,expect
from os import environ
from pathlib import Path
import json
out=Path('output/playwright')
out.mkdir(exist_ok=True,parents=True)
url='http://127.0.0.1:'+environ.get('AOSORA_PORT','24680')+'/'
with sync_playwright() as pw:
    b=pw.chromium.launch(channel='chrome',headless=True)
    p=b.new_page(viewport={'width':1460,'height':640})
    p.set_default_timeout(8000)
    expect.set_options(timeout=9000)
    errors=[]; requests=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    def mock(rt):
        if rt.request.post_data_json['kind']!='vn':
            rt.fallback()
            return
        rows=[]
        for i in range(16):
            rows.append(dict(id='v'+str(80000+i), title='Test novel '+str(i),description='Some words. '*86,developers=[{'name':'Developer'}],platforms=['win','swi'],languages=['en'],released='2003-01-01',rating=79,votecount=920,length=3,image={'url':'/covers/v2002.jpg','thumbnail':'/covers/v2002.jpg','sexual':1.6 if i==1 else 0}))
        for v in rows:
            v['description']='Umineko (うみねこ) is set in Japan. '+v['description']
        rt.fulfill(json={'results':rows,'count':16,'more':False})
    def translate(rt):
        requests.append(rt.request.post_data_json)
        rt.fulfill(json={'text':'已自动翻译'})
    p.route('**/api/query',mock)
    p.route('**/api/translate',translate)
    find=p.locator
    p.goto(url+'#top')
    side=find('.quickinfo')
    expect(side.locator('.recap')).to_be_visible()
    print('right panel geometry',side.evaluate('(s)=>[s.scrollHeight,s.clientHeight,getComputedStyle(s).overflowY]'))
    find('.rankrow').nth(1).hover()
    expect(side.locator('.showcover')).to_be_visible()
    print('cover prompt',side.locator('.showcover').bounding_box())
    side.hover()
    p.mouse.wheel(0,780)
    p.wait_for_timeout(360)
    assert side.evaluate('(s)=>s.scrollTop>40'),'Right side swallows the wheel'
    side.evaluate('s=>s.scrollTop=0')
    assert side.locator('.showcover').bounding_box()['height']<55
    side.locator('.showcover').click()
    side.get_by_role('button',name='查看原图').click()
    expect(find('.imageviewer img')).to_be_visible()
    p.keyboard.press('Escape')
    assert not requests
    find('.ao-bar [role=switch]').click()
    expect(side.locator('.translation p').first).to_have_text('已自动翻译')
    assert len(requests)==1
    assert requests[0]['source']=='en', 'An English description with a Japanese work title should translate from English'
    side.get_by_text('切回原文').click()
    expect(side.locator('.translation p').first).to_contain_text('Some words.')
    p.reload()
    expect(find('.ao-bar [role=switch]')).to_have_attribute('aria-checked','true')
    expect(side.locator('.translation p').first).to_have_text('已自动翻译')
    assert len(requests)==1
    find('.ao-bar [role=switch]').click()
    find('.ao-rail [data-nav=forum]').click()
    expect(find('.railglass')).to_be_visible()
    p.wait_for_timeout(650)
    assert find('.ao-rail [data-nav=forum]').evaluate('e=>getComputedStyle(e).viewTransitionName')=='none'
    assert abs(find('.railglass').bounding_box()['y']-find('.ao-rail [data-nav=forum]').bounding_box()['y'])<1
    assert find('.railglass').inner_text()==''
    p.unroute('**/api/query',mock)
    p.set_viewport_size({'width':1440,'height':920})
    print('PASS wheel, picture, automatic translation, persistence, cache, independent glass')
    p.set_default_timeout(42000)
    expect.set_options(timeout=42000)
    def shot(name):
        p.wait_for_timeout(680);p.screenshot(path=out/('read-'+name+'.png'))
    p.get_by_label('搜索帖子').fill('t26264')
    find('[data-read-id=t26264]').first.click()
    expect(find('.threadpost').first).to_be_visible()
    assert len(b.contexts[0].pages)==1
    assert find('.threadpost').count()>=5
    shot('thread')
    p.go_back()
    expect(find('.forumtools')).to_be_visible()
    p.goto(url+'#v2002')
    find('[data-tab=discussion]').click()
    expect(find('.reviewcard').first).to_be_visible()
    shot('reviews')
    find('.reviewcard [data-read-id=w4250]').first.click()
    expect(find('.fullreviewtext')).to_be_visible()
    expect(find('.threadpost').first).to_be_visible()
    assert len(find('.fullreviewtext .translation p').first.inner_text())>900
    shot('review')
    find('[data-reader-back]').click()
    find('[data-mode=board]').click()
    expect(find('.topicrow').first).to_be_visible()
    shot('board')
    find('.topicrow [data-read-id]').first.click()
    expect(find('.threadpost').first).to_be_visible()
    assert len(b.contexts[0].pages)==1
    for width in (390,320):
        p.set_viewport_size({'width':width,'height':850})
        assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
        shot('phone'+str(width))
    assert not errors,errors
    print('PASS local threads, review text, replies, board and mobile')
    b.close()
