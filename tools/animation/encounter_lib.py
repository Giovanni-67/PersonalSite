"""Shared geometry, anatomy and measurement code for the Wukong encounter.

Executed (exec) by both the authoring script and the independent validator so
the two measure identical quantities. Nothing here mutates Blender data except
helpers that are explicitly about reading a rig.
"""

import math
from mathutils import Matrix, Vector, Quaternion

P = "mixamorig:"
UP = Vector((0, 0, 1))


def clamp(x, lo, hi):
    return lo if x < lo else hi if x > hi else x


def smooth(a, b, x):
    t = clamp((x - a) / (b - a), 0.0, 1.0)
    return t * t * (3 - 2 * t)


def chord(a, b, interior_deg):
    """Shoulder-to-wrist distance for a given interior elbow angle (law of cosines)."""
    t = math.radians(interior_deg)
    return math.sqrt(max(0.0, a * a + b * b - 2 * a * b * math.cos(t)))


def signed_angle(a, b, axis):
    """Signed angle from a to b about axis (both projected onto the plane normal to axis)."""
    a = a - axis * a.dot(axis)
    b = b - axis * b.dot(axis)
    if a.length < 1e-8 or b.length < 1e-8:
        return 0.0
    return math.atan2(a.cross(b).dot(axis), a.dot(b))


def point_seg(p, a, b):
    ab = b - a
    L = ab.dot(ab)
    t = 0.0 if L < 1e-12 else clamp((p - a).dot(ab) / L, 0.0, 1.0)
    c = a + ab * t
    return (p - c).length, c, t


def seg_seg(p1, q1, p2, q2):
    """Closest points between segments p1q1 and p2q2 (Ericson, RTCD 5.1.9)."""
    d1 = q1 - p1
    d2 = q2 - p2
    r = p1 - p2
    a = d1.dot(d1)
    e = d2.dot(d2)
    f = d2.dot(r)
    if a <= 1e-12 and e <= 1e-12:
        return (p1 - p2).length, p1.copy(), p2.copy()
    if a <= 1e-12:
        s = 0.0
        t = clamp(f / e, 0.0, 1.0)
    else:
        c = d1.dot(r)
        if e <= 1e-12:
            t = 0.0
            s = clamp(-c / a, 0.0, 1.0)
        else:
            b = d1.dot(d2)
            den = a * e - b * b
            s = clamp((b * f - c * e) / den, 0.0, 1.0) if den > 1e-12 else 0.0
            t = (b * s + f) / e
            if t < 0.0:
                t = 0.0
                s = clamp(-c / a, 0.0, 1.0)
            elif t > 1.0:
                t = 1.0
                s = clamp((b - c) / a, 0.0, 1.0)
    c1 = p1 + d1 * s
    c2 = p2 + d2 * t
    return (c1 - c2).length, c1, c2


def swing_twist(q, axis):
    """Decompose rotation q into swing * twist with twist about axis. Returns twist angle (rad)."""
    v = Vector((q.x, q.y, q.z))
    proj = axis * v.dot(axis)
    t = Quaternion((q.w, proj.x, proj.y, proj.z))
    if t.magnitude < 1e-9:
        return 0.0
    t.normalize()
    ang = 2 * math.atan2(Vector((t.x, t.y, t.z)).dot(axis), t.w)
    return (ang + math.pi) % (2 * math.pi) - math.pi


def bone_name(bones, n):
    for k in (P + n, P.rstrip(":") + n, n):
        if k in bones:
            return k
    raise KeyError(n)


def rig_frame(arm):
    """Derive the character's forward/right/up from the rig itself (rest pose).

    forward = average toe direction, right = left->right shoulder axis. The two
    are checked for orthogonality so a mirrored or mis-rotated rig is caught.
    """
    bones = arm.data.bones
    h = lambda n: arm.matrix_world @ bones[bone_name(bones, n)].head_local
    toe = (h("LeftToeBase") - h("LeftFoot")) + (h("RightToeBase") - h("RightFoot"))
    toe.z = 0
    toe.normalize()
    right = h("RightArm") - h("LeftArm")
    right.z = 0
    right.normalize()
    cross_fwd = UP.cross(right).normalized()  # right-handed: forward = up x right
    return dict(
        forward=toe,
        right=right,
        cross_forward=cross_fwd,
        orthogonality=abs(toe.dot(right)),
        agreement=toe.dot(cross_fwd),
    )


