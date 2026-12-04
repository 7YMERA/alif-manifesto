import bpy, math, random
from lib import *
OUT="/home/user/alif-manifesto"
bpy.ops.wm.read_factory_settings(use_empty=True)
spec=[("Canopy_Steel","#4A5560",0.7,0.4),("Glass","#B8C8D2",0.2,0.1),("Timber","#B98A55",0,0.7),
("Floor_Bike","#D6CBB8",0,0.9),("Floor_Moto","#8A8D90",0,0.9),("Rack_Metal","#A8AEB3",0.6,0.4),
("Bike_Frames","#0E7C59",0,0.45),("Bike_Frames_Blue","#0047AB",0,0.45),("Bike_Frames_Red","#D92332",0,0.45),
("Bike_Frames_Amber","#FFB259",0,0.45),("Bike_Frames_Sand","#D6CBB8",0,0.45),("Tyres","#151515",0,0.85),
("Planter_Green","#2D9E5F",0,0.8),("Planter_Wall","#B9B4AA",0,0.9),("Lockers","#3E5A6B",0.2,0.5)]
mats=[mk_mat(n,c,m,r) for n,c,m,r in spec]
mats.append(mk_mat("Sign","#0047AB",0,0.4,"#0047AB",1.2))
mats.append(mk_mat("Sign_Text","#FFFFFF",0,0.4,"#FFFFFF",1.5))
b=B(mats)
W=4.5; L=10.0; FL=0.1; Z=lambda x,f,z:(x,f,z)
# floors
b.box((0,(-10+5.2)/2,FL/2),(9.0,15.2,FL),"Floor_Bike")
b.box((0,(5.2+10)/2,FL/2),(9.0,4.8,FL),"Floor_Moto")
# moto bay bay lines
for x in (-4.2,-2.1,0,2.1,4.2):
    for f in (6.5,8.9): b.box((x,f,FL+0.004),(0.05,2.1,0.008),"Planter_Wall")
# columns
cols=[-9.8,-4.9,0,4.9,9.8]
def roofz(x): return 4.9+0.5*(1-(x/W)**2)
xs=[-W+i*W/4 for i in range(9)]
for f in cols:
    for sx in (-1,1):
        b.box((sx*4.44,f,(FL+4.9)/2),(0.12,0.12,4.9-FL),"Canopy_Steel")
    # ribs across
    for i in range(8):
        x0,x1=xs[i],xs[i+1]; z0,z1=roofz(x0)-0.12,roofz(x1)-0.12
        L2=math.hypot(x1-x0,z1-z0)
        b.box(((x0+x1)/2,f,(z0+z1)/2),(L2,0.12,0.10),"Canopy_Steel",rot=(0,-math.atan2(z1-z0,x1-x0),0))
# purlins
for x in xs: b.box((x,0,roofz(x)-0.12),(0.06,20.0,0.08),"Canopy_Steel")
# glass + timber
for i in range(8):
    x0,x1=xs[i],xs[i+1]; zc=(roofz(x0)+roofz(x1))/2; ang=-math.atan2(roofz(x1)-roofz(x0),x1-x0)
    L2=math.hypot(x1-x0,roofz(x1)-roofz(x0))
    for k in range(4):
        f=-7.5+5*k
        b.box(((x0+x1)/2,f,zc-0.03),(L2,4.8,0.03),"Glass",rot=(0,ang,0))
    b.box(((x0+x1)/2,0,zc-0.2),(L2,19.6,0.03),"Timber",rot=(0,ang,0))
# racks + bikes
rnd=random.Random(7)
fm=["Bike_Frames","Bike_Frames_Blue","Bike_Frames_Red","Bike_Frames_Amber","Bike_Frames_Sand"]
for sx in (-1,1):
    cx=sx*3.3
    b.box((sx*4.28,-2.3,0.12),(0.05,14.0,0.04),"Rack_Metal")
    b.box((sx*4.28,-2.3,0.62),(0.05,14.0,0.04),"Rack_Metal")
    for f in (-9.2,-6.4,-3.6,-0.8,2.0,4.8): b.cyl((sx*4.28,f,FL),(sx*4.28,f,1.15),0.025,0.025,"Rack_Metal",4)
    for i in range(20):
        f=-9.0+0.7*i; up=(i%2==1)
        z0=FL+(0.5 if up else 0)
        b.push(Matrix.Translation(P(cx,f,z0))@Matrix.Rotation(sx*math.pi/2,4,'Z'))
        bike(b,fm[rnd.randrange(5)],"Rack_Metal","Tyres",detail=0,basket=(i%3==0 and not up),crank=rnd.uniform(0,6),rack=False)
        b.pop()
        if up:
            b.box((cx,f,FL+0.5-0.02),(1.6,0.07,0.03),"Rack_Metal")
            b.cyl((cx-sx*0.75,f,FL),(cx-sx*0.75,f,FL+0.5),0.015,0.015,"Rack_Metal",4)
