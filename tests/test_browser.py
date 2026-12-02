"""End-to-end checks of the protocol labs and responsive reading paths."""
import functools
import http.server
import threading
from pathlib import Path

import pytest
from playwright.sync_api import sync_playwright, expect

ROOT = Path(__file__).resolve().parents[1]


class QuietHandler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


@pytest.fixture(scope='session')
def site_url():
    handler = functools.partial(QuietHandler, directory=str(ROOT / 'dist'))
    server = http.server.ThreadingHTTPServer(('127.0.0.1', 0), handler)
    thread = threading.Thread(target=server.serve_forever, daemon=True)
    thread.start()
    yield f'http://127.0.0.1:{server.server_port}'
    server.shutdown()


@pytest.fixture(scope='session')
def browser():
    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True, args=['--no-sandbox'])
        yield browser
        browser.close()


@pytest.fixture
def page(browser, site_url):
    context = browser.new_context(viewport={'width': 1440, 'height': 1000}, color_scheme='dark', reduced_motion='reduce')
    page = context.new_page()
    errors = []
    page.on('pageerror', lambda err: errors.append(str(err)))
    page.goto(site_url)
    page.wait_for_function("document.querySelectorAll('.quiz-answer').length === 4")
    yield page
    assert not errors, errors
    context.close()


def test_reading_and_assets(page):
    expect(page).to_have_title('IP Atlas | Phân tích kỹ thuật IPv4')
    expect(page.locator('#hero-checksum')).to_contain_text('0x')
    expect(page.locator('html')).to_have_attribute('data-theme','light')
    page.screenshot(path=str(ROOT / 'qa-reference-cover.png'))
    assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
    assert page.locator('main section[id]').count() == 10
    assert page.locator('.hero h1').bounding_box()['height'] < 200
    page.locator('#ban-chat').evaluate("e=>e.scrollIntoView({block:'start'})")
    page.screenshot(path=str(ROOT / 'qa-desktop-light.png'))
    page.locator('.theme-toggle').click()
    expect(page.locator('html')).to_have_attribute('data-theme','dark')
    page.screenshot(path=str(ROOT / 'qa-desktop-dark.png'))
    page.reload()
    expect(page.locator('html')).to_have_attribute('data-theme','dark')


def test_journey_ttl_and_delivery(page):
    page.locator('#journey-step').click()
    expect(page.locator('#live-ttl')).to_have_text('3')
    expect(page.locator('#live-checksum')).to_contain_text('0x')
    for _ in range(3):
        page.locator('#journey-step').click()
    expect(page.locator('#journey-state')).to_have_text('ĐÃ ĐẾN ĐÍCH')
    expect(page.locator('#live-ttl')).to_have_text('1')
    page.locator('[data-journey-mode=ttl]').click()
    page.locator('#journey-step').click()
    page.locator('#journey-step').click()
    expect(page.locator('#live-ttl')).to_have_text('0')
    expect(page.locator('#journey-state')).to_have_text('TTL CẠN / DATAGRAM BỊ HỦY')
    expect(page.locator('#journey-step')).to_be_disabled()


def test_header_and_encapsulation(page):
    page.locator('[data-layer=link]').click()
    expect(page.locator('#layer-detail')).to_contain_text('MTU')
    for field in ['version','ihl','tos','length','id','flags','offset','ttl','checksum','source','destination','options','payload','protocol']:
        page.locator(f'[data-field={field}]').click()
        expect(page.locator(f'[data-field={field}]')).to_have_attribute('aria-pressed', 'true')
        assert page.locator('#field-text').inner_text()
    expect(page.locator('#field-value')).to_have_text('1 / 6 / 17')



