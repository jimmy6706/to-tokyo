"""Exercise the shared ledger with isolated mobile browsers and a real in-memory server."""
import json, os, subprocess, sys
from pathlib import Path
from playwright.sync_api import sync_playwright, expect

engine = sys.argv[1] if len(sys.argv)>1 else 'chromium'
shots = os.environ.get('TRIP_SHOTS')
fixture = subprocess.Popen(['node',str(Path(__file__).with_name('fixture.mjs'))],
                           stdin=subprocess.PIPE,stdout=subprocess.PIPE,text=True)
urls = json.loads(fixture.stdout.readline())
errors = []

def intercept(route):
    if route.request.url.startswith('http://127.0.0.1:'):
        return route.continue_()
    if 'frankfurter' in route.request.url:
        return route.fulfill(json={'rate':9.1234,'date':'2026-12-16'})
    return route.fulfill(status=204)

def snap(page,name):
    page.wait_for_timeout(220)
    if shots:
        page.screenshot(path=str(Path(shots)/(name+'.png')))

def view(page,key='expenses'):
    page.locator('#dock [data-view='+key+']').tap()

def session(index,sw=False):
    p=browser.new_page(service_workers='allow' if sw else 'block',locale='ko-KR',timezone_id='America/Los_Angeles',
        viewport={'width':390,'height':844},has_touch=True,is_mobile=True)
    p.route('**/*',intercept)
    p.set_default_timeout(7000)
    p.on('pageerror',lambda e: errors.append(str(e)+' '+str(e.stack)))
    p.clock.set_fixed_time('2026-12-16T10:15:00Z')
    p.goto(urls['room'])
    p.locator('.profile-choice').nth(index).tap()
    view(p)
    expect(p.locator('#expenses-add')).to_be_visible()
    expect(p.locator('#expenses-status')).to_contain_text('공유 중')
    return p

def count(page,n):
    expect(page.locator('.exp-summary')).to_contain_text('경비 · '+str(n)+'건',timeout=10000)

def open_new(p,amount,title=None):
    p.locator('#expenses-add').tap()
    p.locator('.exp-number input').fill(str(amount))
    if title:
        p.locator('[aria-label=항목명]').fill(title)

def save(p):
    p.locator('#expenses-dialog .exp-save').tap()
    expect(p.locator('#expenses-dialog')).to_be_hidden()

def check_layout(p):
    assert p.evaluate("""() => document.documentElement.scrollWidth <= innerWidth+1 &&
      [...document.querySelectorAll('#expenses-dialog[open],.exp-fields,#expenses-view,.exp-row,.exp-number input,.exp-transfer')]
        .every(el=>!el.clientWidth || el.scrollWidth<=el.clientWidth+1)"""),p.evaluate("""()=>[...document.querySelectorAll(
      '#expenses-dialog[open],.exp-fields,#expenses-view,.exp-row,.exp-number input,.exp-transfer')].map(x=>[x.className,x.scrollWidth,x.clientWidth])""")

