"""Exercise the Vite dev build of Eyra in headless Chrome with synthetic Sense inputs.

SITE=http://127.0.0.1:5337/ ../moscow_home/.venv/bin/python tests/test_xr.py
"""

import io
import json
import math
import os
import re
from pathlib import Path

import numpy as np
from PIL import Image
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "work/xrtest"
SITE = os.environ.get("SITE", "http://127.0.0.1:5337/")
IWER = Path(
    os.environ.get(
        "IWER", ROOT.parent.parent / "vr/ps_vr2_room/vendor/iwer.module.min.js"
    )
)
PROFILE = ROOT / "tests/sense_device.js"
CHROME = os.environ.get(
    "CHROME", "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
)


def emulator():
    code, exports = IWER.read_text().rsplit("export{", 1)

    def symbol(name):
        return re.search(r"([\w$]+) as " + name + "[,}]", exports)[1]

    return (
        "(()=>{"
        + code
        + ";"
        + PROFILE.read_text()
        + f";installSenseTest({symbol('XRDevice')},{symbol('generic')});"
        + "})()"
    )


# Sample the actual WebGL viewport when the first objects are drawn. At 100%
# an eye may render directly to the display, at other scales it uses a quad.
MEASURE = """() => {
    const gl=renderer.getContext(), draw=renderer.renderBufferDirect, render=renderer.render;
    window.xrProbe={desktop:0,pairs:0,scene:[],output:[],reflections:[]};
    let eye=-1,last=null;
    renderer.render=function(world,cam){
        if(world===scene && cam===sim.camera)xrProbe.desktop++;
        if(sim.vr.session && world===scene && cam!==sim.camera &&
            !sim.vr.eyes.includes(cam) && renderer.getRenderTarget()){
            xrProbe.reflections.push(cam.position.toArray());
            if(xrProbe.reflections.length>2)xrProbe.reflections.shift();
        }
        last=null;
        return render.call(this,world,cam);
    };
    renderer.renderBufferDirect=function(cam,world,...rest){
        if(sim.vr.session && cam!==last){
            last=cam;
            const i=sim.vr.eyes?.indexOf(cam) ?? -1;
            if(i>=0 && world===scene){
                eye=i;
                xrProbe.scene[i]=Array.from(gl.getParameter(gl.VIEWPORT));
                if(i===1)xrProbe.pairs++;
            }
            // IWER presents XRWebGLLayer through the canvas default framebuffer.
            if(eye>=0 && (i>=0 || (world!==scene && cam.isOrthographicCamera)) &&
                !gl.getParameter(gl.DRAW_FRAMEBUFFER_BINDING)){
                xrProbe.output[eye]=Array.from(gl.getParameter(gl.VIEWPORT));
            }
        }
        return draw.call(this,cam,world,...rest);
    };
}"""


