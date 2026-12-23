import {
  BoxGeometry,
  BufferGeometry,
  CanvasTexture,
  CatmullRomCurve3,
  CircleGeometry,
  Color,
  CylinderGeometry,
  DirectionalLight,
  ExtrudeGeometry,
  Group,
  HemisphereLight,
  InstancedMesh,
  MathUtils,
  Matrix4,
  Mesh,
  MeshStandardMaterial,
  NeutralToneMapping,
  Object3D,
  PCFShadowMap,
  PerspectiveCamera,
  PMREMGenerator,
  PointLight,
  Raycaster,
  RepeatWrapping,
  Scene,
  ShadowMaterial,
  Shape,
  SphereGeometry,
  SRGBColorSpace,
  TubeGeometry,
  Vector2,
  Vector3,
  WebGLRenderer,
} from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";

/**
 * The mark as a building: five flights of solid steps turning round a post, each reaching further out
 * and higher than the last. One flight is one stage. Its lit treads are how much of that stage is done,
 * and the brass ball stands where the person is. Nothing here draws unless something changed.
 */

export const TREADS = 6; // per flight
const FLIGHTS = 5;
const COUNT = TREADS * FLIGHTS;
const RISE = 0.085;
const BASE = 0.2;
const INNER = 0.62;
const GAP = 0.05; // radians between flights
const TURN = (Math.PI * 2) / FLIGHTS;
const STEP = (TURN - GAP) / TREADS;
/** Where the first tread starts. The drop from the last flight to the first faces the camera, a little to the right. */
const START = -Math.PI * 0.33;
const BALL = 0.125;

const outer = (i: number) => 2.05 + (i / (COUNT - 1)) * 1.15;
const top = (i: number) => BASE + (i + 1) * RISE;
/** Clockwise from above, like the drawing. */
const angle = (i: number) => START - Math.floor(i / TREADS) * TURN - (i % TREADS) * STEP;
const on = (i: number, r: number, lift = 0) => {
  const a = angle(i) - STEP / 2;
  return new Vector3(Math.cos(a) * r, top(i) + lift, -Math.sin(a) * r);
};
const spot = (i: number) => on(i, MathUtils.lerp(INNER, outer(i), 0.62), BALL + 0.012);

export type Tone = "banner" | "light" | "dark";
type Palette = { stone: string; done: string; now: string; post: string; rail: string; sky: string; ground: string; fill: number; key: number; env: number; shadow: number };
const PALETTE: Record<Tone, Palette> = {
  banner: { stone: "#8fb3a7", done: "#2c9478", now: "#f0ac27", post: "#eef3ee", rail: "#efb13a", sky: "#d9efe6", ground: "#123c31", fill: 0.75, key: 3, env: 0.32, shadow: 0.42 },
  light: { stone: "#a9c0b5", done: "#1f7a65", now: "#e39a12", post: "#12594a", rail: "#c98a10", sky: "#f4faf7", ground: "#7d998c", fill: 0.85, key: 2.5, env: 0.28, shadow: 0.26 },
  dark: { stone: "#8fa79d", done: "#2a8a74", now: "#ffae34", post: "#d9e6df", rail: "#efb13a", sky: "#a9cdbf", ground: "#2f5b4e", fill: 0.7, key: 2.3, env: 0.3, shadow: 0.5 },
};

export type TreadState = "open" | "done" | "now";
export type Place = { x: number; y: number };
export type Tower = {
  /** The state each tread ends in. With `follow`, a tread changes as the ball passes it, and the rest wait. */
  setTreads(states: TreadState[], follow?: boolean): void;
  /** Moves the ball through these treads. Neighbours are stepped, anything further is a leap. */
  walk(path: number[], jump?: boolean): void;
  setHover(flight: number): void;
  setTone(tone: Tone): void;
  setActive(on: boolean): void;
  /** Leans the view with the pointer, -1 to 1 each way. */
  lean(x: number, y: number): void;
  /** The flight under a point given from -1 to 1, or -1. */
  pick(x: number, y: number): number;
  dispose(): void;
};

