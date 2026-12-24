import bpy, math, json, sys, argparse
from pathlib import Path
from mathutils import Vector, Matrix, Quaternion

sys.path.insert(0, str(Path(__file__).resolve().parent))
from encounter_lib import *

parser = argparse.ArgumentParser(
    description="Bake the controlled staff regrip at96fps with evaluated head clearance."
)
parser.add_argument("--input-blend", required=True, type=Path)
parser.add_argument("--input-metadata", required=True, type=Path)
parser.add_argument(
    "--output", required=True, type=Path, help="Output base path without extension"
)
arguments = sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else []
options = parser.parse_args(arguments)
options.output.parent.mkdir(parents=True, exist_ok=True)
bpy.ops.wm.open_mainfile(filepath=str(options.input_blend.resolve()))
arm = next(o for o in bpy.context.scene.objects if o.type == "ARMATURE")
pose = arm.pose.bones
B = lambda n: pose[n if n == "Weapon" else P + n]
REST = {b.name: b.matrix_local.copy() for b in arm.data.bones}
RR = {
    name: (
        REST[arm.data.bones[name].parent.name].inverted() @ matrix
        if arm.data.bones[name].parent
        else matrix
    )
    for name, matrix in REST.items()
}
FWD = Vector((0, -1, 0))
RIGHT = Vector((-1, 0, 0))
LEFT = -RIGHT
UP = Vector((0, 0, 1))
FRAME = {side: hand_frame(REST, side, FWD) for side in ("Left", "Right")}
HINGE = {
    side: hinge_local(REST, P + side + "Arm", P + side + "ForeArm", FWD)
    for side in ("Left", "Right")
}
LENGTH = {
    side: (
        (
            REST[P + side + "ForeArm"].translation - REST[P + side + "Arm"].translation
        ).length,
        (
            REST[P + side + "Hand"].translation - REST[P + side + "ForeArm"].translation
        ).length,
    )
    for side in FRAME
}
R_GRIP, PALM_OFF, FINGER_R, BUTT, TIP = 0.022, 0.018, 0.009, -0.88, 1.735
# Finger hinges use their measured rest frames throughout the motion.
import numpy as np

upd = bpy.context.view_layer.update
FINGERS = (("Index", 1.0), ("Middle", 1.04), ("Ring", 1.08), ("Pinky", 1.12))


def curl_finger(side, finger, t, N, scale):
    for j in (1, 2, 3):
        B(f"{side}Hand{finger}{j}").matrix_basis = Matrix.Identity(4)
    upd()
    for j, ang in ((1, 1.05), (2, 1.25), (3, 0.95)):
        pb = B(f"{side}Hand{finger}{j}")
        rest = REST[pb.name].to_3x3()
        d = rest @ Vector((0, 1, 0))
        palm = REST[P + side + "Hand"].to_3x3() @ FRAME[side]["N"]
        axis = rest.inverted() @ d.cross(palm).normalized()
        pb.rotation_quaternion = Quaternion(axis, ang * t * scale)
    upd()


PREV_CURL = {}


