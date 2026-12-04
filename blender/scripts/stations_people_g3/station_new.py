import bpy, math
from lib import *
OUT="/home/user/alif-manifesto"
bpy.ops.wm.read_factory_settings(use_empty=True)
spec=[("Arch_White","#F4F1EA",0,0.6),("Timber","#B98A55",0,0.7),("Roof_Metal","#C9CED1",0.4,0.5),
("Green_Roof","#3C8D4F",0,0.9),("Glass","#A9C3CE",0.2,0.1),("Steel","#3A444C",0.6,0.45),
("Podium_Sandstone","#D6CBB8",0,0.9),("Platform","#B7B5AE",0,0.9),("Rail","#5E5A55",0.5,0.5),
("Platform_Edge","#FFB703",0,0.8)]
mats=[mk_mat(*a) for a in spec]
# pattern material
sp=mk_mat("Screen_Pattern","#FFFFFF",0,0.7)
img=bpy.data.images.load("/tmp/claude-0/blender-work/star.png"); img.pack()
nt=sp.node_tree; tex=nt.nodes.new("ShaderNodeTexImage"); tex.image=img
nt.links.new(tex.outputs["Color"],nt.nodes["Principled BSDF"].inputs["Base Color"])
mats.insert(1,sp)
mats.append(mk_mat("Sign","#0047AB",0,0.4,"#0047AB",1.4))
mats.append(mk_mat("Sign_Text","#FFFFFF",0,0.4,"#FFFFFF",1.6))
b=B(mats)

def r1(x): return 11.6+2.3*((x+23)/17)**1.5
def r2(x): return 17.2-1.8*(max(0,(x+6)/7.5))**1.3
def slab(fn,x0,x1,n,th,mat,f0=-15,f1=15,dz=0.0,xtra=0.04):
    xs=[x0+(x1-x0)*i/n for i in range(n+1)]
    for i in range(n):
        a,c=xs[i],xs[i+1]; za,zc=fn(a)+dz,fn(c)+dz
        L=math.hypot(c-a,zc-za)
        b.box(((a+c)/2,(f0+f1)/2,(za+zc)/2-th/2),(L+xtra,f1-f0,th),mat,rot=(0,-math.atan2(zc-za,c-a),0))
    return xs

# ---- podium, steps, ramp
b.box((-11.25,0,0.45),(16.5,30,0.9),"Podium_Sandstone")
for i in range(5):
    x0=-23+0.7*i; top=0.18*(i+1)
    b.box(((x0-19.5)/2,-6,top/2),(-19.5-x0,18,top),"Podium_Sandstone")
prism(b,[(3.2,0),(15,0),(3.2,0.9)],'x',-23,3.5,"Podium_Sandstone")
b.cyl((-22.85,15,0.0),(-22.85,15,1.0),0.04,0.04,"Steel",5)
b.cyl((-22.85,15,1.0),(-22.85,3.2,1.9),0.035,0.035,"Steel",5)
for f in (3.2,7,11,15):
    z=0.9*(15-f)/11.8; b.cyl((-22.85,f,z),(-22.85,f,z+1.0),0.03,0.03,"Steel",4)
b.cyl((-19.6,3.2,0.9),(-19.6,3.2,1.9),0.04,0.04,"Steel",5)
# ---- colonnade
BW=2.5; PW=0.5; SPR=5.2; X0=-18.95; D=0.9
def arch_pts(Rr,cx=0.625,n=6):
    th0=math.pi; th1=math.acos(-cx/1.625)
    left=[(cx+Rr*math.cos(th0+(th1-th0)*i/n)-0*0, Rr*math.sin(th0+(th1-th0)*i/n)) for i in range(n+1)]
    # shift so that left-spring at -1.0 for inner (Rr=1.625): centre at +0.625
    right=[(-x,z) for x,z in left[::-1][1:]]
    return left+right
for k in range(11):
    fc=(k-5)*BW
    inner=[(fc+x,SPR+z) for x,z in arch_pts(1.625)]
    outer=[(fc+x*1.0,SPR+z) for x,z in arch_pts(1.825)]
    # ring
    for i in range(len(inner)-1):
        pts=[inner[i],inner[i+1],outer[i+1],outer[i]]
        prism(b,pts,'x',X0,D,"Arch_White")
    sp_=[(fc-1.25,SPR)]+outer+[(fc+1.25,SPR),(fc+1.25,7.8),(fc-1.25,7.8)]
    sp_=[(fc-1.25,SPR),(outer[0][0],SPR)]+outer[1:-1]+[(outer[-1][0],SPR),(fc+1.25,SPR),(fc+1.25,7.8),(fc-1.25,7.8)]
    prism(b,sp_,'x',X0,D,"Arch_White")
    # recessed infill
    glz1=4.2 if k==5 else 3.4
    b.box((-17.2,fc,(0.9+glz1)/2),(0.08,2.0,glz1-0.9),"Glass")
    b.box((-17.2,fc,0.9+0.1),(0.12,2.1,0.2),"Steel")
    panel(b,(-17.3,fc,(glz1+6.9)/2),(0.12,2.0,6.9-glz1),"Screen_Pattern",tile=2.0)