def run():
    sessions=[session(i) for i in range(3)]
    a,c,b=sessions
    q=a.locator
    snap(a,'00-첫화면')
    open_new(a,12000,'저녁 식사')
    expect(q('.exp-number input')).to_have_value('12,000')
    expect(q('[aria-label="결제 일시"]')).to_have_value('2026-12-16T19:15')
    expect(q('[aria-label="결제한 사람"] [aria-pressed=true]')).to_have_text('필규')
    expect(q('[aria-label="분담 대상"] [aria-pressed=true]')).to_have_count(3)
    snap(a,'01-경비추가')
    a.set_viewport_size({'width':390,'height':368})
    expect(q('.exp-save')).to_be_in_viewport()
    expect(q('.exp-number input')).to_be_in_viewport()
    snap(a,'키보드공간')
    a.set_viewport_size({'width':390,'height':844})
    open_new(b,3000,'택시')
    b.locator('summary').filter(has_text='분담 대상').tap()
    b.locator('[aria-label="분담 대상"] [data-member=inhye]').tap()
    open_new(c,1350)
    c.locator('.exp-quick button').filter(has_text='카페').tap()
    for p in sessions: p.locator('.exp-save').tap()
    for p in sessions: count(p,3)
    expect(q('.exp-incomplete')).to_be_visible()
    expect(q('.exp-row').filter(has_text='택시')).to_contain_text('유선 결제 · 2명')
    snap(a,'환산대기')
    q('.exp-rate').tap()
    expect(q('.exp-ref button')).to_contain_text('912.34원')
    q('.exp-fx input').fill('900')
    snap(a,'04-환율')
    save(a)
    expect(q('.exp-total')).to_have_text('₩147,150')
    expect(c.locator('.exp-total')).to_have_text('₩147,150',timeout=9000)
    print('PASS three shared profiles, JST, equal split, two-person taxi, rate and totals',flush=True)
    view(a,'info')
    q('#bookings').evaluate('el=>el.open=true')
    expect(q('.exp-book')).to_have_count(2)
    q('.exp-book').last.tap()
    expect(q('[aria-label=항목명]')).to_have_value('에어비앤비')
    expect(q('[aria-label="결제한 사람"] [aria-pressed=true]')).to_have_count(0)
    expect(q('.exp-number input')).to_have_value('')
    q('[data-currency=KRW]').tap()
    q('.exp-number input').fill('540000')
    q('[aria-label="결제한 사람"] [data-member=yuseon]').tap()
    q('[aria-label="결제 일시"]').fill('2026-11-24T18:00')
    save(a)
    count(a,4)
    expect(q('.exp-date').last).to_have_text('여행 전')
    expect(q('.exp-total')).to_have_text('₩687,150')
    expect(q('.exp-book').last).to_have_text('등록한 공동경비 보기')
    expect(q('#expenses-notice')).to_be_hidden()
    snap(a,'02-경비내역')
    q('.exp-tabs button').last.tap()
    expect(q('.exp-transfer')).to_have_count(2)
    snap(a,'03-정산결과')
    q('.exp-copy').tap()
    a.wait_for_function("document.querySelector('#expenses-dialog').open || document.querySelector('#expenses-notice').textContent.includes('복사')")
    if q('#expenses-dialog').is_visible():
        assert '남은 송금' in q('#expenses-dialog textarea').input_value()
        q('.exp-close').tap()
    else: expect(q('#expenses-notice')).to_contain_text('복사')
    q('.exp-transfer').first.tap()
    q('.exp-number input').fill('50000')
    save(a)
    expect(q('.exp-results')).to_contain_text('이미 보냄 50,000원')
    expect(q('.exp-total')).to_have_text('₩687,150')
    q('.exp-tabs button').first.tap()
    open_new(a,1001,'편의점 간식')
    q('[data-currency=JPY]').tap()
    q('.exp-options summary').first.tap()
    q('.exp-options .exp-text').tap()
    for who,value in zip(['필규','유선','인혜'],[300,301,399]):
        q('[aria-label="'+who+' 분담액"]').fill(str(value))
    q('.exp-save').tap()
    expect(q('.exp-error')).to_contain_text('합계')
    q('[aria-label="인혜 분담액"]').fill('400')
    q('.exp-options summary').last.tap()
    q('[aria-label="실제 원화 청구액"]').fill('8800')
    snap(a,'05-직접분담')
    save(a)
    count(a,5)
    expect(q('.exp-total')).to_have_text('₩695,950')
    q('.exp-rate').tap()
    q('.exp-fx input').fill('910.25')
    save(a)
    # Each converted item rounds to whole won before aggregation.
    expect(q('.exp-total')).to_have_text('₩697,626')  # 109230 + 27308 + 12288 + 540000 + 8800
    expect(q('.exp-row').filter(has_text='편의점')).to_contain_text('청구 8,800원')
    print('PASS linked prepayment, partial transfer, exact custom shares, actual card charge, changed rate',flush=True)
    open_new(a,12000,'저녁 식사')
    a.once('dialog',lambda d:d.dismiss())
    q('.exp-save').tap()
    expect(q('#expenses-dialog')).to_be_visible()
    q('.exp-close').tap()
    count(a,5)
    count(b,5)
    for page in [a,b]: page.locator('.exp-row').filter(has_text='택시').tap()
    q('[data-currency=KRW]').tap()
    q('.exp-number input').fill('25000')
    save(a)
    expect(q('.exp-row').filter(has_text='택시')).to_contain_text('₩25,000')
    b.locator('.exp-number input').fill('4000')
    b.locator('.exp-save').tap()
    expect(b.locator('.exp-error')).to_contain_text('먼저 수정')
    expect(b.locator('.exp-number input')).to_have_value('4,000')
    b.locator('.exp-close').tap()
    q('.exp-row').filter(has_text='택시').tap()
    q('.exp-remove').tap()
    count(a,4)
    q('#expenses-notice button').tap()
    count(a,5)
    a.context.set_offline(True)
    open_new(a,897,'오프라인 간식')
    save(a)
    expect(q('.exp-queue')).to_contain_text('오프라인 간식')
    a.context.set_offline(False)
    count(a,6)
    count(b,6)
    request_ids=[]
    def drop_response(route):
        if route.request.method=='POST':
            request_ids.append(route.request.post_data_json['requestId'])
            if len(request_ids)==1:
                assert route.fetch().ok
                return route.abort()
        return route.continue_()
    a.route('**/api/action',drop_response)
    open_new(a,120,'응답 유실')
    save(a)
    count(a,7)
    expect(q('.exp-queue')).to_have_count(0,timeout=8000)
    assert len(set(request_ids))==1
    a.reload()
    view(a)
    count(a,7)
    expect(q('.exp-row').filter(has_text='응답 유실')).to_have_count(1)
    a.unroute('**/api/action',drop_response)
    attempts=[]
    def fail_before_commit(route):
        if route.request.method=='POST':
            attempts.append(route.request.post_data_json['requestId'])
            if len(attempts)==1: return route.abort()
        return route.continue_()
    a.route('**/api/action',fail_before_commit)
    open_new(a,333,'재전송')
    save(a)
    count(a,8)
    assert len(attempts)==2 and attempts[0]==attempts[1]
    print('PASS duplicate, stale edit, delete, undo, offline sync, lost response and reload',flush=True)
    for size in [(320,568),(390,844),(430,932),(844,390),(1024,768)]:
        a.set_viewport_size(dict(zip(['width','height'],size)))
        open_new(a,9999999999,'긴 항목 이름과 큰 금액 '*5)
        check_layout(a)
        q('.exp-close').tap()
        q('.exp-tabs button').last.tap()
        check_layout(a)
        q('.exp-tabs button').first.tap()
    a.route('**/*frankfurter*/**',lambda route:route.fulfill(status=503,body=''))
    q('.exp-rate').tap()
    expect(q('.exp-ref')).to_contain_text('불러오지 못했어요')
    q('.exp-close').tap()
    print('PASS narrow phone to tablet, large inputs, failed rate lookup',flush=True)
    for page in sessions: page.close()

