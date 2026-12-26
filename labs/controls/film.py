"""Capture the offline tour with Playwright. Usage: python controls/film.py /path/to/chromium"""

from pathlib import Path
import sys
from playwright.sync_api import sync_playwright

out = Path("build/controls-film")
out.mkdir(exist_ok=True, parents=True)
with sync_playwright() as p:
    b = p.chromium.launch(
        executable_path=sys.argv[1] if len(sys.argv) > 1 else None,
        args=[
            "--enable-unsafe-swiftshader",
            "--use-gl=angle",
            "--use-angle=swiftshader",
            "--disable-dev-shm-usage",
        ],
    )
    page = b.new_page(viewport={"width": 1280, "height": 800}, offline=True)
    page.goto(Path("dist/DA40-Flight-Controls.html").resolve().as_uri())
    page.locator("#loader").wait_for(state="hidden")
    page.add_style_tag(
        content="""body{grid-template-rows:68px 1fr 0}footer,.top button,.toolbar,#hint,#help,#reset,#center{display:none}nav{pointer-events:none;margin:0}header{padding:0 24px}article{min-height:132px;padding:17px 25px}article p{font-size:15px}.axis{padding:8px}#stickbox{margin:18px 0}#stick{width:107px;height:107px}#labels button{font-size:14px}#scene{font-size:14px}"""
    )
    page.evaluate("document.fonts.ready")
    for i in range(375):
        page.evaluate(
            """t=>new Promise(resolve=>{const el=document.getElementById('time');el.value=t;el.dispatchEvent(new Event('input'));requestAnimationFrame(()=>resolve())})""",
            i / 15,
        )
        page.screenshot(path=str(out / f"{i:04d}.jpg"), type="jpeg", quality=93)
        if i % 30 == 0:
            print(i, flush=True)
    b.close()
