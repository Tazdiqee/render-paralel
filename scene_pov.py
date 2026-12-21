import bpy, math
bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene
scene.render.engine='BLENDER_WORKBENCH'
scene.display.shading.light='STUDIO'
scene.display.shading.color_type='MATERIAL'
scene.display.shading.show_cavity=True
scene.display.shading.show_shadows=True
scene.display.shading.studiolight_rotate_z=0.6
scene.display.shading.background_type='VIEWPORT'
scene.display.shading.background_color=(0.45,0.72,0.92)
scene.render.resolution_x=1280; scene.render.resolution_y=720; scene.render.fps=24
scene.frame_start=1; scene.frame_end=192
scene.view_settings.view_transform='Standard'
world=bpy.data.worlds.new("World"); scene.world=world; world.use_nodes=True
world.node_tree.nodes["Background"].inputs[0].default_value=(0.55,0.8,0.95,1)
world.node_tree.nodes["Background"].inputs[1].default_value=0.9

def mat(name,color,rough=0.6,emission=None):
    m=bpy.data.materials.new(name); m.use_nodes=True
    b=m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value=(*color,1); b.inputs["Roughness"].default_value=rough
    m.diffuse_color=(*color,1)
    if emission:
        b.inputs["Emission Color"].default_value=(*emission,1); b.inputs["Emission Strength"].default_value=2.0
    return m
TEAL=mat("teal",(0.05,0.65,0.62)); DARK=mat("dark",(0.08,0.08,0.12),0.4)
WHITE=mat("white",(1,1,1),0.35); YEL=mat("yellow",(1,0.8,0.1),0.4,emission=(1,0.75,0.1))
CORAL=mat("coral",(0.95,0.4,0.25)); GREEN=mat("green",(0.3,0.75,0.35))
CREAM=mat("cream",(0.95,0.9,0.78)); BROWN=mat("brown",(0.45,0.3,0.18))
PINK=mat("pink",(0.98,0.6,0.7)); BLUE=mat("blue",(0.25,0.5,0.9)); SKIN=mat("skin",(0.88,0.58,0.38),0.5)

def box(name,loc,scale,material,bevel=0.0):
    bpy.ops.mesh.primitive_cube_add(location=loc); o=bpy.context.object; o.name=name; o.dimensions=scale
    bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
    if bevel:
        mod=o.modifiers.new("bev","BEVEL"); mod.width=bevel; mod.segments=3; bpy.ops.object.shade_smooth()
    o.data.materials.append(material); return o
def sphere(name,loc,r,material,scale=(1,1,1)):
    bpy.ops.mesh.primitive_uv_sphere_add(location=loc,radius=r,segments=32,ring_count=16)
    o=bpy.context.object; o.name=name; o.scale=scale; bpy.ops.object.shade_smooth(); o.data.materials.append(material); return o
def cyl(name,loc,r,depth,material,rot=(0,0,0)):
    bpy.ops.mesh.primitive_cylinder_add(location=loc,radius=r,depth=depth,rotation=rot,vertices=24)
    o=bpy.context.object; o.name=name; bpy.ops.object.shade_smooth(); o.data.materials.append(material); return o

# jalan memanjang ke depan (+Y), POV berjalan ke +Y
box("tanah",(0,14,-0.25),(34,44,0.5),GREEN)
box("jalan",(0,14,0.01),(4.6,44,0.04),mat("aspal",(0.35,0.36,0.4)))
box("trotoar_kiri",(-3.1,14,0.05),(1.6,44,0.1),mat("beton",(0.75,0.74,0.7)))
box("trotoar_kanan",(3.1,14,0.05),(1.6,44,0.1),mat("beton2",(0.75,0.74,0.7)))
for y in range(-2,34,3):
    box(f"garis{y}",(0,y,0.04),(0.16,1.3,0.02),WHITE)

