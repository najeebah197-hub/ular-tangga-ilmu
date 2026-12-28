"""Bina semua model 3D dengan Blender dan eksport ke assets/zoo.glb.

    pip install bpy==4.5.18      (Python 3.11)
    python alat/model_blender.py assets/zoo.glb

Setiap model diwarnakan pada verteks dan ambient occlusion di-bake dengan Cycles.
"""
import bpy, math, random, sys
from mathutils import Vector, Matrix, noise

bpy.ops.wm.read_factory_settings(use_empty=True)
SC = bpy.context.scene
bpy.context.preferences.edit.keyframe_new_interpolation_type = 'LINEAR'

def lin(h):
    h = h.lstrip('#'); c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return [x / 12.92 if x <= .04045 else ((x + .055) / 1.055) ** 2.4 for x in c] + [1]
MAT = {}
def mat(n):
    if n not in MAT:
        MAT[n] = bpy.data.materials.new(n); MAT[n].use_nodes = True
        MAT[n].node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value = .6
    return MAT[n]

bahagian = []
def siap(o, warna, bahan='vc', licin=True):
    bpy.context.view_layer.update(); o.data.transform(o.matrix_world); o.matrix_world = Matrix()
    a = o.data.color_attributes.new('Color', 'FLOAT_COLOR', 'POINT'); c = lin(warna)
    for d in a.data: d.color = c
    o.data.materials.clear(); o.data.materials.append(mat(bahan))
    for p in o.data.polygons: p.use_smooth = licin
    bahagian.append(o); return o
def rot(r): return [math.radians(x) for x in r]
def S(x, y, z, r, w, sk=(1, 1, 1), putar=(0, 0, 0), n=20, bahan='vc'):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=n, ring_count=max(6, n * 2 // 3), radius=r, location=(x, y, z), rotation=rot(putar)); o = bpy.context.object; o.scale = sk; return siap(o, w, bahan)
def bevel(o, b, seg=2):
    m = o.modifiers.new('b', 'BEVEL'); m.width = b; m.segments = seg; m.limit_method = 'ANGLE'; bpy.ops.object.modifier_apply(modifier='b')
def K(x, y, z, r, t, w, putar=(0, 0, 0), r2=None, n=20, b=.0, bahan='vc', licin=True):
    bpy.ops.mesh.primitive_cone_add(vertices=n, radius1=r, radius2=r if r2 is None else r2, depth=t, location=(x, y, z), rotation=rot(putar)); o = bpy.context.object
    if b: bevel(o, b)
    o = siap(o, w, bahan, licin)
    if licin: o.data.shade_smooth(); o.data.set_sharp_from_angle(angle=math.radians(50))
    return o
def B(x, y, z, sx, sy, sz, w, putar=(0, 0, 0), b=.02, bahan='vc'):
    bpy.ops.mesh.primitive_cube_add(size=1, location=(x, y, z), rotation=rot(putar), scale=(sx, sy, sz)); o = bpy.context.object
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True); bevel(o, b); return siap(o, w, bahan, False)
def T(x, y, z, r, k, w, putar=(0, 0, 0), bahan='vc'):
    bpy.ops.mesh.primitive_torus_add(major_radius=r, minor_radius=k, major_segments=28, minor_segments=10, location=(x, y, z), rotation=rot(putar)); return siap(bpy.context.object, w, bahan)
def larik(profil, w, n=28, bahan='vc'):
    v = [(r * math.cos(a), r * math.sin(a), z) for r, z in profil for a in [i * math.tau / n for i in range(n)]]
    f = [(j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i) for j in range(len(profil) - 1) for i in range(n)]
    m = bpy.data.meshes.new('l'); m.from_pydata(v, [], f); m.update(); o = bpy.data.objects.new('l', m); SC.collection.objects.link(o); return siap(o, w, bahan)

