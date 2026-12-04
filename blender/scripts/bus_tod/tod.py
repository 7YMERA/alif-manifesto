import sys, math, random
sys.path.insert(0,'/tmp/claude-0/blender-work2')
from lib import *
OUT="/home/user/alif-manifesto"
bpy.ops.wm.read_factory_settings(use_empty=True)
M=[mk_mat("Facade_Main","#E6DCC8",0,0.85), mk_mat("Facade_Accent","#0047AB",0,0.6),
 mk_mat("Arcade_Columns","#F4EFE4",0,0.8), mk_mat("Shopfront_Glow","#FFB259",0,0.5,"#FFA83A",1.3),
 mk_mat("Glass","#6F9DAA",0.1,0.15), mk_mat("Balcony","#F7F3EA",0,0.8),
 mk_mat("Greenery","#0E7C59",0,0.9), mk_mat("Roof_Garden","#58AE6B",0,0.95),
 mk_mat("Louvres","#D92332",0,0.55)]
D=1.8; AD=3.5; H0=4.5; HF=3.3
def zf(k): return 0 if k==0 else H0+(k-1)*HF

def fb(b,side,plane,u,out,zc,ul,dp,h,m):
    if side=='N': c=(u,plane+out,zc); s=(ul,dp,h)
    elif side=='S': c=(u,plane-out,zc); s=(ul,dp,h)
    elif side=='E': c=(plane+out,u,zc); s=(dp,ul,h)
    else: c=(plane-out,u,zc); s=(dp,ul,h)
    b.box(c,s,m)

def tree(b,x,f,z,s=1.0,rng=random):
    h=1.2*s
    b.cyl((x,f,z),(x,f,z+h),0.12*s,0.09*s,"Balcony",5)
    b.sph((x,f,z+h+0.9*s),(1.2*s,1.2*s,1.0*s),"Greenery",6,4)
    b.sph((x+0.5*s,f+0.3*s,z+h+0.5*s),(0.8*s,0.8*s,0.7*s),"Greenery",6,4)

