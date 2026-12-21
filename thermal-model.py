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
def part(key,title,category,info,marker,pivot=(0,0,0)):
    global cur
    cur=key
    parts[key]={'title':title,'section':category,'info':info,'mark':marker,'pivot':pivot,'verts':[],'faces':[],'mat':[],'smooth':[]}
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
def trace(kind,path,width=.008):
    flows.append(dict(key=cur,kind=kind,r=width,p=[[round(c,5) for c in p] for p in smooth(path,2)]))
def flex(path,r,mat=hose):
    p=smooth(path)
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

# The bottom of each existing exhaust stub defines the top of its downpipe.
for i,y in enumerate([-.525,-.615,-.737,-.827]):
    side=1 if i%2==0 else -1
    x=side*.296; yy=-.938 if i<2 else -1.014
    path=[(x,y,.963),(x,y,.862),(side*(.344 if i<2 else .269),yy+.07,.702),(side*(.32 if i<2 else .249),yy,.659),(side*.178,yy,.659)]
    part('pipe'+str(i+1),'Downpipe '+str(i+1),'exhaust','Stainless tubing carries exhaust from cylinder '+str(i+1)+'. The port flange seals against a gasket. Paired expansion joints allow movement as the hot pipe grows.',path[2])
    sweep(smooth(path),.022,bronze,24)
    cyl((x,y,.952),Z,.005,.036,metal)
    cyl((x,y,.947),Z,.005,.035,band)
    for j in (-1,1):bolt((x+j*.029,y,.945),-Z,.006)
    for z in [.93,.918]:ring((x,y,z),Z,.023,.003)
    for xx in [.191,.222]:
        p=V((xx*side,yy,.659))
        for dx in [-.004,.004]:ring(p+X*dx,X,.031,.005,steel)
        for a in range(3):
            q=p+.03*(Y*cos(2*pi*a/3)+Z*sin(2*pi*a/3))
            cyl(q,X,.022,.0025,band,10)
            bolt(q+X*.007,X,.004);bolt(q-X*.007,-X,.004)
    trace('gas',path+[(0,yy,.659)],.006)
M=V((0,-.976,.659))
part('muffler','Exhaust muffler','exhaust','All four pipes feed this single muffler. Heat passes through its wall to the separate air space under the shroud.',tuple(M))
cyl(M,X,.36,.080,bronze,64)
for side in [-1,1]:
    p=M+X*side*.179
    cyl(p,X,.006,.081,steel,56)
    for r in (.074,.082):ring(p+X*side*.002,X,r,.003,band,52)
    for y in [-.038,.038]:
        cyl(p+Y*y,X,.02,.025,bronze)
        ring(p+Y*y+X*side*.006,X,.026,.003,bright)
for k in range(6):
    ring(M+X*(-.15+.06*k),X,.081,.002,bronze,48)