def gabung(nama, ao=.75, tanah=True, sampel=48):
    global bahagian
    bpy.ops.object.select_all(action='DESELECT')
    for o in bahagian: o.select_set(True)
    o = bpy.context.view_layer.objects.active = bahagian[0]
    if len(bahagian) > 1: bpy.ops.object.join()
    bahagian = []; o.name = o.data.name = nama
    if ao:
        asal = [d.color[:] for d in o.data.color_attributes['Color'].data]
        b = o.data.color_attributes.new('AO', 'FLOAT_COLOR', 'POINT'); o.data.color_attributes.active_color = b
        for x in SC.objects: x.hide_render = x is not o
        lantai = None
        if tanah: bpy.ops.mesh.primitive_plane_add(size=20); lantai = bpy.context.object
        SC.render.engine = 'CYCLES'; SC.cycles.samples = sampel; SC.render.bake.target = 'VERTEX_COLORS'
        if SC.world is None: SC.world = bpy.data.worlds.new('w')
        SC.world.light_settings.distance = .6
        bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o
        bpy.ops.object.bake(type='AO')
        nilai = [d.color[0] for d in o.data.color_attributes['AO'].data]
        for d, c, n in zip(o.data.color_attributes['Color'].data, asal, nilai):
            k = 1 - ao + ao * min(1, n) ; d.color = (c[0] * k, c[1] * k, c[2] * k, 1)
        o.data.color_attributes.remove(o.data.color_attributes['AO'])
        if lantai: bpy.data.objects.remove(lantai)
    o.data.color_attributes.active_color = o.data.color_attributes['Color']
    print('model', nama, len(o.data.vertices)); return o

# ---------- Token haiwan (muka menghadap -Y; menjadi +Z dalam three.js) ----------
def tapak():
    K(0, 0, .055, .36, .11, '#ffffff', b=.03, n=40, bahan='warna'); K(0, 0, .118, .29, .03, '#fff6dc', n=36, b=.008)
def mata(x=.105, y=-.235, z=.75, r=.04):
    for s in (-1, 1): S(s * x, y, z, r, '#17110e', (1, .6, 1.15), n=14, bahan='kilat'); S(s * x - .012, y - r * .55, z + .016, r * .32, '#ffffff', n=8, bahan='kilat')
def badan(w, perut, kaki=None):
    S(0, 0, .33, .215, w, (1, .9, 1.05)); S(0, -.07, .32, .16, perut, (.95, .9, 1.05))
    for s in (-1, 1):
        S(s * .2, -.07, .36, .068, kaki or w, (.85, .9, 1.5), (0, s * -28, 0)); S(s * .115, -.13, .175, .085, kaki or w, (.95, 1.25, .62))
def senyum(y=-.285, z=.6, w='#5a2f1c', r=.045):
    for s in (-1, 1): T(s * r * .95, y, z, r, .0085, w, (90, 0, 0))
def singa():
    badan('#e9a63a', '#ffe2a0'); 
    for i in range(16):
        a = i * math.tau / 16; S(.255 * math.cos(a), .06, .7 + .255 * math.sin(a), .1, '#a8511a' if i % 2 else '#bf6322', (1, .8, 1))
    S(0, 0, .7, .262, '#f6b843'); S(0, -.2, .635, .115, '#fff0cc', (1.2, .8, .85)); S(0, -.295, .685, .035, '#53271a', (1.3, .8, .9))
    for s in (-1, 1): S(s * .2, -.02, .92, .07, '#f6b843', (1, .6, 1)); S(s * .2, -.05, .92, .042, '#ffd9b0', (1, .6, 1))
    mata(); K(0, .25, .4, .022, .3, '#e9a63a', (-55, 0, 0)); S(0, .37, .5, .055, '#a8511a')
def gajah():
    badan('#8eabc9', '#c4d6e6'); S(0, 0, .72, .26, '#98b5d2', (1, .95, 1))
    for s in (-1, 1): S(s * .33, .05, .73, .2, '#86a4c3', (.95, .22, 1.15), (0, 0, s * 20)); S(s * .33, .018, .73, .145, '#f0b3bf', (.95, .2, 1.15), (0, 0, s * 20)); K(s * .11, -.27, .575, .026, .15, '#fffbee', (62, 0, s * 12), r2=.006, n=12)
    for i in range(9): t = i / 8; S(0, -.24 - .16 * math.sin(t * 1.9), .68 - .34 * t + (.1 * max(0, t - .7) / .3), .078 - .032 * t, '#98b5d2' if i % 2 else '#8aa8c6', n=14)
    mata(.12, -.225, .78)
