"""Run with python3 tests/fx.py [chromium|webkit]. No live rates or user data."""
from pathlib import Path
import json, os, subprocess, sys
from playwright.sync_api import expect, sync_playwright

engine = sys.argv[1] if len(sys.argv) > 1 else 'chromium'
shots = os.environ.get('TRIP_SHOTS')
errors = []
fixture = subprocess.Popen(['node',str(Path(__file__).with_name('fixture.mjs'))],
                           stdin=subprocess.PIPE, stdout=subprocess.PIPE, text=True)
urls = json.loads(fixture.stdout.readline())
quote = {'rate':9.125,'date':'2026-12-18'}

def route_request(route):
    url = route.request.url
    if url.startswith('http://127.0.0.1:'):
        return route.continue_()
    if 'frankfurter' in url:
        if quote is None:
            return route.fulfill(status=503,body='')
        return route.fulfill(json=quote)
    return route.fulfill(status=204)

def check_width(name):
    for width in [320,390,600,768,1200]:
        page.set_viewport_size({'width':width,'height':740})
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth'),(width,name)
        bad = q('#fx-card, #fx-card *').evaluate_all("""nodes=>nodes.filter(n =>
          n.clientWidth && n.tagName!=='INPUT' && n.scrollWidth > n.clientWidth+1
        ).map(n=>n.outerHTML.slice(0,100))""")
        assert not bad,(width,name,bad)
        if shots and width in (320,390):
            q('#fx-card').screenshot(path=str(Path(shots)/f'{engine}-{name}-{width}.png'))
    page.set_viewport_size({'width':320,'height':740})

def totals(payment,refund,cost,rate=9.125):
    expect(q('.tf-totals')).to_be_visible()
    for key,amount in zip(('payment','refund','cost'),(payment,refund,cost)):
        expect(q('#tf-'+key+' strong')).to_have_text(f'¥{amount:,}')
        won = f'약 ₩{int(amount*rate+0.5):,}' if rate else '환율 확인 불가'
        expect(q('#tf-'+key+' span')).to_have_text(won)

def basic():
    expect(q('#fx-normal')).to_have_attribute('aria-pressed','true')
    expect(q('#fx-status')).to_contain_text('2026-12-19 11:05')
    expect(q('#fx-status')).to_contain_text('2026-12-18 기준')
    expect(krw).to_have_value('9,125')
    krw.fill('91,250')
    expect(jpy).to_have_value('10,000')
    jpy.fill('11000')
    expect(krw).to_have_value('100,375')
    q('#fx-tax').tap()
    expect(q('#tf-options')).not_to_have_attribute('open','')
    totals(11000,1000,10000)
    expect(q('#tf-breakdown')).to_contain_text('수수료 미반영')
    expect(jpy).to_have_attribute('inputmode','numeric')
    for value in ('-5500','￥５，５０','5.5','12엔34','1e4'):
        jpy.fill(value)
        expect(jpy).to_have_value(value)
        expect(q('#tf-message')).to_contain_text('정수')
        expect(q('.tf-totals')).not_to_be_visible()
    jpy.fill('')
    expect(q('#tf-message')).to_contain_text('입력해 주세요')
    expect(jpy).to_have_attribute('aria-invalid','false')
    for pasted in ('¥5,500','５５００'):
        jpy.fill('')
        jpy.evaluate("""(field,text) => {
            const data = new DataTransfer();
            data.setData('text/plain',text);
            const event = new Event('paste',{bubbles:true,cancelable:true});
            Object.defineProperty(event,'clipboardData',{value:data});
            field.dispatchEvent(event);
        }""",pasted)
        expect(jpy).to_have_value('5500')
        totals(5500,500,5000)
        expect(q('#tf-rounding')).to_contain_text('영수증')
        expect(q('#tf-status')).to_contain_text('금액 기준 충족')
    for width,height in [(320,380),(390,420)]:
        page.set_viewport_size({'width':width,'height':height})
        jpy.focus()
        expect(jpy).to_be_focused()
        expect(q('#dock')).to_be_hidden()
        page.wait_for_function("""() => document.querySelector('#fx-jpy').getBoundingClientRect().top>=0 &&
            document.querySelector('#tf-cost').getBoundingClientRect().bottom<=innerHeight""")
        if shots: page.screenshot(path=str(Path(shots)/f'{engine}-keyboard-{width}.png'))
    page.set_viewport_size({'width':320,'height':740})
    page.evaluate("""() => {
        Object.defineProperty(visualViewport,'height',{value:366,configurable:true});
        visualViewport.dispatchEvent(new Event('resize'));
    }""")
    expect(q('#dock')).to_be_hidden()
    page.wait_for_function("""() => document.querySelector('#fx-jpy').getBoundingClientRect().top >=
        document.querySelector('.topbar').getBoundingClientRect().bottom &&
        document.querySelector('#tf-cost').getBoundingClientRect().bottom <= visualViewport.height""")
    page.evaluate("""() => {
        delete visualViewport.height;
        visualViewport.dispatchEvent(new Event('resize'));
    }""")
    expect(q('#dock')).to_be_visible()
    check_width('basic')
    jpy.fill('500')
    jpy.evaluate('e=>e.setSelectionRange(1,1)')
    page.keyboard.insert_text('4')
    assert jpy.evaluate("e=>e===document.activeElement && e.selectionStart===2 && e.value==='5400'")
    q('#fx-entry button[value="8"]').tap()
    totals(5400,400,5000)
    q('#fx-entry button[value=out]').tap()
    jpy.fill('4999')
    totals(5399,0,5399)
    expect(q('#tf-status')).to_have_text('세전 ¥1 더 필요')
    expect(q('#tf-more')).to_contain_text('세금 포함')
    q('#fx-entry button[value=in]').tap()
    q('#fx-entry button[value="10"]').tap()
    q('#fx-normal').tap()
    expect(jpy).to_have_value('4999')
    check_width('normal')
    q('.fx-chip[data-jpy="5500"]').tap()
    expect(krw).to_have_value('50,188')
    q('#fx-tax').tap()
    totals(5500,500,5000)
    print('PASS conversion, mode carry, input, caret, 8%/10% and thresholds',flush=True)

