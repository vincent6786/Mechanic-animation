"""Assemble the classroom's offline instrument trainer. No network or runtime dependencies."""
from pathlib import Path
import base64,json
root=Path(__file__).resolve().parent
src=root/'nav'
dest=root/'public'
font=dest/'fonts'
html=(src/'template.html').read_text()
parts={k:base64.b64encode((font/file).read_bytes()).decode() for k,file in [('SANS','inter.woff2'),('MONO','mono.woff2')]}
for name in ['model','lessons','displays','app']:
    parts[name.upper()]=(src/(name+'.js')).read_text()
parts['APP']='const guideText='+json.dumps((src/'guide.html').read_text(),ensure_ascii=False)+'\n'+parts['APP']
for k,v in parts.items():
    token='%%'+k+'%%'
    assert html.count(token)==1
    html=html.replace(token,v)
html+='\n<!--\n'+(font/'Inter.txt').read_text()+'\n'+(font/'Plex.txt').read_text()+'\n-->\n'
out=dest/'systems'/'DA40-Navigation.html'
out.write_text(html)
print('Built',out.name,out.stat().st_size,'bytes')
