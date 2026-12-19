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
      vec3 dusk=mix(vec3(.035,.098,.193),vec3(.52,.65,.84),night*1.6);
      vec3 dawn=mix(vec3(.22,.52,.82),vec3(1.,.953,.86),smoothstep(.55,.91,daylight));
      vec3 sky=mix(dusk,dawn,day);
      sky=mix(sky,mix(vec3(.55,.48,.48),vec3(.99,.89,.78),day),.52*exp(-max(0.,ray.y)*5.));
      gl_FragColor=vec4(mix(sky,vec3(paper),blend),1.);
    }`
  })
  const mesh=new T.Mesh(new T.SphereGeometry(80,40,24),material)
  mesh.rotation.y=2.8
  mesh.renderOrder=-2
  return mesh
}
