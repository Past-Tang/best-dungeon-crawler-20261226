// Elevated 3D isometric (~49 deg) camera rig, smooth follow with drawer framing offset, hit-shake, and floor aim raycasting.
import * as THREE from '../vendor/three.min.js';

const CAMERA_OFFSET = new THREE.Vector3(1.75, 12.3, 10.6);
const LOOK_HEIGHT = 0.5;

export function createIsometricCameraRig(viewportWidth = 1280, viewportHeight = 800) {
  const camera = new THREE.PerspectiveCamera(38, viewportWidth / Math.max(1, viewportHeight), 0.5, 95);
  const focus = new THREE.Vector3(0, LOOK_HEIGHT, 0.2);
  camera.position.copy(focus).add(CAMERA_OFFSET);
  camera.lookAt(focus);

  const raycaster = new THREE.Raycaster();
  const floorPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  const ndcVec = new THREE.Vector2();
  const hitVec = new THREE.Vector3();
  const projVec = new THREE.Vector3();

  return {
    camera,
    focus,
    shakeTrauma: 0,
    shakeClock: 0,
    drawerBiasX: 0,
    raycaster,
    floorPlane,
    ndcVec,
    hitVec,
    projVec,
  };
}

export function resizeCameraRig(rig, width, height) {
  rig.camera.aspect = width / Math.max(1, height);
  rig.camera.updateProjectionMatrix();
}

export function addCameraHitShake(rig, amount = 0.25) {
  rig.shakeTrauma = Math.min(1.0, rig.shakeTrauma + amount);
}

export function updateCameraFollowAndShake(rig, heroPos, room, dt, drawerOpen = false, instant = false) {
  // When the left 36% inventory drawer is open, shift camera look focus slightly left so the 3D room centers in the right 64%
  const targetBiasX = drawerOpen ? -2.35 : 0;
  rig.drawerBiasX = instant
    ? targetBiasX
    : rig.drawerBiasX + (targetBiasX - rig.drawerBiasX) * Math.min(1, dt * 10);

  const maxPanX = Math.max(1.2, (room?.halfW || 8.2) - 5.4);
  const maxPanZ = Math.max(1.0, (room?.halfD || 6.0) - 4.1);
  const clampedHeroX = Math.max(-maxPanX, Math.min(maxPanX, heroPos.x * 0.58));
  const clampedHeroZ = Math.max(-maxPanZ, Math.min(maxPanZ, heroPos.z * 0.55 - 0.35));

  const desiredX = clampedHeroX + rig.drawerBiasX;
  const desiredZ = clampedHeroZ;

  if (instant) {
    rig.focus.set(desiredX, LOOK_HEIGHT, desiredZ);
  } else {
    const blend = Math.min(1, dt * 8.5);
    rig.focus.x += (desiredX - rig.focus.x) * blend;
    rig.focus.z += (desiredZ - rig.focus.z) * blend;
    rig.focus.y = LOOK_HEIGHT;
  }

  rig.shakeClock += dt * 42;
  rig.shakeTrauma = Math.max(0, rig.shakeTrauma - dt * 2.8);
  const shakeMag = rig.shakeTrauma * rig.shakeTrauma * 0.28;
  const sx = Math.sin(rig.shakeClock * 1.7) * shakeMag;
  const sy = Math.cos(rig.shakeClock * 2.3) * shakeMag * 0.6;
  const sz = Math.sin(rig.shakeClock * 2.9) * shakeMag;

  rig.camera.position.set(
    rig.focus.x + CAMERA_OFFSET.x + sx,
    rig.focus.y + CAMERA_OFFSET.y + sy,
    rig.focus.z + CAMERA_OFFSET.z + sz,
  );
  rig.camera.lookAt(rig.focus.x, rig.focus.y, rig.focus.z);
  rig.camera.updateMatrixWorld();
}

export function projectAimRayToFloor(rig, ndcX, ndcY, fallbackPos) {
  rig.ndcVec.set(ndcX, ndcY);
  rig.raycaster.setFromCamera(rig.ndcVec, rig.camera);
  const hit = rig.raycaster.ray.intersectPlane(rig.floorPlane, rig.hitVec);
  if (!hit) {
    return { x: fallbackPos.x, z: fallbackPos.z - 2.0 };
  }
  return { x: hit.x, z: hit.z };
}

export function worldToScreenOverlay(rig, wx, wy, wz, viewportW, viewportH) {
  rig.projVec.set(wx, wy, wz).project(rig.camera);
  const visible = rig.projVec.z >= -1 && rig.projVec.z <= 1;
  return {
    x: (rig.projVec.x * 0.5 + 0.5) * viewportW,
    y: (-rig.projVec.y * 0.5 + 0.5) * viewportH,
    visible,
  };
}

export function getCameraPlanarAxes(rig) {
  const fwdX = rig.focus.x - rig.camera.position.x;
  const fwdZ = rig.focus.z - rig.camera.position.z;
  const len = Math.hypot(fwdX, fwdZ) || 1;
  const nx = fwdX / len;
  const nz = fwdZ / len;
  return {
    forwardX: nx,
    forwardZ: nz,
    rightX: -nz,
    rightZ: nx,
  };
}
