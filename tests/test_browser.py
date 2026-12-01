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
    assert page.locator('main section[id]').count() == 9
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
    page.keyboard.press('ArrowRight')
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
    for anchor in ['ban-chat','dich-vu','hanh-trinh','goi-tin','checksum','phan-manh','phan-bien','kiem-tra','nguon']:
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
    for anchor in ['ban-chat','dich-vu','hanh-trinh','goi-tin','checksum','phan-manh','phan-bien','kiem-tra','nguon']:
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
    assert page.locator('main section[id]').evaluate_all('(els)=>els.map(el=>el.id)') == ['ban-chat','dich-vu','hanh-trinh','goi-tin','checksum','phan-manh','phan-bien','kiem-tra','nguon']
    text = page.locator('body').inner_text()
    for topic in ['PPP','ISDN','ARP','DHCP','OSPF','RIP','CIDR']:
        assert topic not in text, topic
    assert 'slide 26-38' in text.lower()
    assert page.evaluate("[...document.querySelectorAll('a[href^=\"#\"]')].every(a=>a.hash===''||a.hash==='#'||document.querySelector(a.hash))")
    page.locator('[data-open=contents-dialog]').click()
    expect(page.locator('.contents-list a')).to_have_count(9)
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
            page.keyboard.press('ArrowRight')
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
    page.locator('[data-assembly=missing]').click()
    expect(page.locator('.assembly-piece.hole')).to_have_count(1)
    expect(page.locator('#assembly-result')).to_contain_text('còn trống')
    page.locator('[data-assembly=timeout]').click()
    expect(page.locator('#assembly-result')).to_contain_text('hết thời hạn')
    expect(page.locator('#fragment-accounting')).to_contain_text('4.040 B')
    page.locator('[data-assembly=complete]').click()
    expect(page.locator('#assembly-result')).to_contain_text('F3, F2, F1')


def test_presenter_notes_and_diagrams(page):
    page.locator('.slide-open').first.click()
    page.keyboard.press('n')
    expect(page.locator('#speaker-notes')).to_be_visible()
    expect(page.locator('#speaker-notes')).to_contain_text('Mở đầu')
    page.keyboard.press('n')
    expect(page.locator('#speaker-notes')).to_be_hidden()
    for index in range(15):
        assert page.locator('.slide-graphic').inner_text()
        if index in [0,7,10,11]:
            page.screenshot(path=str(ROOT / f'qa-slide-{index+1}.png'))
        if index<14: page.keyboard.press('ArrowRight')
    page.locator('#slide-lab').click()
    expect(page.locator('#slides-dialog')).to_be_hidden()


def test_connectionless_delivery(page):
    page.locator('#delivery-mode').select_option('reorder')
    assert page.locator('#received-packets b').all_text_contents()==['1','3','2']
    page.locator('#delivery-mode').select_option('loss')
    assert page.locator('#received-packets b').all_text_contents()==['1','3']
    expect(page.locator('#delivery-explanation')).to_contain_text('Không có hành động tự truyền lại')
