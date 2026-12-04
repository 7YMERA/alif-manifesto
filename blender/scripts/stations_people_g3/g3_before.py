import bpy, math, random
from lib import *
OUT="/home/user/alif-manifesto"
bpy.ops.wm.read_factory_settings(use_empty=True)
spec=[("Asphalt","#56585B",0,0.95),("Bay_Lines","#CFCDC6",0,0.9),("Store_Cladding","#B9B0A0",0,0.9),
("Store_Roof","#8E9094",0.2,0.8),("Sign","#6E7276",0,0.6),("Car_Blocks","#8A8E92",0.2,0.6),
("Poles","#7D8286",0.5,0.5),("Fence","#36393C",0.4,0.6)]
mats=[mk_mat(*a) for a in spec]
mats.append(mk_mat("Sign_Text","#FFFFFF",0,0.6))
b=B(mats); rnd=random.Random(5)
SX0,SX1,SF0,SF1=-6,54,0,38
# asphalt
b.box((0,0,0.03),(110,80,0.06),"Asphalt")
# cracks
for i in range(46):
    x=rnd.uniform(-46,46); f=rnd.uniform(-33,33)
    if SX0<x<SX1 and SF0<f<SF1: continue
    a=rnd.uniform(0,6.28)
    for k in range(3):
        L=rnd.uniform(1.5,4)
        b.box((x,f,0.065),(L,0.06,0.005),"Fence",rot=(0,0,a))
        x+=L*math.cos(a)*0.9; f-=L*math.sin(a)*0.9; a+=rnd.uniform(-0.8,0.8)
# bay lines
def bays(xs0,xs1,rows):
    x=xs0
    while x<=xs1+0.01:
        for f0 in rows:
            b.box((x,f0+2.5,0.07),(0.12,5.0,0.006),"Bay_Lines")
        x+=2.6
    for f0 in rows:
        b.box(((xs0+xs1)/2,f0,0.07),(xs1-xs0,0.12,0.006),"Bay_Lines")
        b.box(((xs0+xs1)/2,f0+5,0.07),(xs1-xs0,0.12,0.006),"Bay_Lines")
bays(-52,52,[-39,-34,-22,-17])
bays(-52,-10,[2,7,19,24])
bays(-52,-10,[-5]) if False else None
bays(-4,52,[-12]) if False else None
# store
b.box(((SX0+SX1)/2,(SF0+SF1)/2,5.5),(SX1-SX0,SF1-SF0,11),"Store_Cladding")
b.box(((SX0+SX1)/2,(SF0+SF1)/2,11.1),(SX1-SX0+0.4,SF1-SF0+0.4,0.4),"Store_Roof")
for i in range(5): b.box((SX0-0.01,19,2.0+0.0),(0.02,0.1,0.1),"Fence") if False else None
for i in range(14):
    ax=SX0+6+(i%7)*7.5; af=6+(i//7)*22+rnd.uniform(-3,3)
    b.box((ax,af,12.3),(3.0,2.2,1.4),"Poles"); b.box((ax,af,13.1),(2.6,1.8,0.2),"Fence")
# glazing strip + entrance canopy (front -X)
b.box((SX0-0.05,19,1.8),(0.12,10,3.2),"Fence")
b.box((SX0-2.2,19,3.6),(4.4,13,0.3),"Store_Roof")
for f in (13,25): b.box((SX0-4.0,f,1.8),(0.25,0.25,3.6),"Poles")
# sign
b.box((SX0-0.15,19,9.0),(0.3,18,2.6),"Sign")
b.add_mesh(fit_text("HYPERMARKET",15.5),"Sign_Text",Matrix.Translation(P(SX0-0.32,19,9.0))@Matrix(((0,0,-1,0),(-1,0,0,0),(0,1,0,0),(0,0,0,1))))
# cars (14)
def car(x,f):
    b.box((x,f,0.65),(1.8,4.3,0.8),"Car_Blocks"); b.box((x,f-0.2,1.3),(1.6,2.3,0.6),"Car_Blocks")
cx=lambda i:-50+2.6*i+1.3
for i in range(10,16): car(cx(i),21.5)
for i in range(10,14): car(cx(i),26.5)
for i in range(12,16): car(cx(i),9.5)
# light poles
def pole(x,f):
    b.cyl((x,f,0),(x,f,9.0),0.14,0.1,"Poles",5); b.box((x+0.8,f,9.1),(1.8,0.25,0.12),"Poles"); b.box((x+1.5,f,8.95),(0.7,0.35,0.15),"Poles")
for x in range(-48,52,16): pole(x,-25.5); pole(x,-8.5)
for x in (-48,-31,-14): pole(x,15.5); pole(x,32.5)
# guard booth + barrier at street entrance
b.box((-51.5,-22,1.4),(2.6,2.6,2.8),"Store_Cladding"); b.box((-51.5,-22,2.9),(3.2,3.2,0.2),"Store_Roof")
b.box((-51.5,-22,1.6),(2.0,0.05,1.0),"Fence") if False else None
b.cyl((-53.5,-25,0),(-53.5,-25,1.1),0.1,0.1,"Poles",5)
b.box((-53.5,-27.5,1.05),(0.1,5.0,0.12),"Bay_Lines")
# chain-link fence: street side (gap at entrance f -29..-22) and south edge
def fence_run(p0,p1,gap=None):
    (x0,f0),(x1,f1)=p0,p1; L=math.hypot(x1-x0,f1-f0); n=int(L/3)
    dx,df=(x1-x0)/L,(f1-f0)/L
    t=0
    while t<=L+0.01:
        x,f=x0+dx*t,f0+df*t
        if not(gap and gap[0]<=(f if dx==0 else x)<=gap[1]):
            b.cyl((x,f,0),(x,f,2.2),0.05,0.05,"Fence",4)
        t+=3
    t=0.4
    while t<L:
        x,f=x0+dx*t,f0+df*t
        if not(gap and gap[0]<=(f if dx==0 else x)<=gap[1]): b.box((x,f,1.1),(0.03 if dx else 0.03,0.03,2.0),"Fence")
        t+=0.8
    for z in (0.15,1.1,2.2): b.box(((x0+x1)/2,(f0+f1)/2,z),((abs(x1-x0) or 0.04),(abs(f1-f0) or 0.04),0.04),"Fence") if gap is None else None
fence_run((-54.9,-39.9),(-54.9,39.9),gap=(-29,-22))
fence_run((-54.9,-39.9),(54.9,-39.9))
for z in (0.15,1.1,2.2):
    b.box((-54.9,-34.45,z),(0.04,10.9,0.04),"Fence"); b.box((-54.9,8.45,z),(0.04,62.9,0.04),"Fence")
finish(b,"KL_G3_Before",mats,OUT+"/blender/kl_g3_before.blend",OUT+"/assets/models/kl_g3_before.glb",centre_xy=False)