def wrap_fingers(side, O, D, N, gripping, on=1.0):
    """Curl each finger until its tip rests on the shaft surface. The curl may change
    by at most .2 per frame so fingers close and open instead of snapping."""
    contact = {}
    for finger, scale in FINGERS:
        prev = PREV_CURL.get((side, finger))
        if not gripping:
            t = 0.25 + (prev - 0.25) * (0.6**0.25) if prev is not None else 0.25
            curl_finger(side, finger, t, N, scale)
            PREV_CURL[(side, finger)] = t
            continue
        tip_d = lambda: point_seg(
            (
                B(f"{side}Hand{finger}4").tail
                if f"{P}{side}Hand{finger}4" in pose
                else B(f"{side}Hand{finger}3").tail
            ),
            O + D * -3,
            O + D * 3,
        )[0]
        best = None
        for k in range(15):
            t = 0.1 * k
            curl_finger(side, finger, t, N, scale)
            err = tip_d() - (R_GRIP + FINGER_R)
            if best is None or abs(err) < abs(best[1]):
                best = (t, err)
            if err < 0:
                break
        desired = 0.25 + (best[0] - 0.25) * on
        t = desired if prev is None else clamp(desired, prev - 0.01625, prev + 0.01625)
        curl_finger(side, finger, t, N, scale)
        contact[finger] = best[1]
        PREV_CURL[(side, finger)] = t

    def pose_thumb(curl, opposition):
        for j, ang in ((1, 0.65), (2, 0.90), (3, 0.70)):
            pb = B(f"{side}HandThumb{j}")
            rest = REST[pb.name].to_3x3()
            direction = rest @ Vector((0, 1, 0))
            palm = REST[P + side + "Hand"].to_3x3() @ FRAME[side]["N"]
            axis = rest.inverted() @ direction.cross(palm).normalized()
            rotation = Quaternion(axis, ang * curl)
            if j == 1:
                rotation = Quaternion(rest.inverted() @ palm, opposition) @ rotation
            pb.rotation_quaternion = rotation
        upd()

    previous = PREV_CURL.get((side, "Thumb"), (0.25, 0.0))
    if gripping:
        target_values = np.array(previous, dtype=float)
        # Root opposition and coupled interphalangeal flexion are jointly solved
        # against the finite shaft surface, using their actual evaluated endpoint.
        for iteration in range(24):
            pose_thumb(*target_values)
            tip = B(side + "HandThumb3").tail.copy()
            root = B(side + "HandThumb1").head.copy()
            closest = point_seg(tip, O + D * BUTT, O + D * TIP)[1]
            radial = (tip - closest).normalized()
            target = closest + radial * (R_GRIP + FINGER_R)
            error = np.array(tip - target)
            jacobian = []
            for k in range(2):
                shifted = target_values.copy()
                shifted[k] += 0.001
                pose_thumb(*shifted)
                jacobian.append(np.array(B(side + "HandThumb3").tail - tip) / 0.001)
            jacobian = np.array(jacobian).T
            step = np.linalg.solve(
                jacobian.T @ jacobian + np.eye(2) * 0.0002, jacobian.T @ error
            )
            target_values -= np.clip(step, -0.15, 0.15)
            target_values = np.clip(target_values, [0.0, -1.4], [1.8, 1.4])
        target = (0.25 + (target_values[0] - 0.25) * on, target_values[1] * on)
    else:
        target = (0.25, 0.0)
    curl = (
        target[0]
        if (side, "Thumb") not in PREV_CURL
        else clamp(target[0], previous[0] - 0.01625, previous[0] + 0.01625)
    )
    opposition = (
        target[1]
        if (side, "Thumb") not in PREV_CURL
        else clamp(target[1], previous[1] - 0.01125, previous[1] + 0.01125)
    )
    pose_thumb(curl, opposition)
    PREV_CURL[(side, "Thumb")] = (curl, opposition)
    contact["Thumb"] = point_seg(
        B(side + "HandThumb3").tail, O + D * BUTT, O + D * TIP
    )[0] - (R_GRIP + FINGER_R)
    return contact


records = json.loads(options.input_metadata.read_text())
body = next(
    o
    for o in bpy.context.scene.objects
    if o.type == "MESH" and any(m.type == "ARMATURE" for m in o.modifiers)
)
group = body.vertex_groups.get(P + "Head")
indices = np.array(
    [
        v.index
        for v in body.data.vertices
        if group and any(g.group == group.index and g.weight > 0.2 for g in v.groups)
    ],
    dtype=int,
)
staff = bpy.data.objects.get("Ruyi Jingu Bang")
snapshots = []
diagnostics = []
dense_records = []


def rotation(pb, matrix):
    pb.matrix = Matrix.Translation(pb.head) @ matrix.to_4x4()
    upd()


anchors = {}
for frame in [146, 158, 208, 210, 222, 224]:
    bpy.context.scene.frame_set(frame)
    upd()
    anchors[frame] = {
        side: {
            bone: B(side + bone).rotation_quaternion.copy()
            for bone in ("Arm", "ForeArm", "Hand")
        }
        for side in ("Left", "Right")
    }


def authored_release(side, f, start, end):
    if not start <= f <= end:
        return
    t = smooth(start, end, f)
    for bone in ("Arm", "ForeArm", "Hand"):
        B(side + bone).rotation_quaternion = anchors[start][side][bone].slerp(
            anchors[end][side][bone], t
        )
    upd()