def hand_frame(rest, side, forward):
    """Hand-local lateral (pinky->index), palmar normal and palm centre.

    The palmar side is found from the rig, not assumed: fingers curl toward the
    palm and the thumb sits on its side. Returns which tests agreed.
    """
    g = lambda n: rest[P + side + n].translation
    R0 = rest[P + side + "Hand"].to_3x3()
    hand = g("Hand")
    finger = (g("HandMiddle1") - hand).normalized()
    lateral = g("HandIndex1") - g("HandPinky1")
    lateral = (lateral - finger * lateral.dot(finger)).normalized()
    n0 = lateral.cross(finger).normalized()
    m2 = g("HandMiddle2")
    m4 = g("HandMiddle4")
    curl = (m4 - m2) - finger * (m4 - m2).dot(finger)
    thumb = g("HandThumb3") - hand
    votes = dict(curl=curl.dot(n0), thumb=thumb.dot(n0), curl_mm=curl.length * 1000)
    s = 1 if (votes["curl"] if curl.length > 0.003 else votes["thumb"]) > 0 else -1
    normal = n0 * s
    centre = hand.lerp(g("HandMiddle1"), 0.62)
    inv = R0.transposed()
    return dict(
        L=inv @ lateral, N=inv @ normal, C=inv @ (centre - hand), s=s, votes=votes
    )


def hinge_local(rest, upper, child, flex_toward):
    """Anatomical hinge of a joint, in the upper bone's local frame.

    Rotating the upper bone's direction about this axis (+) moves it toward
    flex_toward, so positive signed flexion is anatomical bending.
    """
    R0 = rest[upper].to_3x3()
    u0 = (rest[child].translation - rest[upper].translation).normalized()
    h = u0.cross(flex_toward).normalized()
    return R0.transposed() @ h


def signed_flexion(M_upper, hinge_loc, j0, j1, j2):
    """Signed flexion (deg) at j1: 0 straight, + anatomical bend, - hyperextension."""
    u = (j1 - j0).normalized()
    f = (j2 - j1).normalized()
    H = (M_upper.to_3x3() @ hinge_loc).normalized()
    return math.degrees(math.atan2(u.cross(f).dot(H), u.dot(f)))


# Capsules: (name, head joint, tail joint, vertex-group bones, percentile)
CAPSULES = [
    ("head", "Head", "HeadTop_End", ["Head"], 55),
    ("neck", "Neck", "Head", ["Neck"], 60),
    ("chest", "Spine1", "Neck", ["Spine1", "Spine2"], 70),
    ("pelvis", "Hips", "Spine1", ["Hips", "Spine"], 65),
    ("thigh_L", "LeftUpLeg", "LeftLeg", ["LeftUpLeg"], 65),
    ("thigh_R", "RightUpLeg", "RightLeg", ["RightUpLeg"], 65),
    ("upper_L", "LeftArm", "LeftForeArm", ["LeftArm"], 65),
    ("upper_R", "RightArm", "RightForeArm", ["RightArm"], 65),
    ("fore_L", "LeftForeArm", "LeftHand", ["LeftForeArm"], 65),
    ("fore_R", "RightForeArm", "RightHand", ["RightForeArm"], 65),
    ("hand_L", "LeftHand", "LeftHandMiddle1", ["LeftHand"], 70),
    ("hand_R", "RightHand", "RightHandMiddle1", ["RightHand"], 70),
]


def capsule_radii(body, rest_heads, pct=None):
    """Radii from the evaluated mesh: for each capsule, the given percentile of the
    distance from vertices dominated by its bones to the capsule's bone segment.
    pct overrides every capsule's percentile (e.g. 45 for a 'core' body under the
    armor plates, used for limb-on-torso self contact where plates may touch)."""
    import numpy as np

    names = {g.index: g.name for g in body.vertex_groups}
    mw = body.matrix_world
    dominant = {}
    for v in body.data.vertices:
        if not v.groups:
            continue
        g = max(v.groups, key=lambda x: x.weight)
        if g.weight < 0.5:
            continue
        dominant.setdefault(
            names[g.group].split(":")[-1].replace("mixamorig", ""), []
        ).append(mw @ v.co)
    out = {}
    for name, a, b, groups, p_default in CAPSULES:
        A, Bv = rest_heads[a], rest_heads[b]
        d = [
            point_seg(p, A, Bv)[0] for gname in groups for p in dominant.get(gname, [])
        ]
        out[name] = float(
            clamp(float(np.percentile(d, pct or p_default)) if d else 0.05, 0.02, 0.30)
        )
    return out


# Limb-on-torso contact uses the trunk below the shoulder line: a raised arm sits beside
# the neck, so a chest capsule capped at the neck would report every overhead pose.
LIMB_CHEST = ("Spine1", "Spine2")


def limb_capsule(name, J):
    if name == "chest":
        return J[LIMB_CHEST[0]], J[LIMB_CHEST[1]]
    return capsule_world(name, J)


def capsule_world(name, J):
    for n, a, b, _, _ in CAPSULES:
        if n == name:
            return J[a], J[b]
    raise KeyError(name)
