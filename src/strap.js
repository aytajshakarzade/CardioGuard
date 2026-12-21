import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

// Studio shading in view space keeps reflections fixed to the light rig as the
// product turns. Values here are display colors; the shader writes sRGB directly.
function studio(body, uniforms = {}) {
  return new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    uniforms,
    vertexShader: `
      varying vec3 N, P;
      varying vec2 UV;
      void main(){
        UV=uv;
        N=normalMatrix*normal;
        vec4 v=modelViewMatrix*vec4(position,1.);
        P=v.xyz;
        gl_Position=projectionMatrix*v;
      }`,
    fragmentShader: `
      varying vec3 N, P;
      varying vec2 UV;
      float soft(float x, float edge, float feather) {
        return 1.-smoothstep(edge,edge+feather,abs(x));
      }
      float gloss(vec3 r){
        float broad=soft(r.y-.25*r.x-.61,.21,.43);
        float bar=soft(r.y-.29*r.x-.66,.054,.055);
        float vertical=soft(r.x+.86,.04,.19);
        return .27*broad+.57*bar+.38*vertical;
      }
      ${uniforms.map ? 'uniform sampler2D map;' : ''}
      void main() {
        vec3 n=normalize(N);
        vec3 v=normalize(-P);
        if(dot(n,v)<0.) n=-n;
        vec3 r=reflect(-v,n);
        float edge=pow(1.-abs(dot(n,v)),2.);
        float top=max(0.,dot(n,normalize(vec3(-.52,.82,.23))));
        vec3 cyan=vec3(.23,.84,1.);
        vec3 ice=vec3(.68,.85,1.);
        vec3 col;
        ${body}
        gl_FragColor=vec4(col,1.);
      }`
  });
}

const metal = studio(`
  col=vec3(.052,.074,.101) + ice*(.18*top+gloss(r)*.95+.48*edge);
  col+=cyan*soft(r.x-.81,.04,.24)*.73 + ice*soft(r.y+.6,.04,.1)*.35;
`);
const polymer = studio(`
  col=vec3(.035,.045,.065)+ice*(.18*top+.063*gloss(r)+.17*edge);
  col+=cyan*.18*smoothstep(.68,.99,n.x);
`);
const contact = studio(`
  col=vec3(.09,.11,.14) + ice*(top*.25+gloss(r)*.29+edge*.44);
  col*=.96+.04*sin(UV.y*370.);
`);
const tau = Math.PI*2;

function knit() {
  // Alternating highlights in the warp and weft, filtered with mipmaps.
  const size=256;
  const data=new Uint8Array(size*size*4);
  let seed=121;
  for(let y=0;y<size;y++) for(let x=0;x<size;x++) {
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    const u=x/16, v=y/16;
    const stem = Math.cos(tau*(u+.12*Math.sin(v*tau/2)));
    const bend = Math.sin(tau*(v+.5*Math.floor(u+.5)));
    const fiber = Math.sin(tau*(u*4+v));
    const lum = 121+49*stem+33*bend+23*fiber+55*(seed/4294967296-.5);
    const idx=(y*size+x)*4;
    data[idx]=data[idx+1]=data[idx+2]=Math.min(255,Math.max(0,lum));
    data[idx+3]=255;
  }
  const tex=new THREE.DataTexture(data,size,size);
  tex.wrapS=tex.wrapT=THREE.RepeatWrapping;
  tex.generateMipmaps=true;
  tex.minFilter=THREE.LinearMipmapLinearFilter;
  tex.magFilter=THREE.LinearFilter;
  tex.anisotropy=4;
  tex.needsUpdate=true;
  return tex;
}

const textile = studio(`
  float thread=texture2D(map,UV*vec2(41.,2.25)).r;
  float rib=cos(UV.y*246.);
  float seam=soft(abs(UV.y-.5)-.38,.006,.009);
  float stitch=smoothstep(.15,.5,cos(UV.x*960.))*seam;
  float trim=smoothstep(.40,.46,abs(UV.y-.5));
  float sheen=.12*top+.22*edge+.08*max(0.,n.z);
  float back=smoothstep(1.,3.6,-P.z-14.);
  col=(vec3(.021,.037,.067)+ice*sheen+cyan*max(n.x,0.)*.063);
  col*=.32+thread*1.19+.064*rib-.19*trim;
  col+=ice*.18*stitch;
  col+=ice*pow(max(0.,n.y),7.)*.2+cyan*.27*edge;
  col*=1.-.24*back;
`,{map:{value:knit()}});