function sector(from: number, to: number, rIn: number, rOut: number, height: number) {
  const s = new Shape();
  s.absarc(0, 0, rOut, from, to, false);
  s.absarc(0, 0, rIn, to, from, true);
  const g = new ExtrudeGeometry(s, { depth: height, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 2, curveSegments: 10 });
  g.rotateX(-Math.PI / 2);
  return g;
}

/** Fine speckle, so large faces read as stone and not as plastic. */
function speckle() {
  const size = 256;
  const c = document.createElement("canvas");
  c.width = c.height = size;
  const g = c.getContext("2d")!;
  g.fillStyle = "#fff";
  g.fillRect(0, 0, size, size);
  let seed = 11;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 900; i++) {
    g.globalAlpha = 0.1 + random() * 0.22;
    g.fillStyle = random() > 0.35 ? "#33453d" : "#c08a1c";
    g.beginPath();
    g.arc(random() * size, random() * size, 0.5 + random() ** 3 * 2.6, 0, Math.PI * 2);
    g.fill();
  }
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  t.wrapS = t.wrapT = RepeatWrapping;
  t.anisotropy = 4;
  return t;
}

export function createTower(canvas: HTMLCanvasElement, opts: { still: boolean; tone: Tone; onPlace?: (labels: Place[]) => void }): Tower {
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "low-power" });
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.toneMapping = NeutralToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;
  const scene = new Scene();
  const pmrem = new PMREMGenerator(renderer);
  const surroundings = pmrem.fromScene(new RoomEnvironment(), 0.04);
  pmrem.dispose();
  scene.environment = surroundings.texture;
  const camera = new PerspectiveCamera(26, 1, 0.1, 80);

  const stone = speckle();
  const trash: { dispose(): void }[] = [renderer, surroundings, stone];
  const keep = <T extends { dispose(): void }>(x: T) => (trash.push(x), x);
  const mat = (roughness: number, metalness = 0) => keep(new MeshStandardMaterial({ roughness, metalness }));
  const postMat = mat(0.5);
  const railMat = mat(0.28, 0.75);
  const ballMat = mat(0.2, 0.85);
  const groundMat = keep(new ShadowMaterial({ transparent: true }));

  const mesh = (g: BufferGeometry, m: MeshStandardMaterial | ShadowMaterial, parent: Object3D = scene) => {
    const x = new Mesh(keep(g), m);
    x.castShadow = m !== groundMat;
    x.receiveShadow = true;
    parent.add(x);
    return x;
  };

  const ground = mesh(new CircleGeometry(9, 64).rotateX(-Math.PI / 2), groundMat);
  ground.position.y = -0.002;
  const highest = top(COUNT - 1);
  const post = mesh(new CylinderGeometry(0.27, 0.3, highest + 0.22, 40), postMat);
  post.position.y = (highest + 0.22) / 2;
  const cap = mesh(new CylinderGeometry(0.34, 0.31, 0.09, 40), railMat);
  cap.position.y = highest + 0.26;

  const flights = Array.from({ length: FLIGHTS }, () => {
    const g = new Group();
    scene.add(g);
    return g;
  });
  const treads: { mat: MeshStandardMaterial; goal: Color }[] = [];
  const edgeGeo = keep(new BoxGeometry(1, 0.02, 0.026));
  for (let i = 0; i < COUNT; i++) {
    const f = flights[Math.floor(i / TREADS)];
    const m = keep(new MeshStandardMaterial({ roughness: 0.5, map: stone }));
    const a = angle(i);
    mesh(sector(a - STEP, a, INNER, outer(i), top(i)), m, f).userData.flight = Math.floor(i / TREADS);
    treads.push({ mat: m, goal: new Color() });
    // The brass strip you see on the front edge of a real step.
    const length = outer(i) - INNER - 0.1;
    const edge = new Mesh(edgeGeo, railMat);
    const mid = (outer(i) + INNER) / 2;
    edge.scale.x = length;
    edge.position.set(Math.cos(a) * mid + Math.sin(a) * -0.03, top(i) + 0.018, -Math.sin(a) * mid + Math.cos(a) * -0.03 * -1);
    edge.rotation.y = a;
    f.add(edge);
  }
  // Handrail and balusters along the outside of each flight.
  const rodGeo = keep(new CylinderGeometry(0.011, 0.011, 0.42, 6));
  const one = new Vector3(1, 1, 1);
  flights.forEach((f, n) => {
    const at = Array.from({ length: TREADS }, (_, k) => on(n * TREADS + k, outer(n * TREADS + k) - 0.07));
    mesh(new TubeGeometry(new CatmullRomCurve3(at.map((p) => p.clone().setY(p.y + 0.42))), 40, 0.024, 10), railMat, f);
    const rods = new InstancedMesh(rodGeo, railMat, TREADS);
    at.forEach((p, k) => rods.setMatrixAt(k, new Matrix4().compose(p.clone().setY(p.y + 0.21), rods.quaternion, one)));
    rods.castShadow = true;
    f.add(rods);
    trash.push(rods);
  });

  const ball = mesh(new SphereGeometry(BALL, 32, 20), ballMat);
  const glow = new PointLight("#ffd48a", 0, 3.2, 1.7);
  ball.add(glow);
  glow.position.y = 0.4;

  const hemi = new HemisphereLight();
  const sun = new DirectionalLight("#fff4df", 3);
  sun.position.set(-4.5, 8.5, 5);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -5, right: 5, top: 5, bottom: -5, near: 1, far: 22 });
  sun.shadow.bias = -0.0005;
  sun.shadow.normalBias = 0.025;
  sun.shadow.radius = 5;
  scene.add(hemi, sun);

  /* State */
  let tone = PALETTE[opts.tone];
  let states: TreadState[] = Array(COUNT).fill("open");
  let shown: TreadState[] = [...states];
  let follow = false;
  let hover = -1;
  let active = true;
  let frame = 0;
  let last = 0;
  let path: number[] = [0];
  let leg = 0; // how far along the path, in legs
  const lean = new Vector2();
  const leaning = new Vector2();
  const lift = Array(FLIGHTS).fill(0) as number[];
  let entrance = opts.still ? 1 : 0;

  const colour = () => {
    treads.forEach((t, i) => t.goal.set(shown[i] === "done" ? tone.done : shown[i] === "now" ? tone.now : tone.stone));
  };
  const applyTone = () => {
    postMat.color.set(tone.post);
    railMat.color.set(tone.rail);
    ballMat.color.set(tone.now);
    hemi.color.set(tone.sky);
    hemi.groundColor.set(tone.ground);
    hemi.intensity = tone.fill;
    sun.intensity = tone.key;
    scene.environmentIntensity = tone.env;
    groundMat.opacity = tone.shadow;
    colour();
  };
  const reach = () => {
    // Treads take their colour when the ball gets to them.
    const passed = new Set(path.slice(0, Math.floor(leg) + 1));
    shown = follow ? states.map((s, i) => (passed.has(i) || leg >= path.length - 1 ? s : "open")) : [...states];
    colour();
  };

  const target = new Vector3(0, 0.95, 0);
  const point = new Vector3();
  const place = () => {
    const portrait = camera.aspect < 1;
    const elevation = MathUtils.degToRad(35) - lean.y * 0.06 + (1 - entrance) * 0.5;
    const turn = Math.PI / 2 + 0.1 - lean.x * 0.13 + (1 - entrance) * 1.1;
    // Far enough back for the whole model and its labels, whichever side is the tight one.
    const v = Math.tan(MathUtils.degToRad(camera.fov / 2));
    const distance = Math.max(3.1 / v, (portrait ? 4 : 4.3) / (v * camera.aspect));
    camera.position.set(target.x + Math.cos(turn) * Math.cos(elevation) * distance, target.y + Math.sin(elevation) * distance, target.z + Math.sin(turn) * Math.cos(elevation) * distance);
    camera.lookAt(target);
    camera.updateMatrixWorld();
  };
  const label = () => {
    if (!opts.onPlace) return;
    const { clientWidth: w, clientHeight: h } = canvas;
    opts.onPlace(
      flights.map((f, n) => {
        const i = n * TREADS + 3;
        point.copy(on(i, outer(i) + 0.25)).setY(top(i) + 0.5 + f.position.y);
        point.project(camera);
        return { x: ((point.x + 1) / 2) * w, y: ((1 - point.y) / 2) * h };
      }),
    );
  };

  const draw = (now: number) => {
    frame = 0;
    const dt = Math.min(0.05, last ? (now - last) / 1000 : 0.016);
    last = now;
    let busy = false;
    const ease = (from: number, to: number, speed: number) => {
      const next = opts.still ? to : from + (to - from) * (1 - Math.exp(-dt * speed));
      if (Math.abs(to - next) < 0.001) return to;
      busy = true;
      return next;
    };
    entrance = ease(entrance, 1, 2.4);
    lean.set(ease(lean.x, leaning.x, 4), ease(lean.y, leaning.y, 4));
    flights.forEach((f, n) => (f.position.y = lift[n] = ease(lift[n], n === hover ? 0.16 : 0, 11)));

    if (leg < path.length - 1) {
      busy = true;
      const k = Math.floor(leg);
      const far = Math.abs(path[k + 1] - path[k]);
      leg = Math.min(path.length - 1, leg + dt / (far > 2 ? 0.85 : 0.13));
      if (Math.floor(leg) !== k) reach();
    }
    const k = Math.min(path.length - 1, Math.floor(leg));
    const next = Math.min(path.length - 1, k + 1);
    const t = leg - k;
    const [a, b] = [spot(path[k]), spot(path[next])];
    ball.position.lerpVectors(a, b, t);
    // A leap goes round the outside of the post and never through it.
    if (Math.abs(path[next] - path[k]) > 2) {
      const r = MathUtils.lerp(Math.hypot(a.x, a.z), Math.hypot(b.x, b.z), t);
      const from = Math.atan2(a.z, a.x);
      let by = Math.atan2(b.z, b.x) - from;
      by -= Math.PI * 2 * Math.round(by / (Math.PI * 2));
      ball.position.x = Math.cos(from + by * t) * r;
      ball.position.z = Math.sin(from + by * t) * r;
    }
    ball.position.y = MathUtils.lerp(a.y, b.y, t) + Math.sin(Math.PI * t) * (Math.abs(path[next] - path[k]) > 2 ? 1.5 : 0.16) + lift[Math.floor(path[k] / TREADS)];
    glow.intensity = tone === PALETTE.light ? 0.7 : 2.6;

    const speed = opts.still ? 1 : 1 - Math.exp(-dt * 9);
    for (const { mat: m, goal } of treads) {
      if (m.color.equals(goal)) continue;
      m.color.lerp(goal, speed);
      if (Math.abs(m.color.r - goal.r) + Math.abs(m.color.g - goal.g) + Math.abs(m.color.b - goal.b) < 0.008) m.color.copy(goal);
      else busy = true;
    }
    place();
    label();
    renderer.render(scene, camera);
    if (busy) request();
    else last = 0;
  };
  const request = () => {
    if (active && !frame) frame = requestAnimationFrame(draw);
  };

  const resize = () => {
    const { clientWidth: w, clientHeight: h } = canvas;
    if (!w || !h) return;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    request();
  };
  const watch = new ResizeObserver(resize);
  watch.observe(canvas);
  const ray = new Raycaster();
  const pointer = new Vector2();

  applyTone();
  for (const t of treads) t.mat.color.copy(t.goal);
  resize();

  return {
    setTreads(next, following = false) {
      states = next;
      follow = following && !opts.still;
      reach();
      request();
    },
    walk(next, jump = false) {
      path = next.length ? next : [0];
      leg = jump || opts.still ? path.length - 1 : 0;
      reach();
      request();
    },
    setHover(f) {
      if (f === hover) return;
      hover = f;
      request();
    },
    setTone(name) {
      tone = PALETTE[name];
      applyTone();
      request();
    },
    setActive(yes) {
      active = yes;
      if (yes) request();
      else if (frame) {
        cancelAnimationFrame(frame);
        frame = last = 0;
      }
    },
    lean(x, y) {
      if (opts.still) return;
      leaning.set(x, y);
      request();
    },
    pick(x, y) {
      ray.setFromCamera(pointer.set(x, y), camera);
      const hit = ray.intersectObjects(flights, true).find((h) => h.object.userData.flight !== undefined);
      return hit ? (hit.object.userData.flight as number) : -1;
    },
    dispose() {
      active = false;
      cancelAnimationFrame(frame);
      watch.disconnect();
      sun.shadow.map?.dispose();
      for (const x of trash) x.dispose();
    },
  };
}
