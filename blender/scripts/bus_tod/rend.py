import bpy, sys, json, math
from mathutils import Vector
cfg=json.load(open(sys.argv[sys.argv.index('--')+1]))
bpy.ops.wm.open_mainfile(filepath=cfg["blend"])
sc=bpy.context.scene
sc.render.engine='CYCLES'; sc.cycles.device='CPU'; sc.cycles.samples=cfg.get("samples",24); sc.cycles.use_denoising=False
sc.render.resolution_x=cfg.get("w",1200); sc.render.resolution_y=cfg.get("h",800)
w=bpy.data.worlds.new("w"); w.use_nodes=True; sc.world=w
bg=w.node_tree.nodes["Background"]; bg.inputs[0].default_value=(0.75,0.75,0.75,1); bg.inputs[1].default_value=1.0
sc.view_settings.view_transform='Standard'
sun=bpy.data.objects.new("s",bpy.data.lights.new("s",'SUN')); sun.data.energy=3.5; sc.collection.objects.link(sun)
sun.rotation_euler=(0.9,0.2,0.6)
if cfg.get("ground"):
    bpy.ops.mesh.primitive_plane_add(size=400,location=(0,0,-0.02)); g=bpy.context.object
    m=bpy.data.materials.new("g"); m.diffuse_color=(0.45,0.45,0.42,1); m.use_nodes=True; m.node_tree.nodes["Principled BSDF"].inputs[0].default_value=(0.3,0.3,0.28,1); g.data.materials.append(m)
for s in cfg["shots"]:
    cam=bpy.data.objects.new("c",bpy.data.cameras.new("c")); sc.collection.objects.link(cam)
    cam.data.lens=s["lens"]; cam.data.clip_end=800; sc.camera=cam
    cv=lambda p:(p[0],-p[2],p[1])   # gltf -> blender
    cam.location=cv(s["loc"]); d=Vector(cv(s["target"]))-Vector(cv(s["loc"])); cam.rotation_euler=d.to_track_quat('-Z','Y').to_euler()
    sc.render.filepath=s["out"]; bpy.ops.render.render(write_still=True)
