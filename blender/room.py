# Cycles flythrough of the room diorama. Camera visits the same stations as the site.
# usage: python3 room.py -- <start> <end> [step]   env: SAMPLES, W, H, OUT
import bpy, sys, os, math
from mathutils import Vector

SAMPLES = int(os.environ.get('SAMPLES', 32))
W = int(os.environ.get('W', 1280)); H = int(os.environ.get('H', 720))
OUT = os.environ.get('OUT', '/home/claude/blender/seq')
FRAMES = 120

def b(v):  # three.js (x, y, z) to Blender (x, -z, y)
    return Vector((v[0], -v[2], v[1]))

DIR = Vector((1, -1, 0.82)).normalized()
# (frame, target in three coords, distance, lens)
KEYS = [
    (1, (-0.2, 1.6, -0.4), 19.0, 32),
    (26, (-3.9, 1.9, -0.3), 6.2, 35),
    (46, (-4.5, 3.4, -0.3), 5.6, 35),
    (72, (1.1, 3.1, -4.4), 6.4, 35),
    (96, (2.5, 1.3, 2.1), 5.6, 35),
    (120, (-2.9, 3.2, -4.8), 7.5, 32),
]

def scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    sc.render.engine = 'CYCLES'
    sc.cycles.device = 'CPU'
    sc.cycles.samples = SAMPLES
    sc.cycles.use_denoising = True
    sc.cycles.max_bounces = 5
    sc.cycles.diffuse_bounces = 3
    sc.cycles.glossy_bounces = 2
    sc.cycles.transmission_bounces = 2
    sc.cycles.caustics_reflective = False
    sc.cycles.caustics_refractive = False
    sc.render.resolution_x = W; sc.render.resolution_y = H
    sc.render.image_settings.file_format = 'JPEG'
    sc.render.image_settings.quality = 88
    sc.frame_start = 1; sc.frame_end = FRAMES
    for vt in ('Khronos PBR Neutral', 'Standard'):
        try:
            sc.view_settings.view_transform = vt
            break
        except Exception:
            pass
    try: sc.view_settings.look = 'None'
    except Exception: pass
    sc.view_settings.exposure = 0.15

    bpy.ops.import_scene.gltf(filepath='/home/claude/blender/glb/room.glb')

    # Materials: everything a little softer and richer
    for m in bpy.data.materials:
        if not m.use_nodes: continue
        for n in m.node_tree.nodes:
            if n.type == 'BSDF_PRINCIPLED':
                n.inputs['Roughness'].default_value = max(0.28, min(0.75, n.inputs['Roughness'].default_value))
                if 'Coat Weight' in n.inputs:
                    n.inputs['Coat Weight'].default_value = min(0.5, n.inputs['Coat Weight'].default_value)

    # World: dusk purple ambience
    world = bpy.data.worlds.new('w'); sc.world = world; world.use_nodes = True
    bg = world.node_tree.nodes['Background']
    bg.inputs[0].default_value = (0.42, 0.36, 0.62, 1)
    bg.inputs[1].default_value = 0.35

    # Sky outside the window: emissive gradient plane, keyed from sunset to night
    bpy.ops.mesh.primitive_plane_add(size=1, location=b((-2.9, 3.4, -7.4)), rotation=(math.radians(90), 0, 0))
    sky = bpy.context.object; sky.scale = (10, 6, 1)
    sm = bpy.data.materials.new('sky'); sm.use_nodes = True; nt = sm.node_tree
    nt.nodes.clear()
    out = nt.nodes.new('ShaderNodeOutputMaterial'); em = nt.nodes.new('ShaderNodeEmission')
    tc = nt.nodes.new('ShaderNodeTexCoord'); sep = nt.nodes.new('ShaderNodeSeparateXYZ'); ramp = nt.nodes.new('ShaderNodeValToRGB')
    nt.links.new(tc.outputs['Generated'], sep.inputs[0]); nt.links.new(sep.outputs['Y'], ramp.inputs['Fac'])
    nt.links.new(ramp.outputs['Color'], em.inputs['Color']); nt.links.new(em.outputs[0], out.inputs[0])
    ramp.color_ramp.elements[0].color = (1.0, 0.45, 0.22, 1); ramp.color_ramp.elements[1].color = (0.35, 0.38, 0.85, 1)
    sky.data.materials.append(sm)
    em.inputs['Strength'].default_value = 3.0
    em.inputs['Strength'].keyframe_insert('default_value', frame=1)
    em.inputs['Strength'].default_value = 0.35
    em.inputs['Strength'].keyframe_insert('default_value', frame=FRAMES)

    # Sun through the window
    sd = bpy.data.lights.new('sun', 'SUN'); sd.color = (1.0, 0.6, 0.35); sd.angle = math.radians(3)
    sun = bpy.data.objects.new('sun', sd); sc.collection.objects.link(sun)
    sun.rotation_euler = (b((0, 0, 0)) - b((-3.4, 6.0, -10))).to_track_quat('-Z', 'Y').to_euler()
    sd.energy = 4.5; sd.keyframe_insert('energy', frame=1)
    sd.energy = 0.05; sd.keyframe_insert('energy', frame=FRAMES)
    # Soft fill from the room side
    ad = bpy.data.lights.new('fill', 'AREA'); ad.size = 8; ad.color = (0.8, 0.82, 1.0)
    fill = bpy.data.objects.new('fill', ad); sc.collection.objects.link(fill)
    fill.location = b((7, 9, 7)); fill.rotation_euler = (Vector((0, 0, 0)) - fill.location).to_track_quat('-Z', 'Y').to_euler()
    ad.energy = 900; ad.keyframe_insert('energy', frame=1)
    ad.energy = 260; ad.keyframe_insert('energy', frame=FRAMES)
    # Desk lamp, brightening into the night
    ld = bpy.data.lights.new('lamp', 'POINT'); ld.color = (1.0, 0.72, 0.38); ld.shadow_soft_size = 0.12
    lamp = bpy.data.objects.new('lamp', ld); sc.collection.objects.link(lamp)
    lamp.location = b((-4.15, 2.35, -1.75))
    ld.energy = 25; ld.keyframe_insert('energy', frame=1)
    ld.energy = 260; ld.keyframe_insert('energy', frame=FRAMES)

    # Camera on the station path
    cd = bpy.data.cameras.new('cam'); cd.dof.use_dof = True; cd.dof.aperture_fstop = 2.8
    cam = bpy.data.objects.new('cam', cd); sc.collection.objects.link(cam); sc.camera = cam
    tgt = bpy.data.objects.new('tgt', None); sc.collection.objects.link(tgt)
    con = cam.constraints.new('TRACK_TO'); con.target = tgt; con.track_axis = 'TRACK_NEGATIVE_Z'; con.up_axis = 'UP_Y'
    cd.dof.focus_object = tgt
    for f, t, d, lens in KEYS:
        tv = b(t)
        tgt.location = tv; tgt.keyframe_insert('location', frame=f)
        cam.location = tv + DIR * d; cam.keyframe_insert('location', frame=f)
        cd.lens = lens; cd.keyframe_insert('lens', frame=f)
    for obj in (cam, tgt):
        for fc in obj.animation_data.action.fcurves if hasattr(obj.animation_data.action, 'fcurves') else []:
            for k in fc.keyframe_points:
                k.interpolation = 'BEZIER'; k.easing = 'EASE_IN_OUT'
    return sc

if __name__ == '__main__':
    args = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
    s, e = int(args[0]), int(args[1]); step = int(args[2]) if len(args) > 2 else 1
    sc = scene()
    os.makedirs(OUT, exist_ok=True)
    for f in range(s, e + 1, step):
        sc.frame_set(f)
        sc.render.filepath = f'{OUT}/f{f:03d}.jpg'
        bpy.ops.render.render(write_still=True)
        print('frame', f, flush=True)
