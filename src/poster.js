// Build local fallback views without a separate rendering engine.
import * as T from 'three';
import {strap} from './strap.js';
import {pose,views} from './views.js';
const camera=new T.PerspectiveCamera(18.1,1.5,.1,60);
camera.position.z=14;
const scene=new T.Scene(), device=strap();
scene.add(device);
const gl=new T.WebGLRenderer({antialias:true,alpha:true});
gl.setSize(1440,960);
window.getPoster=index=>{
  pose(device,camera,views[index]);
  gl.render(scene,camera);
  return gl.domElement.toDataURL('image/webp',.94).split(',')[1];
};
