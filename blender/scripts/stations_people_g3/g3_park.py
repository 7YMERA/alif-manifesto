import bpy, math, random
from lib import *
OUT="/home/user/alif-manifesto"
bpy.ops.wm.read_factory_settings(use_empty=True)
spec=[("Lawn","#4C9A55",0,0.95),("Path","#D6CBB8",0,0.9),("Tree_Leaf","#1E8450",0,0.9),("Tree_Trunk","#7A5A3C",0,0.9),
("Play_A","#0047AB",0,0.6),("Play_B","#FFB259",0,0.6),("Court","#0047AB",0,0.8),("Court_Lines","#FFFFFF",0,0.7),
("Wakaf_Roof","#A8553A",0,0.8),("Timber","#B98A55",0,0.7),("Water","#4F9FB8",0.1,0.1),("Plaza_Paving","#CDBFA6",0,0.9),
("Canopy","#F4EFE4",0,0.7),("Stalls","#FFB259",0,0.7),("Metal","#8E959B",0.6,0.4)]
mats=[mk_mat(*a) for a in spec]
b=B(mats); rnd=random.Random(11)
def ell(cx,cf,rx,rf,n=28): return [(cx+rx*math.cos(2*math.pi*i/n),cf+rf*math.sin(2*math.pi*i/n)) for i in range(n)]
# lawn whole site
b.box((0,0,0.02),(110,80,0.04),"Lawn")
# plaza
b.box((43,-23,0.09),(22,30,0.1),"Plaza_Paving")
# pond
prismz(b,ell(14,-20,12.5,8.5),0.04,0.04,"Path")
prismz(b,ell(14,-20,11,7),0.04,0.06,"Water")
# paths
PZ=[0.075]
def path(pts,w=2.4,closed=False,n=3):
    PZ[0]+=0.006
    strip(b,catmull(pts,n,closed),w,PZ[0],"Path",closed)
path([(-54,-4),(-47,-6),(-35,-5),(-22,-4),(-10,-5),(0,-6),(12,-6),(24,-7),(32,-12)],2.6)
path(ell(14,-20,15,11,14),2.2,True,3)
path([(0,-6),(-1,-18),(2,-26),(5,-30)],2.2)
path([(-54,14),(-46,11),(-38,7),(-30,1),(-22,-3)],2.4)
path(ell(-30,10,10.5,10.5,12),2.0,True,3)
path([(-30,20.5),(-28,24),(-24,28),(-17,31)],2.0)
path([(-19,10),(-12,14),(-14,24),(-18,30)],2.0)
path([(-54,34),(-48,30),(-47,24)],2.0)
path([(32,-12),(38,-10),(46,-8)],2.0)
# bridge across pond (along f at x=14)
for i in range(5):
    t=i/4; f=-26+ i*2.0; z=0.12+0.5*math.sin(math.pi*(i+0.5)/5)
    b.box((14,f+1.0,z),(2.0,2.1,0.16),"Timber")
for s in (-1,1):
    for i in range(6):
        f=-26+i*1.6; z=0.12+0.5*math.sin(math.pi*min(i+0.25,5)/5.0)+0.55
        b.box((14+s*1.0,f,z-0.3),(0.08,0.08,0.7),"Timber")
    b.box((14+s*1.0,-20,0.95),(0.08,10,0.06),"Timber")
# benches
def bench(x,f,rot=0):
    b.push(Matrix.Translation(P(x,f,0))@Matrix.Rotation(rot,4,'Z'))
    b.box((0,0,0.45),(1.6,0.45,0.08),"Timber"); b.box((0,0.22,0.75),(1.6,0.08,0.45),"Timber")
    for sx in (-0.7,0.7): b.box((sx,0,0.22),(0.1,0.4,0.44),"Metal")
    b.pop()
for (x,f,r) in [(-40,-3.2,0),(-26,-2.0,0),(-8,-3.5,0),(6,-4.5,0),(20,-5.5,0),(14,-9.5,0),(2,-20,math.pi/2),(26,-20,-math.pi/2),
                (-30,-1.0,0),(-41,8,math.pi/2),(-19,10,-math.pi/2),(-20,22,0),(-45,32,0),(38,-12,0),(34,-30,math.pi)]:
    bench(x,f,r)
# ---- trees
def tree(x,f,s=1.0):
    h=3.0*s
    b.cyl((x,f,0.04),(x,f,h),0.28*s,0.18*s,"Tree_Trunk",5)
    for dx,df,dz,r in ((0,0,h+2.0,3.0),(1.9,0.6,h+1.4,2.3),(-1.7,-0.9,h+1.2,2.4),(0.3,1.8,h+1.0,2.1),(-0.6,-1.8,h+1.5,2.2)):
        b.sph((x+dx*s,f+df*s,dz*1.0),(r*s,r*s,1.7*s),"Tree_Leaf",7,5)