def check(page):
    report = {"headset": "IWER simulation", "browser": page.context.browser.version}
    errors = []
    page.add_init_script(emulator())
    page.on("pageerror", lambda e: errors.append(str(e)[:400]))
    page.on(
        "console", lambda m: errors.append(m.text[:400]) if m.type == "error" else None
    )
    page.on(
        "response",
        lambda r: errors.append(f"{r.status} {r.url}") if r.status >= 400 else None,
    )
    page.set_default_timeout(45000)
    page.goto(SITE)
    page.wait_for_function("window.sim?.state && !document.getElementById('boot')")
    assert page.evaluate("!!sim.vr"), "Use the Vite dev server with VR enabled"
    page.evaluate(MEASURE)

    def js(script):
        return page.evaluate(
            "()=>{const v=sim.vr,h=sim.walker,c=device.controllers;" + script + "}"
        )

    def frames(n=3):
        page.wait_for_function(
            "n=>xrProbe.pairs>=n", arg=js("return xrProbe.pairs") + n
        )

    def start():
        if not page.locator("#vr-enter").is_visible():
            page.locator("#vr-open").click()
        page.locator("#vr-enter").click()

    def press(hand, button):
        js(f"c.{hand}.updateButtonValue('{button}',1)")
        frames()
        js(f"c.{hand}.updateButtonValue('{button}',0)")
        frames()

    def stop():
        js("return v.session.end()")
        page.wait_for_function("!sim.vr.session && !device.activeSession")
        page.wait_for_function(
            "n=>xrProbe.desktop>n", arg=js("return xrProbe.desktop") + 1
        )
        assert js(
            "return !h.stick.x && !h.stick.y && !renderer.getContext().getError()"
        )

    def stereo(name):
        shot = page.screenshot(path=OUT / f"{name}.jpg", type="jpeg", quality=95)
        image = np.array(Image.open(io.BytesIO(shot)), dtype=float)
        h = image.shape[0]
        left, right = np.split(image[h // 6 : -h // 6], 2, axis=1)
        diff = float(np.abs(left - right).mean())
        assert min(left.std(), right.std()) > 12 and 0.45 < diff < 65, (
            name,
            left.std(),
            right.std(),
            diff,
        )
        return round(diff, 3)

    def pose():
        return js("""return {
            eyes:v.eyes.map(e=>e.position.toArray()),
            center:v.eyes[0].position.clone().lerp(v.eyes[1].position,.5).toArray(),
            up:v.eyes[0].matrixWorld.elements.slice(4,7),
            direction:v.eyes[0].matrixWorld.elements.slice(8,11),
            walker:[h.pos.x,h.pos.z,h.yaw],
            desktop:xrProbe.desktop
        }""")

    try:
        start()
        frames(4)
        request = js("return xrRequests.at(-1)")
        assert (
            request["mode"] == "immersive-vr"
            and "local-floor" in request["features"]["requiredFeatures"]
        )
        report["inputs"] = js(
            "return Array.from(v.session.inputSources,s=>[s.handedness,s.gamepad.mapping,s.gamepad.buttons.length])"
        )
        assert sorted(report["inputs"]) == [
            ["left", "xr-standard", 6],
            ["right", "xr-standard", 6],
        ]
        assert js("return v.scale===100")
        first = pose()
        report["ipd_m"] = math.dist(*first["eyes"])
        assert abs(report["ipd_m"] - 0.064) < 0.001
        reflected = js("return xrProbe.reflections")
        assert (
            len(reflected) == 2 and abs(math.dist(*reflected) - report["ipd_m"]) < 0.001
        )
        report["mirror_ipd_m"] = math.dist(*reflected)
        report["stereo_difference"] = stereo("eyes")
        js("""device.position.x+=.32;device.position.y-=.13;
              device.quaternion.set(-.08,.19,.06,Math.sqrt(1-.08**2-.19**2-.06**2))""")
        frames()
        moved = pose()
        delta = np.subtract(moved["center"], first["center"])
        assert (
            abs(math.hypot(delta[0], delta[2]) - 0.32) < 0.015
            and abs(delta[1] + 0.13) < 0.015
        ), delta
        assert (
            abs(moved["up"][0]) > 0.045
            and math.dist(first["direction"], moved["direction"]) > 0.31
        )
        report["tracked_motion_m"] = delta.tolist()
        js(
            "device.position.x-=.32;device.position.y+=.13;device.quaternion.set(0,0,0,1)"
        )
        frames()
        js("c.left.updateAxis('thumbstick','y-axis',-.75)")
        page.wait_for_function(
            "a=>Math.hypot(sim.walker.pos.x-a[0],sim.walker.pos.z-a[1])>.35",
            arg=first["walker"],
        )
        js(
            "c.left.updateAxis('thumbstick','y-axis',0);c.right.updateAxis('thumbstick','x-axis',1)"
        )
        frames(8)
        js("c.right.updateAxis('thumbstick','x-axis',0)")
        frames()
        walked = pose()
        report["walk_m"] = math.dist(first["walker"][:2], walked["walker"][:2])
        turn = math.degrees(walked["walker"][2] - first["walker"][2])
        report["snap_degrees"] = (turn + 180) % 360 - 180
        assert report["walk_m"] > 0.35 and abs(report["snap_degrees"] - 30) < 0.1, (
            report
        )
        assert walked["desktop"] == first["desktop"]
        assert js("return !renderer.getContext().getError()")
        print("Motion", report, flush=True)
        press("right", "circle")
        assert math.dist(pose()["walker"][:2], first["walker"][:2]) < 0.03
        # Compare the changing lake and jumps at the same spot in both phases.
        report["gravity"] = []
        for expected, peak in [(3.09, 2.79), (4.64, 1.86)]:
            before = js("return sim.water.basins[0].slope")
            press("right", "squeeze")
            g = js("return sim.state.weight")
            assert abs(expected - g) < 0.01 and js("return sim.paused"), g
            press("right", "cross")
            page.wait_for_function("sim.walker.flight?.elapsed>.8")
            page.wait_for_function("!sim.walker.flight && sim.walker.grounded")
            after = js("return sim.water.basins[0].slope")
            message = page.locator("#toast").text_content()
            assert str(peak).replace(".", ",") + " м" in message, message
            report["gravity"].append(
                {"g": g, "jump": message, "water_slope": [before, after]}
            )
        assert abs(np.diff(report["gravity"][0]["water_slope"])[0]) > 0.01
        press("left", "squeeze")
        assert js("return h.probes.length===1")
        press("left", "triangle")
        assert js("return !sim.paused")
        js(
            "c.right.position.set(.31,1.16,-.38);c.right.quaternion.set(-.21,0,0,Math.sqrt(1-.21**2))"
        )
        press("right", "trigger")
        target = pose()["walker"][:2]
        report["teleport_m"] = math.dist(target, first["walker"][:2])
        assert report["teleport_m"] > 1, target
        js("c.right.quaternion.set(.65,0,0,Math.sqrt(1-.65**2))")
        press("right", "trigger")
        assert math.dist(target, pose()["walker"][:2]) < 0.03
        print(
            "Gravity", report["gravity"], "Teleport", report["teleport_m"], flush=True
        )
        stop()
        page.screenshot(path=OUT / "desktop.jpg", type="jpeg", quality=93)
        start()
        frames()
        # Set the size of IWER's synthetic display, independent of desktop quality.
        js("sim.canvas.width=4000;sim.canvas.height=2040")
        frames(4)
        report["resolution"] = []
        for scale in [100, 125, 80, 100]:
            if report["resolution"]:
                js("c.right.updateButtonValue('thumbstick',1)")
                page.wait_for_function("p=>sim.vr.scale===p", arg=scale)
                frames()
                js("c.right.updateButtonValue('thumbstick',0)")
            js("xrProbe.scene=[];xrProbe.output=[]")
            frames()
            sizes = js("""return {
                scale:v.scale, eyes:v.eyes.map(e=>e.viewport.toArray()), scene:xrProbe.scene,output:xrProbe.output,
                error:renderer.getContext().getError()
            }""")
            print("Resolution", sizes, flush=True)
            assert sizes["scale"] == scale and not sizes["error"]
            assert (
                sizes["output"]
                == sizes["eyes"]
                == [[0, 0, 2000, 2040], [2000, 0, 2000, 2040]]
            )
            assert [v[2:] for v in sizes["scene"]] == [
                [scale * 20, round(scale * 20.4)]
            ] * 2
            report["resolution"].append(sizes)
            if scale == 125:
                stereo("supersampling")
        stop()
        # A second entry uses a stationary observer. The tracked camera is
        # never driven by the desktop cinematic route.
        if not page.locator("#vr-orbit").is_visible():
            page.locator("#vr-open").click()
        page.locator("#vr-orbit").click()
        page.wait_for_function("sim.vr.orbit&&sim.vr.eyes.length===2&&sim.state.space")
        page.wait_for_timeout(690)
        report["orbit_stereo"]=stereo("station")
        assert js("return !renderer.getContext().getError()")
        def orbit_button(name,condition):
            js("c.right.updateButtonValue('"+name+"',1)")
            page.wait_for_function(condition)
            js("c.right.updateButtonValue('"+name+"',0)")
            page.wait_for_timeout(275)
        orbit_button("cross","sim.voyage.paused")
        orbit_button("cross","!sim.voyage.paused")
        orbit_button("circle","!sim.vr.orbit&&!sim.state.space")
        frames(3)
        press("left","thumbstick")
        assert js("return sim.highTide")
        page.wait_for_function("sim.state.surge>.8")
        report["tide_stereo"]=stereo("rising")
        press("left","thumbstick")
        assert js("return !sim.highTide")
        stop()
        js("window.failFloor=true")
        start()
        page.wait_for_function(
            "window.failedSessionClosed && !sim.vr.session && !device.activeSession"
        )
        page.wait_for_function(
            "n=>xrProbe.desktop>n", arg=js("return xrProbe.desktop") + 1
        )
        report["failed_floor_recovered"] = True
        report["stereo_frames"] = js("return xrProbe.pairs")
        assert not errors, errors
        (OUT / "report.json").write_text(json.dumps(report, indent=2))
        print("WebXR checks passed", flush=True)
    except Exception:
        print("Browser errors", errors, flush=True)
        print("Probe", page.evaluate("window.xrProbe"), flush=True)
        page.screenshot(path=OUT / "failure.jpg", type="jpeg")
        raise


if __name__ == "__main__":
    OUT.mkdir(parents=True, exist_ok=True)
    with sync_playwright() as pw:
        browser = pw.chromium.launch(
            headless=True,
            executable_path=CHROME,
            args=["--no-first-run", "--disable-background-networking"],
            ignore_default_args=[
                "--enable-unsafe-swiftshader",
                "--disable-gpu",
                "--use-angle=swiftshader",
            ],
        )
        check(browser.new_page(viewport={"width": 1360, "height": 740}))
        browser.close()
