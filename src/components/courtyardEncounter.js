import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'
import { createCourtMist } from './courtMist.js'

const step = (a,b,t) => T.MathUtils.smoothstep(t,a,b)
const lerp = T.MathUtils.lerp

export function releaseAsset(root) {
  const resources = new Set()
  root.traverse(object => {
    if (object.geometry) resources.add(object.geometry)
    if (object.skeleton) resources.add(object.skeleton)
    for (const material of [].concat(object.material || [])) {
      resources.add(material)
      for (const value of Object.values(material)) if (value?.isTexture) resources.add(value)
    }
  })
  for (const resource of resources) resource.dispose()
}

// The clip was authored in Blender at 24 fps over 240 frames. Every beat of the
// performance is pinned to a scroll range so the strike lands when the courtyard
// camera recoils (.836) and the screen goes black (.855).
const FPS = 24
const BEATS = [
  [.030, 0],    // first footfall beyond the far wall
  [.500, 120],  // fourth step lands, momentum carries him forward
  [.600, 160],  // braking step, head lowers to find the visitor, both hands take the staff
  [.735, 206],  // wind-up held overhead
  [.800, 222],  // accelerating overhead strike
  [.855, 240],  // one-handed thrust while the staff extends toward the camera
]
export function clipFrame(p) {
  if (p <= BEATS[0][0]) return 0
  for (let i=1;i<BEATS.length;i++) {
    const [p0,f0]=BEATS[i-1], [p1,f1]=BEATS[i]
    if (p <= p1) return lerp(f0,f1,(p-p0)/(p1-p0))
  }
  return BEATS.at(-1)[1]
}

// Wukong is authored at 1 unit = 1 metre. At this scale he stands about 39 m tall,
// so the halls and the pagoda reach his knees and the camera must tilt to find him.
const SCALE = 20
// He stops behind the far halls. The walk approaches from the far left and he turns
// on the braking step until he squarely faces the visitor.
const STOP = new T.Vector3(.4, -.3, -44)
const WALK_YAW = .52
// Staff profile in metres along its axis (origin in the right palm): plain shaft
// from the leading grip band to the ferrule, ornamented ferrule beyond.
const SHAFT_START = .32, TIP_START = 1.42, TIP_END = 1.735