def test_fragmentation_and_df(page):
    expect(page.locator('.fragment-row')).to_have_count(3)
    expect(page.locator('.fragment-meta').nth(1)).to_contain_text('Offset 185')
    expect(page.locator('.fragment-meta').nth(2)).to_contain_text('MF 0')
    page.locator('.switch-row').click()
    expect(page.locator('.fragment-blocked')).to_be_visible()
    page.locator('#mtu-select').select_option('9000')
    expect(page.locator('.fragment-row')).to_have_count(1)
    expect(page.locator('#fragment-equation')).to_contain_text('Không cần phân mảnh')




def test_quiz_and_slides(page):
    for answer in [1,2,1,2,2,2,2,1]:
        page.locator(f'[data-answer="{answer}"]').click()
        page.locator('#quiz-next').click()
    expect(page.locator('#quiz-question')).to_have_text('Bạn đã hoàn thành: 8/8 câu đúng.')
    page.reload()
    expect(page.locator('#quiz-score')).to_have_text('8')
    page.locator('#quiz-reset').click()
    expect(page.locator('#quiz-score')).to_have_text('0')
    page.locator('.slide-open').first.click()
    expect(page.locator('#slides-dialog')).to_be_visible()
    page.keyboard.press('PageDown')
    expect(page.locator('#slide-counter')).to_have_text('2 / 15')
    page.keyboard.press('End')
    expect(page.locator('#slide-counter')).to_have_text('15 / 15')
    page.keyboard.press('Escape')
    expect(page.locator('#slides-dialog')).to_be_hidden()


@pytest.mark.parametrize('width', [360,390,768,1024,1440])
def test_responsive_and_reduced_motion(browser, site_url, width):
    context = browser.new_context(viewport={'width':width,'height':844}, reduced_motion='reduce', color_scheme='dark')
    page = context.new_page()
    page.goto(site_url)
    page.wait_for_function("document.querySelectorAll('.quiz-answer').length === 4")
    assert page.evaluate('document.documentElement.scrollWidth <= innerWidth'), f'Overflow at {width}px'
    for anchor in ['ban-chat','hanh-trinh','dich-vu','goi-tin','checksum','phan-manh','toan-hanh-trinh','phan-bien','kiem-tra','nguon']:
        page.locator(f'#{anchor}').scroll_into_view_if_needed()
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth'), f'{anchor} at {width}px'
    if width == 390:
        page.evaluate('scrollTo(0,0)')
        page.screenshot(path=str(ROOT / 'qa-mobile-dark.png'))
        page.locator('.menu-toggle').click()
        expect(page.locator('#mobile-menu')).to_be_visible()
        page.locator('#mobile-menu a[href="#phan-manh"]').click()
        expect(page.locator('#mobile-menu')).to_be_hidden()
    context.close()


def test_visual_review_and_accessibility(browser, site_url):
    context = browser.new_context(viewport={'width':1440,'height':1050}, color_scheme='dark', reduced_motion='reduce')
    page = context.new_page()
    page.goto(site_url)
    page.wait_for_function("document.querySelectorAll('.quiz-answer').length === 4")
    for anchor in ['ban-chat','hanh-trinh','dich-vu','goi-tin','checksum','phan-manh','toan-hanh-trinh','phan-bien','kiem-tra','nguon']:
        page.locator(f'#{anchor}').scroll_into_view_if_needed()
        page.locator(f'#{anchor}').screenshot(path=str(ROOT / f'qa-{anchor}.png'))
    if not Path('/tmp/ip-axe.min.js').exists():
        pytest.skip('Optional axe-core script is not installed at /tmp/ip-axe.min.js')
    page.add_script_tag(path='/tmp/ip-axe.min.js')
    page.evaluate("document.querySelectorAll('details').forEach(d => d.open = true)")
    for theme in ['dark','light']:
        page.evaluate("theme => document.documentElement.dataset.theme = theme", theme)
        # Check the rendered theme after style/transition updates reach the screen.
        page.evaluate("async () => { await document.fonts.ready; await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))); }")
        page.screenshot(path=str(ROOT / f'qa-theme-audit-{theme}.png'))
        results = page.evaluate("async () => await axe.run(document, {runOnly: {type:'tag', values:['wcag2a','wcag2aa','wcag21aa']}})")
        violations = [{'id':v['id'],'impact':v['impact'],'nodes':len(v['nodes']),'examples':[{'target':n['target'],'detail':n.get('failureSummary')} for n in v['nodes']]} for v in results['violations']]
        print(f'Accessibility results ({theme}):',violations)
        assert not [v for v in violations if v['impact'] in ['critical','serious']], violations
    context.close()


