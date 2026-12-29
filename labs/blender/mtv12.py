"""Shared constant-speed rotor for the propeller and governor lessons.

Layout follows MT E-124 issue 75, §§4.1–4.5, MTV-12 section p.53.
EVA FCTM Rev 10 §1.3 fixes diameter and the 75% pitch reference. All
other profiles, colours, section cuts and internal dimensions illustrate
the arrangement and are not part drawings or an installation specification.
"""
from parts import (part, obj, axis, spring, roundring, screwset, HUB, SHAFT,
                   ROOTS, EXT, HX, R, PIN_MID, travel)
from geometry import Vector, TAU, X, Y, Z
from mathutils import Quaternion
from math import cos, sin, pi, radians, sqrt

# Station, half chord, half thickness, twist relative to 75% R, sweep.
SECTIONS=[(130,44,43,36,0),(170,47,37,35,0),(205,53,30,33,0),
          (258,62,23,28,2),(318,73,17,23,6),(411,79,13,16,11),
          (533,77,10,8,12),(686.25,68,8,0,9),(796,58,6,-5,4),
          (871,45,4.7,-8,-8),(890,38,4,-8.8,-13),(904,29,3,-9.4,-20),
          (911,19,2,-9.7,-24),(914,10,1.6,-9.9,-26),(915,1,.45,-10,-27)]

def section(r):
    for lo, hi in zip(SECTIONS, SECTIONS[1:]):
        if r<=hi[0]: break
    u=(r-lo[0])/(hi[0]-lo[0])
    half,thick,twist,sweep=[a+(b-a)*u for a,b in zip(lo[1:],hi[1:])]
    tilt=Quaternion(Z,radians(PIN_MID+twist))
    points=[]
    for k in range(64):
        a=TAU*k/64
        x=.5+.5*sin(a)
        # Round shank blending to a cambered section with a thin trailing edge.
        b=min(1,max(0,(r-160)/155))
        h=(.2969*sqrt(x)-.126*x-.3516*x*x+.2843*x**3-.1036*x**4)*16.67
        h=(1-b)*cos(a)+b*(h*(1 if cos(a)>0 else -1)+.22*4*x*(1-x))
        points.append(tilt @ Vector((thick*h,half*sin(a)+sweep,r)))
    return points

def foil(p,lo,hi):
    last=None
    radii=sorted({lo,hi,*range(lo,hi,8),*[x[0] for x in SECTIONS if lo<x[0]<hi],*[x for x in [802,823,850,866,893] if lo<x<hi]})
    for r in radii:
        ids=p.loop(section(r))
        if last is not None:
            for k in range(64):
                m='Blade'
                if r>802 and r<=823 or r>850: m='Stripe'
                if 866<r<=893: m='Vermilion'
                if 43<=k<=54: m='Bright edge' if r>335 else 'Graphite'
                p.face((last[k-1],last[k],ids[k],ids[k-1]),m,True)
        elif lo==130: p.face(ids[::-1],'Blade')
        last=ids
    if hi==915:p.face(ids,'Blade')

def sphere(p,c,r):
    rows=[]
    for j in range(11):
        t=pi*((j+.012)/10.024-.5)
        rows.append(p.loop([c+Vector((cos(t)*cos(k*TAU/16),cos(t)*sin(k*TAU/16),sin(t)))*r for k in range(16)]))
    for a,b in zip(rows,rows[1:]):p.link(a,b,'Chromium',True)
    p.face(rows[0][::-1],'Steel');p.face(rows[-1],'Steel')

