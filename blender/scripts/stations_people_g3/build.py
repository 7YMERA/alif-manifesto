import bpy, bmesh, math, os
from mathutils import Vector, Matrix
OUT="/home/user/alif-manifesto"
SCR="/tmp/claude-0/-home-user/31e87e38-8b60-5b78-b972-398eda51e7fc/scratchpad"
bpy.ops.wm.read_factory_settings(use_empty=True)

def hexc(h):
    h=h.lstrip('#'); c=[int(h[i:i+2],16)/255 for i in (0,2,4)]
    lin=lambda v: v/12.92 if v<=0.04045 else ((v+0.055)/1.055)**2.4
    return (*[lin(v) for v in c],1)
def mat(name,col,metal=0,rough=0.6,emit=None,es=0):
    m=bpy.data.materials.new(name); m.use_nodes=True
    b=m.node_tree.nodes["Principled BSDF"]
    c=hexc(col)
    b.inputs["Base Color"].default_value=c
    b.inputs["Metallic"].default_value=metal
    b.inputs["Roughness"].default_value=rough
    if emit:
        b.inputs["Emission Color"].default_value=hexc(emit); b.inputs["Emission Strength"].default_value=es
    m.diffuse_color=c
    return m
mats=[mat("Body","#D92332",0,0.5), mat("Seat_Tyres","#151515",0,0.85), mat("Metal","#9AA0A6",0.6,0.4),
 mat("Rider_Clothes","#0047AB",0,0.8), mat("Rider_Skin","#B98560",0,0.7), mat("Helmet","#F2F2F2",0,0.35),
 mat("Headlight","#FFF1D0",0,0.3,"#FFE2A8",3.0), mat("Taillight","#E01010",0,0.3,"#FF1A1A",2.5)]
MI={m.name:i for i,m in enumerate(mats)}

bm=bmesh.new()
def P(x,f,z): return Vector((x,-f,z))   # f = forward, Blender -Y -> glTF +Z
def fin(geom,m):
    for e in geom:
        if isinstance(e,bmesh.types.BMFace): e.material_index=MI[m]
def box(c,s,m,rot=0.0):
    r=bmesh.ops.create_cube(bm,size=1.0)
    mt=Matrix.Translation(P(*c))@Matrix.Rotation(rot,4,'X')@Matrix.Diagonal((s[0],s[1],s[2],1))
    bmesh.ops.transform(bm,matrix=mt,verts=r["verts"])
    fin({f for v in r["verts"] for f in v.link_faces},m)
def cyl(a,b,r0,r1,m,seg=8):
    a=P(*a); b=P(*b); d=b-a
    r=bmesh.ops.create_cone(bm,cap_ends=True,segments=seg,radius1=r0,radius2=r1,depth=d.length)
    q=Vector((0,0,1)).rotation_difference(d.normalized())
    mt=Matrix.Translation((a+b)/2)@q.to_matrix().to_4x4()
    bmesh.ops.transform(bm,matrix=mt,verts=r["verts"])
    fin({f for v in r["verts"] for f in v.link_faces},m)
def sph(c,s,m,seg=10,rings=6):
    r=bmesh.ops.create_uvsphere(bm,u_segments=seg,v_segments=rings,radius=1.0)
    mt=Matrix.Translation(P(*c))@Matrix.Diagonal((s[0],s[1],s[2],1))
    bmesh.ops.transform(bm,matrix=mt,verts=r["verts"])
    fin({f for v in r["verts"] for f in v.link_faces},m)
def wheel(f):
    r=bmesh.ops.create_cone(bm,cap_ends=True,segments=20,radius1=0.27,radius2=0.27,depth=0.1)
    bmesh.ops.transform(bm,matrix=Matrix.Translation(P(0,f,0.27))@Matrix.Rotation(math.pi/2,4,'Y'),verts=r["verts"])
    fin({x for v in r["verts"] for x in v.link_faces},"Seat_Tyres")
    cyl((-0.06,f,0.27),(0.06,f,0.27),0.13,0.13,"Metal",10)

# wheels
wheel(0.68); wheel(-0.62)
# fork + steering
for sx in (-0.07,0.07):
    cyl((sx,0.68,0.27),(sx*1.2,0.50,0.98),0.025,0.025,"Metal",6)
cyl((0,0.5,0.9),(0,0.5,1.05),0.04,0.04,"Metal",6)
# handlebar + grips
cyl((-0.33,0.50,1.04),(0.33,0.50,1.04),0.02,0.02,"Metal",6)
cyl((-0.36,0.50,1.04),(-0.27,0.50,1.04),0.03,0.03,"Seat_Tyres",6)
cyl((0.27,0.50,1.04),(0.36,0.50,1.04),0.03,0.03,"Seat_Tyres",6)
# mirrors
for sx in (-1,1):
    cyl((sx*0.30,0.50,1.04),(sx*0.34,0.46,1.2),0.01,0.01,"Metal",4)