def test_ip_only_scope_and_navigation(page):
    assert page.locator('main section[id]').evaluate_all('(els)=>els.map(el=>el.id)') == ['ban-chat','hanh-trinh','dich-vu','goi-tin','checksum','phan-manh','toan-hanh-trinh','phan-bien','kiem-tra','nguon']
    text = page.locator('body').inner_text()
    for topic in ['PPP','ISDN','ARP','DHCP','OSPF','RIP','CIDR']:
        assert topic not in text, topic
    assert 'slide 26-38' in text.lower()
    assert page.evaluate("[...document.querySelectorAll('a[href^=\"#\"]')].every(a=>a.hash===''||a.hash==='#'||document.querySelector(a.hash))")
    page.locator('[data-open=contents-dialog]').click()
    expect(page.locator('.contents-list a')).to_have_count(10)
    page.locator('.contents-list a[href="#phan-manh"]').click()
    expect(page.locator('#contents-dialog')).to_be_hidden()


def test_all_fifteen_slides_stay_on_ip(page):
    page.locator('.slide-open').first.click()
    for index in range(15):
        expect(page.locator('#slide-counter')).to_have_text(f'{index+1} / 15')
        content = page.locator('#slide-content').inner_text()
        assert not any(topic in content for topic in ['ARP','ICMP','PPP','ISDN','DHCP','OSPF','RIP','CIDR','IPv6'])
        assert page.locator('.slide-sources a').count() >= 1
        if index < 14:
            page.keyboard.press('PageDown')
    page.locator('#slide-reveal-all').click()
    expect(page.locator('#slide-next')).to_be_disabled()


def test_old_quiz_progress_is_not_reused(page):
    page.evaluate("localStorage.setItem('ip-atlas-quiz',JSON.stringify([1,2,1,2,2,2,2,1]))")
    page.reload()
    expect(page.locator('#quiz-score')).to_have_text('0')


def test_checksum_and_reassembly_evidence(page):
    page.locator('[data-checksum=header]').click()
    expect(page.locator('#checksum-result')).to_have_text('Không hợp lệ')
    page.locator('[data-checksum=ttl]').click()
    expect(page.locator('#checksum-result')).to_have_text('Hợp lệ')
    expect(page.locator('#checksum-ttl')).to_have_text('3')
    page.locator('[data-checksum=payload]').click()
    expect(page.locator('#checksum-result')).to_have_text('Hợp lệ')
    page.locator('[data-field=source]').click()
    expect(page.locator('#header-bytes .byte-selected')).to_have_count(4)
    page.locator('#assembly-missing').click()
    page.locator('#assembly-next').click()
    page.locator('#assembly-next').click()
    expect(page.locator('#assembly-track .assembly-piece.hole')).to_have_count(1)
    expect(page.locator('#assembly-result')).to_contain_text('khoảng byte trống')
    page.locator('#assembly-timeout').click()
    expect(page.locator('#assembly-result')).to_contain_text('Hết thời hạn')
    expect(page.locator('#fragment-accounting')).to_contain_text('4.040 B')
    page.locator('#assembly-reset').click()
    page.locator('#assembly-preset').click()
    for _ in range(3): page.locator('#assembly-next').click()
    expect(page.locator('#assembly-arrivals')).to_contain_text('F3 → F1 → F2')
    expect(page.locator('#assembly-result')).to_contain_text('đủ dữ liệu')


