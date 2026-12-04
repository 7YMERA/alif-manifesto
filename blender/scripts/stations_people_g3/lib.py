import bpy, bmesh, math
from mathutils import Vector, Matrix, Euler

def hexc(h):
    h=h.lstrip('#'); c=[int(h[i:i+2],16)/255 for i in (0,2,4)]
    lin=lambda v: v/12.92 if v<=0.04045 else ((v+0.055)/1.055)**2.4
    return (*[lin(v) for v in c],1)

def mk_mat(name,col,metal=0,rough=0.6,emit=None,es=0):
    m=bpy.data.materials.new(name); m.use_nodes=True
    b=m.node_tree.nodes["Principled BSDF"]; c=hexc(col)
    b.inputs["Base Color"].default_value=c
    b.inputs["Metallic"].default_value=metal
    b.inputs["Roughness"].default_value=rough
    if emit:
        b.inputs["Emission Color"].default_value=hexc(emit); b.inputs["Emission Strength"].default_value=es
    m.diffuse_color=c
    return m

def P(x,f,z): return Vector((x,-f,z))   # f = forward; Blender -Y -> glTF +Z

class B:
    def __init__(s,mats):
        s.bm=bmesh.new(); s.bm.loops.layers.uv.verify(); s.names=[m.name for m in mats]; s.T=Matrix.Identity(4); s.st=[]
    def push(s,M): s.st.append(s.T); s.T=s.T@M
    def pop(s): s.T=s.st.pop()
    def _fin(s,verts,m):
        i=s.names.index(m)
        for f in {f for v in verts for f in v.link_faces}: f.material_index=i
    def box(s,c,sz,m,rot=(0,0,0)):
        r=bmesh.ops.create_cube(s.bm,size=1.0)
        mt=s.T@Matrix.Translation(P(*c))@Euler(rot).to_matrix().to_4x4()@Matrix.Diagonal((sz[0],sz[1],sz[2],1))
        bmesh.ops.transform(s.bm,matrix=mt,verts=r["verts"]); s._fin(r["verts"],m)
    def cyl(s,a,b,r0,r1,m,seg=5):
        a=P(*a); b=P(*b); d=b-a
        if d.length<1e-6: return
        r=bmesh.ops.create_cone(s.bm,cap_ends=True,segments=seg,radius1=r0,radius2=r1,depth=d.length)
        q=Vector((0,0,1)).rotation_difference(d.normalized())
        mt=s.T@Matrix.Translation((a+b)/2)@q.to_matrix().to_4x4()
        bmesh.ops.transform(s.bm,matrix=mt,verts=r["verts"]); s._fin(r["verts"],m)
    def sph(s,c,sz,m,seg=8,rings=5):
        r=bmesh.ops.create_uvsphere(s.bm,u_segments=seg,v_segments=rings,radius=1.0)
        mt=s.T@Matrix.Translation(P(*c))@Matrix.Diagonal((sz[0],sz[1],sz[2],1))
        bmesh.ops.transform(s.bm,matrix=mt,verts=r["verts"]); s._fin(r["verts"],m)
    def add_mesh(s,me,m,mt):
        """append an existing mesh (blender coords) with matrix"""
        b2=bmesh.new(); b2.from_mesh(me); bmesh.ops.transform(b2,matrix=s.T@mt,verts=b2.verts)
        i=s.names.index(m)
        for f in b2.faces: f.material_index=i
        tmp=bpy.data.meshes.new("tmp"); b2.to_mesh(tmp); b2.free(); s.bm.from_mesh(tmp)
        bpy.data.meshes.remove(tmp)