previous_offset = Vector()
avoidance_normal = None
for index in range(961):
    f = index / 4
    bpy.context.scene.frame_set(int(f), subframe=f - int(f))
    upd()
    authored_release("Left", f, 146, 158)
    authored_release("Right", f, 208, 224)
    authored_release("Left", f, 210, 222)
    # Actual evaluated helmet/plume samples include blended skin deformation.
    evaluated = body.evaluated_get(bpy.context.evaluated_depsgraph_get())
    mesh = evaluated.to_mesh()
    coords = np.empty(len(mesh.vertices) * 3, dtype=np.float32)
    mesh.vertices.foreach_get("co", coords)
    points = coords.reshape(-1, 3)[indices]
    matrix = np.array(body.matrix_world)
    points = points @ matrix[:3, :3].T + matrix[:3, 3]
    evaluated.to_mesh_clear()
    O = staff.matrix_world.translation.copy()
    D = (staff.matrix_world.to_3x3() @ Vector((0, 0, 1))).normalized()
    shift = previous_offset * 0.96
    O += shift
    for iteration in range(8):
        begin = np.array(O + D * BUTT)
        delta = np.array(D * (TIP - BUTT))
        fraction = np.clip(((points - begin) @ delta) / np.dot(delta, delta), 0.0, 1.0)
        closest = begin + fraction[:, None] * delta
        differences = closest - points
        distance = np.linalg.norm(differences, axis=1)
        j = int(np.argmin(distance))
        clearance = float(distance[j])
        depth = 0.044 - clearance
        if depth <= 0:
            break
        # Stay on one continuous side of the helmet. Independent minimum
        # projections can choose opposite sides at consecutive samples and
        # let the interpolated shaft cut through the head between clear keys.
        if avoidance_normal is None:
            avoidance_normal = Vector(differences[j]).normalized()
        normal = avoidance_normal - D * avoidance_normal.dot(D)
        normal.normalize()
        avoidance_normal = normal.copy()
        projection = differences @ np.array(normal)
        transverse_squared = np.maximum(
            0.0, distance * distance - projection * projection
        )
        colliding = distance < 0.044
        required = -projection[colliding] + np.sqrt(
            np.maximum(0.0, 0.045**2 - transverse_squared[colliding])
        )
        amount = float(np.max(required)) if len(required) else depth + 0.001
        correction = normal * max(0.001, amount)
        O += correction
        shift += correction
    previous_offset = shift.copy()
    if shift.length:
        weapon = B("Weapon").matrix.copy()
        weapon.translation += shift
        B("Weapon").matrix = weapon
        upd()
    a = int(math.floor(f))
    b = min(240, a + 1)
    t = f - a
    r0 = records["records"][a]
    r1 = records["records"][b]
    sep = r0["sep"] + (r1["sep"] - r0["sep"]) * t
    sright = r0["sR"] + (r1["sR"] - r0["sR"]) * t
    weights = {
        "Right": 1 - smooth(202, 208, f) + smooth(218, 226, f),
        "Left": smooth(146, 158, f) * (1 - smooth(210, 218, f)),
    }
    held = {"Right": f <= 202 or f >= 224, "Left": 158 <= f <= 210}
    palms = {}
    errors = {}
    for side in ("Left", "Right"):
        upper, fore, hand = B(side + "Arm"), B(side + "ForeArm"), B(side + "Hand")
        Q = hand.matrix.to_3x3()
        RF = fore.matrix.to_3x3()
        RU = upper.matrix.to_3x3()
        if held[side]:
            target = O + D * (sright if side == "Right" else sright - sep)
            N = Q @ FRAME[side]["N"]
            wrist = target - N * (R_GRIP + PALM_OFF) - Q @ FRAME[side]["C"]
            S = upper.head.copy()
            aa, bb = LENGTH[side]
            delta = wrist - S
            distance = delta.length
            axis = delta.normalized()
            reach = max(0.0, distance - (aa + bb))
            d = min(aa + bb - 1e-6, max(abs(aa - bb) + 1e-6, distance))
            along = (d * d + aa * aa - bb * bb) / (2 * d)
            height = math.sqrt(max(0, aa * aa - along * along))
            pole = RU @ Vector((0, 1, 0))
            pole = (pole - axis * pole.dot(axis)).normalized()
            elbow = S + axis * along + pole * height
            current = (upper.tail - upper.head).normalized()
            new = (elbow - S).normalized()
            RU = current.rotation_difference(new).to_matrix() @ RU
            bend = new.cross((wrist - elbow).normalized())
            if bend.length > 0.001:
                RU = (
                    Quaternion(
                        new, signed_angle(RU @ HINGE[side], bend, new)
                    ).to_matrix()
                    @ RU
                )
            rotation(upper, RU)
            F = (wrist - elbow).normalized()
            RF = (RF @ Vector((0, 1, 0))).rotation_difference(F).to_matrix() @ RF
            rotation(fore, RF)
            rotation(hand, Q)
            error = (
                hand.matrix @ FRAME[side]["C"] + N * (R_GRIP + PALM_OFF) - target
            ).length
            palms[side] = list(target - N * (R_GRIP + PALM_OFF))
            errors[side] = error * 1000
            diagnostics.append(
                dict(f=f, side=side, reach_mm=reach * 1000, grip_error_mm=error * 1000)
            )
        else:
            palms[side] = None
        wrap_fingers(
            side, O, D, Q @ FRAME[side]["N"], weights[side] > 0.001, on=weights[side]
        )
    # Share the remaining axial rotation with the forearm while preserving the
    # hand's global orientation and contact. Added roll is bounded to9degrees.
    for side in ("Left", "Right"):
        fore, hand = B(side + "ForeArm"), B(side + "Hand")
        hand_rotation_matrix = hand.matrix.to_3x3().copy()
        neutral_relation = RR[P + side + "Hand"].to_3x3()
        additional_roll = 0.0
        for correction_iteration in range(4):
            fore_rotation = fore.matrix.to_3x3()
            wrist_twist = swing_twist(
                (
                    neutral_relation.inverted()
                    @ fore_rotation.transposed()
                    @ hand_rotation_matrix
                ).to_quaternion(),
                Vector((0, 1, 0)),
            )
            excess = wrist_twist - clamp(
                wrist_twist, -math.radians(47), math.radians(47)
            )
            if abs(excess) < 0.0001:
                break
            correction = clamp(excess, -math.radians(4), math.radians(4))
            if abs(additional_roll + correction) > math.radians(9):
                break
            axis = (fore.tail - fore.head).normalized()
            rotation(fore, Quaternion(axis, correction).to_matrix() @ fore_rotation)
            rotation(hand, hand_rotation_matrix)
            additional_roll += correction
    snapshots.append(
        {pb.name: (pb.rotation_quaternion.copy(), pb.location.copy()) for pb in pose}
    )
    record = dict(
        r0,
        f=f,
        O=list(O),
        palmR=list(O + D * sright),
        sR=sright,
        D=list(D),
        sep=sep,
        gripping=held,
        palms=palms,
        grip_weights=weights,
        on=weights["Left"],
    )
    dense_records.append(record)
    if index % 80 == 0:
        print("TOSS_DENSE", index, flush=True)
