import bpy, sys, json
from mathutils import Vector
cfg=json.load(open(sys.argv[sys.argv.index('--')+1]))
bpy.ops.wm.open_mainfile(filepath=cfg["blends"][0])
sc=bpy.context.scene
for p,names in cfg["blends"][1:]:
    with bpy.data.libraries.load(p,link=False) as (src,dst): dst.objects=[n for n in src.objects]
    for o in dst.objects:
        if o: sc.collection.objects.link(o)
sc.render.engine='CYCLES'; sc.cycles.device='CPU'; sc.cycles.samples=cfg.get("samples",24); sc.cycles.use_denoising=False
sc.render.resolution_x=900; sc.render.resolution_y=600; sc.render.resolution_percentage=100
w=bpy.data.worlds.new("w"); w.use_nodes=True; sc.world=w
bg=w.node_tree.nodes["Background"]; bg.inputs[0].default_value=(0.75,0.75,0.75,1); bg.inputs[1].default_value=1.0
sc.view_settings.view_transform='Standard'
sun=bpy.data.objects.new("s",bpy.data.lights.new("s",'SUN')); sun.data.energy=3; sc.collection.objects.link(sun); sun.rotation_euler=(0.9,0.2,0.6)
for s in cfg["shots"]:
    cam=bpy.data.objects.new("c",bpy.data.cameras.new("c")); sc.collection.objects.link(cam)
    cam.data.lens=s["lens"]; cam.data.clip_end=800; sc.camera=cam; cam.location=s["loc"]
    d=Vector(s["target"])-Vector(s["loc"]); cam.rotation_euler=d.to_track_quat('-Z','Y').to_euler()
    sc.render.filepath=s["out"]; bpy.ops.render.render(write_still=True)
