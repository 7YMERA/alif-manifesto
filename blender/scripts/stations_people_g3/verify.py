import bpy
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath="/home/user/alif-manifesto/assets/models/kl_motorbike_rider.glb")
t=0
for o in bpy.context.scene.objects:
    print(o.name,o.type,o.parent)
    if o.type=='MESH':
        me=o.data; me.calc_loop_triangles(); t+=len(me.loop_triangles)
        print("dims(Blender xyz, Y=len)",tuple(round(d,3) for d in o.dimensions),"zmin",min((o.matrix_world@v.co).z for v in me.vertices))
        print([m.name for m in me.materials])
print("tris",t)
