import bpy, math, random
from lib import *
OUT="/home/user/alif-manifesto"
bpy.ops.wm.read_factory_settings(use_empty=True)
spec=[("Rust_Roof","#8A6F5A",0.4,0.8),("Concrete_Stained","#8D8A82",0,0.95),("Asphalt","#4B4C4E",0,0.95),
("Fence","#2B2D2F",0.3,0.7),("Car_Blocks","#868A8E",0.2,0.6),("Noise_Wall","#9A9C9E",0,0.95),
("Rail","#5E5A55",0.5,0.5),("Platform","#A9A69E",0,0.95)]
mats=[mk_mat(*a) for a in spec]
b=B(mats)
rnd=random.Random(4)
# car park
b.box((-16,0,0.02),(14,46,0.04),"Asphalt")
for i in range(14):
    f=-21+i*3.2+rnd.uniform(-.2,.2)
    b.box((-16+rnd.uniform(-5,5),f,0.045),(rnd.uniform(.5,2.2),0.04,0.006),"Fence",rot=(0,0,rnd.uniform(-.6,.6)))
for f in [-21+i*2.9 for i in range(16)]:
    for x in (-21.5,-18.0,-14.0,-10.5): b.box((x,f,0.045),(0.08,2.6,0.006),"Platform") if False else None
for f in [-20+i*2.8 for i in range(16)]:
    b.box((-21.5,f,0.045),(3.0,0.07,0.006),"Platform")
    b.box((-9.5,f,0.045),(3.0,0.07,0.006),"Platform")
# 12 cars
cars=[(-20.2,f) for f in (-14.4,-9.0,-5.8,-2.6,0.6,7.0)]+[(-11.8,f) for f in (-12,-8.8,-3,3.4,6.6,10.2)]
for k,(x,f) in enumerate(cars):
    b.box((x,f,0.55),(4.3,1.75,0.7),"Car_Blocks")
    b.box((x+(-0.1 if k%2 else 0.2),f,1.12),(2.3,1.55,0.55),"Car_Blocks")
    for dx in (-1.4,1.4):
        for sf in (-0.9,0.9): b.box((x+dx,f+sf,0.3),(0.6,0.2,0.6),"Fence")
# noise wall
b.box((-22.8,0,2.0),(0.4,46,4.0),"Noise_Wall")
for i in range(16):
    b.box((-22.55,-22.5+i*3.0,2.0),(0.14,0.3,4.0),"Concrete_Stained")
b.box((-22.55,0,0.3),(0.12,46,0.6),"Concrete_Stained")
# bus-stop pole
b.cyl((-8.0,14.0,0),(-8.0,14.0,2.8),0.04,0.04,"Fence",5)
b.box((-8.0,14.0,2.5),(0.04,0.55,0.4),"Platform")
# shed hall (low, shabby)
b.box((-4.5,0,1.7),(7.0,12,3.4),"Concrete_Stained")
b.box((-4.5,0,0.2),(7.3,12.3,0.4),"Concrete_Stained")
for f in (-3.5,0,3.5): b.box((-8.01,f,1.4),(0.05,1.4,1.8),"Fence")
b.box((-8.01,0,1.0),(0.05,1.6,2.0),"Fence")
def corr_roof(c,size,rot,n_per=0.3,ridge_dir='f'):
    pass
# hall roof (mono-pitch, overhang) + corrugation
b.box((-4.5,0,3.65),(8.2,13.2,0.12),"Rust_Roof",rot=(0,0.08,0))
for i in range(44):
    f=-6.3+i*0.3; b.box((-4.5,f,3.74),(8.2,0.07,0.07),"Rust_Roof",rot=(0,0.08,0))
# platforms (same as new)
b.box((2.0,0,0.45),(10.0,30,0.9),"Platform"); b.box((6.25,0,0.45),(2.5,30,0.9),"Platform")
b.box((14.4,0,0.45),(7.0,30,0.9),"Platform")
for x in (7.3,11.1,17.7): b.box((x,0,0.905),(0.4,30,0.01),"Concrete_Stained")
tracks(b,"Rail")
# platform A shed
for f in (-8,-3,2,7): b.cyl((5.2,f,0.9),(5.2,f,3.1),0.07,0.07,"Fence",5)
b.box((4.2,0,3.2),(5.0,18,0.1),"Rust_Roof",rot=(0,0.1,0))
for i in range(60):
    f=-8.8+i*0.3; b.box((4.2,f,3.27),(5.0,0.06,0.06),"Rust_Roof",rot=(0,0.1,0))
# island B shed (small)
for f in (-5,0,5): b.cyl((14.4,f,0.9),(14.4,f,3.0),0.07,0.07,"Fence",5)
b.box((14.4,0,3.1),(3.6,12.5,0.1),"Rust_Roof")
for i in range(42):
    f=-6.1+i*0.3; b.box((14.4,f,3.17),(3.6,0.06,0.06),"Rust_Roof")
# tall plain footbridge, deck z=7.0 at f=-6 from x=2.4 to 15
b.box((8.7,-6.0,6.9),(13.2,1.6,0.3),"Concrete_Stained")
for s in (-1,1): b.box((8.7,-6.0+s*0.75,7.7),(13.2,0.15,1.3),"Concrete_Stained")
for x in (2.4,15.0):
    for s in (-1,1): b.box((x,-6.0+s*0.7,3.9),(0.4,0.4,6.0),"Concrete_Stained")
# steep narrow stairs at both ends: from f=-14 (z=0.9) up to f=-6.8 (z=6.9)
for x in (3.0,14.4):
    n=24; run=7.2
    for i in range(n):
        f=-14.0+run*i/n+run/n/2
        top=0.9+6.0*(i+1)/n
        b.box((x,f,(top+0.0)/2),(1.2,run/n,top),"Concrete_Stained") if False else b.box((x,f,top-0.12),(1.2,run/n+0.02,0.24),"Concrete_Stained")
    zc=(0.9+6.9)/2; ang=-math.atan2(6.0,run)
    b.box((x,-14.0+run/2,zc-0.2),(1.2,math.hypot(run,6.0),0.3),"Concrete_Stained",rot=(ang,0,0))
    for s in (-1,1): b.box((x+s*0.65,-14.0+run/2,zc+0.5),(0.1,math.hypot(run,6.0),0.1),"Fence",rot=(ang,0,0))
    # landing + connection
    b.box((x,-6.5,6.8),(1.2,1.6,0.3),"Concrete_Stained")
# chain-link fence along tracks (x=22.95)
for i in range(17): b.box((22.95,-24.0+i*3.0,1.0),(0.1,0.1,2.0),"Fence")
for z in (0.1,1.0,1.95): b.box((22.95,0,z),(0.04,50,0.05),"Fence")
for i in range(100): b.box((22.95,-24.75+i*0.5,1.0),(0.02,0.02,1.9),"Fence")
b.box((22.95,0,1.0),(0.02,50,0.02),"Fence",rot=(0,0,0))
finish(b,"KL_StationOld",mats,OUT+"/blender/kl_station_old.blend",OUT+"/assets/models/kl_station_old.glb",centre_xy=False)
