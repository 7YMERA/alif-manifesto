import bpy, math
from lib import *
OUT="/home/user/alif-manifesto"
SCR="/tmp/claude-0/-home-user/31e87e38-8b60-5b78-b972-398eda51e7fc/scratchpad"
bpy.ops.wm.read_factory_settings(use_empty=True)
mats=[mk_mat("Skin","#B98560",0,0.75),mk_mat("Hair","#2A1E18",0,0.8),mk_mat("Cloth_A","#0E7C59",0,0.85),
 mk_mat("Cloth_B","#2C3E63",0,0.85),mk_mat("Cloth_C","#F2F2F2",0,0.8),mk_mat("Accent","#0047AB",0,0.6),
 mk_mat("Bag","#FFB259",0,0.8),mk_mat("Metal","#9AA0A6",0.6,0.4),mk_mat("Tyres","#151515",0,0.85)]
S="Skin";HR="Hair";A="Cloth_A";Bm="Cloth_B";C="Cloth_C";AC="Accent";BG="Bag";M="Metal";T="Tyres"
sd=math.sin; cs=math.cos

def head(b,H,hz,hf,hair=True,r=0.062,shoe=None):
    rr=r*H
    b.cyl((0,hf*0.9,hz-1.3*rr),(0,hf,hz-0.5*rr),0.35*rr,0.35*rr,S,5)
    b.sph((0,hf,hz),(rr*0.9,rr*1.05,rr*1.15),S,8,6)
    if hair: b.sph((0,hf-0.25*rr,hz+0.25*rr),(rr*1.0,rr*1.05,rr*1.0),HR,8,5)

def arm(b,H,sh,ang,top,elbow_bend=0.25,hand=True,sleeve=True,reach=None):
    L=0.17*H
    x=sh[0]
    el=(x,sh[1]+L*sd(ang),sh[2]-L*cs(ang))
    a2=ang+elbow_bend
    ha=(x,el[1]+L*sd(a2),el[2]-L*cs(a2))
    if reach: ha=reach; el=((sh[0]+ha[0])/2,(sh[1]+ha[1])/2+0.02*H,(sh[2]+ha[2])/2-0.04*H)
    b.cyl(sh,el,0.032*H,0.028*H,top,5); b.cyl(el,ha,0.028*H,0.022*H,top if sleeve else S,5)
    if hand: b.sph(ha,(0.024*H,0.03*H,0.026*H),S,5,4)
    return ha

def leg(b,H,hip,ang,bot,shoe=C,skirt_to=None):
    L=0.5*H
    x=hip[0]
    an=(x,hip[1]+L*sd(ang),hip[2]-L*cs(ang))
    kn=(x,(hip[1]+an[1])/2+0.035*H*(1 if ang>0 else 0.5),(hip[2]+an[2])/2)
    b.cyl(hip,kn,0.045*H,0.036*H,bot,5); b.cyl(kn,an,0.036*H,0.028*H,bot,5)
    b.box((x,an[1]+0.035*H,an[2]-0.02*H),(0.065*H,0.15*H,0.05*H),"Cloth_C" if shoe==C else shoe)
    return an

def walker(b,H,top,bot,hair=True,stoop=0.0,skirt=None,stride=(0.38,-0.44),arms=(-0.5,0.5),sleeve=True,tshort=False,hp=0.5):
    L=0.5*H
    hipz=L*cs(stride[0])+0.03*H; hipf=0.0
    hip=(0,hipf,hipz)
    # legs: right (x+) forward, left back
    leg(b,H,(0.055*H,0,hipz),stride[0],bot); leg(b,H,(-0.055*H,0,hipz),stride[1],bot)
    sh_z=hipz+0.31*H; sh_f=hipf+sd(stoop)*0.31*H
    b.cyl((0,0,hipz-0.01*H),(0,sh_f,sh_z),0.085*H,0.105*H,top,7)
    b.sph((0,sh_f,sh_z),(0.125*H,0.065*H,0.04*H),top,7,4)
    if skirt: 
        b.cyl((0,0,hipz+0.02*H),(0,0,skirt[0]),0.09*H,skirt[1]*H,skirt[2],8)
    head(b,H,sh_z+0.095*H,sh_f+0.02*H)
    return hip,(sh_f,sh_z)

