import bpy, math, random
from lib import *
OUT="/home/user/alif-manifesto"
bpy.ops.wm.read_factory_settings(use_empty=True)
spec=[("Store_Cladding","#E3C59A",0,0.85),("Store_Roof_Green","#3C8D4F",0,0.9),("Solar","#22406B",0.6,0.25),
("Park_Bldg","#CFC9BD",0,0.9),("Park_Screen_Green","#2B8A57",0,0.9),("Louvres","#B98A55",0,0.7),
("Shopfront_Glow","#FFE2A8",0,0.4,"#FFC866",2.2),("Shutters","#FFB259",0,0.6),("Stall_Canopy","#FFB259",0,0.8),
("Bus_Bay","#0047AB",0,0.7),("Sign","#0047AB",0,0.4,"#0047AB",1.4),("Paving","#D6CBB8",0,0.9)]
mats=[mk_mat(*a) for a in spec]
mats+= [mk_mat("Sign_Text","#FFFFFF",0,0.4,"#FFFFFF",1.6),mk_mat("Shutters_Blue","#0047AB",0,0.6),mk_mat("Shutters_Green","#0E7C59",0,0.6),
 mk_mat("Shutters_Red","#D92332",0,0.6),mk_mat("Metal","#8E959B",0.6,0.4),mk_mat("Glass","#A9C3CE",0.2,0.1)]
b=B(mats); rnd=random.Random(9)
Rm=Matrix(((0,0,-1,0),(-1,0,0,0),(0,1,0,0),(0,0,0,1)))
# ---- paving slab pieces (z 0..0.08), spans site edges
b.box((-51,0,0.04),(8,80,0.08),"Paving")                    # street strip x -55..-47
b.box((-27,-39.5,0.04),(40,1,0.08),"Paving")                # south edge
b.box((-27,-23.5,0.04),(40,30,0.08),"Paving")               # under building
b.box((-6,0,0.04),(0.01,0.01,0.08),"Paving")
b.box((24,19,0.04),(62,40,0.08),"Paving")                   # store apron  (x -7..55, f -1..39)
b.box((24,39.5,0.04),(62,1,0.08),"Paving")
b.box((-27,-6.5,0.04),(40,5,0.08),"Paving")                 # stall walkway north of building
b.box((-9,10,0.04),(4,40,0.08),"Paving")                    # arcade walkway in front of store
# ---- store (same box as before)
SX0,SX1,SF0,SF1=-6,54,0,38
b.box(((SX0+SX1)/2,(SF0+SF1)/2,5.5),(SX1-SX0,SF1-SF0,11),"Store_Cladding")
b.box(((SX0+SX1)/2,(SF0+SF1)/2,11.2),(SX1-SX0+0.4,SF1-SF0+0.4,0.4),"Store_Roof_Green")
for ix in range(14):
    for jf in range(5):
        x=SX0+3+ix*3.6; f=SF0+5+jf*7.0
        if (jf%2==0): b.box((x,f,11.7),(3.0,1.6,0.15),"Solar",rot=(0.18,0,0)); b.box((x,f,11.55),(0.08,0.08,0.3),"Metal")
for k in range(0,40,1):
    pass
# warm facade glazing + arcade awning along front (-X face)
b.box((SX0-0.06,19,2.1),(0.14,34,3.6),"Shopfront_Glow")
b.box((SX0-1.6,19,4.1),(3.4,38.4,0.25),"Stall_Canopy")
for f in range(1,38,4): b.cyl((SX0-3.2,f,0.08),(SX0-3.2,f,4.1),0.09,0.09,"Metal",5)
b.box((SX0-1.6,19,4.35),(3.4,38.4,0.1),"Store_Roof_Green")
b.box((SX0-0.15,19,8.4),(0.3,18,2.6),"Sign")
b.add_mesh(fit_text("HYPERMARKET",15.5),"Sign_Text",Matrix.Translation(P(SX0-0.32,19,8.4))@Rm)
b.box((SX0-0.3,19,6.9),(0.5,38,0.3),"Store_Cladding")
# ---- parking building
BX0,BX1,BF0,BF1=-47,-7,-39,-9
tops=[4.5,7.4,10.3,13.2,16.1]
for i,t in enumerate(tops):
    b.box(((BX0+BX1)/2,(BF0+BF1)/2,t-0.17),(BX1-BX0,BF1-BF0,0.35),"Park_Bldg")
for x in range(6):
    for f in range(5):
        b.box((BX0+0.25+x*7.9,BF0+0.25+f*7.4,8.1),(0.5,0.5,16.0),"Park_Bldg")