def offline_reload():
    page=session(0,True)
    page.wait_for_function("navigator.serviceWorker.controller!==null")
    count(page,8)
    page.context.set_offline(True)
    open_new(page,450,'연결 대기 간식')
    save(page)
    expect(page.locator('.exp-queue')).to_contain_text('연결 대기 간식')
    fixture.stdin.write('down\n')
    fixture.stdin.flush()
    assert fixture.stdout.readline().strip()=='down'
    if engine=='webkit':
        # Both origins are down in the fixture. WebKit blocks offline navigation
        # before dispatching a network event to the service worker.
        page.goto('about:blank')
        page.context.set_offline(False)
        page.goto(urls['site'],wait_until='domcontentloaded')
    else:
        page.reload(wait_until='domcontentloaded')
    view(page)
    expect(page.locator('.exp-queue')).to_contain_text('연결 대기 간식')
    expect(page.locator('#trip-connection')).to_be_visible()
    fixture.stdin.write('up\n')
    fixture.stdin.flush()
    assert fixture.stdout.readline().strip()=='up'
    if engine=='webkit':
        page.evaluate("window.dispatchEvent(new Event('online'))")
    page.context.set_offline(False)
    count(page,9)
    expect(page.locator('.exp-row').filter(has_text='연결 대기 간식')).to_have_count(1)
    expect(page.locator('.exp-queue')).to_have_count(0)
    page.close()
    print('PASS offline reload from public shell, persisted queue and reconnect',flush=True)

try:
    with sync_playwright() as pw:
        browser=getattr(pw,engine).launch()
        run()
        offline_reload()
        assert not errors,errors
        print('PASS',engine,'no page errors')
finally:
    fixture.terminate()
    fixture.wait()
    if errors: print(errors[:4])