trees=[(-50,4),(-50,14),(-50,24),(-50,33),(-44,18),(-16,12),(-14,2),(-14,22),(-21,19),(-12,33),(-13,27),
 (-1,-22),(8,-8),(18,-10),(28,-14),(26,-24),(14,-33),(44,-6),(49,-6),(24,-6),(-45,3),(-12,8),(-12,17),(30,-6),(-36,-1)]
for x,f in trees: tree(x,f,rnd.uniform(0.85,1.15))
# ---- playground (-30,10)
px,pf=-30,10
b.box((px,pf,0.1),(13,13,0.04),"Play_B") if False else None
prismz(b,ell(px,pf,7.2,7.2,16),0.075,0.04,"Play_B")
# slide tower
b.box((px-3,pf-2,1.6),(2.0,2.0,0.15),"Play_B")
for sx in (-1,1):
    for sf in (-1,1): b.cyl((px-3+sx*0.9,pf-2+sf*0.9,0.1),(px-3+sx*0.9,pf-2+sf*0.9,3.2),0.07,0.07,"Play_A",4)
b.box((px-3,pf-2,3.2),(2.3,2.3,0.12),"Play_A")
b.box((px-3,pf-2+3.3,1.45),(1.0,4.2,0.12),"Play_B",rot=(0.5,0,0))
b.box((px-3,pf-2-1.2,1.0),(1.0,0.1,2.0),"Play_A",rot=(0.3,0,0)) if False else None
# swings
for sf in (-0.9,0.9): pass
for sx in (-1,1):
    b.cyl((px+3+sx*1.8,pf-1.0,0.1),(px+3+sx*0.0 if False else px+3+sx*0.9,pf-1.0,3.0),0.07,0.07,"Play_A",4)
    b.cyl((px+3+sx*1.8,pf+1.0,0.1),(px+3+sx*0.9,pf+1.0,3.0),0.07,0.07,"Play_A",4)
b.cyl((px+3+0.9,pf-1.0,3.0),(px+3-0.9,pf-1.0,3.0),0.07,0.07,"Play_A",4)
b.cyl((px+3,pf-1.0,3.0),(px+3,pf+1.0,3.0),0.06,0.06,"Play_A",4) if False else None
b.cyl((px+3+0.9,pf+1.0,3.0),(px+3-0.9,pf+1.0,3.0),0.07,0.07,"Play_A",4)
b.cyl((px+3+0.9,pf-1.0,3.0),(px+3+0.9,pf+1.0,3.0),0.07,0.07,"Play_A",4)
b.cyl((px+3-0.9,pf-1.0,3.0),(px+3-0.9,pf+1.0,3.0),0.07,0.07,"Play_A",4)
for sx in (-0.45,0.45):
    for sf in (0.0,):
        b.cyl((px+3+sx,pf+sf,3.0),(px+3+sx,pf+sf,0.6),0.015,0.015,"Metal",3)
        b.box((px+3+sx,pf+sf,0.55),(0.4,0.3,0.06),"Play_B")
# climbing frame (cube grid) + dome
for i in range(4):
    for j in range(4):
        b.cyl((px+1.0+i*0.9,pf+4.0+j*0.9,0.1),(px+1.0+i*0.9,pf+4.0+j*0.9,2.3),0.04,0.04,"Play_B" if (i+j)%2 else "Play_A",4) if False else None
for k in range(4):
    z=0.6+k*0.6
    b.box((px-1.0,pf+4.5,z),(2.7,2.7,0.05),"Play_B") if False else None
b.cyl((px-1.0,pf+4.5,0.1),(px-1.0,pf+4.5,2.8),0.07,0.07,"Play_A",4)
for a in range(8):
    an=a*math.pi/4
    b.cyl((px-1.0,pf+4.5,2.8),(px-1.0+2.1*math.cos(an),pf+4.5+2.1*math.sin(an),0.2),0.04,0.04,"Play_A" if a%2 else "Play_B",4)
for r,z in ((0.7,2.2),(1.4,1.5),(2.0,0.6)):
    prismz(b,ell(px-1.0,pf+4.5,r,r,8),z,0.05,"Play_B")
# seesaw
b.box((px+4,pf+4.5,0.4),(0.1,3.0,0.15),"Play_B",rot=(0.15,0,0)); b.box((px+4,pf+4.5,0.2),(0.2,0.2,0.4),"Play_A")
# ---- futsal court (-32,30) 25x15, fence 28x18
cx,cf=-32,30
b.box((cx,cf,0.09),(28,18,0.1),"Path") if False else None
b.box((cx,cf,0.1),(27,17,0.1),"Path")
b.box((cx,cf,0.17),(25,15,0.06),"Court")
def line(x,f,sx,sf): b.box((x,f,0.205),(sx,sf,0.01),"Court_Lines")
line(cx,cf-7.5,25,0.12); line(cx,cf+7.5,25,0.12); line(cx-12.5,cf,0.12,15); line(cx+12.5,cf,0.12,15); line(cx,cf,0.12,15)
strip(b,ell(cx,cf,2.5,2.5,16),0.1,0.21,"Court_Lines",True)
for s in (-1,1):
    line(cx+s*11.5,cf,0.1,6.0); line(cx+s*11.5+0,cf-3,0.1,0.1) if False else None
    b.box((cx+s*12.5,cf-1.5,1.0),(0.08,0.08,2.0),"Metal"); b.box((cx+s*12.5,cf+1.5,1.0),(0.08,0.08,2.0),"Metal"); b.box((cx+s*12.5,cf,2.0),(0.08,3.1,0.08),"Metal")
    b.box((cx+s*13.0,cf,1.0),(0.9,3.0,2.0),"Canopy") if False else None