def test_presenter_notes_and_diagrams(page):
    page.locator('.slide-open').first.click()
    page.keyboard.press('n')
    expect(page.locator('#speaker-notes')).to_be_visible()
    expect(page.locator('#speaker-notes')).to_contain_text('Hỏi:')
    page.keyboard.press('n')
    expect(page.locator('#speaker-notes')).to_be_hidden()
    for index in range(15):
        assert page.locator('.slide-graphic').inner_text()
        if index in [0,7,10,11]:
            page.screenshot(path=str(ROOT / f'qa-slide-{index+1}.png'))
        if index<14: page.keyboard.press('PageDown')
    page.locator('#slide-lab').click()
    expect(page.locator('#lab-dialog')).to_be_visible()
    expect(page.locator('#slides-dialog')).to_be_visible()
    page.keyboard.press('Escape')
    expect(page.locator('#lab-dialog')).to_be_hidden()
    expect(page.locator('#slide-counter')).to_have_text('15 / 15')


def test_connectionless_delivery(page):
    page.locator('#delivery-mode').select_option('mixed')
    for _ in range(4): page.locator('#delivery-next').click()
    assert page.locator('#received-packets b').all_text_contents()==['1','3','2','5']
    expect(page.locator('#delivery-explanation')).to_contain_text('IP không tự truyền lại')
    page.locator('#delivery-reset').click()
    expect(page.locator('#received-packets b')).to_have_count(0)


def test_forwarding_table_and_longest_match(page):
    page.locator('#forward-destination').select_option('198.51.100.8')
    expect(page.locator('#forward-rows .route-selected')).to_contain_text('R3')
    expect(page.locator('#forward-explanation')).to_contain_text('198.51.100.8')
    page.locator('#forward-advanced').check()
    page.locator('#forward-destination').select_option('203.0.113.200')
    expect(page.locator('#forward-rows .route-selected')).to_contain_text('203.0.113.128/25')
    expect(page.locator('#forward-rows .route-selected')).to_contain_text('R4')
    page.locator('#forward-destination').select_option('192.0.2.200')
    expect(page.locator('#forward-rows .route-selected')).to_contain_text('0.0.0.0/0')


def test_ttl_loop_drops_at_current_router_and_frames_change(page):
    expect(page.locator('#hop-frame')).to_contain_text('MAC A')
    page.locator('[data-journey-mode=loop]').click()
    for _ in range(3): page.locator('#journey-step').click()
    expect(page.locator('#live-ttl')).to_have_text('1')
    expect(page.locator('#hop-frame')).to_contain_text('MAC R3 (ra)')
    expect(page.locator('#hop-frame')).to_contain_text('MAC R1 (vào)')
    page.locator('#journey-step').click()
    expect(page.locator('#live-ttl')).to_have_text('0')
    expect(page.locator('.journey-node.current')).to_have_attribute('data-node','1')
    expect(page.locator('#journey-description')).to_contain_text('11/0')
    expect(page.locator('#hop-frame')).to_contain_text('Không có frame')


def test_bit_boundaries_and_ihl_checksum(page):
    page.locator('[data-field=version]').click()
    expect(page.locator('#bit-inspector .bit-selected')).to_have_count(4)
    assert page.locator('#bit-inspector .bit-selected').all_text_contents()==['0','1','0','0']
    page.locator('[data-field=ihl]').click()
    assert page.locator('#bit-inspector .bit-selected').all_text_contents()==['0','1','0','1']
    page.locator('#ihl-range').fill('15')
    expect(page.locator('#ihl-summary')).to_contain_text('60 B')
    expect(page.locator('#ihl-summary')).to_contain_text('40 B')
    expect(page.locator('#header-bytes>span')).to_have_count(60)
    expect(page.locator('#inspector-checksum')).to_contain_text('hợp lệ')
    page.locator('[data-field=tos]').click()
    expect(page.locator('#bit-inspector .bit-selected')).to_have_count(6)
    page.locator('[data-bit-part=ecn]').click()
    expect(page.locator('#bit-inspector .bit-selected')).to_have_count(2)
    page.locator('#inspector-sample').select_option('fragment')
    page.locator('[data-field=flags]').click()
    assert page.locator('#bit-inspector .bit-selected').all_text_contents()==['0','0','1']
    page.locator('[data-field=offset]').click()
    expect(page.locator('#bit-inspector .bit-selected')).to_have_count(13)
    expect(page.locator('#bit-inspector')).to_contain_text('185 × 8 = 1480 B')
    page.locator('#byte-format').select_option('binary')
    expect(page.locator('#header-bytes>span').first).to_contain_text('01000101')