function screenMap(){
  const canvas=document.createElement('canvas');
  canvas.width=1024;
  canvas.height=400;
  const pen=canvas.getContext('2d');
  pen.lineWidth=7;
  pen.lineJoin='round';
  pen.lineCap='round';
  const color=pen.createLinearGradient(210,0,795,0);
  color.addColorStop(0,'#00557700');
  color.addColorStop(.25,'#02dcff');
  color.addColorStop(.51,'#b5ffff');
  color.addColorStop(.8,'#02edff');
  color.addColorStop(1,'#00557700');
  pen.beginPath();
  for (const [x,y] of [[205,208],[382,208],[405,185],[421,208],[462,208],[480,236],
    [506,89],[537,301],[558,183],[578,208],[622,208],[645,192],[665,208],[800,208]]) pen.lineTo(x,y);
  pen.strokeStyle=color;
  pen.shadowColor='#00cfff';
  for (const blur of [60,32,12]) { pen.shadowBlur=blur;pen.stroke(); }
  const halo=pen.createRadialGradient(850,199,1,850,199,35);
  halo.addColorStop(0,'#82ffe6');
  halo.addColorStop(.18,'#22ffbc');
  halo.addColorStop(.20,'#1affb840');
  halo.addColorStop(1,'#01ffaf00');
  pen.shadowBlur=0;
  pen.fillStyle=halo;
  pen.fillRect(809,159,80,80);
  return new THREE.CanvasTexture(canvas);
}
const glass=studio(`
  vec4 signal=texture2D(map,UV);
  float line=r.y-.45*r.x;
  float strip=soft(line-.53,.09,.21);
  float high=smoothstep(.52,.545,UV.y-.37*UV.x)*smoothstep(.19,.9,1.-UV.x);
  vec2 d=(UV-.5)*vec2(1.,.6);
  col=vec3(.008,.02,.041)+ice*(.04+.14*top+strip*.12+high*.25+edge*.55);
  col+=cyan*.28*soft(r.x-.91,.015,.08)+ice*.35*soft(r.x+.92,.018,.05);
  col+=cyan*exp(-dot(d,d)*53.)*.12;
  col+=signal.rgb*signal.a;
`,{map:{value:screenMap()}});

function mesh(group,geo,mat,x=0,y=0,z=0) {
  const object=new THREE.Mesh(geo,mat);
  object.position.set(x,y,z);
  group.add(object);
  return object;
}

// A rounded textile section swept along a closed oval, with continuous UVs.
function sweep(geometry, angles, steps, rows, point) {
  const pos=[],uv=[],index=[];
  for(let i=0;i<=steps;i++) {
    for(let j=0;j<rows;j++){
      const [x,y,z,u,v]=point(angles*i/steps,j);
      pos.push(x,y,z); uv.push(u,v);
      if(i && j) {
        const a=i*rows+j,b=a-rows;
        index.push(b-1,b,a,a,a-1,b-1);
      }
    }
  }
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
  geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  return geometry;
}
function bandGeo() {
  const cross=[];
  for(const side of [1,-1]) {
    for(let i=0;i<=8;i++) {
      const y=side*(i/8*2-1);
      cross.push([side*(.048+.012*(1-y*y)),y*.37]);
    }
    for (let i=1;i<10;i++){
      const angle=Math.PI*i/10;
      cross.push([side*.048*Math.cos(angle),side*(.37+.048*Math.sin(angle))]);
    }
  }
  cross.push(cross[0]);
  return sweep(new THREE.BufferGeometry(),tau,256,cross.length,(t,j)=>{
    const [off,y]=cross[j];
    const x=Math.sin(t),z=Math.cos(t);
    return [(3+off)*x,y,(2.14+off)*z,t/tau,.5+y/.94];
  });
}

