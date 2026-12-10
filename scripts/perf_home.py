# -*- coding: utf-8 -*-
from playwright.sync_api import sync_playwright
import sys
port = sys.argv[1] if len(sys.argv) > 1 else "8390"
with sync_playwright() as p:
    b = p.chromium.launch(channel='msedge', headless=True)
    pg = b.new_page(viewport={'width':1440,'height':900})
    pg.goto('http://127.0.0.1:%s/?desktop=1' % port, wait_until='networkidle')
    data = pg.evaluate('''() => performance.getEntriesByType('resource').map(r => ({name:r.name.split('/').pop(), type:r.initiatorType, bytes:r.transferSize||r.encodedBodySize||0}))''')
    data.sort(key=lambda x:-x['bytes'])
    total=sum(x['bytes'] for x in data)
    print('total_kb', round(total/1024,1), 'count', len(data))
    for x in data[:15]: print(round(x['bytes']/1024,1), x['type'], x['name'])
    b.close()
