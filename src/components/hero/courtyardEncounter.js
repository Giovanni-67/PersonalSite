import { staffCap } from './staffCap'
import { performanceFrame, smoothPerformance } from './encounterMotion'
import { environmentUrl } from './environmentUrl'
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
// Staff profile in metres along its axis from the staff origin: plain shaft from the
// leading grip band to the ferrule, ornamented ferrule beyond.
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
  let mixer, staff, rightHand, leftHand, disposed = false
  const rods = [], actions = []

  // Store the shaft extension as a relative morph once, in each primitive's
  // decoded local coordinates. Three applies the same displacement in both
  // the lit and shadow passes. The grip stays fixed and the ferrule translates.
  function prepareStaffMorph(mesh, relative) {
    const positions = mesh.geometry.getAttribute('position')
    const patina = new Float32Array(positions.count * 3)
    const deltas = new Float32Array(positions.count * 3)
    const backToMesh = relative.clone().invert()
    const axis = new T.Vector3(0, 1, 0).applyMatrix3(new T.Matrix3().setFromMatrix4(backToMesh))
    const vertex = new T.Vector3()
    for (let i = 0; i < positions.count; i++) {
      const y = vertex.fromBufferAttribute(positions, i).applyMatrix4(relative).y
      patina[3*i] = vertex.x
      patina[3*i+1] = vertex.z
      patina[3*i+2] = step(TIP_END - .03, TIP_END - .01, y)
      const shift = T.MathUtils.clamp(y - SHAFT_START, 0, TIP_START - SHAFT_START)
      vertex.copy(axis).multiplyScalar(shift).toArray(deltas, i * 3)
    }
    mesh.geometry.setAttribute('patina', new T.BufferAttribute(patina, 3))
    mesh.geometry.morphTargetsRelative = true
    mesh.geometry.morphAttributes.position = [new T.BufferAttribute(deltas, 3)]
    mesh.updateMorphTargets()
  }

  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
  loader.loadAsync(environmentUrl('wukong.glb')).then(({ scene: model, animations }) => {
    if (disposed) { releaseAsset(model); return }
    model.traverse(o => {
      if (!o.isMesh) return
      o.castShadow = o.receiveShadow = true
      o.frustumCulled = false
      if (!o.isSkinnedMesh) rods.push(o)
      for (const material of [].concat(o.material)) {
        material.envMapIntensity = 1.25
        // Preserve the warm fur, red silk and gilt in the original Tripo albedo.
        // Fade out the distant blue haze as he enters the courtyard light.
        material.onBeforeCompile = shader => {
          if (!o.isSkinnedMesh) {
            shader.vertexShader = 'attribute vec3 patina; varying vec3 vPatina;\n' +
              shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvPatina = patina;')
            shader.fragmentShader = 'varying vec3 vPatina;\n' + staffCap +
              shader.fragmentShader.replace('#include <opaque_fragment>', `
                vec3 cap = engravedCap(vPatina.xy / .036, outgoingLight);
                outgoingLight = mix(outgoingLight, cap, vPatina.z);
                #include <opaque_fragment>
              `)
          }
          shader.fragmentShader = shader.fragmentShader.replace('#include <fog_fragment>',
            T.ShaderChunk.fog_fragment.replace('fogColor, fogFactor', 'fogColor, fogFactor * smoothstep(47., 98., vFogDepth)'))
        }
        if (o.isSkinnedMesh) material.color.set(0xd4c5bd)
        else {
          // Retain the baked engraving and patina as a modulation of the finish.
          const gold = material.name.startsWith('Coin')
          const wrap = material.name.startsWith('Waxed')
          material.color.set(gold ? 0xffb337 : wrap ? 0x512216 : 0xad2011)
          material.metalness = gold ? .68 : wrap ? .06 : .27
          material.roughness = gold ? .37 : wrap ? .78 : .33
          const colors = o.geometry.getAttribute('color')
          for (let i = 0; i < colors.count; i++) {
            const shade = Math.min(1, colors.getX(i) * (gold ? 1.55 : wrap ? 13 : 5.4))
            colors.setXYZ(i, shade, shade, shade)
          }
        }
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
    rightHand = model.getObjectByName('mixamorigRightHand')
    leftHand = model.getObjectByName('mixamorigLeftHand')
    actor.add(model)
    mixer = new T.AnimationMixer(model)
    for (const clip of animations) {
      smoothPerformance(clip)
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

  // Palm orientation relative to the handle on either side of the wrist roll.
  const overhand = new T.Quaternion(.44,.667,.505,.328).normalize()
  const followThrough = new T.Quaternion(.316,.667,.453,.500).normalize()
  const wrist = new T.Quaternion(), parent = new T.Quaternion()
  const support = new T.Vector3(), direction = new T.Vector3()
  const grip = new T.Vector3(), tilt = new T.Quaternion()
  const authoredPosition = new T.Vector3(), authoredRotation = new T.Quaternion(), authoredHand = new T.Quaternion()
  let posed = false
  const tip = new T.Vector3(), butt = new T.Vector3(), eye = new T.Vector3(), closest = new T.Vector3()
  const origin = new T.Vector3(), axis = new T.Vector3(), onLine = new T.Vector3(), segment = new T.Line3()
  return {
    focus: new T.Vector3(),
    // Final contact preserves the authored alignment with the camera.
    cameraTarget: new T.Vector3(),
    cameraAlign: 0,
    update(p, camera, light) {
      mist.update(p, light)
      pivot.visible = key.visible = rim.visible = Boolean(mixer && p > .025 && p < .92)
      this.cameraAlign = 0
      if (!pivot.visible) return 0
      // LoopOnce pauses at the final pose. Scrubbing backward must sample again.
      for (const action of actions) action.paused = false
      const frame = performanceFrame(clipFrame(p))
      // Three skips writes for unchanged keys. Restore the sampled local pose
      // before seeking so procedural adjustments never accumulate on a hold.
      const handle = staff.parent
      if (posed) {
        handle.position.copy(authoredPosition)
        handle.quaternion.copy(authoredRotation)
        rightHand.quaternion.copy(authoredHand)
      }
      mixer.setTime(frame/FPS)
      authoredPosition.copy(handle.position)
      authoredRotation.copy(handle.quaternion)
      authoredHand.copy(rightHand.quaternion)
      posed = true
      // The prop is animated separately from the skeleton. Follow the palm
      // through the walk and lift, then blend to the authored final alignment.
      const hold = 1 - step(225, 232, frame)
      if (hold) {
        // Carry outside the shoulder until the braking step. The hand still
        // travels with his gait, with just a slight delayed pitch at each step.
        const walking = 1 - step(126, 152, frame)
        if (walking) {
          const phase = frame * Math.PI / 30
          direction.set(0, 1, 0).applyQuaternion(handle.quaternion)
          support.set(-.25 + .018 * Math.cos(phase), .96, -.13 + .025 * Math.sin(phase - .66)).normalize()
          tilt.setFromUnitVectors(direction, support)
          handle.quaternion.premultiply(wrist.identity().slerp(tilt, walking))
        }

        // The independent wrist track rolls the long way around during the
        // release. Transport the fist along the prop's shorter arc instead.
        const turn = step(201, 209, frame) * (1 - step(222, 230, frame))
        if (turn) {
          rightHand.parent.getWorldQuaternion(parent).invert()
          handle.getWorldQuaternion(tilt)
          wrist.copy(overhand).slerp(followThrough, step(206, 224, frame))
          rightHand.quaternion.slerp(wrist.premultiply(tilt).premultiply(parent), turn)
          rightHand.updateMatrix()
        }

        grip.set(-.012, .082, .035)
        handle.parent.worldToLocal(rightHand.localToWorld(grip))
        const both = step(146, 159, frame) * (1 - step(204, 211, frame))
        direction.set(0,1,0).applyQuaternion(handle.quaternion)
        if (both) {
          support.set(.005, .10, -.029)
          handle.parent.worldToLocal(leftHand.localToWorld(support))
          support.subVectors(grip, support).normalize()
          tilt.setFromUnitVectors(direction, support)
          wrist.identity().slerp(tilt, both)
          handle.quaternion.premultiply(wrist)
          direction.applyQuaternion(wrist)
        }
        // Slide only along the shaft. Cross-axis drift put it behind the
        // fingers at the apex. Return to the authored pose by contact.
        grip.addScaledVector(direction, .45 * step(222, 230, frame))
        handle.position.lerp(grip, hold)
      }
      // He turns on the braking step and then squarely faces the visitor. The thrust was
      // authored toward the strike camera for exactly this facing.
      pivot.rotation.y = lerp(WALK_YAW, 0, step(.47, .63, p))
      key.position.copy(pivot.position).add(new T.Vector3(-34, 30, 46))
      key.target.position.copy(pivot.position).add(new T.Vector3(0, 22, 0))
      key.intensity = step(.03, .30, p) * (2.1 + .5*light)
      rim.position.copy(pivot.position).add(new T.Vector3(30, 46, -60))
      rim.target.position.copy(key.target.position)
      rim.intensity = step(.03, .30, p) * (3.2 - 1.2*light)
      pivot.updateMatrixWorld(true)
      origin.setFromMatrixPosition(staff.matrixWorld)
      axis.set(0, 1, 0).transformDirection(staff.matrixWorld)
      // Closest point of the strike line to the camera. Authoring aims the line through
      // the strike camera, so this correction is a few centimetres, not a re-aim.
      onLine.copy(camera.position).sub(origin)
      const along = Math.max(0, onLine.dot(axis))
      onLine.copy(origin).addScaledVector(axis, along)
      this.cameraTarget.copy(onLine)
      this.cameraAlign = 0
      eye.copy(camera.position).lerp(onLine, this.cameraAlign)
      // Ruyi Jingu Bang changes size on command: the plain shaft lengthens along its own
      // axis until the ferrule fills the lens. Apparent size grows as 1/gap, so a
      // geometric approach reads as steady acceleration.
      const extend = T.MathUtils.clamp((p - .834)/.020, 0, 1)
      const unit = staff.matrixWorld.getMaxScaleOnAxis()
      const reach = eye.clone().sub(origin).dot(axis)
      // The lens is closer than the staff's natural length during the thrust, so the
      // shaft first draws in to keep the tip GAP (10 world units) clear of the lens, then
      // grows onto it. Before the extension only shrinking is allowed; at extend = 0 both
      // branches give the same length, so the hand-over is continuous.
      const GAP = .5
      const fitFor = gap => 1 + (reach/unit - gap*SCALE/unit - TIP_END)/(TIP_START - SHAFT_START)
      const extension = extend > 0
        ? T.MathUtils.clamp(fitFor(GAP * Math.pow(.008/GAP, extend)), .12, 40) - 1
        : Math.min(0, T.MathUtils.clamp(fitFor(GAP), .12, 1) - 1) * step(.79, .80, p)
      for (const rod of rods) rod.morphTargetInfluences[0] = extension
      // Impact is measured against the real shaft: the blackout begins when the
      // extending tip reaches the lens, not at a fixed scroll position.
      tip.copy(origin).addScaledVector(axis, (TIP_END + extension*(TIP_START-SHAFT_START))*unit)
      butt.copy(origin).addScaledVector(axis, -.9*unit)
      // The camera locks onto the fist driving the staff.
      this.focus.setFromMatrixPosition(rightHand.matrixWorld)
      segment.set(butt, tip).closestPointToPoint(eye, true, closest)
      return extend > .6 ? 1 - step(.22, .7, closest.distanceTo(eye)) : 0
    },
    dispose() {
      disposed = true; mixer?.stopAllAction(); scene.remove(pivot, key, key.target, rim, rim.target)
      releaseAsset(pivot); mist.dispose(); key.dispose(); rim.dispose()
    },
  }
}
