import { paper } from './chromePaper'
export const wakeCount = 24

const vertex = `#version 300 es
void main() {
  vec2 position = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2));
  gl_Position = vec4(position * 2.0 - 1.0, 0.0, 1.0);
}`

const fragment = `#version 300 es
precision highp float;
uniform vec2 uSize;
uniform vec2 uOrigin;
uniform float uScale;
uniform float uTime;
uniform float uLight;
uniform vec4 uWake[${wakeCount}];
out vec4 color;

float hash(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * 0.1031);
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}

float noise(vec2 p) {
  vec2 cell = floor(p);
  vec2 f = fract(p);
  f = f*f*(3.0 - 2.0*f);
  return mix(mix(hash(cell), hash(cell + vec2(1,0)), f.x),
             mix(hash(cell + vec2(0,1)), hash(cell + vec2(1)), f.x), f.y);
}

void main() {
  vec2 local = vec2(gl_FragCoord.x, uSize.y - gl_FragCoord.y) / uScale;
  vec2 page = local + uOrigin;
  vec2 displacement = vec2(0.0);
  // Each input sample launches a damped traveling wave packet, rather than
  // tethering the surface to the pointer. Its finite-width front moves outward.
  for (int i = 0; i < ${wakeCount}; ++i) {
    vec4 wake = uWake[i];
    float age = uTime - wake.z;
    if (wake.w <= 0.0 || age < 0.0 || age > 2.8) continue;
    vec2 delta = page - wake.xy;
    float distanceToWake = length(delta);
    float radius = age * 220.0;
    float front = distanceToWake - radius;
    float spread = 45.0 + age * 18.0;
    float envelope = exp(-pow(front / spread, 2.0) - age * 1.65)
                   / sqrt(1.0 + radius / 120.0);
    vec2 radial = delta / max(distanceToWake, 20.0);
    displacement += radial * sin(front * .045) * envelope * wake.w * 48.0;
  }

  // Bound overlapping wakes so rapid movement cannot fold the coordinate
  // field into high-frequency stripes or amplify small raster errors.
  displacement /= sqrt(1.0 + dot(displacement, displacement) / (32.0 * 32.0));
  vec2 p = (page - displacement) / 510.0;
  float t = 0.0;
  vec2 warp = vec2(noise(p * .9 + vec2(t, 7.1)),
                   noise(p * .86 + vec2(14.7, -t))) - .5;
  vec2 q = p + warp * 1.85;
  float field = noise(q + vec2(-t * .32, t * .53))
    + .32 * noise(mat2(.80,.60,-.60,.80) * q * 2.08 + vec2(t * .7, 3.2))
    + .095 * noise(q * 4.3 + vec2(3.1, -t));
  float bands = field * 22.0;
  float level = abs(fract(bands + .5) - .5);
  float pixel = clamp(fwidth(bands), .002, .24);
  float line = 1.0 - smoothstep(pixel * .27, pixel * 1.22, level);
  float major = 1.0 - smoothstep(pixel * .30, pixel * 1.45,
                                 abs(fract(bands / 4.0 + .5) - .5) * 4.0);
  float lowland = smoothstep(.29, .96, field);
  float contrast = .48 + .52 * noise(p * .67 + vec2(41.0, 9.0));
  float ridge = max(line * .63, major) * contrast;
  float dark = min(.21, mix(${paper.dark[0]}, ${paper.dark[1]}, lowland) + ridge * .124);
  float light = max(.825, mix(${paper.light[0]}, ${paper.light[1]}, lowland) - ridge * .157);
  color = vec4(vec3(mix(dark, light, uLight)), 1.0);
}`

export function createContourRenderer(canvas) {
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false,
    preserveDrawingBuffer: true }) // Glass snapshots read the frame between WebGL draws.
  if (!gl) throw new Error('WebGL 2 unavailable')

  const program = gl.createProgram()
  const shaders = []
  try {
    for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]]) {
      const shader = gl.createShader(type)
      shaders.push(shader)
      gl.shaderSource(shader, source)
      gl.compileShader(shader)
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader))
      gl.attachShader(program, shader)
    }
    gl.linkProgram(program)
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program))
  } catch (error) {
    gl.deleteProgram(program)
    throw error
  } finally {
    shaders.forEach(shader => gl.deleteShader(shader))
  }

  const uniforms = Object.fromEntries(
    ['uSize', 'uOrigin', 'uScale', 'uTime', 'uLight', 'uWake[0]']
      .map(name => [name, gl.getUniformLocation(program, name)]),
  )

  return {
    draw(width, height, scale, time, light, origin, wake) {
      const w = Math.max(1, Math.round(width * scale))
      const h = Math.max(1, Math.round(height * scale))
      if (canvas.width !== w) canvas.width = w
      if (canvas.height !== h) canvas.height = h
      gl.viewport(0, 0, w, h)
      gl.useProgram(program)
      gl.uniform2f(uniforms.uSize, w, h)
      gl.uniform2fv(uniforms.uOrigin, origin)
      gl.uniform1f(uniforms.uScale, scale)
      gl.uniform1f(uniforms.uTime, time)
      gl.uniform1f(uniforms.uLight, Number(light))
      gl.uniform4fv(uniforms['uWake[0]'], wake)
      gl.drawArrays(gl.TRIANGLES, 0, 3)
    },
    dispose() {
      gl.deleteProgram(program)
    },
  }
}