# fence
fx0,fx1,ff0,ff1=cx-14,cx+14,cf-9,cf+9
for x in [fx0+i*2.0 for i in range(15)]:
    for f in (ff0,ff1): b.cyl((x,f,0.1),(x,f,3.0),0.05,0.05,"Metal",4)
for f in [ff0+i*2.0 for i in range(10)][1:-1]:
    for x in (fx0,fx1): b.cyl((x,f,0.1),(x,f,3.0),0.05,0.05,"Metal",4)
for z in (1.0,2.0,3.0):
    for f in (ff0,ff1): b.box((cx,f,z),(28,0.04,0.04),"Metal")
    for x in (fx0,fx1): b.box((x,cf,z),(0.04,18,0.04),"Metal")
for f in (ff0,ff1): b.box((cx,f,1.6),(28,0.02,2.9),"Court_Lines") if False else None
# ---- wakaf and large pavilion
def pavilion(x,f,w,l,hp,ph=0.7,posts=4):
    b.box((x,f,ph/2),(w,l,ph),"Timber")
    nx=max(2,int(w//3)+1); nf=max(2,int(l//3)+1)
    for i in range(nx):
        for j in range(nf):
            if i in(0,nx-1) or j in(0,nf-1):
                b.cyl((x-w/2+0.3+i*(w-0.6)/(nx-1),f-l/2+0.3+j*(l-0.6)/(nf-1),ph),(x-w/2+0.3+i*(w-0.6)/(nx-1),f-l/2+0.3+j*(l-0.6)/(nf-1),ph+hp),0.12,0.12,"Timber",5)
    zr=ph+hp
    rise=1.4
    ang=math.atan2(rise,w/2+0.9)
    for s in (-1,1):
        b.box((x+s*(w/4+0.45),f,zr+rise/2+0.1),(math.hypot(w/2+0.9,rise),l+1.6,0.18),"Wakaf_Roof",rot=(0,s*ang,0))
    b.box((x,f,zr+rise+0.15),(0.3,l+1.7,0.2),"Wakaf_Roof")
    for sx in (-1,1):
        b.box((x+sx*(w/2-0.05),f,ph+0.6),(0.06,l-0.4,0.06),"Timber")
pavilion(0,-12,5,5,2.6)
pavilion(24,-33,12,7,3.2)
# ---- community hall (4,-33) 12x8
hx,hf=4,-33
b.box((hx,hf,2.3),(12,8,4.6),"Plaza_Paving")
b.box((hx,hf,0.2),(12.6,8.6,0.3),"Path")
for s in (-1,1):
    ang=math.atan2(1.8,4+0.8)
    b.box((hx+s*(3+0.4),hf,4.6+0.9+0.1),(math.hypot(4.8,1.8),9.4,0.2),"Wakaf_Roof",rot=(0,s*ang,0))
b.box((hx,hf,6.65),(0.3,9.5,0.2),"Wakaf_Roof")
b.box((hx,hf+4.02,1.3),(1.8,0.1,2.4),"Timber")
for i in range(3):
    b.box((hx-3.5+i*3.5,hf+4.02,2.8),(1.4,0.08,1.2),"Water") if False else b.box((hx-4+i*4,hf+4.03,2.9),(1.4,0.08,1.2),"Water")
    b.box((hx-4+i*4,hf-4.03,2.9),(1.4,0.08,1.2),"Water")
# ---- plaza canopy grid + stalls (x 33..54, f -38..-8)
for i in range(5):
    for j in range(7):
        x=33.5+i*4.7; f=-37.5+j*4.5
        b.cyl((x,f,0.1),(x,f,4.3),0.1,0.1,"Metal",5)
for i in range(4):
    for j in range(6):
        x=33.5+i*4.7+2.35; f=-37.5+j*4.5+2.25
        b.box((x,f,4.4),(4.3,4.0,0.12),"Canopy")
for r in range(2):
    for k in range(6):
        x=37.0+r*8.0; f=-35+k*4.4
        b.box((x,f,1.0),(2.2,1.8,1.9),"Stalls")
        b.box((x,f+0.9,2.1),(2.6,1.2,0.1),"Canopy",rot=(0.25,0,0))
        b.box((x+(-1.4 if r else 1.4),f,0.5),(0.6,1.6,0.9),"Timber") if False else None
# plaza lights none
# street/edge hedge to define
finish(b,"KL_G3_Park",mats,OUT+"/blender/kl_g3_park.blend",OUT+"/assets/models/kl_g3_park.glb",centre_xy=False)