# lockers (back end)
for i in range(10):
    x=-2.2+i*0.49
    b.box((x,-9.55,FL+0.9),(0.46,0.5,1.8),"Lockers")
    b.box((x,-9.29,FL+1.0),(0.04,0.01,0.14),"Rack_Metal")
b.box((0,-9.55,FL+1.83),(5.0,0.56,0.06),"Canopy_Steel")
# repair stand + pump
b.cyl((-0.6,-1.0,FL),(-0.6,-1.0,1.7),0.03,0.03,"Rack_Metal",5)
b.cyl((0.6,-1.0,FL),(0.6,-1.0,1.7),0.03,0.03,"Rack_Metal",5)
b.cyl((-0.6,-1.0,1.7),(0.6,-1.0,1.7),0.03,0.03,"Rack_Metal",5)
b.cyl((0,-1.0,1.7),(0,-0.7,1.55),0.02,0.02,"Canopy_Steel",4)
b.box((0,-1.05,0.5),(0.9,0.3,0.4),"Lockers")
b.box((0,-1.05,0.96),(0.9,0.34,0.04),"Timber")
b.cyl((1.1,-1.0,FL),(1.1,-1.0,0.95),0.04,0.04,"Rack_Metal",6)
b.cyl((1.1,-1.0,0.95),(1.1,-1.0,1.05),0.012,0.012,"Canopy_Steel",4)
b.box((1.1,-1.0,1.08),(0.22,0.05,0.04),"Canopy_Steel")
# planter wall + greenery
b.box((0,5.4,FL+0.3),(9.0,0.4,0.6),"Planter_Wall")
b.box((0,5.4,FL+0.61),(8.8,0.3,0.03),"Planter_Wall")
for k in range(9):
    x=-4.0+k*1.0
    b.sph((x,5.4,FL+0.78),(0.42,0.30,0.30),"Planter_Green",7,4)
    if k%2==0: b.sph((x+0.5,5.4,FL+1.0),(0.28,0.25,0.5),"Planter_Green",6,4)
# scooters
sf=["Bike_Frames_Red","Bike_Frames_Blue","Bike_Frames_Sand","Bike_Frames","Bike_Frames_Amber"]
n=0
for row,(f,rot) in enumerate(((6.6,0),(8.9,math.pi))):
    for x in (-3.15,-1.05,1.05,3.15):
        b.push(Matrix.Translation(P(x,f,FL))@Matrix.Rotation(rot,4,'Z'))
        scooter(b,sf[(n+row)%5],"Rack_Metal","Tyres","Glass"); b.pop(); n+=1
# signs
def text_mesh(s,size):
    cu=bpy.data.curves.new("t",'FONT'); cu.body=s; cu.size=size; cu.extrude=0.0; cu.resolution_u=1
    cu.align_x='CENTER'; cu.align_y='CENTER'
    o=bpy.data.objects.new("t",cu); bpy.context.scene.collection.objects.link(o)
    bpy.context.view_layer.update()
    me=bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get()))
    bpy.data.objects.remove(o); return me
# side sign (faces +X), on roof edge
tm=text_mesh("BIKE & RIDE",0.55)
Rside=Matrix(((0,0,1,0),(1,0,0,0),(0,1,0,0),(0,0,0,1)))   # text x->+Y, y->+Z, z->+X
Rend=Matrix(((-1,0,0,0),(0,0,1,0),(0,1,0,0),(0,0,0,1)))   # text x->-X, y->+Z, z->+Y
b.box((4.2,-3.0,5.45),(0.1,6.4,0.8),"Sign")
for f in (-5.8,-0.2): b.box((4.2,f,5.05),(0.08,0.08,0.45),"Canopy_Steel")
b.add_mesh(tm,"Sign_Text",Matrix.Translation(P(4.26,-3.0,5.45))@Rside)
b.box((0,-9.9,5.7),(5.0,0.1,0.5),"Sign")
tm2=text_mesh("BIKE & RIDE",0.4)
b.add_mesh(tm2,"Sign_Text",Matrix.Translation(P(0,-9.96,5.7))@Rend)
finish(b,"KL_BikeRideHub",mats,OUT+"/blender/kl_bike_ride_hub.blend",OUT+"/assets/models/kl_bike_ride_hub.glb")