def blade(i,rotor,carrier):
    num=str(i+1)
    station=axis('Blade_station_'+num,ROOTS,'bearing',(HX,0,0),rotor)
    station.rotation_euler.x=i*TAU/3
    p=part('Pitch_bearing_'+num,ROOTS,'bearing')
    # Window through the outboard lip of the socket.
    cut=(-.18,pi+.18)
    p.wheel((0,0,0),'z',[(60,65),(85,67),(99,63),(114,62),(118,59),
        (118,52),(103,52),(101,55),(76,55),(68,50),(60,50)],'Cast alloy',64,cut,'Section')
    p.tube((0,0,89),'z',58,21,'Steel',64,53,1,cut,'Bright edge')
    for z in (74,105,115):
        p.tube((0,0,z),'z',66 if z<110 else 63,3,'Nickel',64,59,.75,cut,'Steel')
    obj(p,parent=station)
    p=part('Retention_balls_'+num,ROOTS,'race')
    for k in range(26):
        a=TAU*k/26
        sphere(p,Vector((49*cos(a),49*sin(a),89)),5.7)
    obj(p,parent=station)
    p=part('Blade_root_'+num,ROOTS,'blade')
    foil(p,130,300)
    root=obj(p,(0,0,0),'pitch',station)
    p=part('Blade_tip_'+num,EXT,'blade');foil(p,300,915);obj(p,parent=root)
    p=part('Blade_ferrule_'+num,ROOTS,'ferrule')
    p.wheel((0,0,0),'z',[(59,38),(64,46),(74,47),(77,42),(99,42),(105,48),
        (124,49),(133,47),(139,46),(139,42),(73,35),(70,1),(59,1)],'Steel',72)
    for z,m in [(104,'Hose'),(110,'Nickel'),(127,'Chromium'),(137,'Rubber')]:
        p.tube((0,0,z),'z',50,4,m,64,44,1)
    for side in (0,pi):
        for z in (79,99):
            p.tube((0,0,z),'z',49,9,'Bright edge',40,42,1.6,(side+.018,side+pi-.018),'Steel')
    for k in range(10):
        a=TAU*k/10
        p.bolt((40*cos(a),40*sin(a),66),'z',3,'Nickel',-1)
    obj(p,parent=root)
    p=part('Pitch_pin_'+num,ROOTS,'pin')
    p.tube((0,-R,51),'z',7.1,29,'Coral',40,0,.8)
    p.tube((0,-R,37),'z',6.8,2,'Nickel',40,0,.5)
    obj(p,parent=root)
    # The block translates axially with the piston. The pin can slide
    # transversely over its small arc as the blade turns.
    block=axis('Slide_station_'+num,HUB,'yoke',(HX,0,0),carrier)
    block.rotation_euler.x=i*TAU/3
    p=part('Pitch_block_'+num,HUB,'yoke')
    for side in (-1,1):
        p.block((side*10.8,-R,47),(6,28,18),'Stripe',1.4,.6)
        p.block((0,-R+side*11.5,47),(16,5,18),'Stripe',1.4,.6)
        p.block((side*17.5,-R,44),(7,32,19),'Gold',2,.7)
        p.bar((side*17.5,-R,42),(side*17.5,-10,20),6.5,'Gold',20)
    obj(p,parent=block)

def spinner(rotor):
    p=part('Rear_bulkhead',EXT,'backplate')
    p.wheel((0,0,0),'x',[(70,185),(77,187),(95,187),(95,182),(78,182),
        (88,120),(91,83),(87,83),(84,119),(72,175)],'Aluminum',100)
    roundring(p,(79,0,0),'x',186,2,'Graphite',100)
    screwset(p,(87,0,0),'x',96,6,4)
    obj(p,parent=rotor)
    p=part('Front_support',EXT,'support')
    p.wheel((0,0,0),'x',[(257,88),(263,131),(257,157),(270,157),(270,152),
        (268,130),(263,89),(263,67),(257,67)],'Steel',96)
    screwset(p,(263,0,0),'x',79,6,4)
    roundring(p,(264,0,0),'x',156,2,'Rubber',96)
    obj(p,parent=rotor)
    p=part('Spinner_dome',EXT,'spinner')
    # The aft band is interrupted at the three shanks. The front dome is continuous.
    for i in range(3):
        a=pi/2+i*TAU/3
        p.wheel((0,0,0),'x',[(78,190),(125,186),(190,177),(245,166),(258,163),
             (258,160),(245,163),(190,174),(125,183),(78,187)],'Stripe',60,
             (a+.332,a+TAU/3-.332),'Nickel')
        p.wheel((0,0,0),'x',[(78,189),(122,185),(135,183),(135,180),(122,182),(78,186)],
             'Stripe',24,(a-.332,a+.332),'Nickel')
        for da in (-.329,.329):
            ray=Vector((0,cos(a+da),sin(a+da)))
            p.bar(135*X+183*ray,258*X+162*ray,2.3,'Graphite')
        for da in [-.21,.21]:
            ray=Vector((0,cos(a+da),sin(a+da)))
            p.bar(123*X+184*ray,123*X+187*ray,3,'Nickel')
    profile=[(258,163),(274,159),(298,151),(333,137),(365,121),(409,96),
             (451,68),(489,39),(501,28),(508,19),(511,11),(512,3),(512,.2)]
    p.wheel((0,0,0),'x',profile+[(x-2,max(.08,r-2.6)) for x,r in profile[::-1]],'Stripe',120)
    for x,r,count in [(86,189.4,18),(263,161.95,9)]:
        for j in range(count):
            a=(j+.5)*TAU/count
            ray=Vector((0,cos(a),sin(a)))
            p.bar(x*X+(r-1)*ray,x*X+(r+1.2)*ray,3.3,'Nickel')
            p.bar(x*X+(r+1.2)*ray,x*X+(r+1.5)*ray,1.4,'Graphite',6)
    obj(p,parent=rotor)