def building(b,vols,pat,seed=1,roof_trees=4,accent_every=4):
    rng=random.Random(seed); cols=set()
    for v in vols:
        x0,x1,z0,z1=v['x0'],v['x1'],v['z0'],v['z1']; k0=v['k0']; n=v['n']; F=v['faces']
        top=zf(n); ks=max(k0,1)
        edge={'N':z1,'S':z0,'E':x1,'W':x0}; sgn={'N':1,'S':-1,'E':1,'W':-1}
        def rng_of(s):
            sp=F[s]; a,bb=sp.get('a'),sp.get('b')
            if a is None: a,bb=(x0,x1) if s in 'NS' else (z0,z1)
            return a,bb
        # wall rect
        wr=dict(edge)
        for s in 'NSEW':
            sp=F.get(s)
            if sp and sp.get('inset',True): wr[s]=edge[s]-sgn[s]*D
        # ground core
        if k0==0:
            cr=dict(edge)
            for s in 'NSEW':
                sp=F.get(s)
                if sp and sp.get('arcade'): cr[s]=edge[s]-sgn[s]*AD
            b.box(((cr['E']+cr['W'])/2,(cr['N']+cr['S'])/2,(H0-0.3)/2),(cr['E']-cr['W'],cr['N']-cr['S'],H0-0.3),"Facade_Main")
            # slab over full rect
            b.box(((x0+x1)/2,(z0+z1)/2,H0-0.15),(x1-x0,z1-z0,0.3),"Balcony")
        if k0==0 and any(sp.get('arcade') for sp in F.values() if sp):
            b.box(((x0+x1)/2,(z0+z1)/2,0.08),(x1-x0,z1-z0,0.16),"Arcade_Columns")
        zb=zf(ks) if k0==0 else zf(k0)
        # upper wall
        b.box(((wr['E']+wr['W'])/2,(wr['N']+wr['S'])/2,(zb+top)/2),(wr['E']-wr['W'],wr['N']-wr['S'],top-zb),"Facade_Main")
        # roof
        b.box(((x0+x1)/2,(z0+z1)/2,top+0.125),(x1-x0,z1-z0,0.25),"Balcony")
        b.box(((x0+x1)/2,(z0+z1)/2,top+0.375),(x1-x0-1.4,z1-z0-1.4,0.25),"Roof_Garden")
        # corner posts
        for (sx,sy,sa,sb) in (('E','N','E','N'),('W','N','W','N'),('E','S','E','S'),('W','S','W','S')):
            if F.get(sx) and F.get(sy) and F[sx].get('inset',True) and F[sy].get('inset',True) and 'a' not in F[sx] and 'a' not in F[sy]:
                cx=edge[sx]-sgn[sx]*D/2; cz=edge[sy]-sgn[sy]*D/2
                b.box((cx,cz,(zb+top)/2),(D,D,top-zb),"Balcony")
        # facades
        for s in 'NSEW':
            sp=F.get(s)
            if not sp: continue
            a,bb=rng_of(s); plane=edge[s]-sgn[s]*(D if sp.get('inset',True) else 0)
            ua,ub=a+D,bb-D; L=ub-ua; nb=max(1,round(L/3.5)); bw=L/nb
            # ground floor
            if k0==0:
                gp=edge[s]-sgn[s]*(AD if sp.get('arcade') else 0)
                sa,sb=a+0.4,bb-0.4; SL=sb-sa; ns=max(1,round(SL/4.0)); sw=SL/ns
                for i in range(ns):
                    u=sa+sw*(i+0.5)
                    fb(b,s,gp,u-sw*0.18,0.05,1.65,sw*0.55,0.1,2.3,"Shopfront_Glow")
                    fb(b,s,gp,u+sw*0.30,0.05,1.2,1.1,0.1,2.2,"Glass")
                    fb(b,s,gp,u,0.12,3.55,sw-0.3,0.25,0.8,"Louvres" if i%3==2 else "Facade_Accent")
                    fb(b,s,gp,u,0.27,3.55,sw-0.9,0.06,0.4,"Shopfront_Glow")
                if sp.get('arcade'):
                    ne=max(1,round((bb-a)/4.0)); sp_=(bb-a)/ne
                    for i in range(ne+1):
                        u=a+0.3+(bb-a-0.6)*i/ne
                        key=(round(*( (u,) )) if False else None)
                        cx_,cf_=((u,edge[s]-sgn[s]*0.3) if s in 'NS' else (edge[s]-sgn[s]*0.3,u))
                        key=(round(cx_,1),round(cf_,1))
                        if key in cols: continue
                        cols.add(key)
                        fb(b,s,edge[s],u,-0.3,2.15,0.55,0.55,4.1,"Arcade_Columns")
                    fb(b,s,edge[s],(a+bb)/2,-0.28,3.9,bb-a,0.55,0.6,"Facade_Accent")
                    # floor + ceiling lights
                    for i in range(ne):
                        u=a+(bb-a)*(i+0.5)/ne
                        fb(b,s,edge[s],u,-AD*0.45,H0-0.36,0.5,0.5,0.1,"Shopfront_Glow")
                    fb(b,s,gp,(a+bb)/2,0.35,H0-0.36,bb-a-1,0.14,0.08,"Shopfront_Glow")
            # upper floors
            for k in range(ks,n):
                zl=zf(k)
                fb(b,s,plane,(ua+ub)/2,0.05,zl+1.5,L,0.1,1.7,"Glass")
                for i in range(nb):
                    u=ua+bw*(i+0.5)
                    acc=(i%accent_every==1)
                    bal=pat(i,k,s) and not acc
                    if bal:
                        fb(b,s,plane,u,D/2,zl+0.11,bw-0.3,D,0.22,"Balcony")
                        fb(b,s,plane,u,D-0.2,zl+0.47,bw-0.3,0.4,0.5,"Balcony")
                        fb(b,s,plane,u,D-0.2,zl+0.85,bw-0.5,0.5,0.45,"Greenery")
                        cxy=(u,plane+sgn[s]*(D-0.5)) if s in 'NS' else (plane+sgn[s]*(D-0.5),u)
                        b.sph((cxy[0],cxy[1],zl+1.15),((bw-0.7)/2,0.35,0.35),"Greenery",5,3) if s in 'NS' else b.sph((cxy[0],cxy[1],zl+1.15),(0.35,(bw-0.7)/2,0.35),"Greenery",5,3)
                        fb(b,s,plane,u,D/2,zl+3.0,bw-0.3,D-0.2,0.07,"Louvres")
                    else:
                        if acc:
                            fb(b,s,plane,u,0.5,zl+1.65,bw-0.3,1.0,3.3,"Facade_Accent")
                        else:
                          for j in range(2):
                            fb(b,s,plane,u,D-0.45,zl+1.0+j*1.0,bw-0.2,0.8,0.07,"Louvres")
        # roof garden extras
        rx0,rx1,rz0,rz1=x0+1.2,x1-1.2,z0+1.2,z1-1.2
        occupied=v.get('keepout')
        pts=[]
        tries=0
        while len(pts)<v.get('trees',roof_trees) and tries<200:
            tries+=1
            x=rng.uniform(rx0+1,rx1-1); f=rng.uniform(rz0+1,rz1-1)
            if occupied and occupied[0]-1<x<occupied[1]+1 and occupied[2]-1<f<occupied[3]+1: continue
            if any((x-px)**2+(f-pz)**2<9 for px,pz in pts): continue
            pts.append((x,f)); tree(b,x,f,top+0.5,rng.uniform(0.9,1.3))
        # beds
        for i in range(v.get('beds',3)):
            x=rng.uniform(rx0+1,rx1-1); f=rng.uniform(rz0+1,rz1-1)
            if occupied and occupied[0]-2<x<occupied[1]+2 and occupied[2]-2<f<occupied[3]+2: continue
            b.box((x,f,top+0.75),(2.6,1.0,0.5),"Greenery")
            b.box((x,f,top+0.5),(2.8,1.2,0.12),"Balcony")
    return b

