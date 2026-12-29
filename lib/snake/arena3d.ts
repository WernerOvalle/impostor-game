import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { SNAKE_COLORS } from "./colors";
import { GRID_HEIGHT, GRID_WIDTH, TICK_MS, type Dir, type GameState, type Point } from "./engine";

const MAX_SEGMENTS = GRID_WIDTH * GRID_HEIGHT;
const MAX_HEADS = 8;
const MAX_FOOD = 8;
const BODY_H = 0.62;
const HEAD_H = 0.84;

type Pose = { x: number; y: number };

export type ArenaHandle = {
  resize: (width: number, height: number) => void;
  render: (state: GameState | null, colors: Map<string, string>, time: number) => void;
  dispose: () => void;
};

const EYE_SHIFT: Record<Dir, { x: number; z: number }> = {
  up: { x: 0, z: -0.16 },
  down: { x: 0, z: 0.16 },
  left: { x: -0.16, z: 0 },
  right: { x: 0.16, z: 0 },
};

const EYE_SPREAD: Record<Dir, { x: number; z: number }> = {
  up: { x: 0.16, z: 0 },
  down: { x: 0.16, z: 0 },
  left: { x: 0, z: 0.16 },
  right: { x: 0, z: 0.16 },
};

function cellToWorld(x: number, y: number, width: number, height: number) {
  return { x: x - (width - 1) / 2, z: y - (height - 1) / 2 };
}

function wrapped(a: Pose, b: Pose) {
  return Math.abs(a.x - b.x) > 1 || Math.abs(a.y - b.y) > 1;
}

function ease(t: number) {
  return t * t * (3 - 2 * t);
}

function lerpPose(from: Pose, to: Pose, t: number): Pose {
  if (wrapped(from, to)) return to;
  return { x: from.x + (to.x - from.x) * t, y: from.y + (to.y - from.y) * t };
}

