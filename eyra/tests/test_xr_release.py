"""Smoke test the release builds over file: and HTTP, without debug exports."""

import io, json, sys
import numpy as np
from PIL import Image

from test_xr import CHROME, OUT, ROOT, emulator, sync_playwright
sys.path.insert(0, str(ROOT.parent / "hub"))
from preview import serve
OUT.mkdir(parents=True, exist_ok=True)


def run(browser, url):
    local = url.startswith("file:")
    label = "local" if local else "public" if url.startswith("https:") else "pages"
    page = browser.new_page(viewport={"width": 1360, "height": 740}, offline=local)
    page.set_default_timeout(30000)
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)[:300]))
    page.on(
        "console", lambda m: errors.append(m.text[:300]) if m.type == "error" else None
    )
    page.on(
        "response",
        lambda r: errors.append(f"{r.status} {r.url}") if r.status >= 400 else None,
    )
    page.add_init_script(emulator())
    page.add_init_script(
        """()=>{
        const proto=WebGL2RenderingContext.prototype, viewport=proto.viewport;
        window.vrRects={};
        proto.viewport=function(x,y,w,h){
            viewport.call(this,x,y,w,h);
            if(device.activeSession){
                const key=[x,y,w,h].join(',');
                vrRects[key]=(vrRects[key]||0)+1;
            }
        };
    }""".replace("()=>{", "{", 1)
    )
    page.goto(url)
    page.wait_for_function(
        '!document.querySelector("#boot") && document.querySelector("#weight").textContent.length>2'
    )
    assert not page.evaluate("!!window.sim")
    start = lambda: page.locator("#vr-enter").click()

    def open_panel():
        if not page.locator("#vr-enter").is_visible():
            page.locator("#vr-open").click()

    def press(button):
        page.evaluate("b=>device.controllers.right.updateButtonValue(b,1)", button)
        page.wait_for_timeout(380)
        page.evaluate("b=>device.controllers.right.updateButtonValue(b,0)", button)
        page.wait_for_timeout(275)

    def session_end():
        page.evaluate("device.activeSession.end()")
        page.wait_for_function(
            "!device.activeSession && !document.querySelector('[data-webxr_runtime]')"
        )

    report = {"url": url, "test": "simulated"}
    try:
        open_panel()
        start()
        page.wait_for_function("vrRects['680,0,680,740']>4")
        shot = page.screenshot(
            path=OUT / (label + "-stereo.jpg"), type="jpeg", quality=96
        )
        a, b = np.split(np.array(Image.open(io.BytesIO(shot)), float), 2, axis=1)
        d = float(np.abs(a - b).mean())
        assert 0.45 < d < 65 and min(a.std(), b.std()) > 12, (d, a.std(), b.std())
        report["stereo_diff"] = round(d, 2)
        press("squeeze")
        page.wait_for_function(
            "document.querySelector('#weight').textContent.includes('3,09')"
        )
        press("cross")
        page.wait_for_function(
            "document.querySelector('#toast').textContent.includes('2,79 м')"
        )
        report["jump"] = page.locator("#toast").text_content()
        press("thumbstick")
        page.wait_for_function("vrRects['0,0,850,925']>2")
        press("thumbstick")
        page.wait_for_function("vrRects['0,0,544,592']>2")
        report["viewports"] = page.evaluate("vrRects")
        session_end()
        page.keyboard.press("t")
        page.wait_for_function(
            "document.querySelector('#weight').textContent.includes('4,64')"
        )
        open_panel()
        report["last_size"] = page.locator("#vr-size").text_content()
        page.wait_for_timeout(370)
        page.screenshot(path=OUT / (label + "-menu.jpg"), type="jpeg", quality=96)
        page.locator("#vr-orbit").click()
        page.wait_for_function("device.activeSession && document.body.classList.contains('voyaging')")
        page.wait_for_timeout(950)
        station = page.screenshot(path=OUT / (label + "-orbit.jpg"), type="jpeg", quality=95)
        a, b = np.split(np.array(Image.open(io.BytesIO(station)), float), 2, axis=1)
        report["station_ipd_diff"] = float(np.abs(a-b).mean())
        assert 0.2 < report["station_ipd_diff"] < 85 and min(a.std(), b.std()) > 12
        press("cross")
        page.wait_for_selector("#cinema.held",state="attached")
        press("circle")
        page.wait_for_function("!document.body.classList.contains('voyaging')")
        session_end()
        assert page.evaluate("document.querySelector('#world').getContext('webgl2').getError()") == 0
        open_panel()
        page.evaluate("window.failFloor=true")
        start()
        page.wait_for_function("window.failedSessionClosed && !device.activeSession")
        report["failed_recovered"] = True
        assert not errors, errors
        print(report, flush=True)
        (OUT / (label + "-checks.json")).write_text(
            json.dumps(report, ensure_ascii=False, indent=2)
        )
    except Exception:
        print(
            "Error",
            label,
            errors,
            page.evaluate("window.vrRects"),
            page.evaluate("document.querySelector('#vr-status')?.textContent"),
            flush=True,
        )
        page.screenshot(path=OUT / (label + "-failure.jpg"), type="jpeg", quality=96)
        raise
    finally:
        page.close()


with sync_playwright() as pw:
    b = pw.chromium.launch(
        headless=True,
        executable_path=CHROME,
        args=["--no-first-run", "--disable-background-networking"],
        ignore_default_args=[
            "--enable-unsafe-swiftshader",
            "--disable-gpu",
            "--use-angle=swiftshader",
        ],
    )
    if len(sys.argv)>1:
        run(b, sys.argv[1])
    else:
        run(b, (ROOT / "eyra.html").as_uri())
        with serve() as base:
            run(b, base + "worlds/eyra/")
    b.close()
