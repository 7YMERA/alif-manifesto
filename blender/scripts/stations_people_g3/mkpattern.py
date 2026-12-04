from PIL import Image, ImageDraw
import math
N=512; SS=2; S=N*SS
bg=(0x0E,0x7C,0x59); fg=(255,255,255)
im=Image.new("RGB",(S,S),bg); d=ImageDraw.Draw(im)
def star(cx,cy,R,w):
    # 8-point star {8/2}: two squares
    for rot in (0,math.pi/4):
        pts=[(cx+R*math.cos(rot+math.pi/4+k*math.pi/2),cy+R*math.sin(rot+math.pi/4+k*math.pi/2)) for k in range(4)]
        d.polygon(pts,outline=fg,width=w)
w=24*SS
R=S*0.30
for (cx,cy) in ((S/2,S/2),(0,0),(S,0),(0,S),(S,S)):
    star(cx,cy,R,w)
    pass
# connecting lattice: diamonds at edge midpoints
for (cx,cy) in ((S/2,0),(S/2,S),(0,S/2),(S,S/2)):
    pts=[(cx+S*0.12*math.cos(k*math.pi/2),cy+S*0.12*math.sin(k*math.pi/2)) for k in range(4)]
    d.polygon(pts,outline=fg,width=w)
im=im.resize((N,N),Image.LANCZOS); im.save("/tmp/claude-0/blender-work/star.png")
