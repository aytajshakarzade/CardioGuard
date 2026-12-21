import {journey} from "./journey.js";
import * as THREE from 'three';
import {strap} from './strap.js';
import {views,pose} from './views.js';

const element = s => document.querySelector(s);
const viewer = element('#viewer'), canvas = element('#model');
const poster = viewer.querySelector('img');
const dialog = element('#inspect');
const presets = [...document.querySelectorAll('[data-preset]')];
const reduce = matchMedia('(prefers-reduced-motion: reduce)');
const controls = [element('#out'),element('#in'),element('#reset')];
const clamp = (val,min,max) => Math.max(min, Math.min(val,max));
let live = false, current = 0, goTo;
function choose(index) {
  current = index;
  presets.forEach((b,i)=>b.setAttribute('aria-pressed',i===index));
  document.querySelectorAll('.part').forEach((s,i)=>s.hidden=i!==index);
  if (live) goTo(index);
  else poster.src='view-'+index+'.webp';
}
function flat(){
  live = false;
  viewer.classList.remove('live','custom');
  canvas.hidden = true;
  poster.src = 'view-'+current+'.webp';
}
document.querySelectorAll('[data-view]').forEach(b=>b.onclick=()=>{
  element('.viewport').append(viewer);
  dialog.showModal();
  if(!live){try{init()}catch{flat()}}
  choose(Number(b.dataset.view));
});
presets.forEach((button,i)=>button.onclick=()=>choose(i));
element('#dismiss').onclick=()=>dialog.close();
dialog.onclose=()=>{
  element('#mount').append(viewer);
  choose(0);
};
dialog.addEventListener('click',e=>{
  if(e.target!==dialog) return;
  const b=dialog.getBoundingClientRect();
  if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom) dialog.close();
});

function init() {
  const ctx=canvas.getContext('webgl2',{alpha:true,antialias:true});
  if(!ctx) return;
  const renderer=new THREE.WebGLRenderer({canvas,context:ctx,alpha:true,antialias:true});
  const scene=new THREE.Scene(), model=strap();
  scene.add(model);
  const camera=new THREE.PerspectiveCamera(18.1,1.5,.1,60);
  camera.position.z=14;
  let state=[...views[0]], target=[...state], ticket=0, last=0;
  const points=new Map();
  const limit=val=>clamp(val,.75,2.24);
  function draw(){
    pose(model,camera,state);
    renderer.render(scene,camera);
  }
  // Draw on input or during easing only. An untouched model uses no frame loop.
  function step(now){
    ticket=0;
    if(!live) return;
    const decay=reduce.matches?0:Math.exp(-clamp(now-last,12,80)/(points.size?24:95));
    last=now;
    let moving=false;
    state=state.map((v,i)=>{
      const delta=(v-target[i])*decay;
      if(Math.abs(delta)<.00055) return target[i];
      moving=true;
      return target[i]+delta;
    });
    draw();
    if(moving) schedule();
  }
  function schedule(){if(!ticket)ticket=requestAnimationFrame(step);}
  function size(){
    const width=Math.min(1560,Math.round(viewer.querySelector('.stage').clientWidth*Math.min(devicePixelRatio,2)));
    if(!width) return;
    renderer.setSize(width,Math.round(width/1.5),false);
    draw();
  }
  function touchPose(yaw,pitch,scale=1){
    target[1]+=yaw;
    target[0]=clamp(target[0]+pitch,-1.29,1.29);
    target[3]=limit(target[3]*scale);
    target[4]*=.97;
    if(yaw||pitch)target[2]*=.958;
    viewer.classList.add('custom');
    controls[0].disabled=target[3]<=.75;
    controls[1].disabled=target[3]>=2.24;
    schedule();
  }
  goTo=index=>{
    target=[...views[index]];
    state[1]=target[1]+Math.atan2(Math.sin(state[1]-target[1]),Math.cos(state[1]-target[1]));
    viewer.classList.remove('custom');
    controls[0].disabled=controls[1].disabled=false;
    schedule();
  };
  controls[0].onclick=()=>touchPose(0,0,1/1.2);
  controls[1].onclick=()=>touchPose(0,0,1.2);
  controls[2].onclick=()=>goTo(current);
  canvas.onkeydown=e=>{
    const actions={ArrowRight:[.24,0], ArrowLeft:[-.24,0], ArrowUp:[0,-.16],ArrowDown:[0,.16],
      '+':[0,0,1.2], '=':[0,0,1.2], '-':[0,0,1/1.2]};
    if(e.key==='Home'){goTo(current);e.preventDefault();}
    if(Object.hasOwn(actions,e.key)){touchPose(...actions[e.key]);e.preventDefault();}
  };
  canvas.onpointerdown=e=>{
    if(e.button!==0||points.size>=2) return;
    canvas.setPointerCapture(e.pointerId);
    points.set(e.pointerId,[e.clientX,e.clientY]);
  };
  canvas.onpointermove=e=>{
    const old=points.get(e.pointerId);
    if(!old) return;
    const x=e.clientX,y=e.clientY;
    points.set(e.pointerId,[x,y]);
    if(points.size===2){
      const [a,b]=points.get([...points.keys()].find(id=>id!==e.pointerId));
      touchPose(0,0,Math.hypot(a-x,b-y)/Math.max(1,Math.hypot(a-old[0],b-old[1])));
    } else {
      const gain=5/canvas.clientWidth;
      touchPose((x-old[0])*gain,(y-old[1])*gain);
    }
  };
  canvas.onlostpointercapture=canvas.onpointercancel=canvas.onpointerup=e=>points.delete(e.pointerId);
  canvas.ondblclick=()=>goTo(current);
  canvas.addEventListener('webglcontextlost',flat);
  size();
  if(ctx.isContextLost())return;
  live=true;
  viewer.classList.add('live');
  canvas.hidden=false;
  new ResizeObserver(size).observe(viewer.querySelector('.stage'));
  goTo(current);
}
try {journey();} catch(e) { console.warn("Using still views",e.message); }
