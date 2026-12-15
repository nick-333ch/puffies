// Renderer, lights and camera framing shared by the studio and the bake tool, so baked images match live ones.

import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

export function createStage(canvas, { pixelRatio = Math.min(devicePixelRatio, 2), keep = false } = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: keep });
  renderer.setPixelRatio(pixelRatio);
  renderer.setClearColor(0x000000, 0);
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.75;
  scene.add(new THREE.HemisphereLight(0xffffff, 0xd8c8b8, 0.7));
  const key = new THREE.DirectionalLight(0xffffff, 2.1);
  key.position.set(-2.5, 5, 4);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  Object.assign(key.shadow.camera, { left: -2.5, right: 2.5, top: 3.5, bottom: -1, near: 0.5, far: 14 });
  key.shadow.bias = -0.0004;
  key.shadow.normalBias = 0.025;
  key.shadow.radius = 4;
  scene.add(key);
  const rim = new THREE.DirectionalLight(0xfff0e8, 0.9);
  rim.position.set(3, 2.5, -3);
  scene.add(rim);
  const stageGroup = new THREE.Group();
  scene.add(stageGroup);

  const cam = new THREE.PerspectiveCamera(28, 1, 0.05, 50);
  function frameCamera(camera, m, aspect, zoom = 1) {
    const u = m.userData;
    const fit = (u.radius * 1.32) / Math.sin(THREE.MathUtils.degToRad(camera.fov / 2)) / Math.min(1, aspect) / zoom;
    camera.aspect = aspect;
    // Minimal is a flat 2D look, so it is seen straight on; the 3D finishes from slightly above.
    camera.position.set(0, u.center.y + u.radius * (u.style === 'minimal' ? 0 : 0.35), fit);
    camera.lookAt(0, u.center.y * 0.96, 0);
    camera.updateProjectionMatrix();
  }
  return { renderer, scene, stageGroup, cam, frameCamera };
}

/** Tiles use this zoom so baked and live images line up exactly. */
export const TILE_ZOOM = 0.84;