/** Arena 3D del Snake. Solo dibuja: la partida sigue siendo la cuadrícula del motor. */
export function createArena(canvas: HTMLCanvasElement): ArenaHandle {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false });
  renderer.setClearColor(0x050510, 1);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x050510);

  const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 220);

  const hemi = new THREE.HemisphereLight(0x9eb6ff, 0x12081f, 0.55);
  scene.add(hemi);
  const key = new THREE.DirectionalLight(0xdce7ff, 1.15);
  key.position.set(-10, 22, 14);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.camera.near = 2;
  key.shadow.camera.far = 60;
  key.shadow.camera.left = -30;
  key.shadow.camera.right = 30;
  key.shadow.camera.top = 22;
  key.shadow.camera.bottom = -22;
  scene.add(key);
  const rim = new THREE.DirectionalLight(0x5b4dff, 0.35);
  rim.position.set(12, 8, -16);
  scene.add(rim);

  const boardW = GRID_WIDTH;
  const boardD = GRID_HEIGHT;

  const slab = new THREE.Mesh(
    new THREE.BoxGeometry(boardW + 2.4, 0.7, boardD + 2.4),
    new THREE.MeshStandardMaterial({ color: 0x0b0b22, roughness: 0.72, metalness: 0.18 })
  );
  slab.position.y = -0.42;
  slab.receiveShadow = true;
  scene.add(slab);

  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(boardW + 0.4, boardD + 0.4),
    new THREE.MeshStandardMaterial({ color: 0x17173a, roughness: 0.82, metalness: 0.06 })
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = 0.01;
  floor.receiveShadow = true;
  scene.add(floor);

  const gridPoints: number[] = [];
  const x0 = -boardW / 2;
  const x1 = boardW / 2;
  const z0 = -boardD / 2;
  const z1 = boardD / 2;
  for (let x = 0; x <= boardW; x++) {
    const wx = x0 + x;
    gridPoints.push(wx, 0.025, z0, wx, 0.025, z1);
  }
  for (let z = 0; z <= boardD; z++) {
    const wz = z0 + z;
    gridPoints.push(x0, 0.025, wz, x1, 0.025, wz);
  }
  const gridGeo = new THREE.BufferGeometry();
  gridGeo.setAttribute("position", new THREE.Float32BufferAttribute(gridPoints, 3));
  const grid = new THREE.LineSegments(
    gridGeo,
    new THREE.LineBasicMaterial({ color: 0x6d6dc4, transparent: true, opacity: 0.55 })
  );
  scene.add(grid);

  const railMat = new THREE.MeshStandardMaterial({
    color: 0x67e8f9,
    emissive: 0x22d3ee,
    emissiveIntensity: 0.85,
    roughness: 0.35,
    metalness: 0.2,
  });
  const railH = 0.16;
  const railT = 0.12;
  const rails: THREE.Mesh[] = [];
  const railSpecs: [number, number, number, number, number][] = [
    [boardW + 1.3, railH, railT, 0, -(boardD / 2 + 0.55)],
    [boardW + 1.3, railH, railT, 0, boardD / 2 + 0.55],
    [railT, railH, boardD + 1.3, -(boardW / 2 + 0.55), 0],
    [railT, railH, boardD + 1.3, boardW / 2 + 0.55, 0],
  ];
  for (const [w, h, d, x, z] of railSpecs) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), railMat);
    rail.position.set(x, railH / 2, z);
    scene.add(rail);
    rails.push(rail);
  }

  const postGeo = new THREE.CylinderGeometry(0.16, 0.2, 0.7, 10);
  const postMat = new THREE.MeshStandardMaterial({
    color: 0xa5f3fc,
    emissive: 0x22d3ee,
    emissiveIntensity: 1.1,
    roughness: 0.3,
  });
  for (const [x, z] of [
    [-(boardW / 2 + 0.55), -(boardD / 2 + 0.55)],
    [boardW / 2 + 0.55, -(boardD / 2 + 0.55)],
    [-(boardW / 2 + 0.55), boardD / 2 + 0.55],
    [boardW / 2 + 0.55, boardD / 2 + 0.55],
  ] as const) {
    const post = new THREE.Mesh(postGeo, postMat);
    post.position.set(x, 0.35, z);
    scene.add(post);
  }

  const bodyGeo = new RoundedBoxGeometry(0.78, BODY_H, 0.78, 2, 0.14);
  // Un material por color: el brillo neón tiene que conservar el color del jugador.
  const bodyMeshes = new Map<string, THREE.InstancedMesh>();
  const bodyMeshFor = (hex: string) => {
    const key = hex.toLowerCase();
    const existing = bodyMeshes.get(key);
    if (existing) return existing;
    const material = new THREE.MeshStandardMaterial({
      color: hex,
      roughness: 0.38,
      metalness: 0.08,
      emissive: hex,
      emissiveIntensity: 0.28,
    });
    const mesh = new THREE.InstancedMesh(bodyGeo, material, MAX_SEGMENTS);
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.count = 0;
    scene.add(mesh);
    bodyMeshes.set(key, mesh);
    return mesh;
  };
  for (const color of SNAKE_COLORS) bodyMeshFor(color.hex);

  const headGeo = new RoundedBoxGeometry(0.96, HEAD_H, 0.96, 3, 0.18);
  const eyeWhite = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.35 });
  const eyePupil = new THREE.MeshStandardMaterial({ color: 0x07071a, roughness: 0.4 });
  const eyeGeo = new THREE.SphereGeometry(0.16, 12, 10);
  const pupilGeo = new THREE.SphereGeometry(0.08, 10, 8);
  const heads = Array.from({ length: MAX_HEADS }, () => {
    const group = new THREE.Group();
    const mesh = new THREE.Mesh(
      headGeo,
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        roughness: 0.28,
        metalness: 0.1,
        emissive: 0xffffff,
        emissiveIntensity: 0.42,
      })
    );
    mesh.castShadow = true;
    const eyeL = new THREE.Group();
    const eyeR = new THREE.Group();
    eyeL.add(new THREE.Mesh(eyeGeo, eyeWhite), new THREE.Mesh(pupilGeo, eyePupil));
    eyeR.add(new THREE.Mesh(eyeGeo, eyeWhite), new THREE.Mesh(pupilGeo, eyePupil));
    eyeL.children[1].position.set(0, 0.02, 0.08);
    eyeR.children[1].position.set(0, 0.02, 0.08);
    group.add(mesh, eyeL, eyeR);
    group.visible = false;
    scene.add(group);
    return { group, mesh, eyeL, eyeR };
  });

  const foodGeo = new THREE.SphereGeometry(0.28, 16, 12);
  const foods = Array.from({ length: MAX_FOOD }, () => {
    const mesh = new THREE.Mesh(
      foodGeo,
      new THREE.MeshStandardMaterial({
        color: 0xfde68a,
        emissive: 0xfbbf24,
        emissiveIntensity: 1.05,
        roughness: 0.25,
      })
    );
    mesh.castShadow = true;
    mesh.visible = false;
    scene.add(mesh);
    return mesh;
  });

  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  const bloom = new UnrealBloomPass(new THREE.Vector2(1, 1), 0.38, 0.32, 0.55);
  composer.addPass(bloom);
  composer.addPass(new OutputPass());

  const dummy = new THREE.Object3D();
  const shade = new THREE.Color();

  let viewW = 1;
  let viewH = 1;
  let prevTick = -1;
  let tickAt = 0;
  let prevBodies = new Map<string, Pose[]>();

  const fitCamera = () => {
    const aspect = viewW / Math.max(1, viewH);
    camera.aspect = aspect;
    const corners = [
      new THREE.Vector3(-(boardW / 2 + 1.4), 0, -(boardD / 2 + 1.4)),
      new THREE.Vector3(boardW / 2 + 1.4, 0, -(boardD / 2 + 1.4)),
      new THREE.Vector3(-(boardW / 2 + 1.4), 0, boardD / 2 + 1.4),
      new THREE.Vector3(boardW / 2 + 1.4, 0, boardD / 2 + 1.4),
      new THREE.Vector3(-(boardW / 2 + 1.4), 1.1, -(boardD / 2 + 1.4)),
      new THREE.Vector3(boardW / 2 + 1.4, 1.1, boardD / 2 + 1.4),
    ];
    // Un poco más alta: el tablero usa el alto de la pantalla y se sigue viendo el volumen.
    const dir = new THREE.Vector3(0, 0.7, 0.78).normalize();
    let dist = 46;
    for (let i = 0; i < 40; i++) {
      camera.position.copy(dir).multiplyScalar(dist);
      camera.lookAt(0, 0.15, 0);
      camera.updateProjectionMatrix();
      camera.updateMatrixWorld();
      let extent = 0;
      for (const corner of corners) {
        const projected = corner.clone().project(camera);
        extent = Math.max(extent, Math.abs(projected.x), Math.abs(projected.y));
      }
      if (extent > 0.94) dist *= 1.04;
      else if (extent < 0.9) dist *= 0.96;
      else break;
    }
    camera.updateProjectionMatrix();
  };

  const resize = (width: number, height: number) => {
    viewW = Math.max(1, width);
    viewH = Math.max(1, height);
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    renderer.setPixelRatio(dpr);
    renderer.setSize(viewW, viewH, false);
    composer.setPixelRatio(dpr);
    composer.setSize(viewW, viewH);
    bloom.setSize(viewW * dpr, viewH * dpr);
    fitCamera();
  };

  const snapshot = (state: GameState) => {
    prevBodies = new Map(state.snakes.map((snake) => [snake.id, snake.body.map((p) => ({ x: p.x, y: p.y }))]));
  };

  const render = (state: GameState | null, colors: Map<string, string>, time: number) => {
    if (state && state.tick !== prevTick) {
      // El cuadro anterior queda como origen del deslizamiento hacia la celda nueva.
      if (prevTick < 0) snapshot(state);
      tickAt = time;
      prevTick = state.tick;
    }
    const blend = state && prevTick >= 0 ? ease(Math.min(1, (time - tickAt) / TICK_MS)) : 1;

    let used = 0;
    let headIndex = 0;
    for (const mesh of bodyMeshes.values()) mesh.count = 0;
    if (state) {
      for (const snake of state.snakes) {
        if (!snake.alive || headIndex >= MAX_HEADS) continue;
        const hex = colors.get(snake.id) ?? "#ffffff";
        const previous = prevBodies.get(snake.id);
        const headPose = poseAt(snake.body, previous, 0, blend);
        const headWorld = cellToWorld(headPose.x, headPose.y, state.width, state.height);
        const rig = heads[headIndex++];
        rig.group.visible = true;
        rig.group.position.set(headWorld.x, HEAD_H / 2, headWorld.z);
        const mat = rig.mesh.material as THREE.MeshStandardMaterial;
        mat.color.set(hex);
        mat.emissive.set(hex);
        const shift = EYE_SHIFT[snake.dir];
        const spread = EYE_SPREAD[snake.dir];
        // Los ojos van encima de la cabeza para que se lean desde la cámara inclinada.
        const eyeY = HEAD_H / 2 + 0.02;
        rig.eyeL.position.set(shift.x * 1.5 - spread.x, eyeY, shift.z * 1.5 - spread.z);
        rig.eyeR.position.set(shift.x * 1.5 + spread.x, eyeY, shift.z * 1.5 + spread.z);
        rig.eyeL.rotation.set(0, 0, 0);
        rig.eyeR.rotation.set(0, 0, 0);
        rig.eyeL.children[1].position.set(shift.x * 0.08, 0.03, shift.z * 0.08);
        rig.eyeR.children[1].position.set(shift.x * 0.08, 0.03, shift.z * 0.08);

        const bodies = bodyMeshFor(hex);
        for (let i = 1; i < snake.body.length && used < MAX_SEGMENTS; i++) {
          const pose = poseAt(snake.body, previous, i, blend);
          const world = cellToWorld(pose.x, pose.y, state.width, state.height);
          const fade = 0.72 + 0.28 * (1 - i / snake.body.length);
          dummy.position.set(world.x, BODY_H / 2, world.z);
          dummy.scale.setScalar(0.94 + 0.06 * fade);
          dummy.rotation.set(0, 0, 0);
          dummy.updateMatrix();
          const slot = bodies.count;
          bodies.setMatrixAt(slot, dummy.matrix);
          shade.set(hex).multiplyScalar(fade);
          bodies.setColorAt(slot, shade);
          bodies.count = slot + 1;
          used++;
        }
      }

      for (let i = 0; i < foods.length; i++) {
        const food = state.food[i];
        const mesh = foods[i];
        if (!food) {
          mesh.visible = false;
          continue;
        }
        const world = cellToWorld(food.x, food.y, state.width, state.height);
        const pulse = 1 + Math.sin(time / 180) * 0.08;
        mesh.visible = true;
        mesh.position.set(world.x, 0.42 + Math.sin(time / 220 + i) * 0.06, world.z);
        mesh.scale.setScalar(pulse);
      }
    }

    for (let i = headIndex; i < heads.length; i++) heads[i].group.visible = false;
    if (!state) for (const mesh of foods) mesh.visible = false;

    for (const mesh of bodyMeshes.values()) {
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    }

    // Cuando el deslizamiento termina, estas posiciones pasan a ser el origen del siguiente tick.
    if (state && blend >= 1) snapshot(state);
    composer.render();
  };

  const dispose = () => {
    composer.dispose();
    renderer.dispose();
    const disposed = new Set<THREE.Material>();
    scene.traverse((obj) => {
      if (!(obj instanceof THREE.Mesh) && !(obj instanceof THREE.LineSegments)) return;
      obj.geometry.dispose();
      const material = obj.material;
      const list = Array.isArray(material) ? material : [material];
      for (const item of list) {
        if (disposed.has(item)) continue;
        disposed.add(item);
        item.dispose();
      }
    });
  };

  return { resize, render, dispose };
}

function poseAt(body: Point[], previous: Pose[] | undefined, index: number, blend: number): Pose {
  const current = body[index];
  const prior = previous?.[index] ?? previous?.[index - 1];
  if (!prior || blend >= 1) return current;
  return lerpPose(prior, current, blend);
}
