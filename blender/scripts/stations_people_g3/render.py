import bpy, sys, json
from mathutils import Vector
cfg=json.load(open(sys.argv[sys.argv.index('--')+1]))
bpy.ops.wm.open_mainfile(filepath=cfg["blend"])
sc=bpy.context.scene
sc.render.engine='CYCLES'; sc.cycles.device='CPU'; sc.cycles.samples=cfg.get("samples",24); sc.cycles.use_denoising=False
sc.render.resolution_x=cfg.get("w",900); sc.render.resolution_y=cfg.get("h",600); sc.render.resolution_percentage=100
w=bpy.data.worlds.new("w"); w.use_nodes=True; sc.world=w
bg=w.node_tree.nodes["Background"]; bg.inputs[0].default_value=(0.75,0.75,0.75,1); bg.inputs[1].default_value=1.0
sc.view_settings.view_transform='Standard'
sun=bpy.data.objects.new("s",bpy.data.lights.new("s",'SUN')); sun.data.energy=3; sc.collection.objects.link(sun)
sun.rotation_euler=(0.9,0.2,0.6)
ob=bpy.data.objects[cfg["obj"]]
for s in cfg["shots"]:
    for m in ob.data.materials:
        pass
    cam=bpy.data.objects.new("c",bpy.data.cameras.new("c")); sc.collection.objects.link(cam)
    cam.data.lens=s["lens"]; cam.data.clip_end=500; sc.camera=cam; cam.location=s["loc"]
    d=Vector(s["target"])-Vector(s["loc"]); cam.rotation_euler=d.to_track_quat('-Z','Y').to_euler()
    # optional hide of named material faces (roof)
    if s.get("hide"):
        import bmesh
        bm=bmesh.new(); bm.from_mesh(ob.data); hid=[i for i,m in enumerate(ob.data.materials) if m.name in s["hide"]]
        bmesh.ops.delete(bm,geom=[f for f in bm.faces if f.material_index in hid],context='FACES')
        me2=bpy.data.meshes.new("x"); bm.to_mesh(me2)
        for m in ob.data.materials: me2.materials.append(m)
        orig=ob.data; ob.data=me2
    sc.render.filepath=s["out"]; bpy.ops.render.render(write_still=True)
    if s.get("hide"): ob.data=orig