def new_obj(name,b,x):
    bm=b.bm
    bmesh.ops.remove_doubles(bm,verts=bm.verts,dist=1e-5)
    bmesh.ops.triangulate(bm,faces=bm.faces[:],quad_method='BEAUTY',ngon_method='EAR_CLIP')
    me=bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    for l in list(me.uv_layers)[1:]: me.uv_layers.remove(l)
    for m in mats: me.materials.append(m)
    vs=[v.co for v in me.vertices]
    cx=(min(v.x for v in vs)+max(v.x for v in vs))/2; cy=(min(v.y for v in vs)+max(v.y for v in vs))/2
    mnz=min(v.z for v in vs)
    me.transform(Matrix.Translation((-cx,-cy,-mnz)))
    ob=bpy.data.objects.new(name,me); bpy.context.scene.collection.objects.link(ob)
    ob.location=(x,0,0)
    print("FIG",name,len(me.polygons),"H",round(max(v.co.z for v in me.vertices),3))
    return ob

objs=[]
X=[-6.5,-3.9,-1.3,1.3,3.9,6.5]
# 1 grandmother
b=B(mats); H=1.49
hip,(sf,sz)=walker(b,H,A,Bm,stoop=0.25,skirt=(0.30*H,0.15,A),stride=(0.2,-0.24))
# scarf
hz=sz+0.095*H; hf=sf+0.02*H+0.0
b.sph((0,hf-0.01*H,hz+0.01*H),(0.072*H,0.075*H,0.085*H),C,8,6)
b.cyl((0,hf-0.04*H,hz-0.02*H),(0,hf-0.07*H,hz-0.12*H),0.075*H,0.1*H,C,8)
ha=arm(b,H,(0.125*H,sf,sz),-0.45,A); arm(b,H,(-0.125*H,sf,sz),0.1,A,reach=(-0.15*H,sf+0.05*H,sz-0.32*H))
# bag in right hand
b.cyl((0.13*H,ha[1]-0.0*H,ha[2]),(0.13*H,ha[1],ha[2]-0.08*H),0.008*H,0.008*H,M,4)
b.box((0.13*H,ha[1],ha[2]-0.16*H),(0.07*H,0.14*H,0.17*H),BG)
objs.append(new_obj("Ped_Grandmother",b,X[0]))
# 2 child
b=B(mats); H=1.2
hip,(sf,sz)=walker(b,H,C,Bm,stride=(0.36,-0.4))
b.sph((0,sf+0.03*H,sz+0.095*H+0.12*H*0),(0.0001,0.0001,0.0001),S,3,2) if False else None
b.box((0,sf-0.12*H,sz-0.08*H),(0.20*H,0.12*H,0.26*H),BG)
arm(b,H,(0.125*H,sf,sz),-0.55,C); arm(b,H,(-0.125*H,sf,sz),0.55,C)
b.box((0,0,hip[2]+0.04*H),(0.2*H,0.14*H,0.07*H),Bm)    # shorts band
objs.append(new_obj("Ped_Child",b,X[1]))
# 3 student
b=B(mats); H=1.7
hip,(sf,sz)=walker(b,H,A,Bm,stride=(0.4,-0.46))
b.box((0,sf-0.115*H,sz-0.10*H),(0.21*H,0.13*H,0.29*H),BG)
arm(b,H,(0.125*H,sf,sz),-0.6,A); arm(b,H,(-0.125*H,sf,sz),0.6,A)
objs.append(new_obj("Ped_Student",b,X[2]))
# 4 worker
b=B(mats); H=1.72
hip,(sf,sz)=walker(b,H,C,Bm,stride=(0.34,-0.4))
arm(b,H,(-0.125*H,sf,sz),0.5,C)
ha=arm(b,H,(0.125*H,sf,sz),-0.2,C,reach=(0.11*H,sf+0.17*H,sz-0.12*H))
b.box((0.11*H,ha[1]+0.01*H,ha[2]+0.03*H),(0.045*H,0.012*H,0.08*H),M,rot=(0.3,0,0))
b.box((0.0,sf+0.045*H,sz-0.12*H),(0.012*H,0.01*H,0.01*H),Bm)   # tie bit
objs.append(new_obj("Ped_Worker",b,X[3]))
# 5 wheelchair
b=B(mats)
seat=0.48
# chair
for sx in (-1,1):
    b.cyl((sx*0.30,-0.05,0.30),(sx*0.34,-0.05,0.30),0.30,0.30,T,14)
    b.cyl((sx*0.29,-0.05,0.30),(sx*0.35,-0.05,0.30),0.08,0.08,M,6)
    b.cyl((sx*0.35,-0.05,0.30),(sx*0.37,-0.05,0.30),0.25,0.25,M,12) if False else None
    b.box((sx*0.255,0.05,seat),(0.03,0.50,0.03),AC)
    b.box((sx*0.255,-0.28,seat+0.20),(0.03,0.03,0.42),AC)
    b.cyl((sx*0.255,0.30,seat),(sx*0.24,0.40,0.12),0.016,0.016,AC,4)
    b.box((sx*0.24,0.45,0.10),(0.12,0.16,0.03),M)
    b.cyl((sx*0.22,0.38,0.12),(sx*0.22,0.38,0.06),0.045,0.045,T,6)
