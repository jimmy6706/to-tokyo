"""Run with python3 tests/smoke.py [chromium|webkit]. Playwright is only a test dependency."""
from pathlib import Path
import json, os, subprocess, sys, re
from playwright.sync_api import sync_playwright, expect

engine = sys.argv[1] if len(sys.argv)>1 else 'chromium'
fixture = subprocess.Popen(['node', str(Path(__file__).with_name('fixture.mjs'))], stdin=subprocess.PIPE, stdout=subprocess.PIPE, text=True)
urls = json.loads(fixture.stdout.readline())
errors = []
shots = os.environ.get('TRIP_SHOTS')

def snap(p,name):
    if shots:
        p.wait_for_timeout(300)
        p.screenshot(path=str(Path(shots)/(name+'.png')))

def intercept(route):
    url = route.request.url
    if url.startswith('http://127.0.0.1:'):
        return route.continue_()
    if url.startswith('https://api.open-meteo.com/'):
        date = re.search('start_date=([0-9-]+)',url)[1]
        return route.fulfill(json={'timezone':'Asia/Tokyo','daily':{'time':[date],'weather_code':[2],
            'temperature_2m_min':[2],'temperature_2m_max':[16],'sunrise':[date+'T06:44'],'sunset':[date+'T16:29'],
            'precipitation_probability_max':[33]},'hourly':{'time':[date+f'T{i:02}:00' for i in range(24)],
            'temperature_2m':[10]*24,'apparent_temperature':[8]*24,'precipitation_probability':[23]*24}})
    if 'frankfurter' in url:
        return route.fulfill(json={'rate':8.1,'date':'2026-12-14'})
    return route.fulfill(status=204)

def new(url,sw=False,*,mobile=True):
    page = browser.new_page(service_workers='allow' if sw else 'block',locale='ko-KR',timezone_id='America/Los_Angeles',
        viewport={'width':390,'height':844},has_touch=True,is_mobile=mobile)
    page.set_default_timeout(6500)
    page.on('pageerror',lambda error: errors.append(str(error)+' '+str(error.stack)))
    page.route('**/*',intercept)
    page.clock.set_fixed_time('2026-12-14T04:00:00Z')
    page.goto(url,wait_until='domcontentloaded')
    return page

def view(page,key):
    page.locator('#dock [data-view='+key+']').tap()

def journey():
    p=new(urls['site']+'/#itinerary-16')
    q=p.locator
    for day,count in zip(range(16,21),[7,13,15,12,5]):
        q(f'.date[data-day="{day}"]').tap()
        expect(q('.guide-context')).to_have_count(q('.visit').count())
        expect(q('.move .guide-leg')).to_have_count(q('.move').count())
        q('.day-guide-row .guide-launch').tap()
        expect(q('#journey-dialog')).to_be_visible()
        expect(q('.guide-step')).to_have_count(count)
        expect(q('.guide-step[open]')).to_have_count(0)
        assert p.evaluate("""() => [...document.querySelectorAll('#journey-content a')].every(a =>
            a.protocol==='https:' && !decodeURIComponent(a.href).includes('undefined'))""")
        assert p.evaluate("""() => [...document.querySelectorAll('.guide-step')].every(row =>
            document.getElementById('visit-'+row.dataset.visitId))""")
        if day in (17,20): snap(p,'guide'+str(day))
        q('#journey-dialog form button').tap()
        if day in (18,20):
            expect(q('.visit').first).to_contain_text('07:45' if day==18 else '07:05')
            expect(q('.visit').first).to_contain_text('권장')
        if day==18:
            assert p.evaluate("currentDay.visits.slice(5,9).map(v=>v.id)") == ['marronnier','muji','uniqlo','ginzaTsutaya']
            expect(q('.guide-walk').filter(has_text='450m')).to_have_attribute('href',re.compile('travelmode=walking'))
            q('#toggle-map').tap()
            q('.day-map-bar .guide-launch').tap()
            photo=q('.guide-step').filter(has_text='도쿄타워 주변 선택 핀')
            photo.locator('summary').tap()
            photo.locator('.guide-return').tap()
            expect(q('#visit-tower .photo-toggle')).to_have_attribute('aria-expanded','true')
            expect(q('#visit-tower .photo-tag').first).to_have_text('도보 약 400m · 6분')
            expect(q('.camera-pin')).to_have_count(7)
            q('#toggle-map').tap()
    q('.date[data-day="17"]').tap()
    q('#visit-redbrick > summary').tap()
    q('#visit-redbrick .guide-context').tap()
    expect(q('.guide-step[open]')).to_contain_text('17:15')
    snap(p,'guide-context')
    q('.guide-step[open] .guide-return').tap()
    expect(q('#visit-tokyoStation')).to_have_attribute('open','')
    q('.move-summary').nth(2).tap()
    for label,arrival in [('비 올 때','15:54'),('바로 복귀','19:21'),('야경 후','18:15')]:
        q('.move[open] .guide-switch button').filter(has_text=label).tap()
        expect(q('.move[open] .guide-time')).to_contain_text(arrival)
        expect(q('.move[open] [aria-pressed=true]')).to_have_text(label)
    q('.move[open] .guide-leg').evaluate("el=>el.closest('details').scrollIntoView({block:'center'})")
    snap(p,'guide-inline')
    for width in [320,390,768,1200]:
        p.set_viewport_size({'width':width,'height':760})
        assert p.evaluate("document.documentElement.scrollWidth<=innerWidth")
        q('.day-guide-row .guide-launch').tap()
        q('.guide-step').evaluate_all("rows=>rows.forEach(row=>row.open=true)")
        assert q('#journey-dialog').evaluate('el=>el.scrollWidth<=el.clientWidth')
        q('#journey-dialog form button').tap()
    print('PASS 52 guide entries, visit links, walking links, alternate routes, 320–1200px',flush=True)
    p.close()

