// Pitch, yaw, roll, zoom, vertical offset. All views show the same mesh.
export const views=[
  [.38,.22,.295,1,.13],
  [.085,.04,.12,1.63,.14],
  [-.485,Math.PI,-.12,1.22,.64],
  [.35,2.52,.18,1.16,.19]
];
export function pose(model,camera,[x,y,z,scale,offset]){
  model.rotation.set(x,y,z,'ZXY');
  model.position.y=offset;
  camera.zoom=scale;
  camera.updateProjectionMatrix();
}
