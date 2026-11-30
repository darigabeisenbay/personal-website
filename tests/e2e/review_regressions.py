"""Regression tests for review findings R-01, R-02, R-04, R-05 (E06). Usage: python3 tests/e2e/review_regressions.py
Starts php -S on port 8091 against dist/ and restores dist/private-data afterwards."""
import json, os, shutil, subprocess, sys, tempfile, time, urllib.request, urllib.parse
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
DIST = os.path.join(ROOT, 'dist'); PRIV = os.path.join(DIST, 'private-data'); B = 'http://127.0.0.1:8091'
backup = tempfile.mkdtemp(); shutil.copytree(PRIV, backup, dirs_exist_ok=True)
srv = subprocess.Popen(['php', '-S', '127.0.0.1:8091', '-t', DIST], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(0.8)
results = []
def rec(i, ok, obs): results.append((i, 'PASS' if ok else 'FAIL', obs)); print(i, 'PASS' if ok else 'FAIL', obs)
def clear_rl():
    for f in os.listdir(PRIV):
        if f.startswith('rl-'): os.remove(os.path.join(PRIV, f))
class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, *a, **k): return None
op = urllib.request.build_opener(NoRedirect)
def post(headers):
    data = urllib.parse.urlencode({'lang': 'en', 'name': 'Test', 'contact': 't@example.com', 'message': 'hello there test', 'website': ''}).encode()
    req = urllib.request.Request(B + '/contact.php', data=data, headers=headers)
    try: op.open(req)
    except urllib.error.HTTPError as e: return e.headers.get('Location', '')
try:
    clear_rl()
    loc = post({'Origin': 'https://evil.example', 'Sec-Fetch-Site': 'cross-site'})
    rec('RR-04a', 'status=spam' in loc, f'cross-site POST -> {loc}')
    clear_rl()
    loc = post({'Origin': 'http://127.0.0.1:8091', 'Sec-Fetch-Site': 'same-origin'})
    rec('RR-04b', 'status=sent' in loc, f'same-origin POST without token -> {loc}')
    with sync_playwright() as p:
        b = p.chromium.launch()
        # R-01: tab left open for 91 minutes, then submitted
        clear_rl()
        pg = b.new_page()
        pg.clock.install()
        pg.goto(B + '/en/contact.html'); pg.wait_for_timeout(500)
        pg.fill('#f-name', 'Test'); pg.fill('#f-contact', 't@example.com'); pg.fill('#f-message', 'hello there, a test')
        pg.clock.fast_forward('01:31:00')   # the hourly background refresh fires during this jump
        pg.wait_for_timeout(3500)           # real time for the refreshed token to reach the server's 3 s minimum age
        pg.click('button[type=submit]')
        # The browser clock is fake but the server clock is real: let real time pass for the fresh token
        # (server minimum age 3 s), then advance the fake clock so the 3.1 s submit delay in site.js fires.
        pg.wait_for_timeout(3500)
        pg.clock.run_for(4000)
        pg.wait_for_url('**/contact.html?status=*', timeout=15000)
        rec('RR-01', 'status=sent' in pg.url, f'after 1 h 31 min open -> {pg.url.split("/")[-1]}')
        # R-02: mobile, JS on, landing after redirect
        pg = b.new_page(viewport={'width': 375, 'height': 740})
        pg.goto(B + '/en/contact.html?status=sent#status-sent'); pg.wait_for_timeout(1200)
        box = pg.eval_on_selector('#form-status', 'e => { const r = e.getBoundingClientRect(); return [r.top, r.bottom, innerHeight, document.activeElement === e, getComputedStyle(e).display, !!document.getElementById("status-sent")]; }')
        ok = box[0] >= 0 and box[1] <= box[2] and box[3] and box[4] != 'none' and box[5]
        rec('RR-02', ok, f'status box top={box[0]:.0f} bottom={box[1]:.0f} viewport={box[2]} focused={box[3]} display={box[4]} target kept={box[5]}')
        # R-05: client check agrees with PHP FILTER_VALIDATE_EMAIL
        samples = ['дарига@почта.рф', 'a@b..c', 'a,b@c.d', 'name@example.com', 'first.last+tag@sub.example.kz']
        php = json.loads(subprocess.run(['php', '-r', 'echo json_encode(array_map(fn($e)=>filter_var($e,FILTER_VALIDATE_EMAIL)!==false, json_decode($argv[1])));', json.dumps(samples)], capture_output=True, text=True).stdout)
        pg = b.new_page(); pg.goto(B + '/en/contact.html'); pg.wait_for_timeout(300)
        js = []
        for s in samples:
            pg.fill('#f-contact', s); pg.dispatch_event('#f-contact', 'blur')
            js.append(pg.get_attribute('#f-contact', 'aria-invalid') != 'true')
        rec('RR-05', js == php, f'browser={js} php={php}')
        b.close()
finally:
    srv.terminate()
    shutil.rmtree(PRIV); shutil.copytree(backup, PRIV)
fails = [r for r in results if r[1] != 'PASS']
json.dump(results, open(os.path.join(ROOT, 'docs/evidence/review-regressions.json'), 'w'), ensure_ascii=False, indent=1)
sys.exit(1 if fails else 0)