def photos():
    p=new(urls['site']+'/#itinerary-17')
    q=p.locator
    for day,cards in [(17,{'bankoku':1}),(18,{'nakamise':1,'muji':1,'tower':7,'keyaki':1,'roppongi':1})]:
        q(f'.date[data-day="{day}"]').tap()
        expect(q('.photo-panel:not([hidden])')).to_have_count(0)
        for name,count in cards.items():
            card=q('#visit-'+name)
            card.locator('.photo-toggle').tap()
            rows=card.locator('.photo-row')
            expect(rows).to_have_count(count)
            expect(rows.locator('.photo-example')).to_have_count(count)
            assert rows.evaluate_all("""rows=>rows.every(row=>{
              const link=row.querySelector('.photo-example');
              const point=new URL(row.querySelector('.link--map').href).searchParams.get('query');
              const walk=new URL(row.querySelector('.link--directions').href).searchParams;
              return link.href.startsWith('https://') && link.target==='_blank' && link.rel.includes('noreferrer')
                && walk.get('travelmode')==='walking' && walk.get('destination')===point
                && point.split(',').every(s=>Number.isFinite(Number(s)));
            })""")
            if name=='tower':
                for label in ['가미야초역','동네 골목','아카바네바시역','미타']:
                    row=rows.filter(has_text=label)
                    row.locator('.photo-expand').tap()
                    expect(row.locator('.photo-info')).to_be_visible()
                    row.locator('.photo-expand').tap()
                    expect(row.locator('.photo-info')).to_be_hidden()
            if name in ['tower','roppongi']:
                for width in [320,390]:
                    p.set_viewport_size({'width':width,'height':844})
                    card.evaluate("el=>el.scrollIntoView({block:'start',behavior:'instant'})")
                    assert p.evaluate("document.documentElement.scrollWidth<=innerWidth")
                    snap(p,'photo-'+name+str(width))
            if name in ['bankoku','roppongi']:
                card.locator('.photo-locate').tap()
                expect(q('.camera-pin.selected')).to_have_count(1)
                expect(q('#map-caption .photo-example')).to_have_attribute('href',rows.locator('.photo-example').get_attribute('href'))
                q('#toggle-map').tap()
            card.locator('.photo-toggle').tap()
            expect(card.locator('.photo-panel')).to_be_hidden()
    print('PASS 12 photo examples, map destinations, disclosures and 320/390px',flush=True)
    p.close()

def mobile_bars():
    p=new(urls['site']+'/#itinerary-17')
    q=p.locator
    dock=q('.dock')
    def read_at(top,split=False):
        area=q('#schedule-scroll' if split else 'main')
        area.dispatch_event('wheel',{'deltaY':top})
        area.evaluate("""(el,y)=>(el.matches('main')?window:el).scrollTo({top:y,behavior:'instant'})""",top)
        p.wait_for_timeout(350)
    def compact():
        expect(q('.masthead')).not_to_be_visible()
        expect(q('.date[aria-current]')).to_be_in_viewport()
        assert dock.bounding_box()['width'] < 300
        assert q('#dock button').evaluate_all("""els=>els.length===5 && els.every(el=>
            el.offsetWidth>=44 && el.offsetHeight>=44 && el.scrollWidth<=el.clientWidth+1)""")
        expect(p.get_by_role('button',name='쇼핑',exact=True)).to_be_in_viewport()
    snap(p,'bars-expanded')
    read_at(460)
    compact()
    snap(p,'bars-compact')
    read_at(451)
    compact()
    read_at(398)
    expect(q('.masthead')).to_be_visible()
    assert dock.bounding_box()['width']>330
    p.set_viewport_size({'width':320,'height':568})
    read_at(740)
    compact()
    view(p,'info')
    expect(q('.masthead')).to_be_visible()
    expect(q('#dock [aria-current]')).to_have_text('여행 정보')
    view(p,'schedule')
    q('#toggle-map').tap()
    for day in (16,18,19,20,17):
        q(f'.date[data-day="{day}"]').tap()
        assert p.evaluate("""Array.from(document.querySelectorAll('.map-target'))
            .flatMap(n=>n.title.split(', ')).length === document.querySelectorAll('.visit').length"""),day
    p.set_viewport_size({'width':402,'height':720})
    p.wait_for_timeout(350)
    canvas=q('#day-map-canvas')
    before=canvas.bounding_box()
    read_at(330,True)
    compact()
    after=canvas.bounding_box()
    assert abs(after['height']-before['height'])<2 and before['y']-after['y']>40,(before,after)
    assert abs(q('#schedule-scroll').evaluate('el=>el.getBoundingClientRect().bottom-innerHeight'))<2
    snap(p,'bars-map-compact')
    q('#map-sheet-handle').tap()
    expect(dock).not_to_be_visible()
    q('#map-sheet-handle').tap()
    expect(q('.masthead')).to_be_visible()
    assert abs(q('#schedule-scroll').evaluate('el=>el.scrollTop')-330)<2
    read_at(500,True)
    compact()
    read_at(10000,True)
    assert q('#day-pager').evaluate('el=>el.getBoundingClientRect().bottom')<=dock.bounding_box()['y']
    read_at(0,True)
    expect(q('.masthead')).to_be_visible()
    read_at(10000,True)
    compact()
    q('.date[data-day="18"]').tap()
    expect(q('.masthead')).to_be_visible()
    assert q('#schedule-scroll').evaluate('el=>el.scrollTop')==0
    p.close()
    print('PASS mobile bars, small scrolls, touch targets, split map and last stop',flush=True)