part('outlet','Rear-right exhaust outlet','exhaust','The exhaust outlet runs down through the lower cowling on the aircraft’s right side.',(.132,-1.094,.415))
path=[(.04,-.976,.66),(.04,-.976,.547),(.094,-1.035,.475),(.15,-1.141,.376)]
sweep(smooth(path),.036,bronze,36)
for h in (.579,.567):ring((.04,-.976,h),Z,.039,.005,steel)
w=(V(path[-1])-V(path[-2])).normalized()
ring(path[-1],w,.037,.003,steel)
sweep([V(path[-1])-w*.085,V(path[-1])],.033,black,32)
trace('gas',path+[(.206,-1.247,.277)],.009)
# Split shroud, folded seams and fasteners. Direct parametrization fixes shell angles.
for side in [1,-1]:
    part('shroud' if side>0 else 'lid','Heat exchanger shroud' if side>0 else 'Removable shroud half','jacket','A clamped outer shell directs separate air around the hot muffler. Select Section to expose the air space.',(0,-.976+side*.103,.659))
    for radius,mat in [(.104,metal),(.102,steel)]:
        verts=[M+X*x+side*Y*radius*sin(pi*j/40)+Z*radius*cos(pi*j/40) for x in [-.176,.176] for j in range(41)]
        add(verts,[(i,i+1,i+42,i+41) for i in range(40)],mat,True)
    for z in [-1,1]:
        box(M+Y*side*.002+Z*.112*z,(.356,.004,.021),steel)
        for j in range(9):bolt(M+Y*side*.005+Z*.113*z+X*(j-4)*.04,Y*side,.0036)
    for x in [-.174,-.132,.132,.174]:
        sweep([M+X*x+Y*side*.104*sin(pi*j/40)+Z*.104*cos(pi*j/40) for j in range(41)],.0028,bright,8)
    for x in [-.174,.174]:
        vs=[M+X*x+side*Y*r*sin(pi*j/40)+Z*r*cos(pi*j/40) for r in [.080,.104] for j in range(41)]
        add(vs,[(i,i+1,i+42,i+41) for i in range(40)],metal)
    p=M+Y*side*.126+X*side*.111
    cyl(p,Y,.064,.034,steel,32,False)
    ring(p+Y*side*.028,Y,.035,.003)
    ring(p-Y*side*.022,Y,.037,.004,band)
part('breach','Illustrative wall crack','fault','Possible exhaust entry through a damaged muffler wall. The red tracer identifies the modeled route only. It cannot measure CO exposure.',(.002,-.905,.704))
sweep([M+V((a,.069,b)) for a,b in [(-.032,.041),(-.016,.035),(-.011,.048),(.005,.038),(.012,.047),(.027,.036)]],.0026,red,8)
trace('crack',[(.012,-.972,.664),(.012,-.911,.704),(.012,-.897,.711)],.005)
part('annulus','Shroud air space','jacket','Air flows over the outside of the muffler and picks up heat. No exhaust belongs in this stream.',(0,-.976,.751))
for sign in [-1,1]:
    path=[(.111,-.817,.659)]+[(.112*cos(t),-.976+.092*cos(t),.659+.092*sin(t)*sign) for t in [i*pi/14 for i in range(15)]]+[(-.111,-1.137,.659)]
    trace('cold',path[:6],.0045);trace('heated',path[5:],.0045)