def propeller():
    rotor=axis('Propeller_rotor',HUB,'hub',(0,0,0))
    open_arc=(-pi/2-.05,pi/2+.05)
    p=part('Hollow_crankshaft',SHAFT,'shaft')
    p.wheel((0,0,0),'x',[(-115,41),(19,41),(38,56),(51,80),(71,80),(71,17),(-115,17)],
            'Steel',72,open_arc,'Bright edge')
    for x in (-100,-47,9):p.tube((x,0,0),'x',45,9,'Nickel',64,40,1,open_arc)
    for k in range(6):
        a=(k+.5)*TAU/6
        v=Vector((0,61*cos(a),61*sin(a)))
        p.tube(62*X+v,'x',6,79,'Steel',24)
        p.bolt(47*X+v,'x',10,'Nickel',-1)
    obj(p,parent=rotor)
    p=part('Oil_bore',SHAFT,'line')
    p.tube((-13,0,0),'x',15,204,'Trapped oil',36);obj(p,parent=rotor)
    p=part('Cut_hub',HUB,'hub')
    p.wheel((0,0,0),'x',[(71,78),(82,84),(99,85),(117,91),(151,98),
        (198,103),(230,96),(263,89),(279,73),(286,67),(286,15),(275,15),
        (275,53),(230,61),(210,74),(151,74),(126,60),(89,60),(89,17),(71,17)],
        'Cast alloy',100,open_arc,'Section')
    for x,r in [(82,85),(106,89),(262,90),(281,73)]:
        p.tube((x,0,0),'x',r+1,4,'Bright edge',76,r-5,.8,open_arc)
    obj(p,parent=rotor)
    p=part('Servo_cylinder',HUB,'cylinder')
    p.tube((107,0,0),'x',63,40,'Nitrided steel',72,58,.7,open_arc)
    obj(p,parent=rotor)
    p=part('Servo_oil',HUB,'chamber')
    p.tube((16,0,0),'x',57,32,'Trapped oil',56)
    obj(p,(89,0,0),'volume',rotor)
    p=part('Piston',HUB,'piston')
    p.tube((0,0,0),'x',57.8,18,'Aqua',72,0,1.5)
    p.tube((0,0,0),'x',58.3,3.5,'Hose',72,53,.4)
    p.tube((49,0,0),'x',24,86,'Chromium',48,0,2)
    p.tube((87,0,0),'x',45,9,'Aqua',64,0,1.5)
    p.tube((144,0,0),'x',12,125,'Steel',42,0,1)
    for k in range(11):
        p.tube((184+k*2.1,0,0),'x',12.5,1,'Nickel',40,11,.2)
    for x in (174,184):p.tube((x,0,0),'x',20,9,'Nickel',6,11,1)
    obj(p,(130,0,0),'piston',rotor)
    p=part('Spring_guide',HUB,'stops')
    p.tube((259,0,0),'x',18,37,'Steel',56,13,1,open_arc)
    p.tube((278,0,0),'x',40,7,'Nickel',64,16,1,open_arc)
    obj(p,parent=rotor)
    spring('Hub_spring',HUB,'returnSpring',(222,0,0),'x',32,4.4,3.6,52,'hubSpring',rotor)
    carrier=axis('Pitch_yoke',HUB,'yoke',(0,0,0),rotor)
    carrier['drive']='yoke'
    for i in range(3):blade(i,rotor,carrier)
    spinner(rotor)