def tablet_bars():
    p=new(urls['site']+'/#itinerary-17')
    q=p.locator
    def read_at(y):
        q('#schedule' if q('#schedule-view').is_visible() else 'main').dispatch_event('wheel',{'deltaY':y-p.evaluate('scrollY')})
        p.evaluate("top=>window.scrollTo({top,behavior:'instant'})",y)
        p.wait_for_timeout(350)
    def check_bars(compact):
        assert q('.masthead').is_visible()!=compact
        assert (q('.dock').bounding_box()['width']<300)==compact
        assert p.evaluate("""()=>{
          const dock=document.querySelector('.dock').getBoundingClientRect();
          return document.documentElement.scrollWidth<=innerWidth+1 && dock.bottom<=innerHeight &&
            [...document.querySelectorAll('#dock button')].every(b=>{
              const r=b.getBoundingClientRect();
              return r.width>=44 && r.height>=44 && r.left>=dock.left && r.right<=dock.right;
            })
        }""")
    for w,h in [(1024,660),(1180,820),(1366,1024)]:
        p.set_viewport_size({'width':w,'height':h})
        p.wait_for_timeout(300)
        check_bars(False)
        assert p.evaluate("""()=>{
          const list=document.querySelector('#schedule-scroll');
          return getComputedStyle(document.documentElement).overflowY!=='hidden'
            && list.scrollHeight<=list.clientHeight+1 && document.scrollingElement.scrollHeight>innerHeight;
        }"""),(w,h)
        if w==1180: snap(p,'tablet-expanded')
        initial=q('#day-map-canvas').bounding_box()
        read_at(480)
        check_bars(True)
        assert p.evaluate('scrollY')>380 and q('#schedule-scroll').evaluate('el=>el.scrollTop')==0
        expect(q('.date[aria-current]')).to_be_in_viewport()
        expect(q('#scroll-top-btn')).to_be_visible()
        expect(q('.leaflet-control-attribution')).to_be_in_viewport()
        after=q('#day-map-canvas').bounding_box()
        assert abs(after['height']-initial['height'])<2 and 40<initial['y']-after['y']<60
        if w==1180: snap(p,'tablet-compact')
        read_at(310)
        check_bars(False)
        read_at(0)
    p.set_viewport_size({'width':1024,'height':660})
    q('#weather-toggle').tap()
    rail=q('.schedule-left-rail')
    rail.evaluate('el=>el.scrollTop=el.scrollHeight')
    expect(q('.leaflet-control-attribution')).to_be_in_viewport()
    q('#weather-toggle').tap()
    read_at(10000)
    assert q('#day-pager').evaluate('el=>el.getBoundingClientRect().bottom')<=q('.dock').bounding_box()['y']
    q('.date[data-day="18"]').tap()
    p.wait_for_timeout(350)
    check_bars(False)
    assert p.evaluate('scrollY')==0
    # A long shopping list exercises document scrolling outside the itinerary.
    p.evaluate("""localStorage.setItem('tokyo-dec26-shopping-v1',JSON.stringify({
      products:Array.from({length:18},(_,i)=>({id:String(i),title:'QA '+i,store:'GU',person:'pilgyu'})),stores:[]
    }))""")
    for key in ('shopping','prep','info'):
        view(p,key)
        read_at(240)
        check_bars(True)
        expect(q('#dock [aria-current]')).to_have_attribute('data-view',key)
        read_at(0)
        check_bars(False)
    p.close()
    # Playwright exposes wheel input in WebKit's desktop mode. Keep touch enabled.
    p=new(urls['site']+'/#itinerary-17',mobile=False)
    p.set_viewport_size({'width':1194,'height':734})
    expect(p.locator('#day-map-canvas')).to_be_visible()
    p.mouse.move(900,550)
    p.mouse.wheel(0,516)
    expect(p.locator('.masthead')).to_be_hidden()
    assert p.evaluate('scrollY')>300
    p.mouse.wheel(0,-260)
    expect(p.locator('.masthead')).to_be_visible()
    p.close()
    print('PASS tablet document scroll, sticky map, bars, dates, weather, tabs and wheel',flush=True)

