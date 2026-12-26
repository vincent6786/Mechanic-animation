"""Capture the offline 3D tour frame by frame with Playwright. Run from the repository root."""

from pathlib import Path
import argparse, time
from playwright.sync_api import sync_playwright

MOVIE_CSS = """
body{display:block}
header,footer,.topline,.bottomline,.asidehead,.exam,.boost,.inputs,.footnote,.chain>div:nth-child(n+4){display:none}
main{display:block}
.display{grid-template-rows:568px 154px;height:722px}
#stage{background:radial-gradient(ellipse at 50% 44%,#243b52 0,#14283a 50%,#0c1b29 98%)}
.tag{font-size:15px;padding:4px 8px;letter-spacing:0;background:#0c1a27dc}
#leaders path{stroke:#9fbbced6;stroke-width:1.4}
aside{position:absolute;bottom:0;right:182px;display:block;padding:0 28px;width:274px;height:116px;border-color:#32465a}
.chain{display:block;margin:0;border:none;padding:0}
.chain small{font-size:12px}
.chain>div{font-size:15px;padding:9px 0}
#status{padding:18px 34px;border-top:1px solid #365062}
#status .explain{max-width:790px}
#status h2{font-size:27px;margin:6px 0}
#status p{font-size:16px}
.explain small{font-size:12px;letter-spacing:1.8px}
.legend{height:94px;padding-left:24px;font-size:14px}
#readings{height:78px;display:flex;align-items:center;gap:38px;background:#0b1723;border-bottom:1px solid #334857;padding:0 35px}
#readings h1{font-size:23px;margin:0 auto 0 0;letter-spacing:-.4px}
#readings small{font-size:11px;letter-spacing:1.3px;margin-bottom:4px}
#readings b{font-weight:580;display:block;min-width:90px;font-size:17px}
#readings em{font:500 16px Plex;color:var(--mint);font-style:normal;padding-right:16px}
#readings b:first-of-type{color:#ffb65f}
#readings b:nth-of-type(2){color:#d3e5ee}
#readings b:nth-of-type(3){color:#87cfff}
#readings b:nth-of-type(4){color:#ff9884}
#progress{position:absolute;bottom:0;left:0;height:4px;background:var(--mint);width:100%;transform-origin:left}
"""
INIT = """
() => {
 document.body.insertAdjacentHTML('afterbegin','<div id="readings"><h1><em>DA40-180</em>Fuel injection</h1><b><small>TANK</small><span></span></b><b><small>ELECTRIC PUMP</small><span></span></b><b><small>THROTTLE</small><span></span></b><b><small>MIXTURE</small><span></span></b></div><div id="progress"></div>')
}
"""
FRAME = """
t=>new Promise(resolve=>{
 const el=document.getElementById('time')
 el.value=t
 el.dispatchEvent(new Event('input'))
 requestAnimationFrame(()=>{
 const vals=['[data-tank][aria-pressed=true]','#boost span','#airlevel','#mixlevel']
 document.querySelectorAll('#readings span').forEach((el,i)=>el.textContent=document.querySelector(vals[i]).textContent)
 document.getElementById('progress').style.transform='scaleX('+t/28+')'
 resolve()
 })
})
"""
if __name__ == "__main__":
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("--proof", action="store_true")
    p.add_argument("--start", type=int, default=0)
    p.add_argument("--end", type=int, default=672)
    p.add_argument("--chromium")
    args = p.parse_args()
    dest = Path("build/fuel-proof" if args.proof else "build/fuel-film")
    dest.mkdir(exist_ok=True, parents=True)
    with sync_playwright() as driver:
        browser = driver.chromium.launch(
            executable_path=args.chromium,
            args=[
                "--enable-unsafe-swiftshader",
                "--use-gl=angle",
                "--use-angle=swiftshader",
                "--disable-dev-shm-usage",
            ],
        )
        page = browser.new_page(viewport={"width": 1344, "height": 800}, reduced_motion="reduce")
        page.on("pageerror", lambda exc: print(str(exc)[:160], flush=True))
        page.goto(Path("dist/DA40-Fuel.html").resolve().as_uri())
        page.locator("#loader").wait_for(state="hidden", timeout=60000)
        page.add_style_tag(content=MOVIE_CSS)
        page.evaluate(INIT)
        page.evaluate("()=>document.fonts.ready")
        start = time.monotonic()
        for i in [24, 125, 222, 323, 401, 489, 605] if args.proof else range(args.start, args.end):
            page.evaluate(FRAME, i / 24)
            page.screenshot(path=str(dest / ("%04d.jpg" % i)), type="jpeg", quality=96)
            if not i % 24 or args.proof:
                print("frame", i, round(time.monotonic() - start, 2), flush=True)
        browser.close()
