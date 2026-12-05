export const positionStep = `
uniform float dt;
void main() {
  vec2 uv=gl_FragCoord.xy/resolution.xy;
  vec4 p=texture2D(positions,uv);
  gl_FragColor=vec4(p.xyz+texture2D(velocities,uv).xyz*dt,p.w);
}`

export const velocityStep = `
uniform float dt, time;
uniform sampler2D homes, grains, motion;
uniform vec3 pointer, sweep, weights;
uniform vec4 hits[8];
uniform vec3 axes[8];
void main() {
  vec2 uv=gl_FragCoord.xy/resolution.xy;
  vec4 p=texture2D(positions,uv), state=texture2D(velocities,uv);
  vec4 home=texture2D(homes,uv), grain=texture2D(grains,uv);
  vec3 n=grain.xyz;
  float phase=dot(home.xyz,vec3(3.3,2.7,1.8));
  vec3 tangent=normalize(cross(n,vec3(.24,.97,.08))+vec3(.0001));
  vec3 target=home.xyz + n*(.027*sin(phase+time*.74)+.017*cos(home.y*5.-time*.53))
    + tangent*.012*sin(time*.7+phase+grain.w*3.);
  vec4 pose=texture2D(motion,uv);
  if(weights.x>.001 && pose.z>.5){
    float kind=pose.z, id=pose.w, u=pose.x, v=pose.y;
    float tail=smoothstep(.28,1.,u), phase=time*.36+id*1.37;
    vec3 movement=vec3(.27*sin(phase)+.13*sin(phase*.47),.09*cos(phase*.81),.09*sin(phase));
    if(kind<2.5){
      float voyage=time*.077+(kind<1.5?.41:3.55);
      movement.x+=.96*sin(voyage)+.17*sin(time*.109+id);
      movement.z-=2.5*(1.-cos(voyage));
      float beat=tail*tail*sin(u*5.3-time*(kind<1.5?2.6:1.6)+id);
      movement.z+=beat*(kind<1.5?.24:.07);
      movement.y+=beat*(kind<1.5?.045:.12);
    }else if(kind<3.5){
      float pulse=sin(time*1.9+id);
      movement.xy+=vec2((u-.5)*pulse*.064,.15*sin(phase)+v*v*.042*sin(v*7.-time*1.8));
    }else if(kind<5.5){
      movement.z+=.12*abs(u-.5)*sin(time*2.+u*5.+id);
      movement.y+=.06*sin(time*1.8+u*7.+id);
    }else{
      movement.xy=.25*vec2(sin(time*.45+home.y*2.),.32*cos(time*.65+home.x));
      movement.z+=tail*tail*.09*sin(time*4.+u*5.);
    }
    target=mix(target,home.xyz+movement,weights.x);
  }
  target+=weights.z*vec3(.024*sin(home.y*4.+time*.4),.018*cos(home.x*4.+time*.3),0.);
  target+=weights.y*.056*vec3(sin(home.y*3.+time*.4),cos(home.x*2.+time*.31),sin(home.x*2.-time*.43));
  vec3 velocity=state.xyz;
  float energy=state.w*exp(-dt*1.85);
  vec3 delta=p.xyz-pointer;
  float d=length(delta);
  float influence=exp(-d*d/.063);
  vec3 axis=normalize(vec3(.32,.68,.65)+sweep*.16);
  vec3 radial=delta/max(.022,d);
  vec3 force=(radial*3.5+cross(axis,radial)*22.+sweep*4.2+axis*3.)*influence;
  energy=max(energy,influence*.85);
  for(int i=0;i<8;i++){
    float age=hits[i].w;
    if(age<0. || age>.62) continue;
    vec3 r=p.xyz-hits[i].xyz;
    float dist=length(r);
    vec3 dir=r/max(.018,dist);
    float local=exp(-dist*dist/.110);
    vec3 jet=axes[i];
    vec3 curl=cross(jet,dir);
    // Adjacent grains share streams, with a finer variation in launch speed.
    float lane=sin(dot(r,vec3(7.,-4.,6.))+phase*.4);
    if(age<dt*.5){
      velocity += dot(weights,vec3(.89,1.35,.48))*local*(jet*(4.8+lane*1.6)+dir*1.35+curl*(2.6+lane*1.2))*(.83+.35*grain.w);
      energy=max(energy,local*1.7);
    }
    float front=(dist-age*2.65)/.088;
    float wave=exp(-front*front-dist*2.7-age*3.);
    force+=(dir*11.+curl*8.)*wave;
    energy=max(energy,wave*.85);
    vec3 streamAxis=normalize(jet+vec3(.5,-.33,.2));
    force+=cross(streamAxis,velocity)*exp(-dist*dist/.95-age*2.5)*6.;
  }
  force+=(target-p.xyz)*mix(19.,11.,min(1.,energy));
  velocity=velocity*exp(-dt*dot(weights,vec3(3.5,2.9,4.6)))+force*dt;
  gl_FragColor=vec4(velocity,energy);
}`