# ground floor: back wall (recessed arcade), side walls
b.box((-44.5,-24,2.3),(0.3,30,4.4),"Park_Bldg") if False else None
b.box((-44.4,-24,2.3),(0.2,26.4,4.4),"Park_Bldg")
b.box((-26,BF0+0.15,2.3),(39,0.3,4.4),"Park_Bldg")
b.box((-26,BF1-0.15,2.3),(39,0.3,4.4),"Park_Bldg")
b.box((BX1-0.15,-24,2.3),(0.3,30,4.4),"Park_Bldg")
b.box((-44.4,-10.2,2.3),(0.3,2.6,4.4),"Park_Bldg") if False else None
sh=["Shutters","Shutters_Blue","Shutters_Green","Shutters_Red"]
for k in range(7):
    f=-38.3+3.7*k+1.85
    b.box((-44.3,f,1.4),(0.12,3.0,2.5),"Shopfront_Glow")
    b.box((-44.3,f,0.7),(0.16,3.0,0.12),"Louvres")
    b.box((-44.9,f,2.95),(0.5,3.1,0.5),sh[k%4])
    b.box((-44.8,f,2.2),(0.04,2.9,0.05),"Park_Bldg") if False else None
    b.box((-45.4,f-1.5,1.8),(1.9,0.18,3.5),"Park_Bldg") if False else None
    b.box((-46.0,f+1.85,1.8),(2.2,0.22,3.4),"Park_Bldg") if k==6 else None
    if k<6: b.box((-45.7,f+1.85,1.75),(2.2,0.22,3.4),"Park_Bldg")
    b.box((-44.9,f,3.55),(0.5,2.6,0.6),"Sign") if False else None
# front arcade pillars
for f in [-38.7+3.7*k for k in range(8)]:
    b.box((-46.7,f,2.3),(0.45,0.45,4.4),"Park_Bldg")
# stair/lift core at +Z/-X corner (visual mass)
b.box((-9,-11,10.5),(3.2,3.2,12.2),"Park_Bldg")
# upper levels: parapets + bays (green screens / louvres)
def bay(x,f,axis,level,i,w):
    z0=tops[level-1]+0.17-0.17   # slab top
    z0=tops[level-1]
    typ=(i+level)%3
    par=1.0
    if axis=='x':   # face runs along x, thickness along f; out = outdir
        pass
bays_list=[]
for lvl in range(1,5):
    z0=tops[lvl-1]; zt=tops[lvl]
    # faces: (x0,f0,x1,f1,outx,outf)
    faces=[(BX0,BF0,BX0,BF1,-1,0),(BX1,BF0,BX1,BF1,1,0),(BX0,BF0,BX1,BF0,0,-1),(BX0,BF1,BX1,BF1,0,1)]
    for fi,(x0,f0,x1,f1,ox,of) in enumerate(faces):
        L=math.hypot(x1-x0,f1-f0); n=max(1,round(L/4.0)); w=L/n
        dx,df=(x1-x0)/L,(f1-f0)/L
        for i in range(n):
            cx=x0+dx*(i+0.5)*w+ox*0.2; cf=f0+df*(i+0.5)*w+of*0.2
            typ=(i+lvl+fi)%3
            ln=(w-0.15)
            sx,sf=(ln,0.4) if ox==0 else (0.4,ln)
            b.box((cx,cf,z0+0.5),(sx,sf,1.0),"Park_Bldg")
            if typ==0:
                sx2,sf2=((ln,0.5) if ox==0 else (0.5,ln))
                b.box((cx+ox*0.1,cf+of*0.1,z0+1.0+0.7),(sx2,sf2,1.4),"Park_Screen_Green")
                b.box((cx-ox*0.05,cf-of*0.05,z0+2.5),(sx2*0.9 if ox==0 else 0.4,sf2*0.9 if of==0 else 0.4,0.8),"Park_Screen_Green")
                b.box((cx+ox*0.25,cf+of*0.25,z0+1.1),((ln if ox==0 else 0.3),(ln if of==0 else 0.3),0.25),"Park_Screen_Green")
            elif typ==1:
                for k in range(5):
                    sx3,sf3=((ln,0.14) if ox==0 else (0.14,ln))
                    b.box((cx+ox*0.1,cf+of*0.1,z0+1.15+k*0.36),(sx3,sf3,0.2),"Louvres")
            else:
                sx2,sf2=((ln,0.5) if ox==0 else (0.5,ln))
                b.box((cx+ox*0.1,cf+of*0.1,z0+1.0+0.5),(sx2,sf2,0.95),"Park_Screen_Green")
                for k in range(3):
                    sx3,sf3=((ln,0.12) if ox==0 else (0.12,ln))
                    b.box((cx+ox*0.05,cf+of*0.05,z0+2.1+k*0.28),(sx3,sf3,0.14),"Louvres")
