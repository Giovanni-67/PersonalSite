import { Mesh, PlaneGeometry, ShaderMaterial } from 'three'

// Two shallow banks beyond the roofs provide parallax and partially veil the
// advancing figure. Opaque architecture in front still writes ordinary depth.
export function createCourtMist(scene) {
  const geometry = new PlaneGeometry(140, 25)
  const banks = [-38, -19.2].map((z,index) => {
    const material = new ShaderMaterial({
      transparent: true, depthWrite: false,
      uniforms: { phase: {value: index*5.7}, density: {value: 0}, daylight: {value: 0} },
      vertexShader: `
        varying vec2 field;
        void main() {
          field = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
        }`,
      fragmentShader: `
        varying vec2 field;
        uniform float phase, density, daylight;
        float hash(vec2 p) {return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
        float noise(vec2 p) {
          vec2 i=floor(p), f=fract(p);
          f=f*f*(3.-2.*f);
          return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),
                     mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
        }
        float cloud(vec2 p) {
          float value=0., amplitude=.55;
          for(int i=0;i<4;i++){
            value+=amplitude*noise(p);
            p=mat2(1.65,-1.23,1.23,1.65)*p+2.6;
            amplitude*=.49;
          }
          return value;
        }
        void main() {
          vec2 p=vec2(field.x*9.+phase,field.y*3.2);
          float turbulence=cloud(p+vec2(0.,.9*noise(p*.6)));
          float altitude=field.y-.37-.12*sin(field.x*12.+phase*.36)-.16*(turbulence-.5);
          float opticalDepth=exp(-altitude*altitude*33.)*smoothstep(.28,.81,turbulence);
          float light=mix(.16,.48,daylight)*(.78+.64*turbulence);
          gl_FragColor=vec4(vec3(light),density*opticalDepth);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`
    })
    const bank = new Mesh(geometry,material)
    bank.position.set(0,index?13.4:14.7,z)
    bank.renderOrder=2+index
    scene.add(bank)
    return bank
  })
  return {
    update(progress,light) {
      banks.forEach((bank,i) => {
        const fade = Math.min(1,progress*5) * (1-Math.min(1,Math.max(0,(progress-.72)*7)))
        bank.visible = fade>.002
        const {phase,daylight,density}=bank.material.uniforms
        phase.value=i*5.7+progress*(i?.48:.94)
        daylight.value=light
        density.value=fade*(i?.46:.72)
      })
    },
    dispose() {
      banks.forEach(bank => {scene.remove(bank);bank.material.dispose()})
      geometry.dispose()
    }
  }
}