// Smooth pill-shaped layers, beveled around the perimeter and crowned on top.
function capsule(w,h,depth,bevel,crown=0) {
  const r=h/2, flat=w/2-r, profile=[];
  profile.push([0,0]);
  const roll=(a,z)=>profile.push([r-bevel+bevel*Math.cos(a),z+bevel*Math.sin(a)]);
  for(let j=0;j<=5;j++)roll((j/5-1)*Math.PI/2,bevel);
  for(let j=0;j<=5;j++)roll(j/5*Math.PI/2,depth-bevel);
  for(let j=1;j<=14;j++){
    const p=1-j/14;
    profile.push([p*(r-bevel),depth+crown*(1-p*p)]);
  }
  const rows=profile.length;
  const g=sweep(new THREE.BufferGeometry(),4,128,rows,(t,j)=>{
    const [rad,z]=profile[j];
    const angle=(t<1?t:t<2?1:t<3?t-1:2)*Math.PI-Math.PI/2;
    const base=t<1?1:t<2?3-2*t:t<3?-1:2*t-7;
    const x=base*flat+rad*Math.cos(angle),y=rad*Math.sin(angle);
    return [x,y,z-.02*(x/(w/2))**2,.5+x/w,.5+y/h];
  });
  return g;
}
function buckle(root,angle){
  const group=new THREE.Group();
  root.add(group);
  group.position.set(3*Math.sin(angle),0,2.14*Math.cos(angle));
  group.rotation.y=Math.atan2(2.14*Math.sin(angle),3*Math.cos(angle));
  for(const x of [-.19,.19])
    mesh(group,new RoundedBoxGeometry(.113,.98,.24,4,.05),polymer,x);
  for(const y of [-.444,.444])
    mesh(group,new RoundedBoxGeometry(.45,.10,.24,4,.045),polymer,0,y);
  mesh(group,new RoundedBoxGeometry(.12,.88,.071,3,.03),metal,0,0,.079);
}
export function strap(detail=false){
  const root=new THREE.Group();
  mesh(root,bandGeo(),textile);
  buckle(root,3.88);
  const pod=new THREE.Group();
  root.add(pod);
  pod.position.z=2.13;
  mesh(pod,capsule(2.69,1.05,.245,.105),polymer,0,0,-.097);
  mesh(pod,capsule(2.61,1.014,.19,.08),metal,0,0,.063);
  mesh(pod,capsule(2.546,.965,.13,.056),polymer,0,0,.149);
  mesh(pod,capsule(2.506,.928,.105,.051,.04),glass,0,0,.207);
  // Reverse cap and a pair of charging contacts.
  const back=mesh(pod,capsule(2.44,.91,.12,.055),polymer,0,0,-.034);
  back.rotation.y=Math.PI;
  for(const x of [-.125,.125]){
    mesh(pod,new THREE.CylinderGeometry(.062,.062,.025,32),metal,x,0,-.158).rotation.x=Math.PI/2;
  }
  for(const s of [-1,1]) {
    const pad=new THREE.Group();
    root.add(pad);
    const t=s*.673;
    pad.position.set(2.90*Math.sin(t),0,2.03*Math.cos(t));
    pad.rotation.y=Math.atan2(2.14*Math.sin(t),3*Math.cos(t))+Math.PI;
    mesh(pad,capsule(.99,.58,.12,.055),polymer,0,0,-.07);
    mesh(pad,capsule(.88,.48,.075,.032),contact);
    mesh(pod,new RoundedBoxGeometry(.34,.74,.128,4,.056),polymer,s*1.32,0,-.153).rotation.y=s*.38;
  }
  if(detail) {
    const [base, frame, gasket, lens]=pod.children;
    const board=new THREE.Group();
    pod.add(board);
    const pcb=studio('col=vec3(.018,.204,.224)+ice*(.06+.13*top+.14*edge);');
    const gold=studio('col=vec3(.93,.72,.31)*(.72+.5*gloss(r)+.24*top);');
    mesh(board,capsule(2.38,.85,.067,.03),pcb);
    mesh(board,new RoundedBoxGeometry(.53,.53,.1,2,.02),polymer,0,0,.09);
    mesh(board,new RoundedBoxGeometry(.3,.3,.012,1,.004),metal,0,0,.143);
    for(const side of [-1,1]){
      for(let i=0;i<9;i++){
        const y=(i-4)*.052;
        mesh(board,new THREE.BoxGeometry(.105,.019,.043),gold,.31*side,y,.083);
        mesh(board,new THREE.BoxGeometry(i%2?.34:.48,.008,.009),gold,.5*side,y,.068);
      }
      for(let i=0;i<4;i++){
        mesh(board,new RoundedBoxGeometry(.10,.18,.06,1,.012),metal,side*(.48+i*.16),-.19,.09);
        mesh(board,new THREE.CylinderGeometry(.035,.035,.014,14),gold,side*(.48+i*.16),.26,.07).rotation.x=Math.PI/2;
      }
      mesh(board,new THREE.BoxGeometry(.28,.24,.11),polymer,.83*side,.062,.1);
    }
    // Retract the strap as a unit, keeping its pads and clasp aligned.
    const body=new THREE.Group();
    body.add(...root.children.filter(x=>x!==pod));
    root.add(body);
    const arms=pod.children.slice(7,-1);
    root.userData.explode=amount=>{
      board.visible=amount>.01;
      pod.position.z=2.13-amount*3.5;
      const shrink=1-THREE.MathUtils.smoothstep(amount,0,.53);
      body.visible=shrink>.002;
      body.scale.setScalar(shrink);
      body.position.z=(1-shrink)*-3.1;
      for(const obj of arms){
        obj.visible=body.visible;
        obj.scale.setScalar(shrink);
      }
      base.position.z=-.097;
      frame.position.z=.063+amount*.49;
      board.position.z=.11+amount*1.02;
      gasket.position.z=.149+amount*1.85;
      lens.position.z=.207+amount*2.53;
    };
    root.userData.explode(0);
  }
  return root;
}