def finish(b,name,mats,outdir_blend,outdir_glb,centre_xy=True):
    import bpy as _b
    bm=b.bm
    bmesh.ops.remove_doubles(bm,verts=bm.verts,dist=1e-5)
    bmesh.ops.triangulate(bm,faces=bm.faces[:],quad_method='BEAUTY',ngon_method='EAR_CLIP')
    me=bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    keep=me.uv_layers[0]
    for l in list(me.uv_layers)[1:]: me.uv_layers.remove(l)
    keep.name='UVMap'; me.uv_layers.active=keep
    for m in mats: me.materials.append(m)
    ob=bpy.data.objects.new(name,me)
    bpy.context.scene.collection.objects.link(ob)
    bpy.context.view_layer.objects.active=ob; ob.select_set(True)
    vs=[v.co for v in me.vertices]
    mnz=min(v.z for v in vs)
    cx=(min(v.x for v in vs)+max(v.x for v in vs))/2; cy=(min(v.y for v in vs)+max(v.y for v in vs))/2
    if not centre_xy: cx=cy=0
    me.transform(Matrix.Translation((-cx,-cy,-mnz)))
    print('BBOX x',min(v.x for v in vs),max(v.x for v in vs),'f',-max(v.y for v in vs),-min(v.y for v in vs),'z',max(v.z for v in vs)-mnz)
    bpy.ops.object.shade_smooth_by_angle(angle=math.radians(40))
    print("TRIS",len(me.polygons))
    bpy.ops.wm.save_as_mainfile(filepath=outdir_blend)
    bpy.ops.export_scene.gltf(filepath=outdir_glb,export_format='GLB',use_selection=True,
      export_apply=True,export_yup=True,export_cameras=False,export_lights=False,export_materials='EXPORT')

def bike(b,frame,metal,tyre,detail=1,basket=False,crank=0.0,rack=True):
    """city bike, local forward=+f, length ~1.76, wheels r .34"""
    if not detail: return bike_lite(b,frame,metal,tyre,basket)
    sw=16; ts=5
    R=0.34; fa=0.54; ra=-0.54
    for f in (fa,ra):
        b.cyl((-0.02,f,R),(0.02,f,R),R,R,tyre,sw)
        b.cyl((-0.026,f,R),(0.026,f,R),R*0.78 if detail else R*0.7,R*0.78 if detail else R*0.7,metal,sw if detail else 6)
    BB=(-0.08,0.30); HL=(0.40,0.80); HT=(0.36,1.00); ST=(-0.28,0.95)
    t=0.017
    b.cyl((0,HL[0],HL[1]),(0,HT[0],HT[1]),0.022,0.022,frame,ts)
    b.cyl((0,HL[0],HL[1]),(0,0.22,0.42),t*1.2,t*1.2,frame,ts)
    b.cyl((0,0.22,0.42),(0,BB[0],BB[1]),t*1.2,t*1.2,frame,ts)
    b.cyl((0,BB[0],BB[1]),(0,ST[0],ST[1]),t,t,frame,ts)
    for sx in (-0.05,0.05):
        b.cyl((sx,BB[0],BB[1]),(sx,ra,R),t*0.8,t*0.8,frame,ts)
        b.cyl((sx,-0.26,0.80),(sx,ra,R),t*0.8,t*0.8,frame,ts)
        b.cyl((sx,HL[0],HL[1]),(sx,fa,R),t*0.9,t*0.9,metal,ts)
    # stem+bars
    b.cyl((0,HT[0],HT[1]),(0,0.31,1.09),0.015,0.015,metal,4)
    b.cyl((-0.29,0.31,1.09),(0.29,0.31,1.09),0.013,0.013,metal,4)
    for sx in (-0.29,0.29): b.cyl((sx,0.31,1.09),(sx,0.19,1.06),0.017,0.017,tyre,4)
    # seat
    b.cyl((0,ST[0],ST[1]),(0,ST[0]-0.01,1.0),0.013,0.013,metal,4)
    b.box((0,-0.30,1.02),(0.17,0.27,0.05),tyre)
    # fenders
    b.box((0,0.60,0.70),(0.07,0.46,0.012),frame,rot=(-0.0,0,0))
    b.box((0,-0.58,0.70),(0.07,0.48,0.012),frame)
    if rack: b.box((0,-0.60,0.74),(0.14,0.30,0.012),metal)
    # cranks
    a=crank
    for sgn,x in ((1,0.09),(-1,-0.09)):
        pf=BB[0]+sgn*0.17*math.sin(a); pz=BB[1]-sgn*0.17*math.cos(a)
        b.cyl((x,BB[0],BB[1]),(x,pf,pz),0.01,0.01,metal,4)
        b.box((x*1.5,pf,pz),(0.09,0.05,0.02),tyre)
    if detail:
        b.cyl((0.04,BB[0],BB[1]),(0.06,BB[0],BB[1]),0.07,0.07,metal,8)
    if basket:
        b.box((0,0.64,0.82),(0.36,0.30,0.02),metal)
        for sx in (-0.18,0.18): b.box((sx,0.64,0.94),(0.015,0.30,0.24),metal)
        for fz in (0.49,0.79): b.box((0,fz,0.94),(0.36,0.015,0.24),metal)
        b.cyl((0,0.31,1.09),(0,0.50,0.84),0.01,0.01,metal,4)

