from playwright.sync_api import sync_playwright,expect
from os import environ

base='http://127.0.0.1:'+environ.get('AOSORA_PORT','24680')+'/'
with sync_playwright() as pw:
    b=pw.chromium.launch(channel='chrome',headless=True)
    p=b.new_page(viewport={'width':1280,'height':720},timezone_id='Asia/Shanghai',reduced_motion='reduce')
    errors=[];samples=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.clock.install(time='2026-12-31T23:58:00+08:00')
    def serve(rt):
        q=rt.request.post_data_json
        if q['kind']=='stats':return rt.fulfill(json={})
        if q['body']['results']==1:return rt.fulfill(json={'results':[{'id':'v89999'}]})
        samples.append(q)
        rows=[]
        for i in range(24):
            vid='v'+str(81100+100*len(samples)+i)
            rows.append(dict(id=vid,title='星空的记忆 -Wish upon a shooting star- ～星辰与我们的约定～',
                 alttitle='星空のメモリア-Wish upon a shooting star-',developers=[{'name':'FAVORITE'}],rating=80,
                 image={'url':'/covers/v1474.jpg','thumbnail':'/covers/v1474.jpg','sexual':0,'violence':0}))
        rt.fulfill(json={'results':rows})
    p.route('**/api/query',serve)
    p.goto(base)
    loc=p.locator
    expect(loc('[data-connected=yes]')).to_have_count(1)
    def covers():
        return loc('.coverstage [data-cover]').evaluate_all('a=>a.map(x=>x.dataset.cover)')
    initial=covers()
    expect(loc('.daily')).to_have_attribute('data-date','2026-12-31')
    assert len(samples)==1
    p.reload()
    expect(loc('[data-connected=yes]')).to_have_count(1)
    assert covers()==initial and len(samples)==1
    p.clock.fast_forward(180000)
    expect(loc('.daily')).to_have_attribute('data-date','2027-01-01')
    expect(loc('[data-connected=yes]')).to_have_count(1)
    assert set(initial).isdisjoint(covers()) and len(samples)==2
    current=covers()
    p.set_viewport_size({'width':768,'height':820})
    p.get_by_label('切换沉浸模式').click()
    expect(loc('.night')).to_be_visible()
    assert loc('h1').bounding_box()['y']>loc('.ao-bar').bounding_box()['height']
    assert loc('.featureactions').bounding_box()['y']+loc('.featureactions').bounding_box()['height']<loc('.aoshelf').bounding_box()['y']
    p.route('**/covers/v1474.jpg',lambda r:r.abort())
    p.reload()
    expect(loc('.aoshelf .warn')).to_be_visible()
    assert set(current).isdisjoint(covers())
    p.unroute('**/covers/v1474.jpg')
    p.reload()
    expect(loc('[data-connected=yes]')).to_have_count(1)
    assert current==covers() and len(samples)==2
    assert not errors,errors
    print('PASS online midnight across new year, stable cache, long titles and recovery from unavailable images')
    b.close()