for k in range(12):
    f=(k-5.5)*BW
    b.box((X0+D/2,f,(0.9+SPR)/2),(D,PW,SPR-0.9),"Arch_White")
    b.box((X0+D/2,f,SPR-0.1),(D+0.1,PW+0.15,0.2),"Arch_White")
# recessed steel back wall
b.box((-16.95,0,5.6),(0.3,27.5,9.4),"Steel")
b.box((-16.95,0,10.15),(0.3,27.5,0.3),"Steel")
# frieze screens + cornice
for s in (-1,1):
    panel(b,(-18.5,s*8.6,8.8),(0.4,10.3,2.0),"Screen_Pattern",tile=2.0)
    b.box((-18.5,s*9.2,9.97),(1.1,9.7,0.35),"Arch_White")
panel(b,(-18.5,0,8.8),(0.4,7.0,2.0),"Screen_Pattern",tile=2.0)
b.box((-18.5,0,7.85),(0.7,27.6,0.2),"Arch_White")
b.box((-18.85,0,8.85),(0.15,8.4,2.3),"Sign")
Rm=Matrix(((0,0,-1,0),(-1,0,0,0),(0,1,0,0),(0,0,0,1)))
b.add_mesh(text_mesh("STESEN",0.95,3),"Sign_Text",Matrix.Translation(P(-18.935,0,9.25))@Rm)
b.add_mesh(text_mesh("STATION",0.5,3),"Sign_Text",Matrix.Translation(P(-18.935,0,8.3))@Rm)
# ---- hall walls
b.box((-11,0,0.9+0.01),(13.6,26.4,0.02),"Podium_Sandstone")
b.box((-3.0,0,8.6),(0.1,26.4,15.4),"Glass")
for k in range(12):
    b.box((-3.0,(k-5.5)*2.4,8.6),(0.14,0.12,15.4),"Steel")
for s in (-1,1):
    a0=13.0 if s>0 else -13.35
    pts=[(-16.8,0.9),(-3,0.9),(-3,16.2),(-6,16.2),(-6,r1(-6)-0.4),(-16.8,r1(-16.8)-0.4)]
    prism(b,pts,'f',a0,0.35,"Arch_White")
    fo=13.4 if s>0 else -13.5
    for cx in (-14.0,-11.2,-8.4):
        ap=arch_pts(1.625); ao=arch_pts(1.825)
        poly=[(cx-1.0,2.0)]+[(cx+px,5.2+pz) for px,pz in ap]+[(cx+1.0,2.0)]
        ao_=[(cx+px,5.2+pz) for px,pz in ao]
        prism(b,poly,'f',s*13.38-0.05 if s>0 else -13.43,0.1,"Glass")
        for i in range(len(ap)-1):
            prism(b,[(cx+ap[i][0],5.2+ap[i][1]),(cx+ap[i+1][0],5.2+ap[i+1][1]),ao_[i+1],ao_[i]],'f',s*13.38 if s>0 else -13.5,0.12,"Arch_White")
        for sx in (-1,1): b.box((cx+sx*1.1,s*13.44,3.6),(0.2,0.14,3.4),"Arch_White")
    panel(b,(-11.2,s*13.47,9.0),(9.0,0.12,1.6),"Screen_Pattern",tile=2.0)
# ---- roofs
xs1=slab(r1,-22.9,-6.0,8,0.45,"Roof_Metal")
slab(r1,-22.9,-6.0,8,0.06,"Timber",f0=-14.8,f1=14.8,dz=-0.47)
# louvre ribs on front 4 segments
for i in range(4):
    a,c=xs1[i],xs1[i+1]; za,zc=r1(a)-0.62,r1(c)-0.62
    L=math.hypot(c-a,zc-za)
    for j in range(30):
        f=-14.5+j*1.0
        b.box(((a+c)/2,f,(za+zc)/2),(L,0.06,0.34),"Timber",rot=(0,-math.atan2(zc-za,c-a),0))
# green roof patches (segments 2..6 → inset)
for s in (-1,1):
    for i in range(2,7):
        a,c=xs1[i],xs1[i+1]; za,zc=r1(a)+0.1,r1(c)+0.1
        L=math.hypot(c-a,zc-za)
        b.box(((a+c)/2,s*8.3,(za+zc)/2),(L-0.1,7.8,0.22),"Green_Roof",rot=(0,-math.atan2(zc-za,c-a),0))
for s_ in (-1,1):
    pass
for j in range(13):
    f=-14.4+j*2.4
    for i in range(8):
        a,c=xs1[i],xs1[i+1]; za,zc=r1(a)+0.05,r1(c)+0.05
        L=math.hypot(c-a,zc-za)
        if abs(f)>1 and 2<=i<=6 and (abs(f)>4.3 and abs(f)<12.7): continue
        b.box(((a+c)/2,f,(za+zc)/2),(L,0.1,0.07),"Steel",rot=(0,-math.atan2(zc-za,c-a),0))