def fullscreen():
    p=new(urls['site']+'/#itinerary-17')
    q=p.locator
    p.set_viewport_size({'width':402,'height':720})
    q('#toggle-map').tap()
    handle=q('#map-sheet-handle')
    timeline=q('#schedule-scroll')
    expect(handle).to_have_attribute('aria-expanded','false')
    snap(p,'map-split')
    before=q('#day-map-canvas').bounding_box()['height']
    timeline.evaluate('el=>el.scrollTop=442')
    position=timeline.evaluate('el=>el.scrollTop')
    assert position>0
    handle.tap()
    expect(handle).to_have_attribute('aria-expanded','true')
    expect(q('.map-return')).to_be_visible()
    expect(timeline).not_to_be_visible()
    expect(q('#dock')).not_to_be_visible()
    expect(q('.leaflet-control-attribution')).to_be_visible()
    assert q('#day-map-canvas').bounding_box()['height']>before*2
    snap(p,'map-full')
    handle.tap()
    expect(timeline).to_be_visible()
    expect(q('#dock')).to_be_visible()
    assert abs(timeline.evaluate('el=>el.scrollTop')-position)<2
    assert abs(q('#day-map-canvas').bounding_box()['height']-before)<2
    handle.tap()
    q('.map-target[title^="3 기린"]').tap()
    expect(q('#map-caption')).to_contain_text('기린맥주공장')
    expect(handle).to_have_attribute('aria-expanded','true')
    q('.leaflet-control-zoom-in').tap()
    p.wait_for_timeout(500)
    def tile_zoom():
        return q('.leaflet-tile').last.evaluate("tile=>new URL(tile.src).pathname.split('/')[1]")
    zoom=tile_zoom()
    handle.tap()
    expect(q('#visit-kirin')).to_have_attribute('open','')
    expect(q('#visit-kirin > summary')).to_be_in_viewport()
    assert tile_zoom()==zoom
    handle.tap()
    expect(q('.route-pin.selected')).to_have_text('3')
    assert tile_zoom()==zoom
    q('#map-fit-btn').tap()
    for w,h in [(320,568),(768,1024),(1024,768),(844,390),(390,844)]:
        p.set_viewport_size({'width':w,'height':h})
        p.wait_for_timeout(200)
        assert p.evaluate("""()=>{
          const b=document.querySelector('#map-sheet-handle').getBoundingClientRect();
          const c=document.querySelector('#day-map-canvas').getBoundingClientRect();
          return b.height>=40 && Math.abs(b.bottom-innerHeight)<2 && c.height>innerHeight*.55
            && document.documentElement.scrollWidth<=innerWidth+1;
        }"""),(w,h,handle.bounding_box(),q('#day-map-canvas').bounding_box())
    q('.day-map-bar .guide-launch').tap()
    p.keyboard.press('Escape')
    expect(q('#journey-dialog')).not_to_be_visible()
    expect(handle).to_have_attribute('aria-expanded','true')
    p.keyboard.press('Escape')
    expect(timeline).to_be_visible()
    handle.tap()
    q('.day-map-bar .guide-launch').tap()
    q('.guide-step').first.locator('summary').tap()
    q('.guide-step').first.locator('.guide-return').tap()
    expect(handle).to_have_attribute('aria-expanded','false')
    expect(q('#visit-ueno')).to_have_attribute('open','')
    print('PASS fullscreen, scroll restoration, rotation, Escape, guide return',flush=True)
    p.close()

def saturday():
    p=new(urls['site']+'/#itinerary-19')
    q=p.locator
    p.clock.set_fixed_time('2026-12-19T01:15:00Z')
    p.reload(wait_until='domcontentloaded')
    expect(q('#day-cue')).to_contain_text('10:30')
    expect(q('#visit-moheji .visit-clock')).to_have_text('11:30')
    shops=['uniqloShibuya','guShibuya','loft','mujiShibuya','parco']
    evening=['miyashita','catStreet','danton','omote','harajuku','shinjuku',
             'tochoPlaza','donki','maruetsu','airbnb','tabataSouth-2']
    def route_order(expected):
        assert p.evaluate("currentDay.visits.map(v=>v.id)") == ['tocho']+expected+evening
        assert p.evaluate("""currentDay.visits.every((v,i)=>v.number === i+1 && places[v.place] &&
            placeCoords[v.place] && v.links.every(([,href])=>!href.includes('undefined')))""")
        expect(q('.guide-context')).to_have_count(q('.visit').count())
        expect(q('.move .guide-leg')).to_have_count(q('.move').count())
        expect(q('#visit-donki')).to_contain_text('신주쿠 동남구점')
        expect(q('#visit-airbnb')).to_contain_text('숙소에서 저녁')
        assert p.evaluate("currentDay.visits.filter(v=>v.activity==='lunch').length===1")
    normal=['moheji','crossing','loccitane']+shops
    later=['mohejiQueue']+shops+['moheji','crossing','loccitane']
    route_order(normal)
    snap(p,'saturday-lunch')
    p.clock.set_fixed_time('2026-12-19T02:35:00Z')
    q('.lunch-order button').last.tap()
    route_order(later)
    expect(q('#day-cue')).to_contain_text('11:45')
    expect(q('#visit-moheji .visit-clock')).to_have_text('14:00')
    expect(q('#visit-mohejiQueue .visit-clock')).to_have_text('11:30')
    q('#visit-moheji > summary').tap()
    q('#visit-moheji .guide-context').tap()
    expect(q('.guide-step[open]')).to_contain_text('파르코 → 모헤지')
    expect(q('.guide-step')).to_have_count(13)
    q('#journey-dialog form button').tap()
    p.reload(wait_until='domcontentloaded')
    route_order(later)
    expect(q('.lunch-order button').last).to_have_attribute('aria-pressed','true')
    p.set_viewport_size({'width':320,'height':640})
    assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
    snap(p,'saturday-shopping')
    q('#toggle-map').tap()
    for button,order in [(0,normal),(1,later)]:
        q('.lunch-order button').nth(button).tap()
        route_order(order)
        assert p.evaluate("""Array.from(document.querySelectorAll('.map-target')).flatMap(
          n=>n.title.split(', ')).length===currentDay.visits.length""")
    q('#toggle-map').tap()
    q('#open-meals').tap()
    expect(q('.meal-row').filter(has_text='모헤지')).to_contain_text('14:00')
    q('.meal-row').filter(has_text='숙소에서 저녁').tap()
    expect(q('#visit-airbnb')).to_have_attribute('open','')
    view(p,'shopping')
    expect(q('#shopping-title')).to_be_in_viewport()
    expect(q('.store-preset-btn').filter(has_text='단톤 도쿄')).to_be_visible()
    expect(q('.store-preset-btn').filter(has_text='마루에츠')).to_be_visible()
    view(p,'schedule')
    q('.date[data-day="20"]').tap()
    expect(q('#visit-nippori')).to_contain_text('17호')
    expect(q('#visit-nrtSouth')).to_contain_text('08:44')
    expect(q('#visit-nrtSouth')).to_contain_text('위탁 전')
    print('PASS both lunch orders, route pins, meal links, JST cue, airport transfer',flush=True)
    p.close()

