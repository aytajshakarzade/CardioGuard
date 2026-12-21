import * as T from 'three';

// One particle cloud travels along twisted flow lines, traces the contact
// region and eventually converges on a pulsating 3D heart.
export function current(count=15500){
  const geometry=new T.BufferGeometry();
  const seeds=[], destination=[];
  let seed=613;
  function random(){seed=(Math.imul(1664525,seed)+1013904223)>>>0; return seed/4294967296;}
  for(let i=0;i<count;i++){
    const theta=random()*Math.PI*2;
    const lat=(random()-.5)*Math.PI;
    const depth=Math.cos(lat);
    const layer=random()<.32?Math.sqrt(random()):.99;
    const x=Math.sin(theta)**3;
    const y=(13*Math.cos(theta)-5*Math.cos(2*theta)-2*Math.cos(3*theta)-Math.cos(4*theta)+2)/16;
    destination.push(x*depth*layer,y*depth*layer,Math.sin(lat)*.51*layer);
    seeds.push(random(),random(),random(),random());
  }
  geometry.setAttribute('position',new T.Float32BufferAttribute(destination,3));
  geometry.setAttribute('seed',new T.Float32BufferAttribute(seeds,4));
  const u={
    time:{value:0}, stage:{value:0}, screen:{value:new T.Vector2(1,1)},
    mouse:{value:new T.Vector2(9,9)}, tap:{value:new T.Vector3(0,0,-20)},
    rotation:{value:new T.Vector2()}, cursor:{value:0}, pixel:{value:1}, narrow:{value:0}, beat:{value:0}
  };
  const mat=new T.ShaderMaterial({
    uniforms:u,transparent:true,depthTest:true,depthWrite:false,
    vertexShader:`
    attribute vec4 seed;
    uniform float time,stage,pixel,narrow,beat;
    uniform vec2 screen,mouse,rotation;
    uniform float cursor;
    uniform vec3 tap;
    varying float shade, lightness, opacity, night, heat;
    const float tau=6.2831853;
    void main(){
      float clock=time*.043;
      float a=seed.x, group=floor(seed.w*7.);
      float t=fract(a+clock*(.49+group*.041));
      float wave=stage*.61+clock*2.8;
      float shift=(seed.y-.5)*2.;
      float stray=pow(seed.z,5.);
      float width=.011+.051*stray;
      float turn=group*.886+t*13.+wave+.61*shift;
      float spiral=sin(turn)*(.052+.046*sin(t*17.+wave));
      float center=.525+.087*sin(t*7.8+1.5+wave*.5)+.052*sin(t*14.7+.35+wave);
      float dispersion=mix(1.,.65,narrow);
      float x=t*1.32-.16;
      float y=mix(.51,.445,narrow)+(center-.5+spiral+width*shift+shift*stray*.075)*dispersion;
      float z=-2.5+cos(turn)*1.28+stray*shift*.75;
      float phase=smoothstep(.08,.83,stage);
      float side=smoothstep(1.05,1.9,stage);
      float heart=smoothstep(2.12,2.93,stage);
      night=smoothstep(.16,.87,stage);
      vec2 point=vec2(x,y);
      vec2 origin=mix(vec2(.238,.49),vec2(.76,.52),side);
      origin=mix(origin,vec2(.5,.315),narrow);
      float angle=t*tau+clock*2.+group*.28;
      vec2 field=origin+vec2(cos(angle)*mix(.31,.52,narrow),sin(angle)*mix(.289,.137,narrow))*
         (1.+.13*shift+.095*sin(5.*angle+wave)+.18*stray);
      point=mix(point,field,phase);
      float bass=1.+.05*beat;
      vec2 destination=mix(vec2(.278,.49),vec2(.5,.31),narrow);
      float radius=min(screen.x*mix(.203,.321,narrow),screen.y*mix(.309,.184,narrow));
      vec2 size=screen/min(screen.x,screen.y);
      float az=sin(time*.51)*.41+(mouse.x-.5)*.36+rotation.x;
      float tilt=rotation.y;
      float hx=position.x*cos(az)-position.z*sin(az);
      float hy=position.y*cos(tilt)-(position.z*cos(az)+position.x*sin(az))*sin(tilt);
      vec2 hv=vec2(hx,-hy)*radius/screen*bass;
      float chaos=heart*(1.-heart);
      point=mix(point,destination+hv,heart)+chaos*vec2(sin(shift*25.+time),cos(turn))*.64;
      z=mix(z,(position.z*cos(az)+position.x*sin(az))*3.,heart);
      vec2 d=(point-mouse)*size;
      float dist=length(d);
      point+=normalize(d+vec2(.00001))*.086*cursor*exp(-dist*dist*77.)/size;
      vec2 d2=(point-tap.xy)*size;
      float rip=time-tap.z;
      float ring=exp(-pow(abs(length(d2)-rip*.58)*14.,2.))*max(0.,1.-rip);
      point+=normalize(d2+vec2(.0001))*.155*ring/size;
      float pulse=abs(fract(t-clock*3.1)-.5);
      heat=exp(-pulse*pulse*400.)+ring;
      float s=pow(seed.y,12.)*3.8+1.7+seed.z*1.72;
      if(seed.z>.984)s+=pow(seed.x,4.)*16.;
      gl_PointSize=mix(s,1.5+seed.z*3.1,heart)*pixel*(1.+.36*ring);
      shade=seed.z;
      lightness=seed.w;
      opacity=mix(1.,.78,night)*mix(1.,.47,phase)*(1.+heat*.9);
      opacity=mix(opacity,.91,heart);
      float edge=mix(point.x,1.-point.x,side);
      float clearText=mix(smoothstep(.47,.553,edge),smoothstep(.44,.54,point.y),narrow);
      opacity*=1.-clearText*phase*(1.-heart);
      // screen-space placement with perspective depth for device occlusion
      vec4 depth=projectionMatrix*vec4(0.,0.,z-14.,1.);
      gl_Position=vec4(point*vec2(2.,-2.)+vec2(-1.,1.),depth.z/depth.w,1.);
    }`,
    fragmentShader:`
    varying float shade,lightness,opacity,night,heat;
    void main(){
      vec2 v=gl_PointCoord*2.-1.;
      float d=dot(v,v);
      if(d>1.)discard;
      vec3 normal=vec3(v,sqrt(1.-d));
      float gloss=pow(max(0.,dot(normal,normalize(vec3(-.4,-.55,.74)))),10.);
      float rim=pow(d,3.);
      vec3 ice=mix(vec3(.01,.075,.76),vec3(.035,.51,1.),shade);
      if(lightness>.88)ice=vec3(.31,.56,.85);
      vec3 col=ice*(.74+.29*normal.z-.34*v.y)+vec3(.74,.92,1.)*(gloss+.37*rim);
      col+=heat*vec3(.08,.41,.41);
      col=mix(col,mix(vec3(.07,.23,1.),vec3(.20,1.,1.),shade)*(.66+heat*.66+gloss*.54+rim*.36),night);
      gl_FragColor=vec4(col,opacity*(1.-smoothstep(.61,1.,d)));
    }`
  });
  const points=new T.Points(geometry,mat);
  points.frustumCulled=false;
  return {points,u};
}