# Front right adaptor and branch line to alternator.
part('adapter','Right cowl air intake','heat','Outside air reaches a metal adapter at the right front of the cowling. A small branch supplies the alternator.',(.292,-.402,.854))
sweep([(.292,-.376,.854),(.292,-.408,.854),(.292,-.475,.854)],[.053,.049,.032],metal,40)
ring((.292,-.376,.854),Y,.055,.005)
cyl((.292,-.441,.854),Y,.009,.038,black)
p=[(.292,-.475,.854),(.24,-.579,.794),(.128,-.664,.721),(.111,-.732,.659),(.111,-.823,.659)]
flex(p,.031)
trace('cold',[(.292,-.295,.854),(.292,-.424,.854)]+p,.006)
part('alt','Alternator branch','heat','A smaller hose from the intake adapter leads to the rear of the alternator.',(.177,-.505,.869))
p=[(.284,-.433,.854),(.217,-.437,.881),(.201,-.55,.875),(.155,-.55,.866)]
flex(p,.013)
cyl((.154,-.497,.866),Y,.113,.051,metal)
for j in range(7):ring((.154,-.535+j*.014,.866),Y,.053,.004,steel)
cyl((.154,-.426,.866),Y,.03,.028,seal)
trace('cold',p,.004)
part('hose','Heater outlet hose','heat','The flexible hose takes warmed air from the rear shroud stub to the heat control valve.',(-.123,-1.165,.702))
p=[(-.111,-1.128,.659),(-.111,-1.183,.659),(-.117,-1.187,.754),(-.117,-1.191,.815)]
flex(p,.031)
trace('heated',p,.006)
for i,(key,y,title,info) in enumerate([('heatValve',-1.196,'Firewall heat valve','This flap sends heater air through the firewall or down to the cowling outlet. Intermediate positions split the flow.'),('distValve',-1.34,'Distribution valve','The second flap sends admitted air to the front canopy or the front and rear footwells.')]):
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
part('dump','Heater dump','valve','With cabin heat off, air from the exchanger leaves below the engine cowling.',(-.209,-1.193,.55))
p=[(-.15,-1.195,.804),(-.21,-1.192,.767),(-.219,-1.191,.644),(-.225,-1.212,.52)]
sweep(smooth(p),.028,metal)
ring(p[-1],Z,.03,.004)
trace('dump', [(-.117,-1.196,.816)]+p+[(-.226,-1.267,.393)],.006)
part('transfer','Firewall passage','valve','The heat valve meters the flow through the firewall to the distributor.',(-.117,-1.26,.816))
cyl((-.117,-1.268,.816),Y,.068,.04,steel)
ring((-.117,-1.25,.816),Y,.047,.007)
trace('admit',[(-.117,-1.19,.816),(-.117,-1.34,.816)],.007)
part('canopy','Canopy defrost','cabin','The dot setting directs heat to the front of the canopy. A middle position shares the supply with the footwells.',(0,-1.59,1.39))
p=[(-.117,-1.34,.816),(-.117,-1.34,.958),(0,-1.425,1.208),(0,-1.512,1.349),(0,-1.584,1.383)]
flex(p,.035);trace('glass',p,.009)
box((0,-1.596,1.39),(.636,.048,.026),warm)
for j in range(-4,5):
    x=.068*j
    box((x,-1.596,1.406),(.059,.028,.007),seal)
    for d in [-.01,0,.01]:box((x,-1.596+d,1.411),(.058,.002,.003),steel)
    if j%2==0:trace('glass',[(0,-1.596,1.39),(x,-1.596,1.408),(x,-1.691,1.514),(x,-1.99,1.67)],.007)
part('floor','Floor heat','cabin','The dash setting routes heater air to the pilots’ and passengers’ footwells.',(-.115,-1.947,.817))
p=[(-.117,-1.34,.816),(-.117,-1.44,.737),(0,-1.632,.718),(0,-2.741,.723)]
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
part('inlets','Cooling inlet ducts','cool','Ram air enters the cowling and passes through the front baffle ducts into the space above the cylinders.',(-.316,-.395,1.172))
for side in [-1,1]:
    # Oval rolled edge, recessed throat and flared guide.
    def oval(y,rx,rz,h):
        return [V((side*.31+cos(a*pi/24)*rx,y,h+sin(a*pi/24)*rz)) for a in range(49)]
    a=oval(-.369,.121,.067,1.162);b=oval(-.445,.125,.079,1.188)
    add(a+b,[(i,i+1,i+50,i+49) for i in range(48)],metal,True)
    sweep(a,.006,bright,10);sweep(b,.004,metal,10)
    plate([(side*.183,-.435,1.107),(side*.432,-.435,1.107),(side*.433,-.477,1.181),(side*.183,-.477,1.181)],Z*.004,metal)
    for dx in [-.06,0,.06]:
        trace('ram',[(side*(.31+dx),-.241,1.154),(side*(.31+dx),-.417,1.166),(side*(.302+dx),-.525,1.312),(side*(.30+dx),-.878,1.344)],.0055)
