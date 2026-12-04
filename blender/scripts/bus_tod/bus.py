import sys, math, os
sys.path.insert(0,'/tmp/claude-0/blender-work2')
from lib import *
OUT="/home/user/alif-manifesto"
bpy.ops.wm.read_factory_settings(use_empty=True)
M=[mk_mat("Canopy","#0047AB",0,0.55), mk_mat("Timber","#B9824A",0,0.75), mk_mat("Steel","#6D747B",0.6,0.45),
 mk_mat("Seat","#FFB259",0,0.6), mk_mat("LED_Board","#15181B",0,0.4),
 mk_mat("LED_Text","#FFB000",0,0.4,"#FFA800",4.0), mk_mat("Bay_Paint","#0047AB",0,0.7),
 mk_mat("Kerb","#D9D3C6",0,0.85), mk_mat("Greenery","#0E7C59",0,0.9),
 mk_mat("Light_Strip","#FFF3D6",0,0.4,"#FFF0C8",3.0), mk_mat("Road","#3B3E42",0,0.9)]
b=B(M)
L=30.0; HC=4.2; HP=0.30
# platform + kerb + road
b.box((0,0,HP/2),(6.0,L,HP),"Kerb")
b.box((3.125,0,HP/2),(0.25,L,HP),"Kerb")
b.box((7.25,0,0.02),(8.0,36,0.04),"Road")
for zc in (-10,0,10):
    b.box((5.0,zc,0.05),(3.0,8.4,0.02),"Bay_Paint")
    b.box((6.7,zc,0.05),(0.15,9.0,0.02),"Bay_Paint")
# columns + beams
for z in range(-15,16,5):
    for x in (-2.7,2.7):
        b.cyl((x,z,HP),(x,z,3.65),0.13,0.13,"Steel",6)
        b.box((x,z,HP+0.1),(0.4,0.4,0.2),"Steel")
    b.box((0,z,3.8),(5.8,0.2,0.3),"Steel")
for x in (-2.7,2.7): b.box((x,0,3.8),(0.25,L+0.6,0.3),"Steel")
# soffit timber boards + roof
for i in range(9):
    b.box((-2.9+i*0.725,0,3.95),(0.62,L+0.8,0.05),"Timber")
for i,zc in enumerate([-12.5,-7.5,-2.5,2.5,7.5,12.5]):
    b.box((0,zc,4.1),(6.8,4.8,0.2),"Canopy",rot=(0,0.035*(1 if i%2 else -1),0))
    b.box((0,zc,4.27),(1.6,4.2,0.14),"Greenery")
b.box((0,0,4.0),(6.4,L+0.6,0.1),"Steel")
# light strips
for x in (-1.45,1.45): b.box((x,0,3.88),(0.14,L-1,0.05),"Light_Strip")
# back timber wall with gaps + route maps
for zc in (-12,-6,0,6,12):
    b.box((-3.05,zc,1.3),(0.14,4.2,2.6),"Timber")
    for h in (0.5,1.3,2.1): b.box((-2.95,zc,h),(0.05,4.2,0.07),"Steel")
    b.box((-2.93,zc,1.8),(0.06,2.6,1.7),"Steel")
    b.box((-2.89,zc,1.8),(0.04,2.4,1.5),"Kerb")
    for j in (-0.8,0.0,0.8): b.box((-2.86,zc+j,1.8),(0.03,0.08,1.1),"Bay_Paint")
    b.box((-2.86,zc,1.6),(0.03,2.0,0.08),"Bay_Paint")
    b.box((-2.86,zc,2.2),(0.03,1.4,0.08),"Seat")
# benches
for zc in (-12,-6,0,6,12):
    zz=zc+(1.3 if zc!=0 else 1.3)
    b.box((-2.3,zz,0.75),(0.46,2.2,0.06),"Seat")
    b.box((-2.62,zz,1.05),(0.06,2.2,0.4),"Seat")
    for dz in (-0.9,0.9):
        b.box((-2.3,zz+dz,0.52),(0.4,0.07,0.44),"Steel")