export function createEncounter(scene, onReady) {
  const mist = createCourtMist(scene)
  const pivot = new T.Group(), actor = new T.Group()
  pivot.add(actor)
  pivot.position.copy(STOP)
  pivot.scale.setScalar(SCALE)
  // A warm-neutral key from the sun side and a cool rim from behind the roofs
  // separate the silhouette from the bright sky.
  const key = new T.DirectionalLight(0xffffff, 2), rim = new T.DirectionalLight(0xdfe6ef, 3)
  pivot.visible = key.visible = rim.visible = false
  scene.add(pivot, key, key.target, rim, rim.target)
  let mixer, staff, disposed = false
  const rods = [], actions = []

  // Store the shaft extension as a relative morph once, in each primitive's
  // decoded local coordinates. Three applies the same displacement in both
  // the lit and shadow passes. The grip stays fixed and the ferrule translates.
  function prepareStaffMorph(mesh, relative) {
    const positions = mesh.geometry.getAttribute('position')
    const deltas = new Float32Array(positions.count * 3)
    const backToMesh = relative.clone().invert()
    const axis = new T.Vector3(0, 1, 0).applyMatrix3(new T.Matrix3().setFromMatrix4(backToMesh))
    const vertex = new T.Vector3()
    for (let i = 0; i < positions.count; i++) {
      const y = vertex.fromBufferAttribute(positions, i).applyMatrix4(relative).y
      const shift = T.MathUtils.clamp(y - SHAFT_START, 0, TIP_START - SHAFT_START)
      vertex.copy(axis).multiplyScalar(shift).toArray(deltas, i * 3)
    }
    mesh.geometry.morphTargetsRelative = true
    mesh.geometry.morphAttributes.position = [new T.BufferAttribute(deltas, 3)]
    mesh.updateMorphTargets()
  }

  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
  loader.loadAsync('/assets/environments/wukong.glb').then(({ scene: model, animations }) => {
    if (disposed) { releaseAsset(model); return }
    model.traverse(o => {
      if (!o.isMesh) return
      o.castShadow = o.receiveShadow = true
      o.frustumCulled = false
      if (!o.isSkinnedMesh) rods.push(o)
      for (const material of [].concat(o.material)) {
        material.envMapIntensity = 1.25
        // The graded albedo comes from bright gilt. Darken it so the armor reads
        // as aged bronze against the sky and only raised edges catch highlights.
        if (o.isSkinnedMesh) material.color.setScalar(.69)
        else if (material.metalness > .5) material.roughness = Math.min(material.roughness, .48)
      }
    })
    // Meshopt stores the staff quantized under extra nodes that dequantize it,
    // so measure every primitive in the animated staff node's own space.
    staff = rods[0]; while (staff.parent && !/ruyi/i.test(staff.name)) staff = staff.parent
    model.updateMatrixWorld(true)
    const inverse = staff.matrixWorld.clone().invert()
    for (const o of rods) {
      prepareStaffMorph(o, inverse.clone().multiply(o.matrixWorld))
    }
    animated.copy(staff.quaternion)
    actor.add(model)
    mixer = new T.AnimationMixer(model)
    for (const clip of animations) {
      const action = mixer.clipAction(clip)
      action.setLoop(T.LoopOnce, 1); action.clampWhenFinished = true; action.play()
      actions.push(action)
    }
    // Offset the model by its braking-step position so the pivot sits under his
    // feet when he turns to face the camera.
    const hips = model.getObjectByName('mixamorigHips')
    mixer.setTime(146/FPS); pivot.updateMatrixWorld(true)
    const stop = actor.worldToLocal(hips.getWorldPosition(new T.Vector3())); stop.y = 0
    actor.position.copy(stop).negate()
    onReady()
  }).catch(error => { if (!disposed) console.warn('Courtyard character could not load.', error) })

  const tip = new T.Vector3(), butt = new T.Vector3(), eye = new T.Vector3(), closest = new T.Vector3()
  const grip = new T.Vector3(), axis = new T.Vector3(), want = new T.Vector3(), lift = new T.Vector3(.08,-.14,0)
  const turn = new T.Quaternion(), parent = new T.Quaternion(), animated = new T.Quaternion(), segment = new T.Line3()
  return {
    focus: new T.Vector3(),
    update(p, camera, light) {
      mist.update(p, light)
      pivot.visible = key.visible = rim.visible = Boolean(mixer && p > .025 && p < .92)
      if (!pivot.visible) return 0
      // PropertyMixer skips writes when a track value is unchanged, so undo last
      // frame's aim before sampling or the correction would compound while idle.
      staff.quaternion.copy(animated)
      // LoopOnce pauses at the final pose. Scrubbing backward must sample again.
      for (const action of actions) action.paused = false
      mixer.setTime(clipFrame(p)/FPS)
      animated.copy(staff.quaternion)
      // Turn on the braking step, then square the shoulders to the visitor in the wind-up.
      pivot.rotation.y = lerp(WALK_YAW, 0, step(.47, .63, p)) - .06*step(.70,.78,p)*(1-step(.80,.85,p))
      // Aim first, then drive the tip down the line of sight. The camera locks onto the
      // fist, so fist, tip and lens are collinear and the ferrule swells at frame centre.
      const aim = step(.786, .806, p), extend = T.MathUtils.clamp((p - .808)/.038, 0, 1)
      key.position.copy(pivot.position).add(new T.Vector3(-34, 30, 46))
      key.target.position.copy(pivot.position).add(new T.Vector3(0, 22, 0))
      key.intensity = step(.03, .30, p) * (2.1 + .5*light)
      rim.position.copy(pivot.position).add(new T.Vector3(30, 46, -60))
      rim.target.position.copy(key.target.position)
      rim.intensity = step(.03, .30, p) * (3.2 - 1.2*light)
      pivot.updateMatrixWorld(true)
      // Aim the lengthening shaft at the visitor. The turn pivots inside the right
      // fist; the left hand has already released, so no palm is pulled off the shaft.
      let extension = 0
      if (aim > 0) {
        grip.setFromMatrixPosition(staff.matrixWorld)
        axis.set(0,1,0).transformDirection(staff.matrixWorld)
        want.copy(camera.position).add(lift).sub(grip).normalize()
        turn.setFromUnitVectors(axis, axis.clone().lerp(want, aim).normalize())
        staff.parent.getWorldQuaternion(parent)
        staff.quaternion.premultiply(parent.clone().invert().multiply(turn).multiply(parent))
        staff.updateMatrixWorld(true)
        // Ruyi Jingu Bang changes size on command: it first draws in so the tip
        // hangs well short of the visitor, then extends until it fills the lens.
        // Apparent size grows as 1/gap, so a geometric approach reads as steady acceleration.
        const gap = .5 * Math.pow(.008/.5, extend)
        const unit = staff.matrixWorld.getMaxScaleOnAxis()
        const fit = 1 + (grip.distanceTo(camera.position)/unit - gap*SCALE/unit - TIP_END)/(TIP_START - SHAFT_START)
        extension = (T.MathUtils.clamp(fit, .12, 40) - 1) * step(.3, 1, aim)
      }
      for (const rod of rods) rod.morphTargetInfluences[0] = extension
      // Impact is measured against the real shaft: the blackout begins when the
      // extending tip reaches the camera, not at a fixed scroll position.
      tip.set(0, TIP_END + extension*(TIP_START-SHAFT_START), 0).applyMatrix4(staff.matrixWorld)
      butt.set(0, -.9, 0).applyMatrix4(staff.matrixWorld)
      // The camera reads this next frame to lock onto the fist driving the staff.
      this.focus.setFromMatrixPosition(staff.matrixWorld)
      segment.set(butt, tip).closestPointToPoint(eye.copy(camera.position), true, closest)
      return extend > .6 ? 1 - step(.22, .7, closest.distanceTo(eye)) : 0
    },
    dispose() {
      disposed = true; mixer?.stopAllAction(); scene.remove(pivot, key, key.target, rim, rim.target)
      releaseAsset(pivot); mist.dispose(); key.dispose(); rim.dispose()
    },
  }
}