part('baffles','Cylinder baffles','cool','Sheet-metal baffles direct incoming air over the cylinder banks. The upper cowling closes the top of the plenum.',(.435,-.712,1.282))
for side in [-1,1]:
    rear=-.918 if side==1 else -1.001
    # Contoured side rail above rocker covers and rear upstand.
    xx=side*.427
    plate([(xx,-.43,1.205),(xx,-.535,1.258),(xx,rear+.08,1.266),(xx,rear,1.19),(xx,rear,1.322),(xx,-.53,1.31),(xx,-.43,1.269)],X*side*.005,metal)
    box((side*.286,rear,1.226),(.296,.006,.211),metal)
    for j in range(10):bolt((xx+side*.005,-.51+(rear+.54)*j/9,1.29),side*X,.004)
    for j in range(4):
        h=1.166+.037*j
        cyl((.261*side,rear,h),Y,.018,.013,seal,20)
        cyl((.261*side,rear,h),Y,.019,.007,black,16)
    for j in range(7):bolt((side*(.161+.042*j),rear-.006,1.306),-Y,.004)
    for y in ([-.559,-.771] if side==1 else [-.649,-.861]):
        x=side*.232
        for dy in [-.094,.086]:
            path=[(x,y+dy,1.326),(x,y+dy,1.211),(side*.199,y+dy,1.02),(side*.227,y+dy,.95)]
            trace('use',path,.0055)
            trace('spent',[path[-1],(side*.39,y+dy-.09,.833),(side*.376,-1.016,.716),(side*.292,-1.229,.483),(side*.288,-1.408,.402)],.005)
part('seal','Rubber baffle seal','cool','Rubber strips close the gap to the upper cowling. A displaced strip allows air to bypass the fins.',(.43,-.576,1.33))
for side in [-1,1]:
    rear=-.918 if side==1 else -1.001
    box((.288*side,rear,1.346),(.302,.017,.039),seal)
    xx=side*.427
    for a,b in [(-.446,-.628),(-.792,rear)]:
        box((xx,(a+b)/2,1.32),(.013,abs(a-b),.044),seal)
        box((xx+side*.008,(a+b)/2,1.305),(.003,abs(a-b),.01),steel)
part('sealSegment','Seal gap location','cool','Remove this segment to see the bypass. Compare incoming air and useful fin flow.',(.427,-.703,1.32))
for side in [-1,1]:
    box((side*.427,-.71,1.32),(.013,.164,.044),seal)
    box((side*.435,-.71,1.305),(.003,.164,.01),steel)
part('bypass','Bypass path','fault','The colored path illustrates air escaping through a gap in the perimeter seal.',(-.442,-.702,1.337))
for side in [-1,1]:
    box((side*.43,-.708,1.3),(.012,.164,.011),red)
    trace('bypass',[(side*.31,-.7,1.33),(side*.471,-.718,1.33),(side*.476,-.77,1.036),(side*.44,-1.078,.789),(side*.308,-1.27,.45)],.008)
part('block','Inlet restriction','fault','The red insert represents an obstructed intake. There is less incoming air to distribute across both banks.',(-.31,-.366,1.15))
for side in [-1,1]:
    for j in range(7):
        box((side*.31+(j-3)*.026,-.376,1.162),(.017,.007,.12-abs(j)*.014),red)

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
    if section=='fault':obj.hide_render=True;obj.hide_set(True)
data={k:{a:b for a,b in d.items() if a in ['title','info','section','mark']} for k,d in parts.items()}
(out/'paths.json').write_text(json.dumps({'parts':data,'flows':flows},separators=(',',':')))
bpy.context.preferences.filepaths.save_version=0
def export(name,sections=None):
    for o in scene.objects:
        o.hide_set(False)
        o.select_set(not sections or o['section'] in sections)
    bpy.ops.export_scene.gltf(filepath=str(out/(name+'.glb')),use_selection=True,export_extras=True,export_animations=False,export_materials='EXPORT')
    if sections:
        for o in scene.objects:
            o.hide_set(o['section']=='fault' or o['section'] not in sections)
            o.select_set(False)
        bpy.ops.wm.save_as_mainfile(filepath=str(out/(name+'.blend')),compress=True)
export('thermal')
export('DA40-Cabin',{'exhaust','jacket','heat','cabin','vent','valve'})
export('DA40-Cooling',{'exhaust','jacket','heat','cool'})
