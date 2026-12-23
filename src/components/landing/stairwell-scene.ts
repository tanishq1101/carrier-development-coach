import {
  BackSide,
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  Color,
  Curve,
  CylinderGeometry,
  DirectionalLight,
  DoubleSide,
  ExtrudeGeometry,
  Fog,
  HemisphereLight,
  InstancedMesh,
  MathUtils,
  Matrix4,
  NeutralToneMapping,
  Mesh,
  MeshStandardMaterial,
  PCFShadowMap,
  PerspectiveCamera,
  PMREMGenerator,
  PointLight,
  Quaternion,
  RepeatWrapping,
  Scene,
  Shape,
  SRGBColorSpace,
  TubeGeometry,
  Vector3,
  WebGLRenderer,
} from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";

/**
 * A spiral staircase round a newel post, inside a stairwell painted in two tones.
 * Twenty treads make one turn, four per stage. `setProgress(p)` moves the camera from
 * p = 0 (the bottom of a floor) to p = 1 (the same view, one floor up).
 */

const PER_TURN = 20;
const PER_STAGE = PER_TURN / 5;
const RISE = 0.27;
const FLOOR = PER_TURN * RISE;
const BELOW = 1.4; // turns built below the start
const TURNS = 4.4;
const STEP = (Math.PI * 2) / PER_TURN;
const INNER = 0.3;
const OUTER = 2.55;
const WALL = 7.4;

type Palette = { wall: string; dado: string; tread: string; done: string; brass: string; fog: string; sky: string; ground: string; key: number; fill: number };
const LIGHT: Palette = { wall: "#f1f5f1", dado: "#12594a", tread: "#f3f1e8", done: "#1f7a65", brass: "#eaa81c", fog: "#eff3f0", sky: "#ffffff", ground: "#cfe0d7", key: 3.9, fill: 1.35 };
const DARK: Palette = { wall: "#3a5f53", dado: "#0f3a30", tread: "#b4c4bc", done: "#2a8a74", brass: "#ffae34", fog: "#0c1f19", sky: "#a9cdbf", ground: "#2f5b4e", key: 2.1, fill: 0.8 };

/** Height of the stair at an angle. */
const heightAt = (angle: number) => (angle / STEP) * RISE;

class Helix extends Curve<Vector3> {
  constructor(
    private radius: number,
    private from: number,
    private to: number,
    private lift: number,
  ) {
    super();
  }
  override getPoint(t: number, target = new Vector3()) {
    const a = MathUtils.lerp(this.from, this.to, t);
    return target.set(Math.cos(a) * this.radius, heightAt(a) + this.lift, -Math.sin(a) * this.radius);
  }
}

/** A band that climbs with the stair: the painted dado on the wall, or the string under the treads. */
function ribbon(radius: number, from: number, to: number, low: number, high: number) {
  const n = Math.ceil((to - from) / 0.05);
  const position = new Float32Array((n + 1) * 6);
  const normal = new Float32Array((n + 1) * 6);
  const index: number[] = [];
  for (let i = 0; i <= n; i++) {
    const a = from + ((to - from) * i) / n;
    const [x, z] = [Math.cos(a), -Math.sin(a)];
    [low, high].forEach((lift, k) => {
      position.set([x * radius, heightAt(a) + lift, z * radius], i * 6 + k * 3);
      normal.set([-x, 0, -z], i * 6 + k * 3);
    });
    if (i < n) index.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
  }
  const g = new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(position, 3));
  g.setAttribute("normal", new BufferAttribute(normal, 3));
  g.setIndex(index);
  return g;
}

function treadGeometry() {
  const s = new Shape();
  const span = STEP * 1.16; // each tread tucks a little under the next
  s.absarc(0, 0, OUTER, 0, span, false);
  s.absarc(0, 0, INNER, span, 0, true);
  const g = new ExtrudeGeometry(s, { depth: 0.09, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 1, curveSegments: 8 });
  g.rotateX(-Math.PI / 2);
  return g;
}