def zirafah():
    badan('#f0bb4b', '#fff0c4'); K(0, 0, .58, .095, .36, '#f0bb4b', r2=.08); S(0, -.02, .86, .17, '#f5c65c', (.95, 1, 1)); S(0, -.17, .8, .115, '#ffe9b8', (1.05, 1.05, .8))
    for s in (-1, 1): K(s * .065, .01, 1.07, .018, .15, '#a0662b', n=10); S(s * .065, .01, 1.15, .035, '#7b4718', n=12); S(s * .19, .02, .94, .065, '#f0bb4b', (1.5, .5, .75), (0, s * -18, 0)); S(s * .04, -.285, .83, .013, '#7b4718', n=8)
    random.seed(3)
    for x, y, z, r in [(.17, -.1, .42, .05), (-.18, -.06, .38, .055), (-.12, -.15, .47, .04), (.1, .16, .42, .06), (-.08, .18, .3, .055), (.2, .05, .28, .05), (.075, -.06, .6, .035), (-.07, -.05, .67, .035), (.0, .085, .62, .04), (.1, -.06, .985, .04), (-.13, .02, .97, .04), (0, .15, .9, .055)]: S(x, y, z, r, '#b46a26', (1, .8, 1), n=12)
    mata(.085, -.165, .92, .034); senyum(-.27, .765, r=.03)
def panda():
    badan('#f7f5ee', '#ffffff', '#25282e'); S(0, .02, .46, .19, '#25282e', (1.03, .95, .5)); S(0, 0, .72, .275, '#fbfaf5', (1.08, .95, .95))
    for s in (-1, 1): S(s * .215, .02, .945, .088, '#25282e', (1, .65, 1)); S(s * .115, -.2, .735, .078, '#25282e', (.85, .5, 1.15), (0, s * 30, 0)); S(s * .105, -.245, .745, .036, '#ffffff', n=14, bahan='kilat'); S(s * .1, -.268, .745, .022, '#101114', n=12, bahan='kilat'); S(s * .2, -.185, .64, .045, '#ffb9c4', (1, .4, .8))
    S(0, -.235, .645, .085, '#ffffff', (1.2, .7, .8)); S(0, -.29, .675, .032, '#25282e', (1.35, .7, .85)); senyum(-.285, .625, '#25282e', .032)
def monyet():
    badan('#80492b', '#eec294'); S(0, 0, .72, .26, '#8a5030')
    for s in (-1, 1): S(s * .275, .01, .73, .092, '#8a5030', (.9, .5, 1)); S(s * .28, -.025, .73, .06, '#eec294', (.9, .5, 1)); S(s * .085, -.16, .775, .115, '#f4cda1', (1, .75, 1.1)); S(s * .024, -.305, .69, .011, '#6b3a22', n=8)
    S(0, -.17, .64, .15, '#f4cda1', (1.2, .9, .75)); mata(.085, -.24, .785, .036); S(0, -.29, .615, .055, '#8f2630', (1.25, .35, .5))
    for i in range(12): t = i / 11; S(.02 + .16 * math.sin(t * 4.5), .22 + .17 * math.sin(t * 2.6), .2 + .42 * t, .028, '#80492b', n=10)
    K(0, -.02, .985, .03, .1, '#80492b', (20, 0, 0), r2=.004, n=10)
def zebra():
    badan('#f7f5f0', '#ffffff'); S(0, -.01, .75, .205, '#fbfaf6', (1, 1, 1.12)); S(0, -.19, .635, .13, '#4e545e', (1, 1, .82))
    for s in (-1, 1): S(s * .135, .03, .985, .058, '#fbfaf6', (.7, .55, 1.6), (0, s * 14, 0)); S(s * .135, .002, .985, .036, '#3a3d45', (.7, .4, 1.6), (0, s * 14, 0)); S(s * .045, -.305, .665, .015, '#17181b', n=8)
    for z, r in [(.87, .178), (.78, .205), (.69, .2)]: T(0, -.004, z, r, .019, '#23262c', (8, 0, 0))
    for z, r in [(.24, .195), (.33, .216), (.42, .203)]: T(0, 0, z, r * .985, .02, '#23262c')
    for i in range(8): S(0, -.13 + i * .055, 1.0 - .012 * i * i * .5, .046, '#23262c', (.6, 1, 1.35), n=12)
    mata(.115, -.185, .8, .036); senyum(-.312, .6, '#d9dce2', .03)