def local():
    p=new(urls['site']+'/#itinerary-18')
    q=p.locator
    expect(q('.visit')).to_have_count(17)
    expect(q('#weather-toggle')).to_contain_text('33%')
    q('#weather-toggle').tap()
    expect(q('.hourly')).to_contain_text('체감 8°')
    snap(p,'weather-test')
    q('#weather-toggle').tap()
    m=q('.move-summary').first
    before=m.bounding_box()
    m.tap()
    p.wait_for_timeout(260)
    after=m.bounding_box()
    assert before==after,(before,after)
    links=q('.move[open] .link--directions')
    expect(links).to_have_count(2)
    for i,start in enumerate(['airbnb','tabataSouth']):
        expect(links.nth(i)).to_be_visible()
        assert links.nth(i).evaluate("""(a,key)=>{
            const params=new URL(a.href).searchParams;
            return params.get('origin')===places[key] && params.get('destination')===places.asakusa;
        }""",start)
    m.tap()
    q('#toggle-map').tap()
    expect(q('.route-pin')).not_to_have_count(0)
    expect(q('.camera-pin')).to_have_count(0)
    q('.route-pin').filter(has_text='5–11').first.tap()
    expect(q('.map-choices button')).to_have_count(7)
    q('.map-choices button').filter(has_text='무인양품').tap()
    expect(q('#visit-muji')).to_have_attribute('open','')
    q('#visit-muji .photo-toggle').tap()
    expect(q('.camera-pin')).to_have_count(1)
    q('#visit-muji .photo-toggle').tap()
    expect(q('.camera-pin')).to_have_count(0)
    q('#visit-tower .photo-toggle').tap()
    expect(q('.camera-pin')).to_have_count(7)
    expect(q('#visit-tower .photo-row')).to_have_count(7)
    assert p.evaluate("""()=>{
      const bar=document.querySelector('.day-map-bar').getBoundingClientRect();
      const pins=Array.from(document.querySelectorAll('.route-pin,.camera-pin'),n=>n.getBoundingClientRect());
      return pins.every((r,i)=>[bar,...pins.slice(i+1)].every(t=>r.left>=t.right || r.right<=t.left || r.bottom<=t.top || r.top>=t.bottom));
    }""")
    snap(p,'tower-map')
    p.locator('.map-target[title*="아카바네바시 남쪽"]').tap()
    expect(q('#map-caption .camera-title')).to_contain_text('미타')
    expect(q('#map-caption .photo-example')).to_have_attribute('href',re.compile('japaholic'))
    expect(q('#visit-tower .photo-row').filter(has_text='미타').locator('.photo-info')).to_be_visible()
    snap(p,'tower-mita')
    expect(q('#map-caption a.link--directions')).to_have_attribute('href',re.compile('travelmode=walking'))
    q('#map-sheet-handle').tap()
    expect(q('.camera-pin.selected')).to_have_count(1)
    expect(q('#map-caption .camera-title')).to_contain_text('미타')
    q('#map-sheet-handle').tap()
    expect(q('.camera-pin.selected')).to_have_count(1)
    q('#map-fit-btn').tap()
    expect(q('.camera-pin')).to_have_count(0)
    q('.leaflet-control-zoom-in').tap()
    p.wait_for_timeout(400)
    q('.leaflet-control-zoom-out').tap()
    p.wait_for_timeout(400)
    q('#map-sheet-handle').tap()
    for date,count in zip(range(16,21),[4,13,17,20,4]):
        q('.date[data-day="'+str(date)+'"]').tap()
        expect(q('.visit')).to_have_count(count)
        expect(q('.photo-toggle')).to_have_count({17:1,18:5}.get(date,0))
        expect(q('.camera-pin')).to_have_count(0)
        assert p.evaluate("currentDay.visits.every(v=>placeCoords[v.place]?.length===2 && places[v.place])")
        assert not p.evaluate("""[...document.links].some(a=>a.href.includes('undefined'))""")
        assert p.evaluate("""Array.from(document.querySelectorAll('.map-target')).flatMap(n=>n.title.split(', ')).length""")==count
        p.wait_for_timeout(250)
        snap(p,'pins'+str(date))
        assert p.evaluate('''()=>{
          const pins=Array.from(document.querySelectorAll('.route-pin'),n=>n.getBoundingClientRect());
          return pins.every((r,i)=>pins.slice(i+1).every(t=>r.left>=t.right || r.right<=t.left || r.bottom<=t.top || r.top>=t.bottom));
        }'''),(date,q('.route-pin').evaluate_all("els=>els.map(e=>[e.innerText,e.getBoundingClientRect().toJSON()])"))
    q('#map-sheet-handle').tap()
    expect(q('#schedule-scroll')).to_be_visible()
    q('#toggle-map').tap()
    q('#open-meals').tap()
    q('.meal-row').filter(has_text='모헤지').tap()
    expect(q('#visit-moheji')).to_have_attribute('open','')
    view(p,'prep')
    expect(q('#prep-title')).to_have_text('내 노트')
    q('#add-local-task').tap()
    q('#local-task-editor input').fill('여권')
    q('#local-task-editor [type=submit]').tap()
    q('.task-name').filter(has_text='여권').tap()
    expect(q('#local-done-count')).to_have_text('1')
    q('#add-local-memo').tap()
    q('#local-memo-editor textarea').fill('테스트'*120)
    q('#local-memo-editor [type=submit]').tap()
    q('#local-memo-list .row-menu summary').tap()
    q('#local-memo-list .row-options button').first.tap()
    q('#local-memo-editor textarea').fill('수정한 메모')
    q('#local-memo-editor [type=submit]').tap()
    q('#local-memo-list .row-menu summary').tap()
    q('#local-memo-list .row-options button').last.tap()
    q('.trip-feedback button').tap()
    p.reload()
    view(p,'prep')
    expect(q('#local-memo-list')).to_contain_text('수정한 메모')
    expect(q('#local-done-count')).to_have_text('1')
    view(p,'shopping')
    q('.shop-fast input').fill('商品 1')
    q('.shop-fast button').tap()
    q('.shop-item input').check()
    q('#shop-status-filter').select_option('todo')
    expect(q('.shop-item')).to_have_count(0)
    q('#shop-status-filter').select_option('all')
    p.once('dialog',lambda d:d.accept())
    q('.shop-item summary').tap()
    q('.shop-item .row-options button').last.tap()
    q('.trip-feedback button').tap()
    expect(q('.shop-item input')).to_be_checked()
    for w,h in [(320,568),(375,667),(390,844),(430,932),(768,1024),(844,390),(1024,768),(1366,900)]:
        p.set_viewport_size({'width':w,'height':h})
        for key in ('shopping','prep','info','schedule'):
            view(p,key)
            assert p.evaluate('document.documentElement.scrollWidth <= innerWidth+1'), (w,key)
            if key=='schedule' and w>=800:
                assert q('#schedule-scroll').bounding_box()['height']>120
        if w==320: snap(p,'narrow')
    print('PASS timetable, photos, map, weather, meal, notes, shopping, 8 sizes',flush=True)
    p.close()