# leaning rails near kerb
for zc in (-13.5,-8,-2.5,2.5,8,13.5):
    b.cyl((2.2,zc-0.9,1.0),(2.2,zc+0.9,1.0),0.04,0.04,"Steel",5)
    for dz in (-0.8,0.8): b.cyl((2.2,zc+dz,HP),(2.2,zc+dz,1.0),0.04,0.04,"Steel",5)
# bins
for zc in (-14.0,-3.5,3.5,14.0):
    b.cyl((-2.1,zc,HP),(-2.1,zc,1.2),0.32,0.3,"Steel",8)
    b.cyl((-2.1,zc,1.2),(-2.1,zc,1.3),0.34,0.34,"Seat",8)
# planters + trees
def planter(x,z,s=1.0):
    b.box((x,z,0.4),(1.8,1.8,0.8),"Timber"); b.box((x,z,0.85),(1.5,1.5,0.15),"Greenery")
    b.cyl((x,z,0.8),(x,z,2.6*s),0.14,0.1,"Timber",5)
    b.sph((x,z,3.2*s),(1.5*s,1.5*s,1.2*s),"Greenery",7,4)
    b.sph((x+0.5,z+0.3,2.5*s),(1.0*s,1.0*s,0.8*s),"Greenery",6,4)
for z in (-17.5,17.5): planter(0,z,1.1)
for z in (-9,0,9): planter(-4.5,z,1.0)
for z in (-14.5,14.5): planter(5,z,0.0001+0.0) if False else None
# LED boards hanging
boards=[(-10,"750  2 MIN","T803  5 MIN"),(0,"B114  4 MIN","750  9 MIN"),(10,"402  3 MIN","T803  12 MIN")]
import bpy
for zc,l1,l2 in boards:
    for dz in (-1.4,1.4): b.cyl((2.0,zc+dz,3.95),(2.0,zc+dz,3.2),0.025,0.025,"Steel",4)
    b.box((2.0,zc,2.7),(0.14,3.6,1.1),"LED_Board")
    b.box((2.0,zc,2.7),(0.18,3.7,0.06),"Steel") if False else None
    for ln,(txt,h) in enumerate(((l1,2.95),(l2,2.5))):
        cu=bpy.data.curves.new("t","FONT"); cu.body=txt; cu.size=0.36; cu.extrude=0.012; cu.resolution_u=1
        cu.align_x='CENTER'; cu.align_y='CENTER'
        ob=bpy.data.objects.new("t",cu); bpy.context.scene.collection.objects.link(ob)
        bpy.context.view_layer.objects.active=ob; ob.select_set(True)
        bpy.ops.object.convert(target='MESH'); me=ob.data
        mt=Matrix.Translation(P(2.0+0.08,zc,h))@(Matrix.Rotation(math.pi/2,4,'Z')@Matrix.Rotation(math.pi/2,4,'X'))
        b.add_mesh(me,"LED_Text",mt)
        bpy.data.objects.remove(ob)
bm=b.bm
bmesh.ops.triangulate(bm,faces=bm.faces[:])
me=bpy.data.meshes.new("KL_BusInterchange_mesh"); bm.to_mesh(me); bm.free()
for m in M: me.materials.append(m)
xs=[v.co.x for v in me.vertices]; ys=[v.co.y for v in me.vertices]; zs=[v.co.z for v in me.vertices]
me.transform(Matrix.Translation((-(min(xs)+max(xs))/2,-(min(ys)+max(ys))/2,-min(zs))))
print("shelter x offset after centring:",-(min(xs)+max(xs))/2)
ob=bpy.data.objects.new("KL_BusInterchange",me); bpy.context.scene.collection.objects.link(ob)
print("tris",len(me.polygons))
bpy.ops.object.select_all(action='DESELECT'); ob.select_set(True)
bpy.ops.wm.save_as_mainfile(filepath=OUT+"/blender/kl_bus_interchange.blend")
bpy.ops.export_scene.gltf(filepath=OUT+"/assets/models/kl_bus_interchange.glb",export_format='GLB',use_selection=True,export_apply=True,export_yup=True,export_cameras=False,export_lights=False,export_materials='EXPORT',export_normals=False)
print("size",os.path.getsize(OUT+"/assets/models/kl_bus_interchange.glb"))