def mk(name,b,loc):
    bm=b.bm
    bmesh.ops.triangulate(bm,faces=bm.faces[:])
    me=bpy.data.meshes.new(name+"_mesh"); bm.to_mesh(me); bm.free()
    for m in M: me.materials.append(m)
    xs=[v.co.x for v in me.vertices]; ys=[v.co.y for v in me.vertices]; zs=[v.co.z for v in me.vertices]
    me.transform(Matrix.Translation((-(min(xs)+max(xs))/2,-(min(ys)+max(ys))/2,-min(zs))))
    ob=bpy.data.objects.new(name,me); bpy.context.scene.collection.objects.link(ob)
    ob.location=(loc[0],-loc[1],0)
    me.shade_flat() if hasattr(me,'shade_flat') else None
    print(name,"tris",len(me.polygons),"bbox",[round(max(a)-min(a),2) for a in (xs,ys,zs)])
    return ob

def full(): return dict(arcade=True,inset=True)
# A
def patA(i,k,s): return (i+k)%2==0
bA=B(M)
building(bA,[dict(x0=-14,x1=14,z0=-9,z1=9,k0=0,n=8,faces={'N':full(),'S':full(),'E':full(),'W':dict(arcade=False,inset=True)},trees=5,beds=4)],patA,seed=3)
# B (L)
def patB(i,k,s): return (i%3!=1) if k%2 else (i%3==1)
bB=B(M)
v1b=dict(x0=-11,x1=11,z0=-8,z1=0,k0=0,n=6,faces={'S':full(),'W':full(),'E':full(),'N':dict(arcade=False,inset=False,a=-3,b=11)},trees=3,beds=2)
v1a=dict(x0=-11,x1=-3,z0=0,z1=8,k0=0,n=6,faces={'W':full(),'N':full(),'E':dict(arcade=False,inset=False)},trees=2,beds=1)
building(bB,[v1b,v1a],patB,seed=5)
# courtyard garden
bB.box((4,4,0.15),(14,8,0.3),"Roof_Garden")
for (x,f,s_) in ((1,5,1.3),(6,2.5,1.1),(8,6,1.5),(3,6.5,1.0)): tree(bB,x,f,0.3,s_)
bB.box((9,3.5,0.5),(3,1.2,0.5),"Greenery")
# C
def patC(i,k,s): return (i+k)%3!=1
bC=B(M)
pod=dict(x0=-12,x1=12,z0=-10,z1=10,k0=0,n=3,faces={'N':full(),'S':full(),'E':full(),'W':full()},trees=5,beds=3,keepout=(-7,7,-8,6))
tow=dict(x0=-7,x1=7,z0=-8,z1=6,k0=3,n=12,faces={'N':dict(inset=True),'S':dict(inset=True),'E':dict(inset=True),'W':dict(inset=True)},trees=2,beds=2)
building(bC,[pod,tow],patC,seed=7,accent_every=3)
oA=mk("TOD_Block_A",bA,(-38,0)); oB=mk("TOD_Block_B",bB,(0,0)); oC=mk("TOD_Block_C",bC,(38,0))
bpy.ops.wm.save_as_mainfile(filepath=OUT+"/blender/kl_tod_blocks.blend")
bpy.ops.object.select_all(action='DESELECT')
for o in (oA,oB,oC): o.select_set(True)
bpy.ops.export_scene.gltf(filepath=OUT+"/assets/models/kl_tod_blocks.glb",export_format='GLB',use_selection=True,export_apply=True,export_yup=True,export_cameras=False,export_lights=False,export_materials='EXPORT',export_normals=False)
import os; print("size",os.path.getsize(OUT+"/assets/models/kl_tod_blocks.glb"))
