"""Render the vector brand at native Windows icon sizes in Chromium, then pack as ICO."""
from pathlib import Path
from struct import pack
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parent.parent
svg=(root/'public/icon.svg').read_text(encoding='utf-8')
word=(root/'public/wordmark.svg').read_text(encoding='utf-8')
sizes=[16,20,24,32,40,48,64,96,128,256]
entries=pack('<HHH',0,1,len(sizes))
data=b''
with sync_playwright() as p:
    browser=p.chromium.launch(channel='chrome',headless=True)
    page=browser.new_page()
    page.set_content('<style>body{margin:0}svg{width:100%;height:100%}</style>'+svg)
    for n in sizes:
        page.set_viewport_size({'width':n,'height':n})
        png=page.screenshot(omit_background=True)
        entries+=pack('<BBBBHHII',n%256,n%256,0,0,1,32,len(png),6+len(sizes)*16+len(data))
        data+=png
    (root/'tools/GaVNLa.ico').write_bytes(entries+data)
    page.set_viewport_size({'width':720,'height':236})
    page.set_content('<style>body{margin:0;background:#f9f9f7;display:flex;align-items:center;justify-content:center;gap:32px}svg:first-child{width:136px;height:auto}svg+svg{width:402px;height:auto}</style>'+svg+word)
    page.screenshot(path=root/'output/brand.png')
    browser.close()
