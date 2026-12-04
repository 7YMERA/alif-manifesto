import bpy,sys
for f in ("kl_tod_blocks","kl_bus_interchange"):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=f"/home/user/alif-manifesto/assets/models/{f}.glb")
    print("==",f)
    for o in bpy.context.scene.objects:
        print(o.name,o.type,"parent",o.parent,"loc",tuple(round(v,2) for v in o.location),"rot",tuple(round(v,2) for v in o.rotation_euler),"scale",tuple(round(v,2) for v in o.scale))
        if o.type=='MESH':
            me=o.data; me.calc_loop_triangles()
            ws=[o.matrix_world@v.co for v in me.vertices]
            mn=[min(w[i] for w in ws) for i in range(3)]; mx=[max(w[i] for w in ws) for i in range(3)]
            # blender Z up == glTF Y up
            print(" tris",len(me.loop_triangles),"bbox X",round(mn[0],2),round(mx[0],2),"Y(up)",round(mn[2],2),round(mx[2],2),"Z",round(-mx[1],2),round(-mn[1],2))
            print(" mats",[m.name for m in me.materials])
