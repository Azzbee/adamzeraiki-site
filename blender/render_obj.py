# Render each exported object in Cycles with studio lighting and a transparent background.
# usage: python3 render_obj.py <id> [<id> ...]   (env SAMPLES, RES)
import bpy, sys, os, math
from mathutils import Vector

SAMPLES = int(os.environ.get('SAMPLES', 96))
RES = int(os.environ.get('RES', 1100))
ANG = {  # (yaw, pitch) in degrees for a flattering three-quarter view
    'robot': (-28, 8), 'chat': (22, 6), 'scalpel': (10, 10), 'graph': (25, 12), 'phone': (-24, 6), 'pin': (18, 8),
    'trophy': (-20, 8), 'badge': (-18, 4), 'laptop': (-30, 20), 'microphone': (-18, 6), 'paper': (20, 6), 'cell': (12, 12),
    'knight': (35, 6), 'f1': (32, 18), 'tile': (-20, 6), 'globe': (0, 0), 'dna': (0, 0), 'sliders': (-20, 10),
}

def setup():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    sc.render.engine = 'CYCLES'
    sc.cycles.device = 'CPU'
    sc.cycles.samples = SAMPLES
    sc.cycles.use_denoising = True
    sc.cycles.max_bounces = 6
    sc.cycles.transparent_max_bounces = 8
    sc.render.film_transparent = True
    sc.render.resolution_x = sc.render.resolution_y = RES
    sc.render.image_settings.file_format = 'PNG'
    sc.render.image_settings.color_mode = 'RGBA'
    for vt in ('Khronos PBR Neutral', 'Standard'):
        try:
            sc.view_settings.view_transform = vt
            break
        except Exception:
            pass
    world = bpy.data.worlds.new('w')
    sc.world = world
    world.use_nodes = True
    bg = world.node_tree.nodes['Background']
    bg.inputs[0].default_value = (0.86, 0.88, 0.95, 1)
    bg.inputs[1].default_value = 0.55
    return sc

def area(name, loc, energy, size, color=(1, 1, 1)):
    d = bpy.data.lights.new(name, 'AREA')
    d.energy = energy
    d.size = size
    d.color = color
    o = bpy.data.objects.new(name, d)
    bpy.context.scene.collection.objects.link(o)
    o.location = loc
    direction = Vector((0, 0, 0)) - o.location
    o.rotation_euler = direction.to_track_quat('-Z', 'Y').to_euler()
    return o

def polish_materials():
    for m in bpy.data.materials:
        if not m.use_nodes:
            continue
        for n in m.node_tree.nodes:
            if n.type == 'BSDF_PRINCIPLED':
                # Soft-touch plastic with a gentle coat; keeps metals metallic
                n.inputs['Roughness'].default_value = max(0.22, min(0.55, n.inputs['Roughness'].default_value))
                if 'Coat Weight' in n.inputs:
                    n.inputs['Coat Weight'].default_value = max(n.inputs['Coat Weight'].default_value, 0.35)
                    n.inputs['Coat Roughness'].default_value = 0.12
                if 'Subsurface Weight' in n.inputs and n.inputs['Metallic'].default_value < 0.3:
                    n.inputs['Subsurface Weight'].default_value = 0.08
                    n.inputs['Subsurface Radius'].default_value = (0.05, 0.03, 0.02)

def render(oid):
    sc = setup()
    bpy.ops.import_scene.gltf(filepath=f'/home/claude/blender/glb/{oid}.glb')
    objs = [o for o in sc.objects if o.type == 'MESH']
    root = bpy.data.objects.new('root', None)
    sc.collection.objects.link(root)
    for o in sc.objects:
        if o.parent is None and o is not root:
            o.parent = root
    bpy.context.view_layer.update()
    mn = Vector((1e9, 1e9, 1e9)); mx = Vector((-1e9, -1e9, -1e9))
    for o in objs:
        for c in o.bound_box:
            w = o.matrix_world @ Vector(c)
            mn = Vector(map(min, mn, w)); mx = Vector(map(max, mx, w))
    centre = (mn + mx) / 2
    size = max(mx - mn)
    for o in root.children:
        o.location -= centre
    s = 2.0 / size
    root.scale = (s, s, s)
    yaw, pitch = ANG.get(oid, (0, 0))
    root.rotation_euler = (math.radians(pitch), 0, math.radians(yaw))
    polish_materials()
    cam_d = bpy.data.cameras.new('cam')
    cam_d.lens = 70
    cam_d.dof.use_dof = True
    cam_d.dof.aperture_fstop = 5.6
    cam = bpy.data.objects.new('cam', cam_d)
    sc.collection.objects.link(cam)
    cam.location = (0, -6.4, 0.9)
    cam.rotation_euler = (math.radians(82), 0, 0)
    cam_d.dof.focus_distance = 6.4
    sc.camera = cam
    area('key', (-3.5, -3.5, 4.5), 650, 3.5, (1, 0.97, 0.93))
    area('fill', (4.5, -3, 1.5), 200, 4, (0.85, 0.9, 1))
    area('rim', (1.5, 4, 3.5), 420, 2.5, (1, 0.95, 0.9))
    area('top', (0, 0, 6), 150, 5)
    sc.render.filepath = f'/home/claude/blender/out/{oid}.png'
    bpy.ops.render.render(write_still=True)

if __name__ == '__main__':
    ids = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else sys.argv[1:]
    os.makedirs('/home/claude/blender/out', exist_ok=True)
    for i in ids:
        render(i)
        print('rendered', i, flush=True)