b.box((0,0.02,seat),(0.46,0.46,0.05),AC)
b.box((0,-0.27,seat+0.30),(0.44,0.04,0.38),AC)
b.cyl((-0.255,-0.30,seat+0.42),(-0.255,-0.40,seat+0.40),0.015,0.015,M,4); b.cyl((0.255,-0.30,seat+0.42),(0.255,-0.40,seat+0.40),0.015,0.015,M,4)
# person
b.box((0,0.0,seat+0.06),(0.34,0.30,0.08),Bm)
for sx in (-1,1):
    b.cyl((sx*0.10,0.0,seat+0.10),(sx*0.11,0.40,seat+0.12),0.065,0.055,Bm,5)
    b.cyl((sx*0.11,0.40,seat+0.12),(sx*0.11,0.46,0.18),0.055,0.04,Bm,5)
    b.box((sx*0.11,0.50,0.14),(0.08,0.16,0.05),C)
b.cyl((0,-0.08,seat+0.10),(0,-0.06,seat+0.58),0.13,0.15,A,7)
b.sph((0,-0.06,seat+0.59),(0.18,0.09,0.06),A,7,4)
head(b,1.7,seat+0.70,-0.04)
for sx in (-1,1):
    sh=(sx*0.19,-0.06,seat+0.58)
    ha=(sx*0.31,0.10,0.57)
    el=(sx*0.26,0.08,seat+0.28)
    b.cyl(sh,el,0.05,0.045,A,5); b.cyl(el,ha,0.045,0.035,A,5); b.sph(ha,(0.04,0.045,0.04),S,5,4)
objs.append(new_obj("Ped_Wheelchair",b,X[4]))
# 6 parent + stroller
b=B(mats); H=1.65
hip,(sf,sz)=walker(b,H,AC,Bm,stoop=0.08,stride=(0.32,-0.36))
hl=(sf+0.55,0.95)
for sx in (-1,1):
    ha=arm(b,H,(sx*0.125*H,sf,sz),0.0,AC,reach=(sx*0.16,hl[0],hl[1]))
# stroller (in front)
sf0=hl[0]
b.cyl((-0.17,sf0,0.95),(0.17,sf0,0.95),0.015,0.015,M,5)
for sx in (-1,1):
    b.cyl((sx*0.16,sf0,0.95),(sx*0.16,sf0+0.45,0.50),0.014,0.014,M,4)
    b.cyl((sx*0.16,sf0+0.45,0.50),(sx*0.16,sf0+0.35,0.12),0.014,0.014,M,4)
    b.cyl((sx*0.16,sf0+0.45,0.50),(sx*0.16,sf0+0.90,0.12),0.014,0.014,M,4)
    b.cyl((sx*0.20,sf0+0.37,0.12),(sx*0.23,sf0+0.37,0.12),0.12,0.12,T,10)
    b.cyl((sx*0.20,sf0+0.88,0.12),(sx*0.23,sf0+0.88,0.12),0.10,0.10,T,10)
b.box((0,sf0+0.62,0.52),(0.34,0.55,0.07),A)
b.box((0,sf0+0.38,0.68),(0.34,0.06,0.28),A)
b.sph((0,sf0+0.72,0.80),(0.19,0.30,0.22),AC,8,5)     # canopy
b.sph((0,sf0+0.60,0.66),(0.075,0.075,0.075),S,6,4)
b.box((0,sf0+0.45,0.28),(0.28,0.30,0.12),BG)
objs.append(new_obj("Ped_Parent_Stroller",b,X[5]))

for o in bpy.context.scene.objects: o.select_set(True)
bpy.context.view_layer.objects.active=objs[0]
bpy.ops.object.shade_smooth_by_angle(angle=math.radians(40))
bpy.ops.wm.save_as_mainfile(filepath=OUT+"/blender/kl_pedestrians.blend")
bpy.ops.export_scene.gltf(filepath=OUT+"/assets/models/kl_pedestrians.glb",export_format='GLB',use_selection=True,
  export_apply=True,export_yup=True,export_cameras=False,export_lights=False,export_materials='EXPORT')
