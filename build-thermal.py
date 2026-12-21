from pathlib import Path
for name in ['Cabin','Cooling']:
    page=Path('thermal.html').read_text().replace('START_PHASE',str(name=='Cabin').lower())
    Path('public/systems/DA40-'+name+'.html').write_text(page)