/** Terrazzo: pale stone with chips of the palette in it. Drawn once, tiled over every tread. */
function terrazzo() {
  const size = 512;
  const c = document.createElement("canvas");
  c.width = c.height = size;
  const g = c.getContext("2d")!;
  g.fillStyle = "#fdfdfb";
  g.fillRect(0, 0, size, size);
  let seed = 7;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const chips = ["#b9c8c0", "#d7cdb4", "#8fa89d", "#e2dccb", "#c7a868", "#a7b6af"];
  for (let i = 0; i < 620; i++) {
    const [x, y, r] = [random() * size, random() * size, 1.5 + random() ** 3 * 11];
    const turn = random() * Math.PI;
    g.fillStyle = chips[Math.floor(random() * chips.length)];
    g.globalAlpha = 0.5 + random() * 0.45;
    // Drawn again on the far side when a chip crosses an edge, so the tile has no seams.
    for (const dx of [-size, 0, size])
      for (const dy of [-size, 0, size]) {
        if (x + dx < -14 || x + dx > size + 14 || y + dy < -14 || y + dy > size + 14) continue;
        g.beginPath();
        for (let k = 0; k < 5; k++) {
          const a = turn + (k / 5) * Math.PI * 2;
          const d = r * (0.75 + 0.25 * Math.sin(k * 2.4 + turn));
          g.lineTo(x + dx + Math.cos(a) * d, y + dy + Math.sin(a) * d * 0.8);
        }
        g.fill();
      }
  }
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  t.wrapS = t.wrapT = RepeatWrapping;
  t.repeat.set(0.62, 0.62);
  t.anisotropy = 8;
  return t;
}

export type Stairwell = { setProgress(p: number, jump?: boolean): void; setStage(stage: number): void; setDark(dark: boolean): void; setActive(on: boolean): void; dispose(): void };