def harimau():
    badan('#ec7a1f', '#fff3dc'); S(0, 0, .7, .272, '#f28a2c', (1.06, .97, .97))
    for s in (-1, 1): S(s * .2, .0, .925, .078, '#f28a2c', (1, .6, 1)); S(s * .2, -.03, .925, .046, '#ffffff', (1, .6, 1)); S(s * .062, -.215, .625, .085, '#fff8ec', (1.05, .8, .9))
    for x, z, l, a in [(0, .93, .07, 0), (.075, .92, .06, 20), (-.075, .92, .06, -20), (.27, .72, .06, 82), (-.27, .72, .06, -82), (.262, .62, .06, 98), (-.262, .62, .06, -98)]:
        d = math.sqrt(max(.0, .27 ** 2 - x * x * .85 - (z - .7) ** 2)); S(x, -d, z, .022, '#2b1a14', (.8, .6, l / .022), (0, a, 0), n=10)
    for z, r in [(.26, .2), (.35, .216), (.44, .2)]: T(0, .03, z, r * .93, .018, '#2b1a14')
    S(0, -.29, .672, .034, '#c33d5f', (1.35, .7, .85)); mata(.115, -.235, .75); senyum(-.295, .615)
def penguin():
    S(0, 0, .43, .27, '#22324b', (1, .92, 1.25)); S(0, -.075, .4, .225, '#ffffff', (.95, .85, 1.25)); S(0, 0, .77, .235, '#22324b')
    for s in (-1, 1): S(s * .085, -.13, .77, .125, '#ffffff', (.95, .8, 1.1)); S(s * .27, 0, .44, .1, '#1b2a40', (.42, .75, 1.9), (0, s * -20, 0)); S(s * .11, -.16, .155, .085, '#f79a1e', (1, 1.4, .45)); S(s * .17, -.175, .7, .035, '#ffb9c4', (1, .5, .8))
    K(0, -.27, .73, .06, .12, '#f79a1e', (90, 0, 0), r2=.008, n=16); mata(.09, -.215, .81, .037)
    B(0, -.02, .615, .5, .46, .075, '#d63a45', b=.035); B(.13, -.23, .5, .1, .05, .2, '#c4303b', (8, 0, 8), .02)
def jip():
    B(0, 0, .31, .5, .74, .19, '#f0a02c', b=.05); B(0, .1, .5, .46, .5, .06, '#d98a1c', b=.02); B(0, -.36, .34, .4, .06, .1, '#3a3f35', b=.02)
    for s in (-1, 1):
        for y in (-.24, .25): K(s * .255, y, .235, .125, .1, '#26282a', (0, 90, 0), n=24, b=.02); K(s * .31, y, .235, .06, .015, '#d8dbd2', (0, 90, 0), n=16)
        S(s * .16, -.38, .35, .047, '#fff6c8', (1, .5, 1), bahan='cahaya')
        for y in (-.13, .33): K(s * .21, y, .64, .017, .32, '#4a5238', n=10)
        K(s * .13, .08, .54, .02, .12, '#4a5238')
    B(0, .1, .815, .52, .56, .045, '#4f7a3a', b=.02); B(0, -.135, .6, .4, .015, .17, '#bfe6f5', (-12, 0, 0), .006, 'kilat')
    B(0, .4, .33, .3, .06, .3, '#4a3a24', b=.02)
    for x, y, r in [(.18, .2, .07), (-.2, .05, .06), (.1, -.2, .06)]: S(x, y, .405, r, '#a8611a', (1, 1, .12), n=14)
for f in (singa, gajah, zirafah, panda, monyet, zebra, harimau, penguin, jip):
    tapak(); f(); gabung('token_' + f.__name__)

# ---------- Zoo ----------
def kepala_ular():       # menghadap +X, warna putih supaya boleh diwarnakan mengikut ular
    S(0, 0, 0, .2, '#ffffff', (1.35, 1, .72), n=24); S(.14, 0, -.02, .15, '#ffffff', (1.2, 1, .7), n=20)
    for s in (-1, 1): S(.1, s * .115, .12, .072, '#ffffff', n=16, bahan='kilat'); S(.135, s * .128, .145, .042, '#101010', n=14, bahan='kilat'); S(.31, s * .045, .03, .012, '#222222', n=8, bahan='kilat')
    K(.4, 0, -.05, .012, .2, '#e2304a', (0, 90, 0), n=8, bahan='kilat')
    for s in (-1, 1): K(.53, s * .03, -.05, .01, .1, '#e2304a', (0, 90, s * 32), n=8, bahan='kilat')
kepala_ular(); gabung('ular_kepala', .35, False)
def trofi():
    B(0, 0, .09, .5, .5, .18, '#6b3a1c', b=.03)
    larik([(0, .18), (.2, .18), (.2, .22), (.07, .27), (.05, .42), (.1, .47), (.23, .6), (.29, .82), (.31, 1.02), (.33, 1.04), (.3, 1.05), (.27, 1.0), (.24, .8), (.1, .6), (0, .56)], '#ffc62e', 36, 'emas')
    for s in (-1, 1): T(s * .33, 0, .82, .13, .026, '#ffc62e', (90, 0, 0), 'emas')
