import bpy, math
from lib import *
OUT="/home/user/alif-manifesto"
bpy.ops.wm.read_factory_settings(use_empty=True)
mats=[mk_mat("Frame","#0E7C59",0,0.45), mk_mat("Tyres","#151515",0,0.85), mk_mat("Metal","#9AA0A6",0.6,0.4),
 mk_mat("Rider_Clothes","#FFB259",0,0.8), mk_mat("Rider_Skin","#B98560",0,0.7), mk_mat("Helmet","#F2F2F2",0,0.35)]
b=B(mats)
bike(b,"Frame","Metal","Tyres",detail=1,basket=True,crank=0.0)
C="Rider_Clothes"; S="Rider_Skin"
# torso (upright, slight forward lean)
b.cyl((0,-0.30,0.98),(0,-0.22,1.46),0.14,0.18,C,8)
b.sph((0,-0.22,1.46),(0.20,0.11,0.07),C,8,4)
b.cyl((0,-0.21,1.48),(0,-0.19,1.55),0.045,0.045,S,6)
b.sph((0,-0.17,1.58),(0.085,0.09,0.10),S,8,5)
b.sph((0,-0.18,1.62),(0.135,0.16,0.13),"Helmet",12,8)
b.box((0,-0.03,1.60),(0.20,0.03,0.05),"Tyres")
for sx in (-1,1):
    sh=(sx*0.20,-0.20,1.43); el=(sx*0.27,0.12,1.22); ha=(sx*0.29,0.31,1.09)
    b.cyl(sh,el,0.05,0.045,C,6); b.cyl(el,ha,0.045,0.035,C,6)
    b.sph(ha,(0.04,0.045,0.04),S,6,4)
# legs: right foot down, left up
legs={1:((0.10,-0.30,1.0),(0.12,0.12,0.74),(0.14,-0.08,0.24)),
      -1:((-0.10,-0.30,1.0),(-0.12,0.22,0.90),(-0.14,0.09,0.47))}
for sx,(hp,kn,an) in legs.items():
    b.cyl(hp,kn,0.075,0.06,C,6); b.sph(kn,(0.06,0.06,0.06),C,6,4); b.cyl(kn,an,0.06,0.045,C,6)
    b.box((an[0],an[1]+0.05,an[2]-0.03),(0.09,0.22,0.07),"Tyres")
finish(b,"KL_BicycleRider",mats,OUT+"/blender/kl_bicycle_rider.blend",OUT+"/assets/models/kl_bicycle_rider.glb")