# The free hand aims at the actual collision-projected catch pose. Using
# the uncorrected source pose here causes a discontinuity when contact resumes.
for sample in range(208 * 4, 224 * 4 + 1):
    weight = smooth(208, 224, sample / 4)
    for bone in ("Arm", "ForeArm", "Hand"):
        name = P + "Right" + bone
        start = snapshots[208 * 4][name][0]
        end = snapshots[224 * 4][name][0]
        snapshots[sample][name] = (start.slerp(end, weight), snapshots[sample][name][1])

arm.animation_data.action = bpy.data.actions.new(
    "Encounter controlled aerial regrip 96fps"
)
for index, snapshot in enumerate(snapshots):
    for name, (q, location) in snapshot.items():
        pb = pose[name]
        pb.rotation_mode = "QUATERNION"
        pb.rotation_quaternion = q
        pb.location = location
        pb.keyframe_insert("rotation_quaternion", frame=index)
        pb.keyframe_insert("location", frame=index)
sc = bpy.context.scene
sc.render.fps = 96
sc.frame_start = 0
sc.frame_end = 960
out = options.output
bpy.ops.wm.save_as_mainfile(filepath=str(out) + ".blend")
bpy.ops.export_scene.gltf(
    filepath=str(out) + ".glb",
    export_format="GLB",
    export_animation_mode="ACTIVE_ACTIONS",
    export_force_sampling=True,
    export_frame_range=True,
    export_optimize_animation_size=False,
    export_image_format="WEBP",
    export_image_quality=82,
    export_yup=True,
)
records["records"] = dense_records[::4]
records["dense_records"] = dense_records
records["sample_fps"] = 96
Path(str(out) + ".json").write_text(json.dumps(records))
Path(str(out) + "-diagnostics.json").write_text(json.dumps(diagnostics))
print("TOSS_EXPORTED", out, flush=True)
