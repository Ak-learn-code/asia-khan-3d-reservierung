# blender --background --factory-startup --python blender.py
from pathlib import Path
import bpy
root = Path(__file__).resolve().parent
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=str(root / 'public' / 'restaurant.glb'))
for obj in list(bpy.context.scene.objects):
    if obj.type == 'MESH':
        bevel = obj.modifiers.new('Kanten', 'BEVEL')
        bevel.width = .012
        bevel.segments = 2
        bevel.limit_method = 'ANGLE'
bpy.ops.object.light_add(type='AREA', location=(0, 0, 15))
lamp = bpy.context.object
lamp.data.energy = 5200
lamp.data.size = 23
lamp.data.color = (1, .84, .64)
bpy.ops.object.camera_add(location=(21, -27, 29))
camera = bpy.context.object
camera.rotation_euler = (-camera.location).to_track_quat('-Z','Y').to_euler()
camera.data.type = 'ORTHO'
camera.data.ortho_scale = 58
bpy.context.scene.camera = camera
bpy.ops.wm.save_as_mainfile(filepath=str(root / 'AsiaKhan.blend'))