# roof solar canopy
for x in range(0,5):
    for f in range(0,5):
        b.box((BX0+4.5+x*8.4,BF0+3.3+f*6.1,19.3),(7.4,5.1,0.18),"Solar",rot=(0.1,0,0))
for x in range(0,6):
    for f in (0,4):
        for ff in (BF0+1.0,BF1-1.0):
            pass
for x in range(6):
    for f in (BF0+1.0,BF1-1.0):
        b.box((BX0+1.0+x*7.6,f,17.7),(0.3,0.3,3.2),"Park_Bldg")
for x in range(5): b.box((BX0+4.5+x*8.4,(BF0+BF1)/2,18.9),(0.4,29,0.3),"Park_Bldg")
# PARK & RIDE sign on facade (level 2 front)
b.box((-47.65,-24,6.0),(0.2,13,2.0),"Sign")
b.add_mesh(fit_text("PARK & RIDE",11.0),"Sign_Text",Matrix.Translation(P(-47.77,-24,6.0))@Rm)
# ---- bus stop (street strip): cobalt bay, shelter, sign, bike rack
b.box((-53.7,-22,0.1),(2.6,17,0.04),"Bus_Bay")
b.box((-53.7,-22,0.125),(0.12,16.4,0.012),"Sign_Text") if False else None
for f in (-29.5,-14.5): b.box((-52.3,f,0.125),(0.15,0.2,0.012),"Sign_Text")
for f in (-27,-17):
    for x in (-51.6,-49.6): b.cyl((x,f,0.08),(x,f,3.0),0.07,0.07,"Metal",5)
b.box((-50.6,-22,3.1),(2.8,11.5,0.18),"Stall_Canopy")
b.box((-49.6,-22,1.6),(0.06,10.5,2.4),"Glass")
b.box((-50.4,-22,0.55),(0.5,4.0,0.1),"Louvres"); b.box((-50.7,-22,0.85),(0.1,4.0,0.5),"Louvres")
b.box((-51.2,-22,4.6),(0.2,8.0,1.3),"Sign")
b.add_mesh(fit_text("PARK & RIDE",7.0),"Sign_Text",Matrix.Translation(P(-51.31,-22,4.6))@Rm)
for f in (-27,-17): b.cyl((-51.2,f,3.1),(-51.2,f,4.0),0.06,0.06,"Metal",4)
# bike rack
for k in range(8):
    f=-37.5+k*0.6
    b.cyl((-50.2,f,0.08),(-50.2,f,0.9),0.025,0.025,"Metal",4); b.cyl((-51.0,f,0.08),(-51.0,f,0.9),0.025,0.025,"Metal",4)
    b.box((-50.6,f,0.92),(0.85,0.05,0.05),"Metal")
# ---- food stalls (north side of building, facing +Z)
for k in range(8):
    x=-43.5+k*4.0; f=-7.0
    b.box((x,f,0.55),(2.4,1.0,1.0),"Louvres")
    b.box((x,f-0.6,1.5),(2.4,0.08,1.8),"Shutters_Red" if k%2 else "Shutters_Blue")
    b.box((x,f-0.45,1.4),(2.2,0.05,0.9),"Shopfront_Glow")
    b.cyl((x,f+1.2,0.08),(x,f+1.2,2.5),0.04,0.04,"Metal",4)
    b.cyl((x,f+1.2,2.5),(x,f+1.2,2.0),0.06,1.45,"Stall_Canopy" if k%2==0 else "Shutters_Green",8)
    for sx in (-0.9,0.9):
        b.box((x+sx,f+1.2,0.62),(0.7,0.7,0.05),"Louvres"); b.cyl((x+sx,f+1.2,0.08),(x+sx,f+1.2,0.6),0.04,0.04,"Metal",4)
        for sf in (-0.55,0.55): b.box((x+sx*1.25,f+1.2+sf*0.9,0.2),(0.3,0.3,0.4),"Louvres") if False else b.box((x+sx*1.3,f+1.2+sf,0.25),(0.3,0.3,0.4),"Louvres")
finish(b,"KL_G3_After",mats,OUT+"/blender/kl_g3_after.blend",OUT+"/assets/models/kl_g3_after.glb",centre_xy=False)