def shared():
    sessions=[]
    for i,member in enumerate(['pilgyu','inhye','yuseon']):
        p=new(urls['room'])
        p.locator('.profile-choice').nth(i).tap()
        p.wait_for_function("window.tripSync?.member() === '"+member+"'")
        expect(p.locator('#trip-participant')).not_to_be_visible()
        view(p,'shopping')
        expect(p.locator('.shop-fast select').last).to_have_value(member)
        sessions.append(p)
    a,b,c=sessions
    for i,p in enumerate(sessions):
        p.locator('.shop-fast input').fill('상품'+str(i))
    for p in sessions: p.locator('.shop-fast button').tap()
    for p in sessions: expect(p.locator('.shop-item')).to_have_count(3,timeout=8500)
    for p in [a,b]:
        row=p.locator('.shop-item').filter(has_text='상품0')
        row.locator('summary').tap()
        row.locator('.row-options button').nth(1).tap()
    a.locator('#shop-dialog [name=title]').fill('새 이름')
    a.locator('#shop-dialog [type=submit]').tap()
    expect(a.locator('#shop-dialog')).not_to_be_visible()
    b.locator('#shop-dialog [name=title]').fill('동시 수정')
    b.locator('#shop-dialog [type=submit]').tap()
    expect(b.locator('#shop-notice')).to_contain_text('먼저 수정')
    expect(b.locator('#shop-dialog [name=title]')).to_have_value('동시 수정')
    b.locator('#shop-dialog .dialog-head button').tap()
    expect(c.locator('#store-list')).to_contain_text('새 이름',timeout=8000)
    for p in sessions: view(p,'prep')
    expect(a.locator('#shared-prep')).to_contain_text('토요일 숙소 저녁 장보기')
    expect(a.locator('#shared-prep')).to_contain_text('스카이라이너 17호')
    a.get_by_role('button',name='공동 준비물 추가').tap()
    a.locator('[data-kind=shared] input[name=title]').fill('공용 충전기')
    a.locator('[data-kind=shared] [type=submit]').tap()
    expect(c.locator('[data-kind=shared] .pack-title')).to_have_text('공용 충전기',timeout=8500)
    c.locator('[data-kind=shared] .pack-title').tap()
    expect(a.locator('[data-kind=shared] .pack-row')).to_have_count(0,timeout=8500)
    a.locator('#shared-prep .trip-filter').last.tap()
    expect(a.locator('.pack-title')).to_contain_text('공용 충전기')
    b.get_by_role('button',name='＋ 메모 쓰기').tap()
    b.locator('#shared-prep textarea').fill('합류 예정')
    b.locator('#shared-prep [type=submit]').tap()
    expect(c.locator('#shared-prep .note-list')).to_contain_text('합류 예정',timeout=8500)
    b.reload()
    view(b,'prep')
    expect(b.locator('#shared-prep .note-list')).to_contain_text('합류 예정')
    snap(b,'shared')
    b.locator('#shared-prep .note-list summary').tap()
    b.locator('#shared-prep .row-options button').last.tap()
    b.get_by_role('button',name='실행 취소').first.tap()
    expect(b.locator('#shared-prep .note-list')).to_contain_text('합류 예정')
    view(c,'schedule')
    c.locator('.date[data-day="18"]').tap()
    c.locator('#visit-asakusa-2 summary').first.tap()
    c.locator('#visit-asakusa-2 .trip-heading button').tap()
    c.locator('#visit-asakusa-2 textarea').fill('시장만')
    c.locator('#visit-asakusa-2 [type=submit]').tap()
    view(b,'schedule')
    b.locator('.date[data-day="18"]').tap()
    expect(b.locator('#visit-asakusa-2 .note-list')).to_contain_text('시장만',timeout=8500)
    expect(b.locator('#visit-asakusa .note-list')).not_to_contain_text('시장만')
    print('PASS 3 profiles, simultaneous additions, stale edit conflict, check, memo, reload, undo',flush=True)
    for p in sessions: p.close()
    for role in ['viewer','member']:
        p=new(urls[role])
        p.wait_for_function("document.body.dataset.tripServer === '"+role+"'")
        if role=='viewer':
            expect(p.locator('#visit-tower')).to_have_attribute('open','')
            expect(p.locator('#dock')).not_to_be_visible()
            assert p.evaluate("!people.some(p=>p.birth) && places.airbnb === places.tabataSouth")
        else:
            p.wait_for_function("window.tripSync?.member()==='pilgyu'")
            view(p,'shopping')
            expect(p.locator('.shop-item')).to_have_count(3)
            view(p,'info')
            p.locator('#fx-tax').tap()
            p.locator('#fx-jpy').fill('11000')
            expect(p.locator('#tf-refund strong')).to_have_text('¥1,000')
        p.close()
    print('PASS member and read-only invitations',flush=True)

