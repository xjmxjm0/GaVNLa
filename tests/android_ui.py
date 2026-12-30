"""Exercise the actual APK frontend at phone widths, without requiring a server or account."""
from pathlib import Path
from playwright.sync_api import sync_playwright, expect

site = Path("output/android/assets/site")
assert (site/"app.js").is_file(), "Build the mobile frontend with node android/web.mjs"
origin = "https://appassets.androidplatform.net/"
errors = []

def asset(route):
    name = route.request.url.removeprefix(origin).split("#")[0].split("?")[0]
    path = site/name
    if path.is_file() and site.resolve() in path.resolve().parents:
        route.fulfill(path=path)
    else:
        route.abort()

with sync_playwright() as pw:
    browser = pw.chromium.launch(channel="chrome", headless=True)
    for width, height in [(320,640),(360,710),(393,830),(720,850)]:
        page = browser.new_page(viewport={"width":width,"height":height},is_mobile=True,has_touch=True,locale="zh-CN")
        page.set_default_timeout(4500)
        page.on("pageerror", lambda err: errors.append(str(err)))
        page.route(origin+"**", asset)
        # The shell must be usable with only the covers shipped in the APK.
        page.goto(origin+"index.html")
        loc = page.locator
        expect(loc(".phone-tabs button")).to_have_count(5)
        expect(loc(".ph-fan img")).to_have_count(3)
        def fit():
            page.wait_for_timeout(360)
            assert page.evaluate("document.documentElement.scrollWidth<=innerWidth"), width
            box = loc(".phone-tabs").bounding_box()
            assert abs(box["y"]+box["height"]-height)<1, box
        fit()
        front=loc(".ph-fan [data-pos=front]")
        first=front.get_attribute("data-cover")
        loc(".ph-pages button").last.tap()
        expect(front).not_to_have_attribute("data-cover",first)
        loc(".phmode").tap()
        expect(loc(".ph-cinema")).to_be_visible()
        page.wait_for_function("!document.documentElement.classList.contains('mode-change')")
        fit()
        loc(".phone-tabs [data-nav=top]").tap()
        expect(loc(".ph-nav button").first).to_have_attribute("aria-pressed","true")
        loc(".ph-filters button").nth(1).tap()
        expect(loc(".ph-filters button").nth(1)).to_have_attribute("aria-pressed","true")
        loc(".ph-all").tap()
        expect(loc(".inkfilters.opened [data-apply]")).to_be_in_viewport()
        assert page.evaluate("window.mobileReturn()")
        expect(loc(".inkfilters.opened")).to_have_count(0)
        loc(".phone-tabs [data-nav=me]").tap()
        loc(".phone-tools button").first.tap()
        expect(loc(".panel")).to_be_visible()
        loc(".panel").get_by_text("减少动态效果", exact=True).tap()
        expect(loc("html")).to_have_attribute("data-quiet","on")
        assert page.evaluate("window.mobileReturn()")
        loc(".phone-tabs [data-nav=home]").tap()
        loc(".phmode").tap()
        expect(loc(".ph-day")).to_be_visible()
        assert page.evaluate("getComputedStyle(document.querySelector('.ph-fan button')).transitionDuration==='0s'")
        fit()
        print("PASS", width, height)
        page.close()
    browser.close()
assert not errors, errors
