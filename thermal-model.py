"""Build the DA40-180 thermal study parts in aircraft coordinates (metres).
Run blender -b --factory-startup -P thermal-model.py -- <output-directory>
Use these as aligned overlays on the existing airframe, with no edits to that asset.
Layout references in the accompanying model guide. Dimensions are illustrative.
"""
import bpy,sys,json
from pathlib import Path
from mathutils import Vector as V
from math import pi,cos,sin
out=Path(sys.argv[-1]).resolve()
out.mkdir(exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene
X=V((1,0,0));Y=V((0,1,0));Z=V((0,0,1))
parts={}; flows=[]; mats={}; groups={}
def material(name,c,m=.5,r=.32):
    rgb=[(b/255)**2.2 for b in bytes.fromhex(c)]+[1.]
    a=bpy.data.materials.new(name);a.use_nodes=True
    a.diffuse_color=rgb;a.metallic=m;a.roughness=r
    n=a.node_tree.nodes.get('Principled BSDF').inputs
    n['Base Color'].default_value=rgb;n['Metallic'].default_value=m;n['Roughness'].default_value=r
    mats[name]=a
    return name
steel=material('Brushed stainless','c1cbd1',.84,.29)
bright=material('Polished edges','edf1f8',.85,.2)
bronze=material('Heat tinted steel','ae8065',.72,.34)
metal=material('Pressed aluminium','829aa8',.64,.31)
seal=material('Graphite seal','242d3b',.08,.58)
black=material('Duct interior','0c1722',0,.8)
band=material('Retainers','d5a665',.72,.28)
blue=material('Cold ducts','287da6',.35,.3)
teal=material('Anodized inlet','5da9ba',.52,.29)
rib=material('Hose wire','7e442c',.4,.5)
hose=material('Silicone hose','e37b38',.05,.62)
warm=material('Warm air outlets','c88d54',.27,.35)
red=material('Fault location','f13b56',.12,.36)
def part(key,title,category,info,marker,pivot=(0,0,0),place='airframe'):
    # place: which rule of labs/aircraft/web/proportions.js moves the part into the measured fuselage.
    # 'engine' parts keep their shape and stay with the engine, all others follow the fuselage and the cowl.
    global cur
    cur=key
    parts[key]={'title':title,'section':category,'info':info,'mark':marker,'place':place,'pivot':pivot,'verts':[],'faces':[],'mat':[],'smooth':[]}
def add(verts,faces,mat,smooth=False):
    a=parts[cur]; i=len(a['verts'])
    a['verts'].extend(tuple(p) for p in verts)
    for face in faces:
        a['faces'].append(tuple(i+j for j in face));a['mat'].append(mat);a['smooth'].append(smooth)
def plate(points,offset,mat):
    n=len(points)
    f=[list(range(n))[::-1],list(range(n,2*n))]+[(j,(j+1)%n,(j+1)%n+n,j+n) for j in range(n)]
    add(list(points)+[V(i)+V(offset) for i in points],f,mat)
def box(pos,size,mat):
    p=V(pos);a,b,c=size
    plate([p+V((u*a/2,v*b/2,-c/2)) for u,v in [(-1,-1),(1,-1),(1,1),(-1,1)]],Z*c,mat)
def smooth(path,passes=3):
    p=list(map(V,path))
    for _ in range(passes):
        p=[p[0]]+[a.lerp(b,t) for a,b in zip(p,p[1:]) for t in (.245,.755)]+[p[-1]]
    return p
# The engine compartment lab measures in mm from the engine: x right, y up, z aft. The parts around the engine
# use its numbers (labs/compartment/installation.js), so that both labs show the same installation.
def E(x,y,z):
    return V((x/1000,-(z+731)/1000,(y+1120)/1000))
def mark(x,y,z):
    return tuple(round(v,4) for v in E(x,y,z))
def curve(path,steps=8):
    # Centripetal Catmull-Rom curve through all points, as in the other labs
    p=[V(q) for q in path]
    p=[p[0]*2-p[1]]+p+[p[-1]*2-p[-2]]
    out=[]
    for a,b,c,d in zip(p,p[1:],p[2:],p[3:]):
        t=[0]
        for u,v in ((a,b),(b,c),(c,d)):t.append(t[-1]+max(1e-6,(v-u).length)**.5)
        for i in range(steps):
            k=t[1]+(t[2]-t[1])*i/steps
            mix=lambda u,v,m,n:u*((t[n]-k)/(t[n]-t[m]))+v*((k-t[m])/(t[n]-t[m]))
            e,f,g=mix(a,b,0,1),mix(b,c,1,2),mix(c,d,2,3)
            out.append(mix(mix(e,f,0,2),mix(f,g,1,3),1,2))
    return out+[V(path[-1])]
def line(points,steps=8):
    return curve([E(*q) for q in points],steps)
def frames(p):
    u=None
    for j,pt in enumerate(p):
        w=(p[min(j+1,len(p)-1)]-p[max(j-1,0)]).normalized()
        u=(u-w*u.dot(w)).normalized() if u is not None else w.orthogonal().normalized()
        yield pt,u,w.cross(u)
def sweep(points,r,mat,N=20,cap=False,arc=None,shaded=True):
    p=list(map(V,points))
    verts=[]; faces=[]
    for i,(pt,u,v) in enumerate(frames(p)):
        rad=r[i] if isinstance(r,list) else r
        for j in range(N):
            a=arc[0]+arc[1]*j/(N-1) if arc else 2*pi*j/N
            verts.append(pt+(u*cos(a)+v*sin(a))*rad)
        if i:
            for j in range(N-int(bool(arc))):
                h=(i-1)*N; k=(j+1)%N
                faces.append((h+j,h+k,h+N+k,h+N+j))
    add(verts,faces,mat,shaded)
    if cap:
        add(verts[:N],[list(range(N))[::-1]],mat)
        add(verts[-N:],[list(range(N))],mat)
def cyl(p,w,len_,r,m=steel,N=24,cap=True):
    d=V(w).normalized()*len_/2
    sweep([V(p)-d,V(p)+d],r,m,N,cap,shaded=N>8)
def ring(p,w,r,b,m=bright,N=36):
    w=V(w).normalized()
    sweep([V(p)+v*b*w for v in (-.5,-.5,.5,.5)],[r-b*.5,r,r,r-b*.5],m,N)
def bolt(p,w,r=.006):
    p=V(p);w=V(w).normalized()
    cyl(p,w,.35*r,r*1.37,steel,12)
    cyl(p+w*r*.54,w,r,r,bright,6)
def trace(kind,path,width=.008,passes=2):
    flows.append(dict(key=cur,kind=kind,r=width,p=[[round(c,5) for c in p] for p in smooth(path,passes)]))
def stream(kind,points,width=.0055):
    trace(kind,line(points,5),width,0)
def flex(path,r,mat=hose,passes=3):
    p=smooth(path,passes)
    lengths=[0]
    for a,b in zip(p,p[1:]):lengths.append(lengths[-1]+(b-a).length)
    count=max(3,int(lengths[-1]/.009))
    points=[];rads=[];i=0
    for j in range(count*3+1):
        d=lengths[-1]*j/(count*3)
        while lengths[i+1]<d and i<len(p)-2:i+=1
        points.append(p[i].lerp(p[i+1],(d-lengths[i])/(lengths[i+1]-lengths[i])))
        rads.append(r+(.0017 if j%3==1 else -.0005))
    sweep(points,rads,mat,16)
    for pts in (p,p[::-1]):
        w=(pts[1]-pts[0]).normalized()
        cyl(pts[0]+w*.009,w,.02,r+.002,steel,24,False)
        for d in (0,.016):ring(pts[0]+w*d,w,r+.003,.002)
        bolt(pts[0]+w*.01+Z*r,Z,.0036)
def outlet(p,w,r,mat):
    p=V(p);w=V(w).normalized()
    cyl(p-w*.013,w,.034,r*1.2,seal)
    ring(p,w,1.23*r,.006,mat)
    cyl(p+w*.005,w,.014,r*.94,metal)
    ring(p+w*.013,w,.93*r,.003,bright)
    cyl(p+w*.014,w,.002,r*.78,black)
    u=w.orthogonal().normalized();v=w.cross(u)
    for a in (-.42,0,.42):
        cyl(p+w*.016+u*(a*r),v,r*(1.47-abs(a)*.38),.0017,mat,8)

# Cylinders: number, side, station of the axis. The exhaust ports are 46 mm from the axis.
CYL=[(1,1,-92),(2,-1,-31),(3,1,90),(4,-1,151)]
MY,MZ=-390,215 # axis of the muffler
RUNS=[
    [(331,-150,-138),(338,-200,-114),(345,-248,-58),(326,-276,22),(290,-300,92),(240,-332,150),(196,-366,190),(152,MY+20,194)],
    [(-331,-150,15),(-336,-200,32),(-334,-254,84),(-292,-302,142),(-230,-342,180),(-152,MY+20,194)],
    [(331,-150,44),(336,-200,62),(334,-256,112),(292,-312,180),(240,-350,226),(196,-392,242),(152,MY-18,238)],
    [(-331,-150,197),(-336,-206,214),(-318,-276,240),(-260,-332,250),(-222,-358,250),(-190,-390,244),(-152,MY-18,238)]]
for (n,side,z),run in zip(CYL,RUNS):
    part('pipe'+str(n),'Exhaust pipe '+str(n),'exhaust','Stainless tubing carries exhaust from cylinder '+str(n)+'. The port flange seals against a gasket. The joint lets the hot pipe grow. The course of the pipe is illustrative.',mark(*run[3 if n%2 else 2]),place='engine')
    sweep(line(run),.021,bronze,24)
    d=z-46*side
    cyl(E(331*side,-151,d),Z,.007,.0245,metal)
    for y,l,m in [(-172,.026,steel),(-190,.007,metal)]:cyl(E(331*side,y,d),Z,l,.0238,m)
    for y in (-157,-187):ring(E(331*side,y,d),Z,.0252,.003,band)
    bolt(E(354*side,-172,d),X*side,.0045)
    for x in (163,178):
        end=E(x*side,run[-1][1]+(x-152)*.42,run[-1][2]-(x-152)*.1)
        ring(end,X,.0245,.004,steel)
    stream('gas',[(272*side,0,z-20*side),(308*side,-4,z-31*side),(328*side,-40,d)]+run+[(90*side,MY,MZ),(20*side,MY,MZ)],.0055)
M=E(0,MY,MZ)
part('muffler','Exhaust muffler','exhaust','All four pipes feed this single muffler below the engine. Heat passes through its wall to the separate air space under the shroud.',tuple(M),place='engine')
cyl(M,X,.312,.056,bronze,64)
for side in [-1,1]:
    p=M+X*side*.157
    cyl(p,X,.004,.057,steel,56)
    for r in (.050,.058):ring(p+X*side*.001,X,r,.0025,band,52)
    for y,z in [(MY+20,194),(MY-18,238)]:
        cyl(E(163*side,y,z),X,.018,.0235,bronze)
        ring(E(168*side,y,z),X,.025,.003,bright)
for k in range(6):
    ring(M+X*(-.125+.05*k),X,.057,.002,bronze,48)
part('outlet','Exhaust tail pipe','exhaust','The tail pipe runs aft below the engine and leaves behind the chin of the lower cowling, right of the centerline.',mark(95,-560,690),place='engine')
TAIL=[(88,MY-16,232),(96,-424,268),(97,-450,320),(95,-458,410),(95,-484,540),(95,-572,708)]
path=line(TAIL)
sweep(path,.033,bronze,36)
for q in (15,17):
    ring(path[q],path[q+1]-path[q],.036,.005,steel)
w=(path[-1]-path[-2]).normalized()
ring(path[-1],w,.034,.003,steel)
sweep([path[-1]-w*.085,path[-1]],.0305,black,32)
stream('gas',[(20,MY,MZ)]+TAIL+[(95,-650,850)],.009)
# Split shroud, folded seams and fasteners. Direct parametrization fixes shell angles.
SHELL=.076
for side in [1,-1]:
    part('shroud' if side>0 else 'lid','Heat exchanger shroud' if side>0 else 'Removable shroud half','jacket','A clamped outer shell directs separate air around the hot muffler. Select Section to expose the air space.',tuple(M+Y*side*SHELL),place='engine')
    for radius,mat in [(SHELL,metal),(SHELL-.002,steel)]:
        verts=[M+X*x+side*Y*radius*sin(pi*j/40)+Z*radius*cos(pi*j/40) for x in [-.142,.142] for j in range(41)]
        add(verts,[(i,i+1,i+42,i+41) for i in range(40)],mat,True)
    for z in [-1,1]:
        box(M+Y*side*.002+Z*(SHELL+.007)*z,(.284,.004,.018),steel)
        for j in range(7):bolt(M+Y*side*.005+Z*(SHELL+.008)*z+X*(j-3)*.042,Y*side,.0034)
    for x in [-.139,-.112,.112,.139]:
        sweep([M+X*x+Y*side*SHELL*sin(pi*j/40)+Z*SHELL*cos(pi*j/40) for j in range(41)],.0025,bright,8)
    for x in [-.142,.142]:
        vs=[M+X*x+side*Y*r*sin(pi*j/40)+Z*r*cos(pi*j/40) for r in [.056,SHELL] for j in range(41)]
        add(vs,[(i,i+1,i+42,i+41) for i in range(40)],metal)
    # Fresh air enters at the front right and leaves at the rear left.
    p=M+X*(.08 if side>0 else -.086)+Y*side*(SHELL+.013)
    cyl(p,Y,.036,.028 if side>0 else .031,steel,32,False)
    ring(p+Y*side*.012,Y,.030 if side>0 else .033,.003)
    ring(p-Y*side*.012,Y,.031 if side>0 else .034,.004,band)
IN,OUT=M+V((.08,SHELL+.022,0)),M+V((-.086,-SHELL-.022,0))
part('breach','Illustrative wall crack','fault','Possible exhaust entry through a damaged muffler wall. The red tracer identifies the modeled route only. It cannot measure CO exposure.',tuple(M+V((.002,.049,.032))),place='engine')
sweep([M+V((a,.0487,b)) for a,b in [(-.032,.029),(-.016,.025),(-.011,.034),(.005,.027),(.012,.033),(.027,.026)]],.0024,red,8)
trace('crack',[M+V(q) for q in [(.012,.003,.004),(.012,.046,.032),(.012,.056,.037)]],.0045)
part('annulus','Shroud air space','jacket','Air flows over the outside of the muffler and picks up heat. No exhaust belongs in this stream.',tuple(M+Z*.066),place='engine')
for sign in [-1,1]:
    path=[IN]+[M+V((.08-.166*(1-cos(t))/2,.066*cos(t),.066*sin(t)*sign)) for t in [i*pi/14 for i in range(15)]]+[OUT]
    trace('cold',path[:6],.0045);trace('heated',path[5:],.0045)

# The third outlet of the right inlet ends in a Y: one hose to the heat exchanger, one to the alternator.
SPLIT=(246,-164,-188)
part('adapter','Heater and alternator Y','heat','The right inlet’s auxiliary outlet feeds a Y connector. A large hose goes to the heat exchanger and a smaller branch serves the alternator.',mark(248,-108,-220),place='engine')
p=[(284,-26,-206),(264,-56,-222),(248,-108,-220),SPLIT]
sweep(line(p),.023,metal,28)
ring(E(*p[0]),X,.026,.004)
cyl(E(*SPLIT),V((0,-.5,-.87)),.05,.028,steel,28)
ring(E(*SPLIT)+V((0,-.012,-.021)),V((0,-.5,-.87)),.03,.004)
sweep(line([SPLIT,(242,-162,-150)]),.012,metal,20)
bolt(E(264,-56,-246),Y,.0045)
stream('aux',[(336,4,-460),(330,-4,-260)]+p)
p=[(247,-180,-178),(250,-216,-134),(240,-268,-56),(222,-300,20),(166,-346,86),(104,-380,112),(80,MY,120)]
flex(line(p),.026,passes=0)
stream('cold',[SPLIT]+p+[(80,MY,140)],.006)
part('alt','Alternator branch','heat','A smaller hose from the Y connector leads to the rear of the alternator. The belt drives the alternator at the front right of the engine.',mark(172,-188,-58),place='engine')
p=[(243,-163,-158),(240,-158,-134),(214,-166,-88),(172,-188,-58),(138,-198,-66),(128,-198,-98)]
flex(line(p),.014,passes=0)
stream('aux',[SPLIT]+p+[(126,-196,-130)],.004)
part('hose','Heater outlet hose','heat','The flexible hose takes warmed air from the rear shroud stub to the heat control valve.',mark(-98,-356,382),place='engine')
p=[(-86,MY,305),(-88,-386,338),(-98,-356,382),(-112,-318,416),(-117,-304,437)]
flex(line(p),.030,passes=0)
stream('heated',[(-86,MY,290)]+p+[(-117,-304,500)],.006)
for i,(key,y,title,info) in enumerate([('heatValve',-1.231,'Firewall heat valve','This flap sends heater air through the firewall or down to the cowling outlet. Intermediate positions split the flow.'),('distValve',-1.374,'Distribution valve','The second flap sends admitted air to the front canopy or the front and rear footwells.')]):
    center=V((-.117,y,.816));part(key,title,'valve',info,tuple(center))
    for sign in [-1,1]:
        x=sign*.048
        box(center+X*x,(.005,.121,.117),metal)
        for b in [-.047,.047]:
            for c in [-.045,.045]:
                bolt(center+V((x,b,c)),X*sign,.0042)
        for z in [-.056,.056]:box(center+Z*z+X*x*.5,(.049,.011,.004),steel)
    for x in [-.048,.048]:
        for z in [-.055,.055]:box(center+V((x,0,z)),(.008,.126,.008),bright)
    for z in [-.055,.055]:
        for yy in [-.06,.06]:box(center+V((0,yy,z)),(.101,.008,.008),bright)
    cyl(center,X,.157,.007,bright)
    part('distFlap' if i else 'heatFlap',title+' flap','valve',info,tuple(center),tuple(center))
    box(center,(.089,.107,.005),band)
    for b in [-.052,.052]:box(center+Y*b,(.089,.005,.008),seal)
    cyl(center-X*.064,X,.017,.013,bright)
    box(center-X*.066+Y*.03,(.006,.065,.014),band)
    bolt(center-X*.07+Y*.06,-X)
part('dump','Heater dump','valve','With cabin heat off, air from the exchanger leaves below the engine cowling.',(-.209,-1.228,.55))
p=[(-.15,-1.23,.804),(-.21,-1.227,.767),(-.219,-1.226,.644),(-.225,-1.247,.52)]
sweep(smooth(p),.028,metal)
ring(p[-1],Z,.03,.004)
trace('dump', [(-.117,-1.231,.816)]+p+[(-.226,-1.302,.393)],.006)
part('transfer','Firewall passage','valve','The heat valve meters the flow through the firewall to the distributor.',(-.117,-1.294,.816))
cyl((-.117,-1.303,.816),Y,.024,.04,steel)
ring((-.117,-1.311,.816),Y,.047,.007)
trace('admit',[(-.117,-1.225,.816),(-.117,-1.374,.816)],.007)
part('canopy','Canopy defrost','cabin','The dot setting directs heat to the front of the canopy. A middle position shares the supply with the footwells.',(0,-1.59,1.39))
p=[(-.117,-1.374,.816),(-.117,-1.374,.958),(0,-1.425,1.208),(0,-1.512,1.349),(0,-1.584,1.383)]
flex(p,.035);trace('glass',p,.009)
box((0,-1.596,1.39),(.636,.048,.026),warm)
for j in range(-4,5):
    x=.068*j
    box((x,-1.596,1.406),(.059,.028,.007),seal)
    for d in [-.01,0,.01]:box((x,-1.596+d,1.411),(.058,.002,.003),steel)
    if j%2==0:trace('glass',[(0,-1.596,1.39),(x,-1.596,1.408),(x,-1.691,1.514),(x,-1.99,1.67)],.007)
part('floor','Floor heat','cabin','The dash setting routes heater air to the pilots’ and passengers’ footwells.',(-.115,-1.947,.817))
p=[(-.117,-1.374,.816),(-.117,-1.46,.737),(0,-1.632,.718),(0,-2.741,.723)]
sweep(smooth(p),.032,warm)
trace('floor',p,.009)
for sign in [-1,1]:
    for i,y in enumerate([-1.69,-2.724]):
        p=[(0,y,.721),(sign*.136,y,.745),(sign*.156,y-.049,.819)]
        sweep(smooth(p),.022,warm)
        outlet(p[-1],(0,-.7,.65),.024,band)
        trace('floor',p+[(sign*.31,y-.261,.928)],.008)
# A lower left NACA inlet and collector feed the independent ventilation system.
part('naca','Left stub-wing inlet','vent','The standard fresh air supply enters below the left stub-wing leading edge. The collector feeds the front closing rib.',(-.82,-2.31,.625))
plate([(-.88,-2.5,.623),(-.768,-2.5,.623),(-.807,-2.23,.645),(-.848,-2.23,.645)],Z*.009,teal)
plate([(-.876,-2.475,.618),(-.78,-2.475,.618),(-.814,-2.247,.64),(-.841,-2.247,.64)],Z*.004,black)
box((-.741,-2.415,.686),(.266,.162,.11),blue)
for y in [-2.484,-2.353]:
    box((-.741,y,.686),(.276,.014,.115),metal)
    for x in [-.854,-.799,-.735,-.662]:bolt((x,y,.747),Z,.004)
trace('vent',[(-.821,-2.04,.612),(-.821,-2.39,.622),(-.793,-2.418,.699),(-.553,-2.418,.719)],.01)
part('cross','Cross duct','vent','A pipe across the fuselage connects the front closing ribs. Floor outlets and side ducts receive fresh air.',(0,-2.415,.701))
cyl((0,-2.415,.701),X,1.147,.038,blue)
for j in range(-3,4):ring((j*.17,-2.415,.701),X,.04,.008,steel)
trace('vent',[(-.555,-2.415,.701),(.572,-2.415,.701)],.009)
for sign in [-1,1]:
    p=[(sign*.318,-2.415,.704),(sign*.318,-1.91,.703),(sign*.318,-1.875,.799)]
    sweep(smooth(p),.024,blue)
    outlet(p[-1],Z,.031,teal)
    trace('vent',p+[(sign*.318,-1.95,.952)],.008)
part('sides','Side ducts','vent','The two side ducts feed adjustable cockpit vents and the roll bar.',(-.54,-2.32,1.011))
for sign in [-1,1]:
    p=[(sign*.55,-2.416,.703),(sign*.55,-2.415,.943),(sign*.552,-2.458,1.033),(sign*.55,-2.747,1.045)]
    sweep(smooth(p),.034,blue);trace('vent',p,.009)
    p=[(sign*.552,-2.457,1.026),(sign*.546,-1.988,1.041),(sign*.506,-1.884,1.13),(sign*.463,-1.925,1.183)]
    sweep(smooth(p),.031,blue)
    outlet(p[-1],(-sign*.78,-.53,.28),.032,teal)
    for y in [-2.338,-2.095,-2.639]:ring((sign*.55,y,1.036),Y,.036,.007,bright)
    trace('vent',p+[(sign*.294,-2.314,1.358)],.009)
part('roll','Roll bar outlets','vent','Four adjustable outlets in the roll bar supply the passengers. One slider in this lesson represents all fresh outlets.',(0,-2.754,1.72))
for sign in [-1,1]:
    p=[(sign*.55,-2.747,1.045),(sign*.566,-2.744,1.343),(sign*.476,-2.739,1.576),(sign*.313,-2.729,1.706),(0,-2.737,1.735)]
    sweep(smooth(p),.035,blue)
    trace('vent',p,.009)
    for x in [.12,.324]:
        h=1.721 if x<.2 else 1.663
        pt=(sign*x,-2.767,h)
        outlet(pt,(0,-.724,-.671),.026,steel)
        trace('vent',[pt,(sign*x,-2.963,h-.163),(sign*x,-3.218,h-.319)],.007)
part('aft','Baggage frame outlets','vent','Heated and fresh air exit via the baggage frame and rear fuselage, reaching the gap at the rudder.',(0,-3.828,1.027))
for sign in [-1,1]:
    for j in range(3):
        x=sign*(.16+j*.066)
        cyl((x,-3.82,1.025),Y,.02,.027,black)
        ring((x,-3.807,1.025),Y,.029,.006,steel)
    trace('exit',[(sign*.22,-3.396,1.229),(sign*.244,-3.823,1.021),(sign*.105,-4.461,1.061),(sign*.042,-7.56,1.04),(sign*.142,-7.949,1.003)],.01)
# Cooling baffle system. Keep the cylinders, ignition lines and crankcase visible.
# AMM 71-00-00 pp.2–4, 203–204, 71-10-00 pp.1–2 and 75-00-00 fig.1.
# Body frame: aircraft left is negative X, aircraft right positive X.
# Molded exterior and transitions are reconstructed, not dimensioned part data.
from math import atan2, copysign, sqrt
ivory=material('Painted cowling','eff3f5',.12,.29)
composite=material('Molded duct','96a7ad',.18,.49)
liner=material('Recessed throat','29313b',.09,.58)
shade1=material('Throat shadow','566170',.09,.55)
shade2=material('Deep throat shadow','313a49',.08,.64)
shadow=material('Internal shade','101823',.02,.8)
shadowEdge=material('Recess transition','172331',.03,.78)
dark=material('Seal channel','151d25',.12,.6)
def loop(x,y,z,w,h,p=2.0,tilt=0.,angle=0.,N=64):
    # Superellipses converge to rounded rectangles at the oil cooler.
    ring=[]
    for i in range(N):
        t=angle+i*2*pi/N
        u,v=cos(t),sin(t)
        size=(abs(u)**p+abs(v)**p)**(-1/p)
        ring.append(V((x+w*u*size,y+tilt*v*size,z+h*v*size)))
    return ring
def loft(contours,mat,closed=True):
    n=len(contours[0])
    assert all(len(x)==n for x in contours)
    verts=sum(contours,[])
    faces=[]
    for k in range(len(contours)-1):
        for i in range(n if closed else n-1):
            a,b=k*n+i,k*n+(i+1)%n
            faces.append((a,b,b+n,a+n))
    add(verts,faces,mat,True)
def rim(contour,r,mat):
    sweep(contour+[contour[0]],r,mat,8)
def cap(contour,mat):
    add(contour,[tuple(range(len(contour)))],mat)
# Opening data. The two mouths sit beside the spinner, with dissimilar throats.
L=(-.345,-.391,1.068,.097,.075,2.07)
R=(.345,-.391,1.068,.088,.082,2.45)
C=(0,-.477,.687,.05,.020,5.1)
def mouth(section,k=1,d=0):
    x,y,z,w,h,p=section
    return loop(x,y+d,z,w*k,h*k,p)
# No own shape: the aircraft page draws the cowling. This entry gives its texts.
part('cowlShell','Lower and upper cowling','nose','The two cooling mouths sit beside the spinner. The slot in the chin supplies the engine air filter. The propeller blades are hidden for inspection.',(.26,-.398,.866))
# Rounded composite lips and the rubber seals are separate from the metal baffle.
def rolled(sec):
    loft([mouth(sec,k,y) for k,y in [(1.25,-.007),(1.197,-.0083),(1.132,-.0103),(1.07,-.0094),(1.018,-.006),(.992,0),(.983,.006)]],ivory)
    loft([mouth(sec,.984,.006),mouth(sec,.96,-.004)],shade1)
    loft([mouth(sec,.96,-.004),mouth(sec,.945,-.023)],shade2)
    rim(mouth(sec,.954,-.021),.0038,seal)
# The mouths in the coordinates of the engine compartment: ellipses that droop to the outside.
from math import radians
DROOP=radians(-27)
def lip(s,k,z,lean=.27,grow=0):
    out=[]
    for i in range(65):
        a=2*pi*i/64
        x,y=(74*k+grow)*cos(a),(47*k+grow)*sin(a)
        out.append(E(s*(336+x*cos(DROOP)-y*sin(DROOP)),x*sin(DROOP)+y*cos(DROOP),z+lean*x))
    return out
def intake(s):
    # Rolled edge in the cowl, throat and the rubber seal towards the duct
    loft([lip(s,1,z,.27,g) for z,g in [(-262,13),(-271,9),(-276,4),(-274,0),(-264,-2)]],ivory)
    loft([lip(s,1,-264,.27,-2),lip(s,1,-240,.14,-2)],shade1)
    loft([lip(s,1,-240,.14,-2),lip(s,1,-212,-.13,0)],shade2)
    rim(lip(s,1.03,-214,-.13)[:-1],.006,seal)
    rim(lip(s,1.05,-206,-.13)[:-1],.0025,steel)
def ease(t):return t*t*(3-2*t)
def mix(a,b,t):return a+(b-a)*t
# Inside of the upper cowl above a point of the engine
def roof(x,z):return 232+.045*z-.0007*max(0,-z-50)**2-58*(abs(x)/400)**3.4
part('leftIn','Aircraft left inlet','inlet','The left inlet cools the engine. A rising duct passes over the front left cylinder into the space above all four cylinders.',mark(-336,0,-300),place='engine')
intake(-1)
trough=[]
for j in range(13):
    t=j/12;e=ease(t)
    z,l,r=mix(-206,-127,t),mix(-408,-378,e),mix(-264,-196,e)
    floor=mix(-50,109,t**1.35);row=[]
    for i in range(41):
        a=pi+pi*i/40
        x=(l+r)/2+(l-r)/2*cos(a)
        top=mix(20,roof(x,z)-26,e)
        row.append(E(x,mix(floor+mix(26,0,t)*(1-abs(sin(a))),top,max(0,1+sin(a))**.55),z))
    trough.append(row)
loft(trough,metal,False)
for i in (0,40):sweep([row[i] for row in trough],.006,seal,10)
for (n,side,z) in CYL:
    for d in (-22,22) if side<0 else (0,):
        if side<0:p=[(-336+d,4,-460),(-336+d,6,-214),(-318+d,120,-150),(-292+d,168,z-32),(-232+d,164,z-12+d)]
        else:p=[(-336,4,-460),(-332,14,-210),(-290,150,-130),(-160,196,-70),(40,200,z*.4),(190,184,z-22),(232,160,z-8)]
        stream('ramL',p)
part('rightIn','Aircraft right inlet','inlet','This inlet has three outlets. A small one supplies additional engine air, the large one feeds the oil cooler and the third supplies the heat exchanger, the alternator and the battery.',mark(336,0,-300),place='engine')
intake(1)
scoop=[lip(1,1.02,-212,-.13)]
inner=[lip(1,.97,-213,-.13)]
for x,y,z,w,h,q in [(338,-30,-203,66,20,.62),(352,-64,-199,56,19,.94),(378,-92,-190,44,24,1)]:
    for rows,k in ((scoop,1),(inner,.95)):
        rows.append([E(x+k*w*cos(a),y+k*h*sin(a)*(1-q)-k*w*cos(a)*.35,z+k*h*sin(a)*q) for a in [2*pi*i/64 for i in range(65)]])
loft(scoop,composite)
loft(inner,liner)

# A small upward passage beside the right front baffle and a large molded duct along the cowl.
# Paths indicate functions, not flow ratios.
part('assist','Additional engine air','inlet','A small outlet on the right supplies additional cooling air to the space above the cylinders.',mark(316,100,-208),place='engine')
p=[(322,30,-201),(318,66,-209),(316,100,-208),(314,122,-189)]
sweep(line(p),.0125,composite,20)
ring(E(*p[0]),Z,.0145,.004,steel)
ring(E(*p[-1]),Y,.0145,.005,seal)
stream('ramR',[(336,14,-460),(330,30,-212)]+p[1:]+[(306,144,-150),(290,162,-104),(250,152,-96)],.0048)
part('oilDuct','Integral oil cooler duct','inlet','The right inlet feeds a molded channel inside the lower cowling. A seal at its rear end meets the cooler on the engine mount. The shape of the duct is illustrative.',mark(420,-121,60),place='engine')
AT=(310,-205,362);TILT=-.38
def turned(x,y,z):
    # From the axes of the cooler to those of the engine
    return (AT[0]+x,AT[1]+y*cos(TILT)-z*sin(TILT),AT[2]+y*sin(TILT)+z*cos(TILT))
PATH=[(384,-94,-190),(404,-110,-168),(417,-116,-120),(420,-119,-20),(420,-128,110),(408,-156,196),(376,-200,254),(326,-229,296),turned(0,0,-33)]
def channel(path,shape,mat,grow=0):
    p=line(path,6);rows=[]
    for i,pt in enumerate(p):
        w=(p[min(i+1,len(p)-1)]-p[max(i-1,0)]).normalized()
        if i>len(p)-5:w=w.lerp(V((0,-cos(TILT),-sin(TILT))),1-(len(p)-1-i)/4).normalized()
        u=w.cross(Z).normalized();v=u.cross(w)
        a,b,e=shape(i/(len(p)-1))
        rows.append([pt+u*(a+grow)*x+v*(b+grow)*y for x,y in [(cos(t)*(abs(cos(t))**e+abs(sin(t))**e)**(-1/e),sin(t)*(abs(cos(t))**e+abs(sin(t))**e)**(-1/e)) for t in [2*pi*j/64 for j in range(65)]]])
    loft(rows,mat)
    return rows
def shape(t):
    k=ease(max(0,min(1,(t-.62)/.36)))
    return mix(.030,.081,k),mix(.034,.075,k),mix(2.2,7,k)
rows=channel(PATH,shape,composite)
channel(PATH,shape,liner,-.0025)
rim(rows[-1][:-1],.007,seal)
rim(rows[-5][:-1],.0025,metal)
for d in (-13,13):
    stream('oilAir',[(336+d,4,-460),(338+d,0,-222)]+[(x+d,y,z) for x,y,z in PATH[:-1]]+[turned(d*3,0,0),turned(d*3,-10,48),(296+d,-268,444),(214+d,-400,500),(168+d,-600,640)])
part('cooler','Oil cooler core','inlet','The cooler sits at the right rear, on brackets at the engine mount. Air passes across the fins. Engine oil travels in separate internal passages. The exact place is not in the documents used.',mark(310,-205,395),place='engine')
def turnedbox(x,y,z,w,h,d,mat):
    q=[E(*turned(x+a*w/2,y+b*h/2,z-d/2)) for a,b in [(-1,-1),(1,-1),(1,1),(-1,1)]]
    plate(q,E(*turned(0,0,d))-E(*turned(0,0,0)),mat)
AX=E(*turned(0,1,0))-E(*turned(0,0,0))
turnedbox(0,0,0,161,148,58,dark)
for i in range(33):turnedbox(-72+4.5*i,0,0,1.3,144,62,metal)
for j in range(9):turnedbox(0,-64+16*j,0,158,2,63,steel)
for side in [-1,1]:
    turnedbox(90*side,0,0,24,154,68,metal)
    turnedbox(0,79*side,0,208,6,72,steel)
    for y in (-60,60):
        turnedbox(106*side,y,0,20,24,6,steel)
        bolt(E(*turned(110*side,y,-4)),Y,.0045)
# From the fitting at the rear of the engine to the cooler, and from there up to the return fitting
for p in [[(38,-26,331),(50,-40,356),(92,-66,400),(150,-80,422),(200,-92,412),(256,-104,408),(330,-110,406),(386,-126,398),(404,-150,372)],
          [(400,-254,412),(386,-282,450),(284,-310,470),(182,-284,478),(128,-222,476),(86,-160,470),(24,-108,464),(-38,-52,454),(-62,0,446),(-70,66,424),(-73,93,372),(-73,96,323)]]:
    sweep(line(p),.0105,seal,14)
    q=line(p)
    for a,b in ((q[0],q[2]),(q[-1],q[-3])):cyl(a.lerp(b,.5),b-a,.022,.013,band,12)
part('batteryAir','Battery cooling','inlet','The right intake also supplies battery cooling. The battery sits forward of the firewall on the aircraft’s right. The dotted path indicates the destination only.',mark(330,-130,430),place='engine')
BAT=E(330,-130,497)
box(BAT-Z*.008,(.157,.124,.122),seal)
box(BAT+Z*.059,(.163,.126,.014),metal)
box(BAT-Z*.075,(.172,.126,.012),steel)
for x in [-.055,.055]:
    cyl(BAT+V((x,0,.075)),Z,.019,.011,red if x>0 else dark)
    box(BAT+V((x,.065,-.006)),(.012,.006,.142),steel)
# Firewall tray and bracing in the installation view.
for x in [-.066,.066]:
    box(BAT+V((x,-.065,-.006)),(.024,.005,.196),metal)
    for z in [-.095,.083]:bolt(BAT+V((x,-.061,z)),Y,.005)
    sweep(smooth([BAT+V(q) for q in [(x,-.003,.075),(x,-.014,.1),(x-.028,-.036,.106),(x-.062,-.052,.1)]]),.0045,seal,10)
stream('batteryAir',[(336,4,-460),(338,0,-222),(404,-60,-170),(436,-40,-60),(440,-30,160),(424,-60,300),(392,-84,380),(350,-100,428)],.0044)
# Recessed interior shadow at the cowl face is hidden in Section.
for sec,name in [(L,'shadowL'),(R,'shadowR')]:
    part(name,'Inlet interior','nose','Choose Section to inspect the passage behind the lip.',(sec[0],-.424,sec[2]))
    rolled(sec)
    cap(mouth(sec,.954,-.022),shadow)
part('induction','Lower center intake','nose','This opening supplies the engine air filter. Its flow is separate from cylinder cooling and cabin heat.',(0,-.465,.687))
rolled(C)
loft([mouth(C,.94,-.02),loop(0,-.578,.709,.054,.035,4),loop(0,-.602,.771,.058,.036,3.1,.035)],liner)
cap(mouth(C,.962,-.023),black)
trace('induct',[(0,-.32,.683),(0,-.46,.687),(0,-.577,.697),(0,-.605,.783)],.005)
def crankcase(x):
    x=abs(x);rows=[(0,154),(28,154),(52,140),(104,106),(129,58),(138,-30)]
    for (a,p),(b,q) in zip(rows,rows[1:]):
        if x<=b:return p+(x-a)/(b-a)*(q-p)
    return -40
def cover(d):
    # Edge around a rocker cover, which stays outside the baffle, with room for the plug boss at its front corner
    return -28 if abs(d)>77 else 108 if -74<d<-42 else rim_(abs(d))
def rim_(d):return 103 if d<28 else mix(103,90,(d-28)/28) if d<56 else mix(90,64,(d-56)/21)
def first(x,z):
    # Front right: over the bosses, the base and the barrel of cylinder 1
    d=84**2-(z+92)**2
    return 138 if x<140 else 96 if x<152 else sqrt(d)+3 if d>0 else -40
def rockers(a,b):return lambda x,z:cover(z-a) if cover(z-a)>-28 else cover(z-b)
WALLS=[
    ([(378,-188),(378,187)],rockers(-92,90)),
    ([(-378,247),(-378,-126)],rockers(-31,151)),
    ([(378,187),(132,187),(104,206),(-132,206),(-180,220),(-238,226),(-242,247),(-378,247)],lambda x,z:166 if abs(x)<18 else crankcase(x) if -128<x<132 else 96 if -152<x<0 else 62 if -246<x<0 else -40),
    ([(-196,-127),(-104,-127),(104,-127),(136,-142),(174,-188),(378,-188)],lambda x,z:first(x,z) if 50<x<176 else min(crankcase(x*1.3),130)+2 if abs(x)<104 else 56 if x>290 else -40)]
def way(points):
    out=[]
    for j,(a,b) in enumerate(zip(points,points[1:])):
        n=max(1,round(sqrt((b[0]-a[0])**2+(b[1]-a[1])**2)/8))
        for i in range(1 if j else 0,n+1):out.append((mix(a[0],b[0],i/n),mix(a[1],b[1],i/n)))
    return out
part('baffles','Cylinder baffles','cool','Sheet metal closes the space above the four cylinders at the front, the rear and the sides. The upper cowling closes it at the top. Air can only leave downwards, between the fins.',mark(378,150,70),place='engine')
for points,low in WALLS:
    p=way(points)
    loft([[E(x,low(x,z),z) for x,z in p],[E(x,roof(x,z)-26,z) for x,z in p]],metal,False)
    sweep([E(x,low(x,z),z) for x,z in p],.0018,bright,6)
# Sheets between the cylinders of a side and the tie rods underneath keep the air close to the fins.
for side,z in [(1,-1),(-1,60)]:
    loft([[E(x*side,y,z+d) for x in (158,304)] for d,y in [(-34,-108),(-14,-88),(0,-72),(14,-88),(34,-108)]],metal,False)
    ends=(-188,187) if side>0 else (-127,247)
    for x in (184,238):
        cyl((E(x*side,-112,ends[0])+E(x*side,-112,ends[1]))/2,Y,(ends[1]-ends[0])/1000,.0026,steel,10)
        for q in ends:box(E(x*side,-76,q),(.012,.002,.078),metal)
# Rubber grommets for cables, the drain of the flow divider and the leads of the upper plugs
for x,y,z,r,a in [(-168,199,217,8,Y),(-143,207,210,8,Y),(-66,196,206,7,Y),(262,136,188,15,Y),(-184,167,-127,8,Y),(-162,166,-127,8,Y),(-378,132,-21,9,X),(-378,132,161,9,X),(-199,-73,60,9,Z)]:
    ring(E(x,y,z),a,r/1000+.0025,.005,seal,24)
for n,side,z in CYL:
    for d in (-1,1):
        # Down between the fins, in front of and behind the barrel, and out below the cylinder
        down=[(236*side,176,z+30*d),(232*side,120,z+72*d),(226*side,0,z+80*d),(222*side,-84,z+70*d)]
        stream('use',down)
        stream('spent',[down[-1],(226*side,-150,z+60*d),(212*side,-250,max(z+130,160)),(190*side,-350,340),(168*side,-440,460),(156*side,-570,600)],.005)
part('seal','Rubber baffle seal','cool','Rubber strips close the gap to the upper cowling. The air pressure holds them against it. A displaced strip allows air to bypass the fins.',mark(-378,170,150),place='engine')
def strip(p):
    def lean(h,d):return [E(x-copysign(d*min(1,abs(x)/200),x),roof(x,z)-h,z+(d if z<0 else -d)*.8) for x,z in p]
    loft([lean(38,0),lean(22,0),lean(10,3),lean(3,12),lean(5,20)],seal,False)
    for x,z in p[::4]:bolt(E(x*1.004,roof(x,z)-31,z+(1 if z>0 else -1)),X*copysign(1,x) if abs(x)>377 else -Y*copysign(1,z),.0026)
GAP=(-60,70)
gaps=[]
for points,low in WALLS:
    p=way(points)
    if abs(points[0][0])==abs(points[1][0]) and len(points)==2:
        p.sort(key=lambda q:q[1])
        strip([q for q in p if q[1]<=GAP[0]+5]);strip([q for q in p if q[1]>=GAP[1]-5])
        gaps.append([q for q in p if GAP[0]-5<=q[1]<=GAP[1]+5])
    else:strip(p)
part('sealSegment','Seal gap location','cool','Remove this segment to see the bypass. Compare incoming air and useful fin flow.',mark(378,165,5),place='engine')
for p in gaps:strip(p)
part('bypass','Bypass path','fault','The colored path illustrates air escaping through a gap in the perimeter seal.',mark(-384,180,5),place='engine')
for side in [-1,1]:
    box(E(side*380,146,5),(.007,.13,.009),red)
    stream('bypass',[(300*side,176,-20),(376*side,178,0),(424*side,150,20),(440*side,-40,60),(410*side,-250,240),(300*side,-420,420),(236*side,-570,600)],.008)
for side,sec in [(-1,L),(1,R)]:
    title='Left' if side<0 else 'Right'
    part('block' if side<0 else 'rightBlock',title+' inlet restriction','fault','Red bars indicate a simulated partial obstruction on the aircraft’s '+title.lower()+' side.',(sec[0],-.377,sec[2]))
    for j in range(-3,4):
        box((sec[0]+j*sec[3]*.227,-.373,sec[2]),(.012,.006,sec[4]*(1.78-.07*j*j)),red)

import bmesh
for key,partdata in parts.items():
    if not partdata['verts']:continue
    pivot=V(partdata['pivot'])
    mesh=bpy.data.meshes.new(key)
    mesh.from_pydata([V(v)-pivot for v in partdata['verts']],[],partdata['faces'])
    material_names=list(dict.fromkeys(partdata['mat']))
    for name in material_names:mesh.materials.append(mats[name])
    for poly,m,f in zip(mesh.polygons,partdata['mat'],partdata['smooth']):
        poly.material_index=material_names.index(m);poly.use_smooth=f
    bm=bmesh.new();bm.from_mesh(mesh)
    bmesh.ops.recalc_face_normals(bm,faces=bm.faces[:])
    bm.to_mesh(mesh);bm.free();mesh.update()
    obj=bpy.data.objects.new(key,mesh)
    section=partdata['section']
    if section not in groups:
        groups[section]=bpy.data.collections.new(section.title())
        scene.collection.children.link(groups[section])
    groups[section].objects.link(obj)
    obj.location=pivot
    obj['assembly']=key
    obj['description']=partdata['info']
    obj['section']=section
    if section=='fault' or key in ['cowlShell','shadowL','shadowR']:obj.hide_render=True;obj.hide_set(True)
data={k:{a:b for a,b in d.items() if a in ['title','info','section','mark','place']} for k,d in parts.items()}
(out/'paths.json').write_text(json.dumps({'parts':data,'flows':flows},separators=(',',':')))
bpy.context.preferences.filepaths.save_version=0
def export(name,sections=None):
    for o in scene.objects:
        o.hide_set(False)
        o.select_set(not sections or (o['section'] in sections and o.name not in ['cowlShell','shadowL','shadowR']))
    bpy.ops.export_scene.gltf(filepath=str(out/(name+'.glb')),use_selection=True,export_extras=True,export_animations=False,export_materials='EXPORT')
    if sections:
        for o in scene.objects:
            o.hide_set(o['section']=='fault' or o.name in ['cowlShell','shadowL','shadowR'] or o['section'] not in sections)
            o.select_set(False)
        bpy.ops.wm.save_as_mainfile(filepath=str(out/(name+'.blend')),compress=True)
export('thermal')
export('DA40-Cabin',{'exhaust','jacket','heat','cabin','vent','valve','inlet','nose'})
export('DA40-Cooling',{'exhaust','jacket','heat','cool','inlet','nose'})