def scooter(b,body,metal,seatm,glass):
    R=0.27
    for f in (0.68,-0.62):
        b.cyl((-0.05,f,R),(0.05,f,R),R,R,seatm,9)
    b.cyl((0,0.68,0.27),(0,0.50,0.98),0.04,0.04,metal,4)
    b.cyl((-0.33,0.50,1.04),(0.33,0.50,1.04),0.02,0.02,metal,4)
    b.box((0,0.53,1.0),(0.30,0.18,0.14),body)
    b.box((0,0.62,0.93),(0.2,0.06,0.13),glass)
    b.box((0,0.70,0.60),(0.12,0.34,0.03),body)
    b.box((0,0.43,0.62),(0.36,0.07,0.72),body,rot=(0.2,0,0))
    b.box((0,0.12,0.2),(0.40,0.60,0.05),body)
    b.box((0,-0.50,0.62),(0.32,0.74,0.20),body)
    b.box((0,-0.86,0.64),(0.30,0.16,0.18),body,rot=(0.15,0,0))
    b.box((0,-0.22,0.40),(0.30,0.08,0.44),body)
    b.box((0,-0.38,0.78),(0.30,0.70,0.10),seatm)
    b.cyl((0.17,-0.15,0.22),(0.17,-0.88,0.30),0.04,0.05,metal,4)

def bike_lite(b,frame,metal,tyre,basket):
    R=0.34
    for f in (0.54,-0.54):
        b.cyl((-0.02,f,R),(0.02,f,R),R,R,tyre,8)
    t=0.02
    b.cyl((0,0.40,0.80),(0,0.36,1.0),0.025,0.025,frame,4)
    b.cyl((0,0.40,0.80),(0,-0.08,0.30),t*1.2,t*1.2,frame,4)
    b.cyl((0,-0.08,0.30),(0,-0.28,0.95),t,t,frame,4)
    b.cyl((0,-0.08,0.30),(0,-0.54,R),t,t,frame,4)
    b.cyl((0,-0.26,0.80),(0,-0.54,R),t,t,frame,4)
    b.cyl((0,0.40,0.80),(0,0.54,R),0.025,0.025,metal,4)
    b.cyl((0,0.36,1.0),(0,0.31,1.09),0.015,0.015,metal,4)
    b.cyl((-0.29,0.31,1.09),(0.29,0.31,1.09),0.015,0.015,metal,4)
    b.box((0,-0.30,1.02),(0.17,0.27,0.05),tyre)
    b.cyl((0,-0.08,0.30),(0,0.0,0.30),0.01,0.01,metal,3)
    if basket: b.box((0,0.64,0.95),(0.36,0.30,0.24),metal)

def prism(b,pts,axis,a0,d,m):
    """extrude polygon pts (2D) along axis. axis 'x': pts=(f,z); axis 'f': pts=(x,z)"""
    def W(p,a):
        return b.T@P(a,p[0],p[1]) if axis=='x' else b.T@P(p[0],a,p[1])
    v0=[b.bm.verts.new(W(p,a0)) for p in pts]; v1=[b.bm.verts.new(W(p,a0+d)) for p in pts]
    n=len(pts); fs=[]
    fs.append(b.bm.faces.new(v0)); fs.append(b.bm.faces.new(v1[::-1]))
    for i in range(n):
        j=(i+1)%n; fs.append(b.bm.faces.new((v0[i],v0[j],v1[j],v1[i])))
    for f in fs: f.material_index=b.names.index(m)
    bmesh.ops.recalc_face_normals(b.bm,faces=fs)

