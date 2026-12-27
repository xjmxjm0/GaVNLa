from playwright.sync_api import sync_playwright,expect
from pathlib import Path
from os import environ
base='http://127.0.0.1:'+environ.get('AOSORA_PORT','24680')+'/'
out=Path('output/playwright')
out.mkdir(parents=True,exist_ok=True)
with sync_playwright() as pw:
    b=pw.chromium.launch(channel="chrome",headless=True)
    p=b.new_page(viewport={'width':390,'height':840})
    p.set_default_timeout(10000)
    expect.set_options(timeout=22000)
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.goto(base)
    assert p.locator('.ao-banner').bounding_box()['y']<180, 'Mobile navigation needs to leave room for content'
    p.goto(base+'#top')
    expect(p.locator('.rankrow').first).to_be_visible()
    assert p.locator('.rankrow .titlecell').first.bounding_box()['width']>110
    p.locator('.openfilters').click()
    p.locator('[data-filtertag=g7]').click()
    p.locator('.inkfilters').evaluate('el=>el.scrollTop=490')
    p.locator('[data-apply]').click()
    expect(p.locator('.conditions')).to_contain_text('恐怖')
    p.set_viewport_size({'width':1320,'height':850})
    p.locator('[data-clear]').click()
    assert p.locator('.inkfilters').evaluate('el=>el.scrollTop===0'), 'Desktop filters inherited the mobile drawer scroll'
    chip=p.locator('[data-filtertag=g7]')
    rect=chip.bounding_box()
    chip.click()
    assert abs(rect['y']-chip.bounding_box()['y'])<4, 'Filter moves between clicks'
    chip.click()
    assert 'drop' in chip.get_attribute('class')
    p.locator('[data-apply]').click()
    expect(p.locator('.conditions')).to_contain_text('排除 恐怖')
    p.goto(base+'#v17')
    tr=p.locator('.vnbody .trtools button').first
    expect(tr).to_contain_text('翻译为中文')
    tr.click()
    expect(tr).to_contain_text('切回原文',timeout=75000)
    translation=p.locator('.vnbody .translation p').first.inner_text()
    assert any('\u4e00'<=c<='\u9fff' for c in translation)
    p.wait_for_timeout(450)
    p.screenshot(path=out/'live-translation.png')
    p.reload()
    expect(tr).to_contain_text('切回原文')
    assert p.locator('.vnbody .translation p').first.inner_text()==translation
    for tab in ['tags','pics','team','related','quote','record']:
        p.locator(f'[data-tab={tab}]').click()
        expect(p.locator('.vnbody')).to_be_visible()
    p.locator('.record textarea').fill('读完了')
    p.get_by_text('保存到本地',exact=True).click()
    p.goto(base+'#date')
    expect(p.locator('.entityrow').first).to_be_visible()
    p.locator('.entityrow').first.click()
    expect(p.locator('.entitybody h1')).to_be_visible()
    p.goto(base+'#library')
    for kind,id in [('角色','c1'),('制作人员','s81'),('制作商','p1'),('标签','g96'),('角色特征','i1'),('台词','q1')]:
        p.goto(base+'#'+id)
        expect(p.locator('.entitybody h1')).to_be_visible()
        expect(p.locator('.trail')).to_contain_text(kind)
    p.goto(base+'#cloud')
    p.get_by_label('用户编号').fill('u2')
    p.get_by_text('查公开列表',exact=True).click()
    expect(p.locator('.cloudline').first).to_be_visible()
    assert not errors,errors
    print('PASS mobile filters, stable tags, real translation and offline cache, notes, release calendar, entity pages, public ulist')
    b.close()
