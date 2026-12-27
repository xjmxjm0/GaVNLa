from playwright.sync_api import sync_playwright,expect
from pathlib import Path
out=Path('output/playwright')
out.mkdir(parents=True,exist_ok=True)
file=Path('青空-主页样例.html').resolve()
assert file.exists(), 'Build the local preview first'
with sync_playwright() as pw:
    browser=pw.chromium.launch(channel='chrome',headless=True)
    page=browser.new_page(viewport={'width':1440,'height':900},offline=True)
    page.set_default_timeout(3500)
    errors=[]
    page.on('pageerror', lambda exc: errors.append(str(exc)))
    page.on('request',lambda req: errors.append('External: '+req.url) if req.url.startswith('http') else None)
    page.goto(file.as_uri())
    for width,height in [(1440,900),(1100,770),(390,840),(320,675)]:
        page.set_viewport_size({'width':width,'height':height})
        for i in range(3):
            page.locator('[data-pick]').nth(i).click()
            page.wait_for_timeout(160)
            screen=page.locator('[data-variant]:visible')
            assert screen.count()==1
            assert screen.get_attribute('data-variant')==['晴空书架','检索图鉴','星夜剧场'][i]
            if i!=1:
                assert screen.locator('.scene').count() and screen.locator('.scene').first.evaluate('el=>el.naturalWidth>1000'), 'Full background image missing'
            assert page.evaluate('document.documentElement.scrollWidth <= innerWidth'), (width,i)
            assert screen.locator('img[src]').evaluate_all('els=>els.every(e=>e.naturalWidth>0)')
            page.screenshot(path=out / f'{i+1}-{width}.png')
            search=screen.locator('input[type=search]').first
            search.fill('命运石之门')
            search.press('Enter')
            expect(screen.get_by_text('命运石之门',exact=True).first).to_be_visible()
            screen.locator('[data-book=v2002]:visible').first.click()
            expect(screen.locator('[href="https://vndb.org/v2002"]:visible').first).to_have_attribute('target','_blank')
            save=screen.locator('.infoacts [data-save=v2002]:visible').last
            save.click()
            assert save.get_attribute('aria-pressed')=='true'
            save.click()
            page.keyboard.press('Escape')
            if screen.locator('[data-home]:visible').count():
                screen.locator('[data-home]:visible').first.click()
    page.set_viewport_size({'width':1440,'height':900})
    for i in range(3):
        page.locator('[data-pick]').nth(i).click()
        screen=page.locator('[data-variant]:visible')
        screen.locator('[data-look]:visible').first.click()
        screen.locator('input[type=file]').set_input_files('preview/assets/umi.png')
        expect(screen.locator('.scene[data-kind=custom]')).to_have_js_property('naturalWidth',2021)
        screen.locator('.settings [data-close]').click()
        screen.locator('[data-go=hot]:visible').first.click()
        expect(screen.locator('[data-book]:visible').first).to_have_attribute('data-book','v11')
        screen.locator('[data-go=top]:visible').first.click()
        expect(screen.locator('[data-book]:visible').first).to_have_attribute('data-book','v2002')
        screen.locator('[data-go=tags]:visible').first.click()
        screen.locator('[data-tag="科幻"]:visible').first.click()
        assert screen.locator('[data-book=v34]').count()
        assert not screen.locator('[data-book=v19073]').count()
        screen.locator('[data-home]:visible').first.click()
    page.locator('[data-pick]').first.click()
    page.locator('.day [data-save=v20424]').first.click()
    page.locator('[data-pick]').nth(2).click()
    expect(page.locator('.night [data-save=v20424]').last).to_have_attribute('aria-pressed','true')
    page.locator('.night [data-go=shelf]').first.click()
    expect(page.locator('.night .ao-book')).to_have_count(1)
    assert not errors,errors
    browser.close()
    print('PASS 3 designs x 4 widths, offline images, switching, search, VNDB link and bookmark')