def icons(page,title):
    expect(page.locator('meta[name="apple-mobile-web-app-title"]')).to_have_attribute('content',title)
    for rel,size in [('apple-touch-icon',180),('icon',16),('icon',32)]:
        link=page.locator(f'link[rel="{rel}"][sizes="{size}x{size}"]')
        assert link.evaluate("""async link=>{
            const img=new Image();
            img.src=link.href;
            await img.decode();
            return [img.naturalWidth,img.naturalHeight];
        }""")==[size,size]

def resilience():
    p = new(urls['site'],sw=True)
    q=p.locator
    p.wait_for_function("navigator.serviceWorker.controller !== null")
    view(p,'info')
    expect(q('#offline-info')).to_contain_text('오프라인')
    q('#open-vouchers').tap()
    expect(q('#offline-status')).to_contain_text('다시 열 수 있어요')
    icons(p,'여행 바우처')
    expect(q('#skyliner-out')).to_contain_text('스카이라이너 17호')
    expect(q('#skyliner-out')).to_contain_text('08:05')
    q('#kirin summary').tap()
    q('#kirin article button').tap()
    q('#kirin [name=code]').fill('QA-ONLY')
    q('#kirin [type=submit]').tap()
    expect(q('#kirin .value')).to_have_text('QA-ONLY')
    p.wait_for_function("navigator.serviceWorker.controller?.scriptURL.endsWith('/vouchers/sw.js')")
    fixture.stdin.write('down\n')
    fixture.stdin.flush()
    assert fixture.stdout.readline().strip()=='down'
    if engine == 'chromium': p.context.set_offline(True)
    p.reload(wait_until='domcontentloaded')
    expect(q('#kirin .value')).to_have_text('QA-ONLY')
    p.goto(urls['site']+'/#itinerary-20',wait_until='domcontentloaded')
    expect(q('#visit-rs248')).to_contain_text('RS248')
    icons(p,'도쿄 여행')
    q('.date[data-day="18"]').tap()
    q('#visit-tower .photo-toggle').tap()
    expect(q('#visit-tower .photo-row')).to_have_count(7)
    expect(q('#visit-tower .photo-info').first).to_contain_text('자판기')
    q('.date[data-day="20"]').tap()
    q('.day-guide-row .guide-launch').tap()
    expect(q('#journey-content')).to_contain_text('스카이라이너 17호')
    q('#journey-dialog form button').tap()
    view(p,'info')
    expect(q('#booking-list')).to_contain_text('RS248')
    q('#fx-tax').tap()
    q('#fx-jpy').fill('5500')
    expect(q('#tf-cost strong')).to_have_text('¥5,000')
    fixture.stdin.write('up\n')
    fixture.stdin.flush()
    assert fixture.stdout.readline().strip()=='up'
    print('PASS offline schedule, bookings, tax-free calculator, voucher in IndexedDB',flush=True)
    p.close()

    p=new(urls['room'])
    q=p.locator
    q('.profile-choice').nth(1).tap()
    p.wait_for_function("window.tripSync?.member()==='inhye'")
    view(p,'shopping')
    request_ids=[]
    def drop_response(route):
        if route.request.method=='POST':
            request_ids.append(route.request.post_data_json['requestId'])
            if len(request_ids)==1:
                assert route.fetch().ok
                return route.abort()
        return route.continue_()
    p.route('**/api/action',drop_response)
    q('.shop-fast input').fill('retry test')
    q('.shop-fast button').tap()
    expect(q('.trip-feedback[data-trip-status]')).to_contain_text('확인하지 못했어요')
    q('.trip-feedback .action').tap()
    expect(q('.shop-fast input')).to_have_value('')
    expect(q('.product-show').filter(has_text='retry test')).to_have_count(1)
    assert len(request_ids)==2 and request_ids[0]==request_ids[1]
    p.reload()
    view(p,'shopping')
    expect(q('.product-show').filter(has_text='retry test')).to_have_count(1)
    print('PASS server committed, lost response, replay same ID, only one item',flush=True)
    p.close()

    p=new(urls['site']+'/#itinerary-17')
    q=p.locator
    q('#weather-toggle').tap()
    expect(q('.weather-meta')).to_contain_text('요코하마')
    expect(q('.hourly')).to_contain_text('17:00')
    q('#weather-toggle').tap()
    expect(q('#day-cue')).to_contain_text('비가 오면')
    expect(q('#visit-redbrick .visit-preview')).to_contain_text('야경')
    q('#visit-redbrick > summary').tap()
    expect(q('#visit-redbrick .trip-tip')).to_contain_text('16:00')
    for path, label in [('zzangzy92/224497806566','마켓 후기 (블로그)'), ('xlxwl/224497261893','요코하마 야경 후기 (블로그)')]:
        link = q(f'#visit-redbrick a[href="https://blog.naver.com/{path}"]')
        expect(link).to_be_visible()
        expect(link.locator('.link-label')).to_have_text(label)
        expect(link).to_have_attribute('target','_blank')
    q('#visit-redbrick').evaluate("el=>el.scrollIntoView({block:'start',behavior:'instant'})")
    snap(p,'yokohama-evening')
    expect(q('#visit-tokyoStation .visit-clock')).to_have_text('날씨에 따라')
    expect(q('#visit-marunouchi .badge.choice')).to_have_text('선택')
    q('#visit-marunouchi > summary').tap()
    expect(q('#visit-marunouchi a[href="https://blog.naver.com/miracle1116_/224488725282"]')).to_be_visible()
    expect(q('#visit-shinMaru .visit-title')).to_contain_text('7층 테라스')
    q('#visit-tokyoStation > summary').tap()
    expect(q('#visit-tokyoStation .trip-tip')).to_contain_text('21:00')
    q('#visit-tokyoStation').evaluate("el=>el.scrollIntoView({block:'start',behavior:'instant'})")
    snap(p,'tokyo-return')
    q('#toggle-map').tap()
    expect(q('#map-caption button')).to_contain_text('신마루빌딩')
    q('#toggle-map').tap()
    p.clock.set_fixed_time('2026-12-17T06:00:00Z')
    p.reload(wait_until='domcontentloaded')
    expect(q('#day-cue')).to_contain_text('21:00까지')
    expect(q('#day-cue')).to_contain_text('우에노에서 짐')
    q('#day-cue .guide-options').tap()
    expect(q('.guide-step[open]')).to_contain_text('17:15')
    q('#journey-dialog form button').tap()
    q('#weather-toggle').tap()
    p.route('**/v1/forecast*',lambda r:r.fulfill(status=503,body='error'))
    q('.date[data-day="20"]').tap()
    expect(q('.weather-meta')).to_contain_text('나리타')
    expect(q('#day-weather')).to_contain_text('갱신 실패')
    expect(q('.hourly')).to_have_count(0)
    p.clock.set_fixed_time('2026-11-29T00:00:00Z')
    q('.date[data-day="19"]').tap()
    expect(q('#weather-toggle')).to_contain_text('예보 범위 밖')
    p.clock.set_fixed_time('2026-12-19T22:08:00Z')
    q('.date[data-day="20"]').tap()
    expect(q('#day-cue')).to_contain_text('권장 출발 · 07:05–07:10')
    p.clock.set_fixed_time('2026-12-19T22:55:00Z')
    p.goto(urls['site']+'/index.html')
    expect(q('#schedule-title')).to_contain_text('12/20')
    expect(q('#day-cue')).to_contain_text('08:05')
    p.clock.set_fixed_time('2026-12-21T04:00:00Z')
    q('.date[data-day="18"]').tap()
    expect(q('#weather-toggle')).to_contain_text('지난 일정')
    p.close()
    print('PASS forecast failure, regions, forecast bounds and JST from US time zone',flush=True)

try:
    with sync_playwright() as pw:
        browser=getattr(pw,engine).launch()
        if not os.environ.get('TRIP_RESILIENCE_ONLY'):
            mobile_bars()
            tablet_bars()
            fullscreen()
            photos()
            journey()
            saturday()
            local()
            shared()
        resilience()
        assert not errors,errors
        print('PASS',engine,'no page errors')
finally:
    fixture.terminate()
    fixture.wait()
    if errors: print(errors[:4])
