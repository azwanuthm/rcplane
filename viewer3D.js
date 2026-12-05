// Pemandangan 3D Studio CAD Cerah Minimalis (#F8FAFC) dengan Mod X-Ray & Keratan Rentas
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';

export function createViewer(container) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#f8fafc');

  const camera = new THREE.PerspectiveCamera(40, window.innerWidth / window.innerHeight, 1, 8000);
  camera.position.set(780, 480, 920);

  const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.localClippingEnabled = true;
  container.appendChild(renderer.domElement);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.06;
  controls.target.set(0, 20, 0);

  // Pencahayaan Studio Cerah & Lembut
  const hemi = new THREE.HemisphereLight(0xffffff, 0xcbd5e1, 1.0);
  scene.add(hemi);

  const dir1 = new THREE.DirectionalLight(0xffffff, 0.85);
  dir1.position.set(600, 900, 600);
  scene.add(dir1);

  const dir2 = new THREE.DirectionalLight(0xe0f2fe, 0.45);
  dir2.position.set(-600, -300, -500);
  scene.add(dir2);

  // Grid Perspektif Halus (skala mm, 1600mm x 1600mm)
  const grid = new THREE.GridHelper(1800, 36, 0x94a3b8, 0xe2e8f0);
  grid.position.y = -110;
  scene.add(grid);

  const planeGroup = new THREE.Group();
  const internalGroup = new THREE.Group();
  const markersGroup = new THREE.Group();
  const flowGroup = new THREE.Group();
  scene.add(planeGroup, internalGroup, markersGroup, flowGroup);

  // Satah Keratan Rentas (memotong pada paksi Z = 0)
  const clipPlane = new THREE.Plane(new THREE.Vector3(0, 0, -1), 0);

  function setSectionCut(enabled) {
    renderer.clippingPlanes = enabled ? [clipPlane] : [];
  }

  function setCameraView(view, spanMm = 1000) {
    const dist = Math.max(700, spanMm * 1.15);
    controls.target.set(0, 15, 0);
    if (view === 'iso') camera.position.set(-dist * 0.65, dist * 0.48, dist * 0.78);
    else if (view === 'front') camera.position.set(-dist * 1.15, 50, 0);
    else if (view === 'side') camera.position.set(0, 30, dist * 1.15);
    else if (view === 'top') camera.position.set(0, dist * 1.25, 0.01);
    else if (view === 'rear') camera.position.set(dist * 0.95, dist * 0.42, dist * 0.55);
    controls.update();
  }

  function projectToScreen(worldVec3) {
    const v = worldVec3.clone().project(camera);
    const x = (v.x * 0.5 + 0.5) * window.innerWidth;
    const y = (-v.y * 0.5 + 0.5) * window.innerHeight;
    return { x, y, visible: v.z < 1.0 };
  }

  window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  });

  return {
    scene,
    camera,
    renderer,
    controls,
    planeGroup,
    internalGroup,
    markersGroup,
    flowGroup,
    setSectionCut,
    setCameraView,
    projectToScreen
  };
}
