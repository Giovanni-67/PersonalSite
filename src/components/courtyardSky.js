import * as T from 'three'

// Sample a panoramic photograph by viewing direction. The same environment
// lights reflective materials, independent of the visitor's camera position.
export function courtyardSky() {
  const material=new T.ShaderMaterial({
    side:T.BackSide,depthWrite:false,
    uniforms:{panorama:{value:null},loaded:{value:0},day:{value:0},blend:{value:0},paper:{value:0}},
    vertexShader:`varying vec3 direction;
    void main(){direction=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec3 direction;
    uniform sampler2D panorama;
    uniform float loaded,day,blend,paper;
    void main(){
      vec3 ray=normalize(direction);
      vec2 uv=vec2(atan(ray.z,ray.x)*0.15915494+.5,asin(ray.y)*0.31830989+.5);
      float radiance=texture2D(panorama,uv).r;
      // Compress the recorded radiance only for display. Specular lighting
      // uses the full-range panorama through scene.environment.
      float density=mix(.42,radiance/(radiance+.68),loaded);
      float night=.035+.52*pow(density,1.62);
      float daylight=.29+.66*pow(density,.75);
      float sky=mix(night,daylight,day);
      gl_FragColor=vec4(vec3(mix(sky,paper,blend)),1.);
    }`
  })
  const mesh=new T.Mesh(new T.SphereGeometry(80,40,24),material)
  mesh.rotation.y=2.8
  mesh.renderOrder=-2
  return mesh
}