def panel(b,c,sz,m,tile=1.2):
    """box with UVs on faces facing +-X (pattern texture): uv=(f/tile,z/tile)"""
    r=bmesh.ops.create_cube(b.bm,size=1.0)
    mt=b.T@Matrix.Translation(P(*c))@Matrix.Diagonal((sz[0],sz[1],sz[2],1))
    bmesh.ops.transform(b.bm,matrix=mt,verts=r["verts"]); b._fin(r["verts"],m)
    uv=b.bm.loops.layers.uv.verify()
    for f in {f for v in r["verts"] for f in v.link_faces}:
        f.normal_update()
        if abs(f.normal.x)>0.9:
            for l in f.loops:
                co=l.vert.co; l[uv].uv=(-co.y/tile,co.z/tile)

def text_mesh(s,size,res=2):
    cu=bpy.data.curves.new("t",'FONT'); cu.body=s; cu.size=size; cu.extrude=0.0; cu.resolution_u=res
    cu.align_x='CENTER'; cu.align_y='CENTER'
    o=bpy.data.objects.new("t",cu); bpy.context.scene.collection.objects.link(o)
    bpy.context.view_layer.update()
    me=bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get()))
    bpy.data.objects.remove(o); return me

def tracks(b,rail,xs=(9.2,19.6),half=25.0):
    n=int(2*half/0.65)
    for x0 in xs:
        b.box((x0,0,0.06),(3.4,2*half,0.12),rail)
        for i in range(n+1):
            f=-half+0.35+i*0.65
            b.box((x0,f,0.19),(2.6,0.26,0.1),rail)
        for sx in (-0.7175,0.7175): b.box((x0+sx,0,0.27),(0.07,2*half,0.16),rail)

def prismz(b,pts,z0,d,m):
    """extrude polygon pts=(x,f) vertically from z0 by d"""
    v0=[b.bm.verts.new(b.T@P(p[0],p[1],z0)) for p in pts]; v1=[b.bm.verts.new(b.T@P(p[0],p[1],z0+d)) for p in pts]
    n=len(pts); fs=[b.bm.faces.new(v0),b.bm.faces.new(v1[::-1])]
    for i in range(n):
        j=(i+1)%n; fs.append(b.bm.faces.new((v0[i],v0[j],v1[j],v1[i])))
    for f in fs: f.material_index=b.names.index(m)
    bmesh.ops.recalc_face_normals(b.bm,faces=fs)

def strip(b,pts,w,z,m,closed=False):
    n=len(pts); L=[];R=[]
    for i in range(n):
        a=pts[(i-1)%n] if closed else pts[max(i-1,0)]; c=pts[(i+1)%n] if closed else pts[min(i+1,n-1)]
        tx,tf=c[0]-a[0],c[1]-a[1]; l=math.hypot(tx,tf) or 1; nx,nf=-tf/l*w/2,tx/l*w/2
        L.append((pts[i][0]+nx,pts[i][1]+nf)); R.append((pts[i][0]-nx,pts[i][1]-nf))
    if closed:
        prismz(b,L,z-0.02,0.02,m) if False else None
        # annulus: build as quads ring (two-sided strip of prisms) -> use separate prisms per segment without overlap
        for i in range(n):
            j=(i+1)%n
            prismz(b,[L[i],R[i],R[j],L[j]],z-0.02,0.02,m)
    else:
        prismz(b,L+R[::-1],z-0.02,0.02,m)

def catmull(pts,n=6,closed=False):
    out=[]; N=len(pts)
    for i in range(N if closed else N-1):
        p0=pts[(i-1)%N] if closed else pts[max(i-1,0)]; p1=pts[i]; p2=pts[(i+1)%N]; p3=pts[(i+2)%N] if closed else pts[min(i+2,N-1)]
        for k in range(n):
            t=k/n
            out.append(tuple(0.5*((2*p1[j])+(-p0[j]+p2[j])*t+(2*p0[j]-5*p1[j]+4*p2[j]-p3[j])*t*t+(-p0[j]+3*p1[j]-3*p2[j]+p3[j])*t**3) for j in (0,1)))
    if not closed: out.append(tuple(pts[-1]))
    return out

def fit_text(s,width,res=2):
    me=text_mesh(s,1.0,res)
    xs=[v.co.x for v in me.vertices]; w=max(xs)-min(xs); sc=width/w
    me.transform(Matrix.Diagonal((sc,sc,1,1)))
    return me
