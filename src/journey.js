import * as T from 'three';
import {strap} from './strap.js';
import {current} from './current.js';

const clamp=(n,a=0,b=1)=>Math.max(a,Math.min(n,b));
function smooth(a,b,t) {
  const v=clamp((t-a)/(b-a));
  return v*v*(3-2*v);
}
export function journey() {
  const find=s=>document.querySelector(s);
  const header=find('header'), root=find('.sequence'), screen=find('.cinema');
  const fallback=find('.still img'), chapters=[...screen.querySelectorAll('.chapter')];
  const canvas=find('#show'),motion=find('#motion'),next=find('#next');
  const narrow=matchMedia('(max-width:720px) and (min-height:526px),(max-aspect-ratio:4/5)');
  const prefersReduced=matchMedia('(prefers-reduced-motion:reduce)');
  let paused=prefersReduced.matches, sceneNumber=-1, progress=0, target=0, visible=true;
  let tick=0, time=0, last=0, pointer=null, drag=0, pitch=0;
  let audio, sound=false, soundTimer, renderer, graphics=null;
  let quality=1, slowFrames=0;
  const mouse=new T.Vector2(.5,.5),look=mouse.clone(),tap=new T.Vector3(.5,.5,-10);
  let width=1,height=1, hovering=false, cursor=0, hintTimer;
  const hint=find('.dragHint');
  const set=(name,value)=>screen.style.setProperty('--'+name,value);
  function labels(){
    const az=document.documentElement.lang==='az';
    motion.setAttribute('aria-label',paused?(az?'Hərəkəti başlat':'Play motion'):(az?'Hərəkəti dayandır':'Pause motion'));
    find('#sound').setAttribute('aria-label',az?'Ürək döyüntüsünün səsi':'Heartbeat sound');
    find('#nextText span').textContent=sceneNumber===3?(az?'EKQ paneli':'Signal lab'):(az?'Aşağı sürüşdür':'Scroll to explore');
  }
  function motionState(){
    motion.setAttribute('aria-pressed',paused);
    labels();
    compose(target);
    scroll();
  }
  motion.onclick=()=>{ paused=!paused;motionState(); };
  prefersReduced.addEventListener('change',()=>{paused=prefersReduced.matches;motionState();});
  find('#language').addEventListener('click',labels);
  const toggle=find('#sound');
  toggle.hidden=!window.AudioContext;
  toggle.onclick=async()=>{
    if(!audio) audio=new AudioContext();
    sound=!sound;
    toggle.setAttribute('aria-pressed',sound);
    if(sound) await audio.resume(); else await audio.suspend();
    syncSound();
  };
  function phase(ms){
    return (ms*Number(find('#teaserRate').textContent)/60000)%1;
  }
  // Schedule the two sounds on the audio clock, independently of GPU speed.
  function syncSound(){
    clearTimeout(soundTimer);
    if(!sound||document.hidden||audio.state!=='running'||find('dialog[open]'))return;
    const now=performance.now();
    const period=60000/Number(find('#teaserRate').textContent);
    const wait=(1-phase(now))*period;
    if(wait>180){
      soundTimer=setTimeout(syncSound,wait-120);
      return;
    }
    soundTimer=setTimeout(syncSound,wait+period-120);
    for(const delay of [0,.149]){
      const t=audio.currentTime+wait/1000+delay;
      const osc=audio.createOscillator(),env=audio.createGain();
      osc.frequency.setValueAtTime(delay?92:117,t);
      osc.frequency.exponentialRampToValueAtTime(44,t+.15);
      env.gain.setValueAtTime(.0001,t);
      env.gain.exponentialRampToValueAtTime(delay?.059:.099,t+.012);
      env.gain.exponentialRampToValueAtTime(.0001,t+.173);
      osc.connect(env);env.connect(audio.destination);
      osc.start(t);osc.stop(t+.19);
    }
  }
  function scroll(){
    const y=-root.getBoundingClientRect().top;
    target=clamp(y/height,0,3);
    visible=y<=root.offsetHeight && y>=-height;
    header.classList.toggle('solid',y>root.offsetHeight-height*.83);
    set('progress',clamp(y/(root.offsetHeight-height)));
    // Follow native scrolling. Only the artwork and captions ease into place.
    if(paused||!graphics||!visible||Math.abs(target-progress)>1.35) compose(target);
    schedule();
  }
  function compose(position){
    progress=position;
    const scene=Math.round(progress);
    header.classList.toggle('inverse',paused?scene>0:progress>.42);
    if(sceneNumber!==scene){
      sceneNumber=scene;
      screen.dataset.scene=scene;
      next.href=['#approach','#inside','#rhythm','#lab'][scene];
      fallback.src='view-'+[0,2,1,0][scene]+'.webp';
      chapters.forEach((el,i)=>el.inert=i!==scene);
      drag=pitch=0;
      labels();
    }
    const p=paused?scene:progress;
    const dark=smooth(.19,.74,p);
    set('night',dark);
    set('phase',smooth(1.1,2,p));
    set('rise',(-height*.24*p)+'px');
    set('first',1-smooth(.05,.44,p));
    chapters.forEach((el,i)=>{
      const d=clamp(i-p,-1,1);
      el.style.opacity=1-smooth(.14,.5,Math.abs(d));
      if(i) el.style.transform='translateY('+(-50+d*70)+'%)';
    });
  }
  function size(){
    width=screen.clientWidth; height=screen.clientHeight;
    const scale=quality*Math.min(devicePixelRatio,1.65,1740/Math.max(width,height));
    if(graphics){
      renderer.setPixelRatio(scale);
      renderer.setSize(width,height,false);
      graphics.camera.aspect=width/height;
      graphics.camera.updateProjectionMatrix();
      graphics.u.pixel.value=clamp(Math.min(width/1080,height/750),.7,1.35)*scale;
      graphics.u.screen.value.set(width,height);
      const geometry=graphics.points.geometry;
      geometry.setDrawRange(0,Math.floor(geometry.attributes.position.count*quality));
    }
    scroll();
  }
  function coords(e){
    const r=canvas.getBoundingClientRect();
    mouse.set(clamp((e.clientX-r.left)/width),clamp((e.clientY-r.top)/height));
  }
  canvas.onpointerdown=e=>{
    if(e.button!==0||pointer)return;
    coords(e);
    hint.hidden=true;
    tap.set(mouse.x,mouse.y,time);
    pointer={id:e.pointerId,x:e.clientX,y:e.clientY};
    canvas.setPointerCapture(e.pointerId);
    schedule();
  };
  canvas.onpointermove=e=>{
    coords(e);
    hovering=true;
    if(graphics && !pointer && e.pointerType==='mouse' && !paused && !narrow.matches){
      hint.hidden=false;
      hint.style.transform='translate3d('+Math.min(width-112,e.clientX+18)+'px,'+Math.min(height-46,mouse.y*height+12)+'px,0)';
      clearTimeout(hintTimer);
      hintTimer=setTimeout(()=>hint.hidden=true,1700);
    }
    if(pointer?.id===e.pointerId){
      drag+=(e.clientX-pointer.x)*6/width;
      pitch=clamp(pitch+(e.clientY-pointer.y)*3/height,-.82,.82);
      pointer.x=e.clientX;pointer.y=e.clientY;
    }
    schedule();
  };
  canvas.onpointerleave=()=>{hovering=false;hint.hidden=true;mouse.set(.5,.5);schedule()};
  canvas.onpointercancel=canvas.onpointerup=canvas.onlostpointercapture=()=>{pointer=null;};
  canvas.ondblclick=()=>{drag=pitch=0;schedule()};
  let turn=0,tilt=0;
  function render(beat,dt=0){
    const {model,scene,camera,u}=graphics;
    const p=paused?sceneNumber:progress;
    const x=smooth(.03,.98,p), y=smooth(1.07,1.99,p), z=smooth(2.09,2.89,p);
    const mobile=narrow.matches, aspect=width/height;
    const quiet=paused?0:1;
    const pan=(look.x-.5)*.25*quiet, lift=(look.y-.5)*.19*quiet;
    const response=paused?1:1-Math.exp(-dt*15);
    turn+=(drag-turn)*response;
    tilt+=(pitch-tilt)*response;
    const bob=.06*Math.sin(time*1.2)*quiet;
    const arrive=(1-smooth(0,1.45,time))*quiet*(1-x);
    model.rotation.set(.34-.8*x+.96*y+.36*z+lift+tilt+bob*.24,
      .23+2.91*x+2.5*y+z*2.45+turn+pan-.86*arrive+.094*Math.sin(time*.88)*quiet,
      .247-.45*x+.045*y+z*1.1-pan*.4-.29*arrive+bob*.33,'ZXY');
    const introScale=Math.min(aspect*(mobile?1.028:.616),1.055);
    const rearScale=Math.min(aspect*(mobile?1.037:.535),1.035);
    const insideScale=Math.min(aspect*(mobile?1.52:.926),1.48);
    const magnify=.25*Math.sin(x*Math.PI)+.165*Math.sin(y*Math.PI);
    const scale=(introScale+(rearScale-introScale)*x+(insideScale-rearScale)*y+magnify)*(1-z)*(1-.19*arrive);
    model.scale.setScalar(Math.max(scale,.001));
    model.position.set(mobile?0:aspect*(-1.645*x+3.245*y),
      (mobile?.45:-.49)+x*(mobile?.94:.57)+y*.095+z*1.3+bob-.36*arrive,0);
    model.userData.explode(smooth(1.24,1.99,p));
    model.visible=z<.995;
    u.time.value=time;
    u.mouse.value.copy(look);
    u.rotation.value.set(turn,tilt);
    cursor+=((hovering && !paused?1:0)-cursor)*.12;
    u.cursor.value=cursor;
    u.beat.value=beat;
    u.tap.value.copy(tap);
    u.stage.value=p;
    u.narrow.value=mobile?1:0;
    renderer.render(scene,camera);
  }
  function schedule(){
    if(!tick && !document.hidden)tick=requestAnimationFrame(frame);
  }
  function frame(now){
    tick=0;
    if(document.hidden||find('dialog[open]')||!visible) {last=0;return;}
    const elapsed=last?now-last:16;
    const dt=clamp(elapsed,0,220)*.001;
    // Preserve readable HTML and reduce only the WebGL drawing buffer on slow GPUs.
    if(graphics&&!paused&&quality>.61){
      slowFrames=elapsed>42?slowFrames+(elapsed>130?2:1):Math.max(0,slowFrames-1);
      if(slowFrames>=10){
        quality=(elapsed>130 || quality<1) ? .60 : .79;
        slowFrames=0;
        size();
      }
    }
    last=now;
    const delta=target-progress;
    if(delta) compose(Math.abs(delta)<.0006?target:progress+delta*(1-Math.exp(-dt*11)));
    look.lerp(mouse,paused?1:1-Math.exp(-dt*10));
    if(!paused)time+=dt;
    const fraction=phase(now);
    const beat=paused?0:Math.exp(-fraction*13)+.59*Math.exp(-Math.abs(fraction-.195)*22);
    if(graphics)render(beat,dt);
    if(graphics&&!paused)schedule();
  }
  window.addEventListener('scroll',scroll,{passive:true});
  window.addEventListener('resize',size);
  function resume(){last=0;syncSound();schedule();}
  document.addEventListener('visibilitychange',resume);
  document.querySelectorAll('dialog').forEach(el=>el.addEventListener('close',resume));
  document.querySelectorAll('.segments button').forEach(el=>el.addEventListener('click',syncSound));
  size();
  motionState();
  const ctx=canvas.getContext('webgl2',{alpha:true,antialias:true,powerPreference:'high-performance'});
  if(!ctx){
    motion.hidden=true;
    return;
  }
  renderer=new T.WebGLRenderer({canvas,context:ctx,antialias:true,alpha:true});
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(28.07,1,.1,65);
  camera.position.z=14;
  const model=strap(true);
  const {points,u}=current(narrow.matches?8200:16000);
  scene.add(model,points);
  graphics={scene,model,camera,u,points};
  size();
  render(0);
  screen.classList.add('active');
  canvas.addEventListener('webglcontextlost',()=>{
    screen.classList.remove('active');
    graphics=null;
  });
}