export function createStairwell(canvas: HTMLCanvasElement, opts: { still: boolean; dark: boolean }): Stairwell {
  const renderer = new WebGLRenderer({ canvas, antialias: true, powerPreference: "low-power" });
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.toneMapping = NeutralToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;
  renderer.shadowMap.autoUpdate = false; // nothing that casts a shadow moves

  const scene = new Scene();
  scene.fog = new Fog(LIGHT.fog, 13, 38);
  // Something for the brass and the polished stone to reflect.
  const pmrem = new PMREMGenerator(renderer);
  const surroundings = pmrem.fromScene(new RoomEnvironment(), 0.04);
  pmrem.dispose();
  scene.environment = surroundings.texture;
  const camera = new PerspectiveCamera(46, 1, 0.1, 60);

  const from = -BELOW * Math.PI * 2;
  const to = (TURNS - BELOW) * Math.PI * 2;
  const material = (color: string, roughness = 0.85, more = {}) => new MeshStandardMaterial({ color, roughness, metalness: 0, ...more });
  const wallMat = material(LIGHT.wall, 0.95, { side: DoubleSide });
  const dadoMat = material(LIGHT.dado, 0.55, { side: DoubleSide });
  const brassMat = material(LIGHT.brass, 0.28, { metalness: 0.75, side: DoubleSide });
  const stringMat = material(LIGHT.dado, 0.6, { side: DoubleSide });
  const postMat = material(LIGHT.tread, 0.7);
  const railMat = material(LIGHT.dado, 0.45);
  const stone = terrazzo();
  const treadMat = material("#ffffff", 0.42, { map: stone });
  const disposables: { dispose(): void }[] = [renderer, stone, surroundings, wallMat, dadoMat, brassMat, stringMat, postMat, railMat, treadMat];
  const add = (g: BufferGeometry, m: MeshStandardMaterial, cast = false, receive = true) => {
    const mesh = new Mesh(g, m);
    mesh.castShadow = cast;
    mesh.receiveShadow = receive;
    scene.add(mesh);
    disposables.push(g);
    return mesh;
  };

  const height = heightAt(to) - heightAt(from) + FLOOR * 3;
  const middle = (heightAt(to) + heightAt(from)) / 2;
  const shell = add(new CylinderGeometry(WALL + 0.02, WALL + 0.02, height, 96, 1, true), wallMat);
  shell.position.y = middle;
  wallMat.side = BackSide;
  // The dado starts half a turn away, so the line passes behind the stair at eye level.
  const out = Math.PI * 2;
  add(ribbon(WALL, from - out, to + out, -1.35, 0.55), dadoMat);
  add(ribbon(WALL - 0.01, from - out, to + out, 0.55, 0.62), brassMat);

  const post = add(new CylinderGeometry(INNER * 0.72, INNER * 0.72, height, 32), postMat, true);
  post.position.y = middle;
  add(ribbon(OUTER + 0.02, from, to, -0.24, 0.12), stringMat, true);
  add(new TubeGeometry(new Helix(OUTER - 0.08, from, to, 1.02), 900, 0.046, 12), brassMat, true);

  const count = Math.round((to - from) / STEP);
  const treadGeo = treadGeometry();
  const treads = new InstancedMesh(treadGeo, treadMat, count);
  const rodGeo = new CylinderGeometry(0.014, 0.014, 0.98, 6);
  const rods = new InstancedMesh(rodGeo, railMat, count * 2);
  // A brass strip along the front edge of every tread.
  const nosingGeo = new BoxGeometry(OUTER - INNER - 0.12, 0.022, 0.05);
  const nosings = new InstancedMesh(nosingGeo, brassMat, count);
  disposables.push(treadGeo, rodGeo, nosingGeo);
  const up = new Vector3(0, 1, 0);
  const m = new Matrix4();
  const q = new Quaternion();
  const one = new Vector3(1, 1, 1);
  for (let i = 0; i < count; i++) {
    const a = from + i * STEP;
    m.compose(new Vector3(0, heightAt(a), 0), q.setFromAxisAngle(up, a), one);
    treads.setMatrixAt(i, m);
    const mid = (OUTER + INNER) / 2;
    m.compose(new Vector3(Math.cos(a) * mid - Math.sin(a) * 0.035, heightAt(a) + 0.104, -Math.sin(a) * mid - Math.cos(a) * 0.035), q.setFromAxisAngle(up, a), one);
    nosings.setMatrixAt(i, m);
    for (let k = 0; k < 2; k++) {
      const b = a + (k + 0.5) * (STEP / 2);
      m.compose(new Vector3(Math.cos(b) * (OUTER - 0.08), heightAt(b) + 0.54, -Math.sin(b) * (OUTER - 0.08)), q.identity(), one);
      rods.setMatrixAt(i * 2 + k, m);
    }
  }
  treads.castShadow = treads.receiveShadow = true;
  rods.castShadow = true;
  nosings.receiveShadow = true;
  scene.add(treads, rods, nosings);

  const hemi = new HemisphereLight(LIGHT.sky, LIGHT.ground, LIGHT.fill);
  const sun = new DirectionalLight("#fff6e4", LIGHT.key);
  sun.position.set(3.2, heightAt(Math.PI * 2) + 15, 3.4);
  sun.target.position.set(0, FLOOR * 0.5, 0);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -8, right: 8, top: 12, bottom: -12, near: 1, far: 42 });
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 0.03;
  const lamp = new PointLight("#ffe2b0", 0, 5, 1.6);
  scene.add(hemi, sun, sun.target, lamp);

  /* State */
  let palette = opts.dark ? DARK : LIGHT;
  let stage = -1;
  let target = 0;
  let current = 0;
  let active = true;
  let frame = 0;
  let last = 0;
  const tint = Array.from({ length: count }, () => new Color(palette.tread));
  const goal = tint.map((c) => c.clone());
  const first = Math.round(-from / STEP); // index of the tread at angle 0

  const setGoals = () => {
    for (let i = 0; i < count; i++) {
      const n = i - first; // treads from the start of this cycle
      const s = Math.floor(n / PER_STAGE);
      const colour = n >= 0 && n < PER_TURN && s === stage ? palette.brass : n < 0 || (n < PER_TURN && s < stage) || stage > 4 && n < PER_TURN ? palette.done : palette.tread;
      goal[i].set(colour);
    }
  };
  const paint = (k: number) => {
    let moving = false;
    for (let i = 0; i < count; i++) {
      if (tint[i].equals(goal[i])) continue;
      tint[i].lerp(goal[i], k);
      if (Math.abs(tint[i].r - goal[i].r) + Math.abs(tint[i].g - goal[i].g) + Math.abs(tint[i].b - goal[i].b) < 0.01) tint[i].copy(goal[i]);
      else moving = true;
      treads.setColorAt(i, tint[i]);
    }
    if (treads.instanceColor) treads.instanceColor.needsUpdate = true;
    return moving;
  };

  const eye = new Vector3();
  const look = new Vector3();
  const place = (p: number) => {
    const portrait = camera.aspect < 0.95;
    const wide = camera.aspect > 1.35;
    const angle = p * Math.PI * 2 + STEP * 2;
    const y = p * FLOOR;
    // At both ends of the turn the camera sits low and looks up the well. In between it levels off.
    const ends = Math.pow(Math.abs(Math.cos(p * Math.PI)), 5);
    const radius = MathUtils.lerp(portrait ? 6.9 : wide ? 6.1 : 6.4, 4.9, ends);
    eye.set(Math.cos(angle) * radius, y + MathUtils.lerp(2.35, -0.55, ends), -Math.sin(angle) * radius);
    look.set(Math.cos(angle) * MathUtils.lerp(0.5, 0.2, ends), y + MathUtils.lerp(0.95, 3.5, ends), -Math.sin(angle) * MathUtils.lerp(0.5, 0.2, ends));
    camera.position.copy(eye);
    camera.lookAt(look);
    lamp.position.set(Math.cos(angle) * 1.7, y + 1.1, -Math.sin(angle) * 1.7);
  };

  const applyPalette = () => {
    wallMat.color.set(palette.wall);
    dadoMat.color.set(palette.dado);
    stringMat.color.set(palette === DARK ? "#0f3d32" : palette.dado);
    railMat.color.set(palette === DARK ? "#c9d9d1" : palette.dado);
    postMat.color.set(palette.tread);
    brassMat.color.set(palette.brass);
    hemi.color.set(palette.sky);
    hemi.groundColor.set(palette.ground);
    hemi.intensity = palette.fill;
    scene.environmentIntensity = palette === DARK ? 0.35 : 0.55;
    sun.intensity = palette.key;
    sun.color.set(palette === DARK ? "#cfe6ff" : "#fff6e4");
    (scene.fog as Fog).color.set(palette.fog);
    renderer.setClearColor(palette.fog);
    setGoals();
  };

  const draw = (now: number) => {
    frame = 0;
    const dt = Math.min(0.05, last ? (now - last) / 1000 : 0.016);
    last = now;
    const k = opts.still ? 1 : 1 - Math.exp(-dt * 7);
    current += (target - current) * k;
    if (Math.abs(target - current) < 0.0004) current = target;
    const painting = paint(opts.still ? 1 : 1 - Math.exp(-dt * 8));
    const glow = stage >= 0 && stage < 5 ? (palette === DARK ? 6 : 1.4) : 0;
    lamp.intensity += (glow - lamp.intensity) * k;
    place(current);
    renderer.render(scene, camera);
    if (current !== target || painting || Math.abs(glow - lamp.intensity) > 0.05) request();
    else last = 0;
  };
  const request = () => {
    if (active && !frame) frame = requestAnimationFrame(draw);
  };

  const resize = () => {
    const { clientWidth: w, clientHeight: h } = canvas;
    if (!w || !h) return;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, w < 700 ? 1.75 : 2));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.fov = camera.aspect < 0.95 ? 50 : 46;
    // On a wide canvas the words sit on the left, so the stair is moved to the right of them.
    if (camera.aspect > 1.2 && w >= 1024) camera.setViewOffset(w, h, -w * 0.215, 0, w, h);
    else camera.clearViewOffset();
    camera.updateProjectionMatrix();
    request();
  };
  const watch = new ResizeObserver(resize);
  watch.observe(canvas);

  applyPalette();
  for (let i = 0; i < count; i++) {
    tint[i].copy(goal[i]);
    treads.setColorAt(i, tint[i]);
  }
  renderer.shadowMap.needsUpdate = true;
  resize();

  return {
    setProgress(p, jump = false) {
      target = MathUtils.clamp(p, 0, 1);
      if (jump) current = target;
      request();
    },
    setStage(next) {
      if (next === stage) return;
      stage = next;
      setGoals();
      request();
    },
    setDark(dark) {
      palette = dark ? DARK : LIGHT;
      applyPalette();
      request();
    },
    setActive(on) {
      active = on;
      if (on) request();
      else if (frame) {
        cancelAnimationFrame(frame);
        frame = 0;
        last = 0;
      }
    },
    dispose() {
      active = false;
      cancelAnimationFrame(frame);
      watch.disconnect();
      treads.dispose();
      rods.dispose();
      nosings.dispose();
      sun.shadow.map?.dispose();
      for (const d of disposables) d.dispose();
    },
  };
}