trofi(); gabung('trofi', .5)
def kayu(x, y, z, r, t, w, putar=(0, 0, 0)): K(x, y, z, r, t, w, putar, n=14, b=.02)
def gerbang():
    for s in (-1, 1):
        kayu(s * 2.3, 0, 1.6, .26, 3.2, '#8f5a2c'); K(s * 2.3, 0, .12, .42, .24, '#8d8f8a', n=12, b=.06, licin=False)
        for z in (.8, 2.4): T(s * 2.3, 0, z, .265, .035, '#d9bd84')
        S(s * 2.3, 0, 3.32, .3, '#e8b23c', bahan='emas'); kayu(s * 1.75, 0, 2.45, .07, 1.3, '#a56c38', (0, s * -42, 0))
    kayu(0, 0, 2.95, .17, 5.0, '#a56c38', (0, 90, 0)); B(0, -.12, 3.5, 3.1, .16, 1.0, '#b4773c', b=.07); B(0, -.18, 3.5, 2.85, .12, .8, '#2f7a43', b=.05)
    bpy.ops.object.text_add(location=(0, -.24, 3.23), rotation=rot((90, 0, 0))); t = bpy.context.object; t.data.body = 'ZOO'; t.data.align_x = 'CENTER'; t.data.size = .85; t.data.extrude = .05; t.data.offset = .025; t.data.bevel_depth = .015; t.data.space_character = 1.15
    bpy.ops.object.convert(target='MESH'); siap(bpy.context.object, '#ffe9a6', 'cahaya', False)
    random.seed(8)
    for i in range(22):
        x = random.uniform(-2.6, 2.6); S(x, random.uniform(-.1, .2), 4.0 + random.uniform(-.06, .1) - abs(x) * .32, random.uniform(.1, .19), random.choice(['#3f9a48', '#56b352', '#2f8040']), (1.3, 1, .7), n=10)
gerbang(); gabung('gerbang')
def pagar():
    for x in (-.8, 0, .8): B(x, 0, .5, .16, .09, 1.0, '#c98d4c', b=.03)
    for z in (.35, .75): B(0, .06, z, 2.0, .06, .13, '#b0743a', b=.02)
pagar(); gabung('pagar')
def tanglung():
    kayu(0, 0, .75, .055, 1.5, '#5e3d20'); K(0, 0, .05, .16, .1, '#8d8f8a', n=12, b=.02); K(0, 0, 1.55, .14, .05, '#3b2a18', n=6, licin=False); K(0, 0, 1.72, .1, .3, '#ffdf8a', n=6, bahan='cahaya', licin=False); K(0, 0, 1.94, .19, .16, '#3b2a18', r2=.02, n=6, licin=False)
tanglung(); gabung('tanglung')
def batu(seed, n):
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=4, radius=.6); o = bpy.context.object; off = Vector((seed * 7.3, seed, 1))
    for v in o.data.vertices:
        p = v.co.copy(); v.co = p * (1 + .38 * noise.noise(p * 1.7 + off) + .16 * noise.noise(p * 4 + off) + .05 * noise.noise(p * 11 + off)); v.co.z *= .72
    siap(o, '#9c9c94'); 
    for d, v in zip(o.data.color_attributes['Color'].data, o.data.vertices):   # lumut pada bahagian atas
        k = max(0, min(1, (v.normal.z - .45) * 2.2 + .7 * noise.noise(v.co * 3))) * .75; a, b = lin('#9c9c94'), lin('#5f8f3c'); d.color = [a[i] * (1 - k) + b[i] * k for i in range(3)] + [1]
    gabung(n)
batu(1, 'batu1'); batu(4, 'batu2')
def cendawan():
    larik([(0, 0), (.1, 0), (.08, .2), (.07, .34), (0, .36)], '#fff3da', 16); larik([(0, .3), (.2, .3), (.27, .33), (.25, .44), (.15, .55), (0, .59)], '#e0453a', 24)
    for a, r, z in [(0, .19, .5), (1.3, .2, .47), (2.6, .18, .5), (3.9, .2, .46), (5.1, .19, .49), (0, 0, .585)]: S(r * math.cos(a), r * math.sin(a), z, .04, '#ffffff', (1, 1, .6), n=10)