def test_reassembly_steps_and_duplicate_fragment(page):
    page.locator('[data-receive-fragment="2"]').click()
    expect(page.locator('#assembly-result')).to_contain_text('1.020 / 3.980 B')
    expect(page.locator('#assembly-result')).to_contain_text('MF=0')
    page.locator('[data-receive-fragment="2"]').click()
    expect(page.locator('#assembly-result')).to_contain_text('1.020 / 3.980 B')
    expect(page.locator('#assembly-result')).to_contain_text('không tăng')
    page.locator('[data-receive-fragment="0"]').click()
    expect(page.locator('#assembly-result')).to_contain_text('2.500 / 3.980 B')
    page.locator('[data-receive-fragment="1"]').click()
    expect(page.locator('#fragment-lab')).to_have_attribute('data-assembly-complete','true')


@pytest.mark.parametrize('scenario', ['success','ttl','loop','df','checksum','reorder','loss'])
def test_full_journey_scenarios(page, scenario):
    page.locator('#full-scenario').select_option(scenario)
    for _ in range(16):
        if page.locator('#full-next').is_disabled(): break
        page.locator('#full-next').click()
    expect(page.locator('#full-journey-lab')).to_have_attribute('data-delivered',str(scenario in ['success','reorder']).lower())
    expected_stage='deliver' if scenario in ['success','reorder'] else 'timeout' if scenario=='loss' else 'drop'
    expect(page.locator('#full-journey-lab')).to_have_attribute('data-stage',expected_stage)
    expect(page.locator('.full-nodes .failed')).to_have_count(1 if expected_stage=='drop' else 0)
    if scenario in ['success','reorder']:
        expect(page.locator('#full-buffer')).to_contain_text('3.980 / 3.980 B')
    elif scenario=='checksum':
        expect(page.locator('#full-current')).to_contain_text('Loại bỏ im lặng')
    page.locator('#full-prev').click()
    expect(page.locator('#full-journey-lab')).to_have_attribute('data-delivered','false')
    page.locator('#full-reset').click()
    expect(page.locator('#full-counter')).to_contain_text('Bước 1 /')


def test_slide_reveals_and_shared_lab_keyboard(page):
    page.locator('.slide-open').first.click()
    expect(page.locator('#slide-step')).to_have_text('Bước 1/3')
    page.keyboard.press('ArrowRight')
    expect(page.locator('#slide-counter')).to_have_text('1 / 15')
    expect(page.locator('#slide-step')).to_have_text('Bước 2/3')
    page.keyboard.press('ArrowLeft')
    expect(page.locator('#slide-step')).to_have_text('Bước 1/3')
    page.locator('[data-slide="8"]').click()
    page.keyboard.press('ArrowRight')
    page.locator('#slide-lab').click()
    expect(page.locator('#lab-dialog #header-lab')).to_be_visible()
    expect(page.locator('#lab-dialog #ihl-range')).to_be_visible()
    page.locator('#ihl-range').focus()
    page.keyboard.press('ArrowRight')
    expect(page.locator('#ihl-range')).to_have_value('6')
    expect(page.locator('#slide-counter')).to_have_text('9 / 15')
    expect(page.locator('#slide-step')).to_have_text('Bước 2/3')
    page.locator('#lab-dialog-reset').click()
    expect(page.locator('#ihl-range')).to_have_value('5')
    page.keyboard.press('Escape')
    expect(page.locator('#lab-dialog')).to_be_hidden()
    expect(page.locator('#slide-counter')).to_have_text('9 / 15')
    expect(page.locator('#slide-step')).to_have_text('Bước 2/3')
    assert page.locator('#header-lab').evaluate("e=>e.closest('section').id")=='goi-tin'