def basket():
    jpy.fill('3300')
    q('#tf-options > summary').tap()
    q('#tf-add').tap()
    item = q('.tf-item').nth(1)
    item.locator('input[type=text]').fill('2160')
    item.locator('button[value="8"]').tap()
    totals(5460,460,5000)
    q('#tf-add').tap()
    extra = q('.tf-item').nth(2)
    extra.locator('input[type=text]').fill('1100')
    extra.locator('input[type=checkbox]').uncheck()
    totals(6560,460,6100)
    q('#tf-fixed').fill('100')
    totals(6560,360,6200)
    check_width('basket')
    q('#tf-fee-kind').select_option('percent')
    q('#tf-percent').fill('1.5')
    totals(6560,385,6175)
    q('#tf-basis').select_option('tax')
    q('#tf-percent').fill('10')
    totals(6560,414,6146)
    q('#tf-percent').fill('101')
    expect(q('#tf-message')).to_contain_text('0~100%')
    q('#tf-percent').fill('')
    q('#tf-base').fill('4999')
    totals(6560,0,6560)
    q('#tf-tax').fill('462')
    totals(6561,0,6561)
    q('#tf-base').fill('5000')
    totals(6562,462,6100)
    q('#tf-options > summary').tap()
    totals(6562,462,6100)
    expect(q('#tf-summary')).to_contain_text('1개 제외')
    q('#tf-options > summary').tap()
    for _ in range(2):
        q('.tf-item .trip-text').last.tap()
    expect(q('#tf-base')).to_have_value('')
    jpy.fill('9999999999')
    q('#tf-guide summary').tap()
    check_width('wide')
    expect(q('#tf-guide a')).to_have_count(3)
    print('PASS mixed cart, exclusions, receipt, fees, details and 320–1200px',flush=True)

def failure():
    global quote
    quote = None
    page.clock.set_fixed_time('2026-12-19T04:05:00Z')
    page.reload()
    expect(q('#fx-status')).to_contain_text('갱신 실패 · 저장된 환율')
    expect(q('#fx-status')).to_contain_text('2026-12-19 11:05')
    q('#fx-tax').tap()
    jpy.fill('11000')
    totals(11000,1000,10000)
    for cached in [None, {'rate':-9,'date':'2026-12-19','at':12345}]:
        page.evaluate("v=>localStorage.setItem('tokyo-dec26-jpy-krw',JSON.stringify(v))",cached)
        page.reload()
        expect(q('#fx-status')).to_contain_text('갱신 실패 · 환율 확인 불가')
        q('#fx-tax').tap()
        jpy.fill('11000')
        totals(11000,1000,10000,None)
    check_width('no-rate')
    quote = {'rate':8.4,'date':'2026-12-19'}
    q('#refresh-fx').tap()
    expect(q('#fx-status')).to_contain_text('갱신 완료')
    totals(11000,1000,10000,8.4)
    print('PASS failed lookup with saved, missing, invalid rates and recovery',flush=True)

try:
    with sync_playwright() as pw:
        browser = getattr(pw,engine).launch()
        page = browser.new_page(service_workers='block',is_mobile=True,has_touch=True,locale='ko-KR',
            timezone_id='America/Los_Angeles',viewport={'width':320,'height':740})
        page.set_default_timeout(6000)
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.route('**/*',route_request)
        page.clock.set_fixed_time('2026-12-19T02:05:00Z')
        page.goto(urls['site']+'/#info')
        q = page.locator
        jpy, krw = q('#fx-jpy'), q('#fx-krw')
        basic()
        basket()
        failure()
        assert not errors,errors
        print('PASS',engine,'no page errors')
finally:
    fixture.terminate()
    fixture.wait()
    if errors: print(errors[:5])