# rumah dua sisi
cols=[CREAM,PINK,mat("mint",(0.7,0.95,0.8)),mat("kuning",(0.98,0.88,0.55))]
roofs=[CORAL,BLUE,BROWN,CORAL]
for i,y in enumerate(range(2,30,6)):
    for sx in (-1,1):
        x=6.4*sx; c=cols[(i+(sx>0))%4]; roof=roofs[(i+(sx>0))%4]
        box(f"rumah{i}_{sx}",(x,y,1.4),(3.4,3.0,2.8),c,bevel=0.05)
        bpy.ops.mesh.primitive_cone_add(location=(x,y,3.5),radius1=2.7,radius2=0,depth=1.4,vertices=4,rotation=(0,0,math.radians(45)))
        o=bpy.context.object; o.name=f"atap{i}_{sx}"; o.scale=(1,0.88,1); o.data.materials.append(roof)
        box(f"pintu{i}_{sx}",(x-1.72*sx,y,0.85),(0.06,0.7,1.7),BROWN)
        box(f"jendela{i}_{sx}",(x-1.72*sx,y+0.9,1.8),(0.06,0.7,0.7),mat("kaca",(0.65,0.85,0.95),0.15))

# pohon + lampu jalan
for i,y in enumerate(range(0,30,5)):
    for sx in (-1,1):
        x=4.3*sx
        cyl(f"batang{i}_{sx}",(x,y+2,0.8),0.15,1.6,BROWN)
        sphere(f"daun{i}_{sx}",(x,y+2,2.2),0.95,GREEN)
        sphere(f"daunb{i}_{sx}",(x+0.5*sx,y+2,1.75),0.6,GREEN)
for i,y in enumerate(range(3,30,8)):
    cyl(f"tiang{i}",(-2.6,y,1.6),0.06,3.2,DARK)
    sphere(f"lampu{i}",(-2.6,y,3.3),0.17,YEL)

# awan
for i,(x,y,z) in enumerate([(-7,16,7),(4,22,8),(8,10,6.5),(-3,28,7.5)]):
    for j,dx in enumerate([-0.9,0,0.9]):
        sphere(f"awan{i}_{j}",(x+dx,y,z),0.7,WHITE,scale=(1.3,0.6,0.7))

# teman di depan yang melambai (tujuan jalan POV)
friend=bpy.data.objects.new("Teman",None); scene.collection.objects.link(friend); friend.location=(0.9,13,0)
def fp(o): o.parent=friend; return o
fp(sphere("badan_t",(0,0,1.05),0.62,TEAL,scale=(1,0.85,1.15)))
fp(sphere("perut_t",(0,-0.42,1.0),0.42,CREAM,scale=(0.85,0.45,1.0)))
fp(sphere("kepala_t",(0,0,2.05),0.55,TEAL))
fp(sphere("wajah_t",(0,-0.34,2.02),0.44,CREAM,scale=(0.92,0.55,0.85)))
for sx in (-1,1):
    fp(sphere(f"mata_t{sx}",(0.19*sx,-0.62,2.14),0.085,DARK))
    fp(sphere(f"pipi_t{sx}",(0.34*sx,-0.55,1.92),0.09,PINK,scale=(1,0.4,0.7)))
    fp(sphere(f"kaki_t{sx}",(0.28*sx,-0.05,0.16),0.2,CORAL,scale=(1,1.3,0.55)))
fp(sphere("mulut_t",(0,-0.68,1.90),0.09,DARK,scale=(1.15,0.35,0.75)))
fp(cyl("antena_t",(0,0,2.72),0.035,0.35,DARK))
fp(sphere("bola_t",(0,0,2.98),0.13,YEL))
arm_pivot=bpy.data.objects.new("bahu_t",None); scene.collection.objects.link(arm_pivot)
arm_pivot.location=(0.58,0,1.45); arm_pivot.parent=friend
a=cyl("lengan_t",(0.22,0,-0.28),0.13,0.62,TEAL,rot=(0,math.radians(20),0)); a.parent=arm_pivot
h=sphere("tangan_t",(0.34,0,-0.58),0.16,CREAM); h.parent=arm_pivot
a2=cyl("lengan_t2",(-0.8,0,1.17),0.13,0.62,TEAL,rot=(0,math.radians(-20),0)); fp(a2)
fp(sphere("tangan_t2",(-0.92,0,0.87),0.16,CREAM))
for f,rz in [(1,2.4),(24,1.9),(48,2.4),(72,1.9),(96,2.4),(120,1.9),(144,2.4),(168,1.9),(192,2.4)]:
    arm_pivot.rotation_euler=(0,0,-rz); arm_pivot.keyframe_insert("rotation_euler",frame=f)
