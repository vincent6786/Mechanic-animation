"""Capture the offline viewer with deterministic frame steps. Use FFmpeg as described in README.md."""

from pathlib import Path
from playwright.sync_api import sync_playwright
import sys

out = Path("build/propstudy-film")
out.mkdir(parents=True, exist_ok=True)
fps = 12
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
    page = b.new_page(
        viewport={"width": 1280, "height": 800}, offline=True, reduced_motion="reduce"
    )
    page.add_init_script("""let queue=[],now=1000;window.requestAnimationFrame=cb=>queue.push(cb)
 Object.defineProperty(performance,'now',{value:()=>now})
 window.frameAdvance=()=>{now+=1000/12;const q=queue;queue=[];for(const cb of q)cb(now)}""")
    page.goto(Path("dist/DA40-Propeller-Study.html").resolve().as_uri())
    page.wait_for_function('()=>document.querySelector("#loader").hidden', polling=100)
    page.add_style_tag(
        content="""footer,.utils,.bottomline,.toggles,#reset,.exam,.lab{display:none}body{grid-template-rows:70px 1fr}header{justify-content:space-between}aside{gap:22px}.chain>div{min-height:38px}#event{font-size:12px}.footnote{font-size:13px}#caption{font-size:15px}"""
    )
    page.evaluate("document.fonts.ready")
    for i in range(32 * fps):
        page.evaluate(
            """i=>{
    const click=q=>document.querySelector(q).click(),view=v=>click('[data-view='+v+']')
    const views={0:'prop',36:'system',96:'pump',132:'root',180:'system',228:'governor',276:'trend',324:'hub',360:'trend'}
    if(views[i])view(views[i])
    if(i===0)click('#spin')
    if(i===36)click('#play')
    if(i===276||i===324){
      const test=document.querySelector('#test')
      test.value=i===276?'jam':'loss';test.dispatchEvent(new Event('change'))
    }
    window.frameAdvance()
    const n=document.querySelector('#event')
    if(i>=276)n.textContent=i<324?'FAULT   /   PITCH JAM + ADDED POWER':'FAULT   /   LOSS OF HUB PRESSURE'
    if(i<36)n.textContent='MTV-12-B   /   SHAFT ROTATION SLOWED'
  }""",
            i,
        )
        page.screenshot(path=str(out / f"{i:04d}.jpg"), type="jpeg", quality=93)
        if i % 36 == 0:
            print(i, flush=True)
    b.close()