cendawan(); gabung('cendawan')

# ---------- Pokok fraktal: setiap dahan bercabang semula mengikut sudut emas ----------
def pokok(nama, seed, aras, panjang, sebar, warna):
    random.seed(seed); V, F, D, daun = [], [], [], []
    def tiub(a, b, ra, rb, n=7):
        d = (b - a).normalized(); u = d.orthogonal().normalized(); w = d.cross(u); i0 = len(V)
        for p, r in ((a, ra), (b, rb)):
            for i in range(n): t = i * math.tau / n; V.append(p + (u * math.cos(t) + w * math.sin(t)) * r)
        F.extend([(i0 + i, i0 + (i + 1) % n, i0 + n + (i + 1) % n, i0 + n + i) for i in range(n)])
    def dahan(p, d, l, r, k, putar):
        tengah = p + d * l * .5 + Vector((random.uniform(-1, 1), random.uniform(-1, 1), 0)) * l * .06; q = p + d * l; r2 = r * .68
        tiub(p, tengah, r, (r + r2) / 2); tiub(tengah, q, (r + r2) / 2, r2)
        if k <= 1:
            for _ in range(3 if k == 0 else 1): daun.append(q + Vector([random.gauss(0, .16) for _ in range(3)]))
        if k == 0: return
        for i in range(3):
            a = putar + i * math.radians(137.5); u = d.orthogonal().normalized(); u.rotate(Matrix.Rotation(a, 3, d)); s = sebar * random.uniform(.75, 1.2)
            dahan(q, (d * math.cos(s) + u * math.sin(s) + Vector((0, 0, .12))).normalized(), l * random.uniform(.68, .8), r2 * .78, k - 1, a)
    dahan(Vector((0, 0, -.1)), Vector((0, 0, 1)), panjang, panjang * .13, aras, seed)
    m = bpy.data.meshes.new('b'); m.from_pydata(V, [], F); m.update(); o = bpy.data.objects.new('b', m); SC.collection.objects.link(o); siap(o, '#7b5534'); gabung(nama + '_batang', .55, sampel=24)
    pusat = sum(daun, Vector()) / len(daun); jej = max((p - pusat).length for p in daun); V, F, N, W, U = [], [], [], [], []; a, b = lin(warna[0]), lin(warna[1])
    for p in daun:
        keluar = (p - pusat); dalam = keluar.length / jej; keluar.normalize(); z = random.uniform(.34, .52)
        t = keluar.orthogonal().normalized(); t.rotate(Matrix.Rotation(random.uniform(0, 6.3), 3, keluar)); n = (keluar + Vector([random.gauss(0, .5) for _ in range(3)])).normalized(); t = (t - n * t.dot(n)).normalized(); s = n.cross(t); i0 = len(V)
        for x, y in ((-1, -1), (1, -1), (1, 1), (-1, 1)): V.append(p + t * x * z + s * y * z); U.append((x * .5 + .5, y * .5 + .5)); N.append((keluar * .8 + Vector((0, 0, .35))).normalized())
        F.append((i0, i0 + 1, i0 + 2, i0 + 3)); k = random.random(); gelap = .35 + .65 * dalam ** 1.3; W.append([(a[i] * k + b[i] * (1 - k)) * gelap for i in range(3)] + [1])
    m = bpy.data.meshes.new('d'); m.from_pydata(V, [], F); m.update(); uv = m.uv_layers.new(name='UVMap')
    for l in m.loops: uv.data[l.index].uv = U[l.vertex_index]
    o = bpy.data.objects.new('d', m); SC.collection.objects.link(o); siap(o, '#ffffff', 'daun')
    for i, d in enumerate(m.color_attributes['Color'].data): d.color = W[i // 4]
    m.normals_split_custom_set_from_vertices(N); gabung(nama + '_daun', 0)
pokok('pokok1', 5, 4, 1.35, .62, ('#3f8f3d', '#7cc04a')); pokok('pokok2', 11, 4, 1.1, .75, ('#2f7d45', '#58a94c')); pokok('pokok3', 23, 4, 1.15, .66, ('#e58fb0', '#ffd0dd'))

for o in SC.objects: o.hide_render = False
bpy.ops.export_scene.gltf(filepath=sys.argv[-1], export_format='GLB', export_vertex_color='ACTIVE', export_yup=True, export_apply=True, export_animations=False, export_morph=False, export_skins=False)