for f,z in [(1,0),(24,0.18),(48,0),(72,0.18),(96,0),(120,0.18),(144,0),(168,0.18),(192,0)]:
    friend.location=(0.9,13,z); friend.keyframe_insert("location",frame=f)

# matahari
bpy.ops.object.light_add(type='SUN',location=(6,-4,10))
sun=bpy.context.object; sun.data.energy=3.2; sun.rotation_euler=(math.radians(50),0,math.radians(25))

# === POV: kamera = mata, tangan menempel di kamera ===
pov=bpy.data.objects.new("POV",None); scene.collection.objects.link(pov); pov.location=(0,-2,1.65)
bpy.ops.object.camera_add(location=(0,0,0))
cam=bpy.context.object; scene.camera=cam; cam.data.lens=30
cam.parent=pov; cam.rotation_euler=(math.radians(88),0,0)

def make_hand(sx,label):
    pivot=bpy.data.objects.new(f"tangan_pov_{label}",None); scene.collection.objects.link(pivot)
    pivot.parent=pov; pivot.location=(0.34*sx,0.78,-0.30); pivot.scale=(0.8,0.8,0.8)
    sleeve=cyl(f"lengan_pov_{label}",(0.10*sx,-0.28,-0.10),0.11,0.55,CORAL,rot=(math.radians(65),0,math.radians(-15*sx)))
    sleeve.parent=pivot
    palm=sphere(f"telapak_{label}",(0,0.05,0),0.13,SKIN,scale=(0.9,1.15,0.55)); palm.parent=pivot
    for i,dx in enumerate([-0.075,-0.025,0.025,0.075]):
        f=cyl(f"jari_{label}{i}",(dx,0.20,0.01),0.026,0.13,SKIN,rot=(math.radians(80),0,0)); f.parent=pivot
        sphere(f"ujung_{label}{i}",(dx,0.26,0.03),0.028,SKIN).parent=pivot
    thumb=cyl(f"jempol_{label}",(-0.12*sx,0.10,0.01),0.03,0.11,SKIN,rot=(math.radians(70),0,math.radians(40*sx))); thumb.parent=pivot
    return pivot
hand_l=make_hand(-1,"kiri"); hand_r=make_hand(1,"kanan")

# animasi jalan: maju + bobbing langkah + ayunan tangan berlawanan
for f in range(1,193,12):
    t=(f-1)/191
    y=-2+11.5*t
    bob=0.055*abs(math.sin((f-1)/12*math.pi))
    pov.location=(0.12*math.sin((f-1)/24*math.pi),y,1.65+bob)
    pov.keyframe_insert("location",frame=f)
# kepala menoleh: kiri (rumah) -> kanan -> lurus ke teman
for f,rz,rx in [(1,0,0),(36,0.35,0.03),(72,-0.35,0.03),(108,0,0),(150,0.08,-0.04),(192,0,-0.02)]:
    pov.rotation_euler=(rx,0,rz); pov.keyframe_insert("rotation_euler",frame=f)
# tangan mengayun saat jalan, lalu tangan kanan melambai balik di akhir
for f in range(1,145,12):
    s=math.sin((f-1)/12*math.pi)
    hand_l.rotation_euler=(0.35*s,0,0); hand_l.keyframe_insert("rotation_euler",frame=f)
    hand_r.rotation_euler=(-0.35*s,0,0); hand_r.keyframe_insert("rotation_euler",frame=f)
for f,rx,rz,z in [(156,-0.9,-0.5,0.25),(168,-0.9,0.3,0.25),(180,-0.9,-0.5,0.25),(192,-0.9,0.3,0.25)]:
    hand_r.rotation_euler=(rx,0,rz); hand_r.keyframe_insert("rotation_euler",frame=f)
    hand_r.location=(0.34,0.78,-0.30+z); hand_r.keyframe_insert("location",frame=f)
hand_l.rotation_euler=(0,0,0); hand_l.keyframe_insert("rotation_euler",frame=156)
hand_r.location=(0.34,0.78,-0.30); hand_r.keyframe_insert("location",frame=1)
hand_r.keyframe_insert("location",frame=144)

bpy.ops.wm.save_as_mainfile(filepath="/home/hatch/workspace/blender-contoh/contoh-pov.blend")
print("POV SCENE OK")
