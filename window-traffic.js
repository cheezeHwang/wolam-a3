import * as THREE from 'three';
import {addPedestrians} from './pedestrians.js';
import {addTraffic} from './traffic.js';

export function addWindowTraffic(context){
  const streets=new THREE.Group();
  streets.name='Window street traffic';
  const moveVehicles=addTraffic(streets);
  const movePedestrians=addPedestrians(streets);
  context.add(streets);

  let previousSeconds=0;
  return function updateTraffic(seconds){
    if(seconds===previousSeconds)return;
    moveVehicles(seconds);
    movePedestrians(seconds);
    previousSeconds=seconds;
  };
}
