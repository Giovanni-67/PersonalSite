import * as T from 'three'
import {ribbonPoint} from './environmentTargets'

const noise = `
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
float cloud(vec2 p){return noise(p)*.55+noise(p*2.1)*.28+noise(p*4.3)*.12+noise(p*9.)*.05;}
`

export function makeEnvironmentSurfaces(scene, weights, time, pointer, hits) {
  const viewport={value:new T.Vector2(6.4,3.6)}
  const center={value:new T.Vector2()}
  const maps=[0,1,2].map(()=>({value:null}))
  const loaded={value:new T.Vector3()}
  const common={weights,time,pointer,viewport,center,hits,loaded,waterMap:maps[0],foilMap:maps[1],inkMap:maps[2]}
  const sky=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
    depthTest:false,depthWrite:false, uniforms:common,
    vertexShader:`varying vec2 tex; void main(){tex=uv;gl_Position=vec4(position.xy,.9999,1.);}`,
    fragmentShader:`varying vec2 tex;
    uniform vec3 weights,pointer,loaded;uniform float time;uniform vec2 viewport,center;
    uniform vec4 hits[8];uniform sampler2D waterMap,foilMap,inkMap;
    `+noise+`
    void main(){
      vec2 w=(tex-.5)*viewport+center;
      float mist=cloud(w*vec2(1.5,3.1)+vec2(-time*.048,time*.008));
      float ray=(w.x-.88*w.y)*3.3;
      float shafts=pow(noise(vec2(ray+time*.036,2.)),3.)+.15*noise(vec2(ray*9.,2.));
      float lamp=exp(-.22*pow(w.x-.8*w.y-.25,2.))*pow(tex.y,1.65);
      vec3 ocean=vec3(.011,.038,.074)+vec3(.075,.26,.38)*lamp*(.22+shafts)+vec3(.017,.045,.065)*mist;
      vec3 chrome=vec3(.025,.027,.033)+vec3(.085,.090,.099)*pow(mist,2.)+lamp*.031;
      vec3 jade=vec3(.012,.065,.054)+vec3(.16,.27,.21)*mist*mist;
      for(int i=0;i<3;i++){
        float k=float(i),peak=i==0?1.17:i==1?2.52:-1.55;
        float crest=(i==0?-.19:i==1?-.68:-1.34)+(i==0?1.43:i==1?.94:.55)*exp(-abs(w.x-peak)*1.36)
        +.08*sin(w.x*8.+k)+.045*sin(w.x*18.+k*2.)+.024*sin(w.x*41.);
        float below=crest-w.y;
        float slope=cloud(vec2(w.x*7.+below*1.9,below*3.6));
        vec3 rock=mix(vec3(.019,.078,.065),vec3(.29,.43,.35),slope*slope*exp(-max(below,0.)*2.3));
        jade=mix(jade,rock,smoothstep(-.005,.004,below));
        jade+=vec3(.09,.17,.143)*exp(-pow((below-.42)/.18,2.))*mist;
      }
      float wake=exp(-4.*length(w-pointer.xy));
      // Optical displacement follows local impacts and the flow at each depth.
      vec2 uv=w/vec2(6.4,3.6)+.5;
      vec2 offset=vec2(0.);
      float activity=0.;
      for(int i=0;i<8;i++){
        float age=hits[i].w;
        if(age<0. || age>3.)continue;
        vec2 d=w-hits[i].xy;float dist=length(d);
        float front=exp(-pow((dist-age*1.6)*8.,2.)-age*2.4);
        offset+=d/(dist+.02)*front*.024;activity+=exp(-dist*dist/.14-age*2.5);
      }
      offset+=(w-pointer.xy)*exp(-length(w-pointer.xy)*6.)*.036;
      vec2 flow=vec2(sin(w.y*4.+time*.38),cos(w.x*2.7+time*.28));
      vec3 water=texture2D(waterMap,uv+offset+flow*.0027).rgb;
      float waterLight=dot(water,vec3(.24,.61,.15));
      water=mix(vec3(.015,.033,.052),waterLight*vec3(.66,.89,1.07),.73)
        +.018*vec3(.57,.78,.88)*lamp*shafts;
      water*=.87+.15*shafts+.11*mist;
      water+=vec3(.014,.026,.034)*mist*lamp;
      vec2 foilUV=uv+offset*1.7+flow*.003;
      vec3 foil=texture2D(foilMap,foilUV).rgb;
      float bevel=length(vec2(dFdx(foil.g),dFdy(foil.g)));
      foil.r=texture2D(foilMap,foilUV+vec2(.00055*bevel,0.)).r;
      foil+=vec3(.15,.17,.19)*bevel*(.5+.5*sin(w.x*2.3-time*.72));
      vec3 ink=texture2D(inkMap,uv+offset*.68+flow*.0023).rgb;
      ink=mix(ink,vec3(.27,.42,.36),mist*.048);
      float inside=smoothstep(0.,.035,min(uv.y,1.-uv.y));
      vec3 color=mix(ocean,water,loaded.x*inside)*weights.x
                +mix(chrome,foil,loaded.y*inside)*weights.y
                +mix(jade,ink,loaded.z*inside)*weights.z;
      color*=1.-.72*min(activity,1.);
      
      color+=wake*.016+(.5-hash(gl_FragCoord.xy))*.005;
      gl_FragColor=vec4(color,1.);
    }`
  }))
  sky.frustumCulled=false;sky.renderOrder=-100;scene.add(sky)
  const ribbons=[]
  for(let bank=0;bank<3;bank++){
    const coordinates=[],indices=[],uv=[]
    for(let i=0;i<=160;i++)for(let j=0;j<=8;j++){
      const t=i/160,a=j/4-1, p=ribbonPoint(t,bank,a)
      p[2]+=.09*(1-a*a)
      coordinates.push(...p);uv.push(t,j/8)
      if(i<160&&j<8){const b=i*9+j;indices.push(b,b+1,b+9,b+1,b+10,b+9)}
    }
    const geometry=new T.BufferGeometry()
    geometry.setAttribute('position',new T.Float32BufferAttribute(coordinates,3))
    geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
    geometry.setIndex(indices);geometry.computeVertexNormals()
    const material=new T.ShaderMaterial({side:T.DoubleSide,transparent:true,depthWrite:false,
      uniforms:{...common,bank:{value:bank}},
      vertexShader:`varying vec3 n,world;varying vec2 tex;uniform float time,bank;uniform vec3 pointer;
      void main(){tex=uv;world=position;
      world.y+=.035*sin(time*.31+position.x*2.+bank)+.068*exp(-length(position.xy-pointer.xy)*4.);
      n=normalize(normal+vec3(.06*sin(position.x*3.+time*.37),.04*cos(time*.24+position.x),0.));
      gl_Position=projectionMatrix*modelViewMatrix*vec4(world,1.);}`,
      fragmentShader:`varying vec3 n,world;varying vec2 tex;uniform vec3 weights;
      void main(){vec3 r=reflect(vec3(0,0,-1),normalize(n));
      float strip=exp(-18.*abs(r.x*.53+r.y*.82-.22))+.74*exp(-32.*abs(r.y+.43));
      float edge=pow(abs(tex.y*2.-1.),11.);
      float glint=clamp(strip*1.9+.65*edge+.19*pow(1.-abs(n.z),2.),0.,1.);
      vec3 silver=mix(vec3(.09,.105,.123),vec3(.95,.97,1.),glint);
      vec3 silk=mix(vec3(.018,.15,.115),vec3(.65,.83,.64),glint);
      gl_FragColor=vec4(mix(silver,silk,weights.z),(.12+.52*glint)*(weights.y+.12*weights.z));}`
    })
    const mesh=new T.Mesh(geometry,material);mesh.renderOrder=1;scene.add(mesh);ribbons.push(mesh)
  }
  return {art(index,texture){maps[index].value=texture;loaded.value.setComponent(index,1)},
    resize(w,h,x,y){viewport.value.set(w,h);center.value.set(x,y)},
    show(visible){sky.visible=visible;for(const mesh of ribbons)mesh.visible=visible},
    dispose(){for(const mesh of [sky,...ribbons]){scene.remove(mesh);mesh.geometry.dispose();mesh.material.dispose()}}}
}
