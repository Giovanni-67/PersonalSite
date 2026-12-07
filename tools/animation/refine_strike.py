"""Bake the final thrust toward the planted browser camera.

Blender --background --python tools/animation/refine_strike.py -- source.blend out.glb
The source uses 96 fps. Keep the entire chest, head, arms and weapon under the
same rigid correction: existing grip distances and helmet clearance are invariant.
Compress the export with gltf-transform meshopt --level medium, preserving float
animation tracks (high applies lossy exponential filters to translations).
"""
import bpy
import json
import math
import sys
from pathlib import Path
from mathutils import Matrix, Quaternion, Vector

source, output = map(Path, sys.argv[sys.argv.index('--') + 1:])
bpy.ops.wm.open_mainfile(filepath=str(source.resolve()))
arm = next(o for o in bpy.context.scene.objects if o.type == 'ARMATURE')
pose = arm.pose.bones
chest = pose['mixamorig:Spine2']
weapon = pose['Weapon']
staff = bpy.data.objects['Ruyi Jingu Bang']
scene = bpy.context.scene
scene.frame_set(146 * 4)
hips = pose['mixamorig:Hips'].head.copy()
# Browser x,y,z -> Blender x,-z,y. STOP and actor offset match createEncounter.
world_camera = Vector((.36, 1.96, 4.25))
relative = (world_camera - Vector((.4, -.3, -44))) / 20
camera = Vector((hips.x + relative.x, hips.y - relative.z, relative.y))
snapshots, diagnostics = [], []
for index in range(961):
    scene.frame_set(index)
    bpy.context.view_layer.update()
    frame = index / 4
    weight = max(0., min(1., (frame - 222) / 10))
    weight = weight**3 * (10 - 15*weight + 6*weight**2)
    origin = staff.matrix_world.translation.copy()
    axis = (staff.matrix_world.to_3x3() @ Vector((0, 0, 1))).normalized()
    pivot = chest.head.copy()
    closest = origin + axis * (pivot - origin).dot(axis)
    offset = closest - pivot
    target = camera - pivot
    along = math.sqrt(max(0., target.length_squared - offset.length_squared))
    point = offset + axis * along
    correction = Quaternion().slerp(point.rotation_difference(target), weight)
    transform = Matrix.Translation(pivot) @ correction.to_matrix().to_4x4() @ Matrix.Translation(-pivot)
    staff_matrix = weapon.matrix.copy()
    chest.matrix = transform @ chest.matrix
    bpy.context.view_layer.update()
    weapon.matrix = transform @ staff_matrix
    bpy.context.view_layer.update()
    new_origin = staff.matrix_world.translation
    new_axis = (staff.matrix_world.to_3x3() @ Vector((0, 0, 1))).normalized()
    delta = camera - new_origin
    diagnostics.append(dict(frame=frame, correction_degrees=math.degrees(correction.angle),
                            lens_miss_world=(delta - new_axis*delta.dot(new_axis)).length*20))
    snapshots.append({b.name: (b.rotation_quaternion.copy(), b.location.copy()) for b in pose})

arm.animation_data.action = bpy.data.actions.new('Encounter planted-lens thrust 96fps')
for index, snapshot in enumerate(snapshots):
    for name, (rotation, location) in snapshot.items():
        bone = pose[name]
        bone.rotation_mode = 'QUATERNION'
        bone.rotation_quaternion, bone.location = rotation, location
        bone.keyframe_insert('rotation_quaternion', frame=index)
        bone.keyframe_insert('location', frame=index)
scene.render.fps = 96
scene.frame_start, scene.frame_end = 0, 960
output = output.resolve()
bpy.ops.wm.save_as_mainfile(filepath=str(output.with_suffix('.blend')))
bpy.ops.export_scene.gltf(filepath=str(output), export_format='GLB',
    export_animation_mode='ACTIVE_ACTIONS', export_force_sampling=True,
    export_frame_range=True, export_optimize_animation_size=False,
    export_image_format='WEBP', export_image_quality=82, export_yup=True)
output.with_suffix('.json').write_text(json.dumps(diagnostics, indent=2))
print('REFINED_STRIKE', max(d['correction_degrees'] for d in diagnostics), flush=True)