# handlebar cover + headlight
box((0,0.53,1.0),(0.30,0.18,0.14),"Body")
box((0,0.62,0.93),(0.2,0.06,0.13),"Headlight")
# front fender
box((0,0.70,0.58),(0.12,0.34,0.03),"Body")
# leg shield (slanted)
box((0,0.43,0.62),(0.36,0.07,0.72),"Body",rot=0.2)
# floorboard
box((0,0.12,0.2),(0.40,0.60,0.05),"Body")
box((0,0.12,0.15),(0.30,0.5,0.08),"Metal")
# rear body / cowl
box((0,-0.50,0.62),(0.32,0.74,0.20),"Body")
box((0,-0.86,0.64),(0.30,0.16,0.18),"Body",rot=0.15)
box((0,-0.22,0.40),(0.30,0.08,0.44),"Body")
# seat
box((0,-0.38,0.78),(0.30,0.70,0.10),"Seat_Tyres")
# rear fender
box((0,-0.62,0.60),(0.18,0.30,0.03),"Body")
# taillight
box((0,-0.96,0.64),(0.18,0.04,0.07),"Taillight")
# rack
box((0,-0.80,0.85),(0.28,0.3,0.03),"Metal")
# engine + exhaust
box((0,-0.2,0.28),(0.2,0.28,0.24),"Metal")
cyl((0.17,-0.15,0.22),(0.17,-0.88,0.30),0.04,0.05,"Metal",8)
# swingarm
for sx in (-0.1,0.1): cyl((sx,-0.1,0.27),(sx,-0.62,0.27),0.02,0.02,"Metal",5)

# ---- rider ----
hip=(0,-0.42,0.80)
# torso
cyl((0,-0.40,0.84),(0,-0.30,1.22),0.15,0.19,"Rider_Clothes",8)
sph((0,-0.30,1.22),(0.21,0.12,0.07),"Rider_Clothes",8,4)
# neck + head + helmet
cyl((0,-0.28,1.24),(0,-0.26,1.32),0.045,0.045,"Rider_Skin",6)
sph((0,-0.22,1.34),(0.085,0.09,0.10),"Rider_Skin",8,5)
sph((0,-0.23,1.41),(0.135,0.16,0.135),"Helmet",12,8)
box((0,-0.09,1.405),(0.20,0.03,0.05),"Seat_Tyres")   # visor strip
# arms
for sx in (-1,1):
    sh=(sx*0.21,-0.29,1.19); el=(sx*0.29,0.08,1.03); ha=(sx*0.32,0.49,1.04)
    cyl(sh,el,0.05,0.045,"Rider_Clothes",6)
    cyl(el,ha,0.045,0.035,"Rider_Clothes",6)
    sph(ha,(0.04,0.045,0.04),"Rider_Skin",6,4)
# legs
for sx in (-1,1):
    hp=(sx*0.12,-0.42,0.86); kn=(sx*0.15,0.08,0.88); an=(sx*0.15,0.20,0.30)
    cyl(hp,kn,0.075,0.06,"Rider_Clothes",6)
    sph(kn,(0.06,0.06,0.06),"Rider_Clothes",6,4)
    cyl(kn,an,0.06,0.045,"Rider_Clothes",6)
    box((sx*0.15,0.27,0.27),(0.09,0.22,0.07),"Seat_Tyres")

bmesh.ops.remove_doubles(bm,verts=bm.verts,dist=1e-5)
me=bpy.data.meshes.new("KL_MotorbikeRider")
bm.to_mesh(me); bm.free()
for m in mats: me.materials.append(m)
ob=bpy.data.objects.new("KL_MotorbikeRider",me)
bpy.context.scene.collection.objects.link(ob)
bpy.context.view_layer.objects.active=ob; ob.select_set(True)
# triangulate + ground at z=0, centred X/Y
bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT')
bpy.ops.mesh.quads_convert_to_tris(); bpy.ops.object.mode_set(mode='OBJECT')
bb=[ob.matrix_world@Vector(c) for c in ob.bound_box]
mnz=min(v.z for v in bb); cy=(min(v.y for v in bb)+max(v.y for v in bb))/2
me.transform(Matrix.Translation((0,-cy,-mnz))); 
bpy.ops.object.shade_smooth_by_angle(angle=math.radians(40))
print("tris",len(me.polygons))
bpy.ops.wm.save_as_mainfile(filepath=OUT+"/blender/kl_motorbike_rider.blend")
bpy.ops.export_scene.gltf(filepath=OUT+"/assets/models/kl_motorbike_rider.glb",export_format='GLB',use_selection=True,
  export_apply=True,export_yup=True,export_cameras=False,export_lights=False,export_normals=True,export_materials='EXPORT')
print(os.path.getsize(OUT+"/assets/models/kl_motorbike_rider.glb"))