# clerestory
b.box((-6.0,0,15.0),(0.08,30,2.6),"Glass")
for k in range(13): b.box((-6.0,-15+1.25+ k*2.3,15.0),(0.14,0.14,2.7),"Steel")
b.box((-6.0,0,13.8),(0.25,30,0.2),"Steel")
b.box((-6.0,0,16.15),(0.25,30,0.2),"Steel")
xs2=slab(r2,-6.4,1.5,6,0.45,"Roof_Metal")
slab(r2,-6.4,1.5,6,0.06,"Timber",f0=-14.8,f1=14.8,dz=-0.47)
for s in (-1,1):
    b.box((-2.5,s*7.6,r2(-2.5)-0.05),(6.0,5.5,0.2),"Green_Roof",rot=(0,0.235,0))
# eave struts
for k in range(12):
    f=(k-5.5)*BW
    b.cyl((-18.6,f,10.0),(-22.6,f,10.35),0.05,0.05,"Steel",5)
# tree columns
for f in (-12,-6,0,6,12):
    x=-11
    b.cyl((x,f,0.9),(x,f,9.2),0.2,0.12,"Steel",6)
    for sx in (-1,1):
        for sf in (-1,1):
            tx,tf=x+sx*2.6,f+sf*2.6
            b.cyl((x,f,9.2),(tx,tf,r1(tx)-0.5),0.07,0.07,"Steel",5)
# ---- platforms
b.box((2.0,0,0.45),(10.0,30,0.9),"Platform")      # x -3..7.0
b.box((6.25,0,0.45),(2.5,30,0.9),"Platform")      # to 7.5
b.box((7.3,0,0.905),(0.4,30,0.012),"Platform_Edge")
b.box((14.4,0,0.45),(7.0,30,0.9),"Platform")
for x in (11.1,17.7): b.box((x,0,0.905),(0.4,30,0.012),"Platform_Edge")
tracks(b,"Rail")
# canopies
def gap_pieces():
    return [(-14.5,-7.7),(-4.3,14.5)]
cols=[-13,-9.5,-2,2,6.5,11,14]
for f0,f1 in gap_pieces():
    b.box((4.85,(f0+f1)/2,6.55),(6.7,f1-f0,0.25),"Roof_Metal",rot=(0,0.05,0))
    b.box((4.85,(f0+f1)/2,6.35),(6.5,f1-f0-0.2,0.05),"Timber",rot=(0,0.05,0))
    for sgn,x0,x1,zz in ((1,14.4,10.4,6.2),(-1,14.4,18.4,6.2)):
        pass
    for xa,xb in ((10.4,14.4),(14.4,18.4)):
        za,zb=(6.2,7.1) if xa<14 else (7.1,6.2)
        L=math.hypot(xb-xa,zb-za)
        b.box(((xa+xb)/2,(f0+f1)/2,(za+zb)/2),(L,f1-f0,0.25),"Roof_Metal",rot=(0,-math.atan2(zb-za,xb-xa),0))
        b.box(((xa+xb)/2,(f0+f1)/2,(za+zb)/2-0.18),(L-0.1,f1-f0-0.2,0.05),"Timber",rot=(0,-math.atan2(zb-za,xb-xa),0))
for f in cols:
    b.cyl((6.0,f,0.9),(6.0,f,6.45),0.1,0.1,"Steel",6)
    b.cyl((14.4,f,0.9),(14.4,f,7.0),0.12,0.12,"Steel",6)
# footbridge
b.box((6.0,-6.0,5.5),(18.6,3.0,0.2),"Steel")
for s in (-1,1):
    b.box((6.0,-6.0+s*1.5,6.05),(18.6,0.05,1.0),"Glass")
    b.box((6.0,-6.0+s*1.5,6.6),(18.6,0.1,0.08),"Steel")
    b.box((6.0,-6.0+s*1.5,5.1),(18.6,0.15,0.6),"Steel")
b.box((9.0,-6.0,8.1),(13.6,3.4,0.15),"Roof_Metal")
for x in (2.4,6.0,9.6,13.2):
    for s in (-1,1): b.box((x,-6.0+s*1.5,7.3),(0.1,0.1,1.7),"Steel")
# lift towers
for x in (2.8,14.4):
    b.box((x,-6.0,3.7),(2.4,2.4,5.6),"Glass")
    for sx in (-1,1):
        for sf in (-1,1): b.box((x+sx*1.2,-6.0+sf*1.2,3.75),(0.15,0.15,5.7),"Steel")
    for z in (0.9,3.0,5.0): b.box((x,-6.0,z),(2.5,2.5,0.08),"Steel")
    b.box((x,-6.0,6.6),(2.8,2.8,0.2),"Roof_Metal")
    b.box((x,-4.78,2.2),(1.1,0.06,2.2),"Steel")
# eastern hedge wall
b.box((22.75,0,0.45),(0.5,30,0.9),"Platform")
b.box((22.75,0,1.3),(0.5,30,0.8),"Green_Roof")
finish(b,"KL_StationGrand",mats,OUT+"/blender/kl_station_grand.blend",OUT+"/assets/models/kl_station_grand.glb",centre_xy=False)