export const grainVertex = `
uniform sampler2D positions, velocities, grains, colors;
varying vec3 sampledColor;
uniform float pixelScale, pass, time;
uniform sampler2D motion;
uniform vec3 weights;
varying float visibility, sea;
attribute vec2 lookup;
varying vec3 surfaceNormal, localPoint, eyePoint;
varying float energy, variety, trailLength;
varying vec2 trailDir;
void main(){
  vec4 p=texture2D(positions,lookup), v=texture2D(velocities,lookup);
  vec4 info=texture2D(grains,lookup);
  sampledColor=texture2D(colors,lookup).rgb;
  localPoint=p.xyz;
  surfaceNormal=normalize(normalMatrix*info.xyz);
  variety=info.w;
  energy=v.w;
  vec4 eye=modelViewMatrix*vec4(p.xyz,1.);
  eyePoint=eye.xyz;
  gl_Position=projectionMatrix*eye;
  vec4 pose=texture2D(motion,lookup);
  sea=weights.x;
  visibility=1.;
  if(pose.z>.5 && sea>.001){
    float voyage=time*.077+(pose.z<1.5?.41:3.55);
    if(pose.z<2.5) visibility=smoothstep(-.15,.89,cos(voyage));
    else {
      float window=pose.z>5.5?1.8:pose.z*1.64;
      visibility=.56*smoothstep(.76,.98,cos(time*.112+window));
    }
    visibility=mix(1.,visibility,sea);
    if(visibility<.012)gl_Position=vec4(3.,3.,3.,1.);
  }
  gl_PointSize=clamp(pixelScale*p.w/-eye.z,1.4,16.);
  vec2 travel=(mat3(modelViewMatrix)*v.xyz).xy;
  trailDir=normalize(vec2(travel.x,-travel.y)+vec2(.00001));
  trailLength=1.+min(2.6,length(travel)*.65)*smoothstep(.1,.8,energy);
  if(pass<.5) gl_PointSize*=trailLength;
  if(pass>1.5){
    gl_PointSize*=3.6;
    if(energy<.16) gl_Position=vec4(2.,2.,2.,1.);
  }
}`

export const grainFragment = `
uniform float pass,bloom,textured;
varying float visibility,sea;
varying vec3 sampledColor;
uniform vec3 primary,secondary,impact,ambient,highlight,atmosphere;
varying vec3 surfaceNormal,localPoint,eyePoint;
varying float energy,variety,trailLength;
varying vec2 trailDir;
void main(){
  vec2 uv=gl_PointCoord*2.-1.;
  if(pass<.5 && trailLength>1.01){
    float along=dot(uv,trailDir);
    vec2 across=uv-trailDir*along;
    uv=across*trailLength+along*trailDir;
  }
  float r2=dot(uv,uv);
  if(r2>1.) discard;
  if(pass>.5 && pass<1.5){ if(visibility<.12)discard; gl_FragColor=vec4(clamp(localPoint/10.+.5,0.,1.),1.); return; }
  if(pass>1.5){
    gl_FragColor=vec4(impact,exp(-r2*4.)*smoothstep(.16,1.3,energy)*bloom);
  } else {
    vec3 bead=vec3(uv.x,-uv.y,sqrt(1.-r2));
    vec3 n=normalize(surfaceNormal*.35+bead*.85);
    vec3 light=normalize(vec3(-.55,.78,1.));
    float broad=clamp(dot(surfaceNormal,light)*.55+.46,.0,1.);
    float diffuse=max(dot(n,light),0.);
    float spec=pow(max(dot(n,normalize(light+normalize(-eyePoint))),0.),46.);
    float rim=pow(1.-abs(dot(normalize(-eyePoint),surfaceNormal)),3.);
    vec3 base=mix(primary,secondary,broad*broad*.78+variety*.035);
    vec3 color=base*(.12+.83*diffuse)+ambient*(.014+.035*broad)+highlight*(spec*.52+rim*.022);
    color=mix(color,atmosphere,clamp((-eyePoint.z-3.4)*.1,0.,.24));
    vec3 ink=pow(sampledColor,vec3(2.2))*(.58+diffuse*.85)+highlight*spec*.13;
    color=mix(color,ink,textured);
    if(sea>.001){
      float lightSide=max(0.,dot(surfaceNormal,normalize(vec3(-.49,.66,.57))));
      float depth=exp(-.59*max(0.,-eyePoint.z-4.56));
      float beam=.34+.66*exp(-.28*pow(localPoint.x-localPoint.y*.8-.45,2.));
      float silver=dot(sampledColor,vec3(.25,.60,.15));
      vec3 mineral=mix(vec3(silver*.83,silver*.98,silver*1.06),sampledColor,.27);
      vec3 metal=pow(mineral,vec3(2.05))*(.21+1.75*lightSide)*beam;
      metal+=vec3(.53,.67,.72)*spec*.19;
      color=mix(color,metal*depth*visibility,sea);
      if(visibility<.99 && fract(sin(dot(floor(gl_FragCoord.xy),vec2(12.9898,78.233)))*43758.54)>visibility) discard;
    }
    color+=impact*smoothstep(.04,1.25,energy)*(.65+.55*diffuse);
    gl_FragColor=vec4(color,1.);
  }
  #include <colorspace_fragment>
}`