@pytest.mark.parametrize('viewport', [{'width':1280,'height':720},{'width':1920,'height':1080}])
def test_presentation_fits_projector_viewports(browser, site_url, viewport):
    context=browser.new_context(viewport=viewport,reduced_motion='reduce')
    page=context.new_page()
    page.goto(site_url)
    page.wait_for_function("document.querySelectorAll('.quiz-answer').length===4")
    page.locator('.slide-open').first.click()
    for index in range(15):
        page.locator('#slide-reveal-all').click()
        issues=page.evaluate("""() => {
          const selectors=['#slides-dialog','#slide-content','.slide-graphic'];
          return selectors.map(s=>{const e=document.querySelector(s);return {selector:s,scroll:e.scrollHeight,height:e.clientHeight,width:e.scrollWidth,clientWidth:e.clientWidth}}).filter(e=>e.scroll>e.height+2||e.width>e.clientWidth+2);
        }""")
        assert not issues, (viewport,index+1,issues)
        if viewport['width']==1280 and index in [0,8,11,12,13]:
            page.screenshot(path=str(ROOT/f'qa-new-slide-{index+1}.png'))
        if index<14: page.keyboard.press('PageDown')
    context.close()


def test_full_lab_overlay_keeps_controls_and_topology_in_view(browser,site_url):
    context=browser.new_context(viewport={'width':1280,'height':720},reduced_motion='reduce')
    page=context.new_page();page.goto(site_url)
    page.wait_for_function("document.querySelectorAll('.quiz-answer').length===4")
    page.locator('.slide-open').first.click();page.locator('[data-slide="13"]').click();page.locator('#slide-lab').click()
    for index in range(9):
        bounds=page.evaluate("""() => {
          const d=document.querySelector('#lab-dialog').getBoundingClientRect();
          return ['.full-topology','.full-controls'].map(s=>{const r=document.querySelector(s).getBoundingClientRect();return {selector:s,top:r.top,bottom:r.bottom,dialogTop:d.top,dialogBottom:d.bottom}});
        }""")
        assert all(r['top']>=r['dialogTop'] and r['bottom']<=r['dialogBottom'] for r in bounds),bounds
        assert page.locator('#lab-dialog').evaluate('e=>e.scrollHeight<=e.clientHeight+2')
        assert page.locator('.full-inspection').evaluate('e=>e.scrollHeight<=e.clientHeight+2')
        if index==3:page.screenshot(path=str(ROOT/'qa-full-overlay.png'))
        if index<8:page.locator('#full-next').click()
    expect(page.locator('#full-journey-lab')).to_have_attribute('data-delivered','true')
    page.keyboard.press('Escape')
    expect(page.locator('#slide-counter')).to_have_text('14 / 15')
    context.close()


def test_lab_overlay_accessibility(page):
    if not Path('/tmp/ip-axe.min.js').exists():
        pytest.skip('Optional axe-core script is not installed at /tmp/ip-axe.min.js')
    page.add_script_tag(path='/tmp/ip-axe.min.js')
    page.locator('.slide-open').first.click()
    for index in [2,4,5,6,8,9,11,13]:
        page.locator(f'[data-slide="{index}"]').click()
        page.locator('#slide-lab').click()
        violations=page.evaluate("""async () => (await axe.run(document, {runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21aa']}})).violations.filter(v=>['critical','serious'].includes(v.impact)).map(v=>({id:v.id,nodes:v.nodes.map(n=>({target:n.target,summary:n.failureSummary}))}))""")
        assert not violations,(index+1,violations)
        page.keyboard.press('Escape')
