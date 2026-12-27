// Gehirn im Glas (three.js). Wird von assets/ts/components/brain-jar.ts nachgeladen.
// Modell: assets/models/brain-jar.glb, gebaut mit blender/brain_jar.py.
import * as THREE from '../../vendor/three/three.module.js';
import { GLTFLoader } from '../../vendor/three/GLTFLoader.js';
import { MeshoptDecoder } from '../../vendor/three/meshopt_decoder.module.js';
import { bubble, CAUSTIC, floor, glass, waterBottom, waterSide, waterTop } from './shaders.js';

const LEVEL = 2.32;
const BRAIN_Y = 1.32;
const BASE_R = 1.0;
const MAX_TILT = 0.13;
const BUBBLES = 44;

const c = (hex) => new THREE.Color(hex);
// [hell, dunkel]
const COLORS = {
  uShallow: [c('#6fb6ff'), c('#4dff2e')],
  uDeep: [c('#3f5cf0'), c('#067a1c')],
  uRim: [c('#9dbbea'), c('#b6ffc0')],
  uEdge: [c('#101a44'), c('#e6ffe9')],
  uSpec: [c('#ffffff'), c('#f2fff2')],
  uShadow: [c('#1f2c55'), c('#000000')],
  key: [c('#fff1e4'), c('#ffe9e6')],
  rim: [c('#7fb2ff'), c('#39ff14')],
  under: [c('#7f8cff'), c('#39ff14')],
};

const lerp = (a, b, t) => a + (b - a) * t;
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const rand = (a, b) => a + Math.random() * (b - a);

/** Gedämpfte Feder, semi-implizit integriert */
class Spring {
  constructor(k, d, x = 0) {
    this.k = k;
    this.d = d;
    this.x = x;
    this.v = 0;
  }
  step(target, dt) {
    this.v += ((target - this.x) * this.k - this.v * this.d) * dt;
    this.x += this.v * dt;
    return this.x;
  }
}

/** Studio-Umgebung für Spiegelungen auf Gehirn und Augen */
function studio(renderer) {
  const s = new THREE.Scene();
  s.background = c('#28304a');
  const box = (color, power, size, pos) => {
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(...size),
      new THREE.MeshBasicMaterial({ color: c(color).multiplyScalar(power), side: THREE.DoubleSide }),
    );
    m.position.set(...pos);
    m.lookAt(0, 0, 0);
    s.add(m);
  };
  box('#ffffff', 9, [3, 5], [-5, 3, 3]);
  box('#ffffff', 4, [6, 6], [0, 7, 0]);
  box('#a9c4ff', 5, [1.5, 6], [6, 1, -1]);
  const pmrem = new THREE.PMREMGenerator(renderer);
  const tex = pmrem.fromScene(s, 0.03).texture;
  pmrem.dispose();
  return tex;
}

/**
 * @param {HTMLCanvasElement} canvas
 * @param {{ model: string, banner: string, dark: boolean, still: boolean }} opts
 */
export async function createBrainJar(canvas, opts) {
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'low-power' });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;

  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  let gltf, bannerTex;
  try {
    [gltf, bannerTex] = await Promise.all([
      loader.loadAsync(opts.model),
      new THREE.TextureLoader().loadAsync(opts.banner),
    ]);
  } catch (e) {
    renderer.dispose();
    throw e;
  }

  const scene = new THREE.Scene();
  scene.environment = studio(renderer);
  const camera = new THREE.PerspectiveCamera(26, 1, 0.1, 50);

  // ---------- gemeinsame Uniforms ----------
  const U = {
    uTime: { value: 0 },
    uGlow: { value: 0 },
    uLevel: { value: LEVEL },
    uChop: { value: 0.012 },
    uSlosh: { value: new THREE.Vector2() },
    uRipples: { value: Array.from({ length: 4 }, () => new THREE.Vector3(0, 0, 9)) },
    uLean: { value: new THREE.Vector2() },
    uLift: { value: 0 },
  };
  for (const k of Object.keys(COLORS)) if (k[0] === 'u' && k !== 'under') U[k] = { value: new THREE.Color() };

  const shader = (src, extra = {}, params = {}) =>
    new THREE.ShaderMaterial({
      vertexShader: src.vertex,
      fragmentShader: src.fragment,
      uniforms: { ...U, ...extra },
      transparent: true,
      depthWrite: false,
      toneMapped: false,
      ...params,
    });

  // ---------- Licht ----------
  const key = new THREE.SpotLight(0xffffff, 150, 0, 0.42, 0.6, 2);
  key.position.set(-2.6, 7.4, 3.6);
  key.target.position.set(0, 1.2, 0);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.camera.near = 4;
  key.shadow.camera.far = 13;
  key.shadow.bias = -0.0006;
  key.shadow.normalBias = 0.012;
  key.shadow.radius = 4;
  const rim = new THREE.DirectionalLight(0xffffff, 3);
  rim.position.set(4, 2.5, -3);
  const under = new THREE.PointLight(0xffffff, 3, 6, 1.6);
  under.position.set(0.3, 0.25, 1.0);
  scene.add(key, key.target, rim);

  // ---------- Modell ----------
  const jar = new THREE.Group();
  scene.add(jar);
  jar.add(under);
  const nodes = new Map();
  gltf.scene.updateMatrixWorld(true);
  gltf.scene.traverse((o) => nodes.set(o.name, o));
  const node = (name) => {
    const o = nodes.get(name);
    if (!o) throw new Error(`brain-jar.glb: "${name}" fehlt`);
    return o;
  };
  const meshes = (o) => {
    const list = [];
    o.traverse((x) => x.isMesh && list.push(x));
    return list;
  };

  // Alles unter Wasser bekommt Kaustik, Tiefenfärbung und (dunkel) leuchtende Furchen
  const underwater = (mat, extraColor = '') => {
    mat.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, { uTime: U.uTime, uGlow: U.uGlow, uShallow: U.uShallow, uDeep: U.uDeep });
      s.vertexShader = s.vertexShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vWP, vWN, vLP;')
        .replace(
          '#include <project_vertex>',
          `#include <project_vertex>
          vLP = position;
          vWP = (modelMatrix * vec4(transformed, 1.0)).xyz;
          vWN = normalize(mat3(modelMatrix) * objectNormal);`,
        );
      s.fragmentShader = s.fragmentShader
        .replace(
          '#include <common>',
          `#include <common>
          uniform float uTime, uGlow; uniform vec3 uShallow, uDeep;
          varying vec3 vWP, vWN, vLP;
          ${CAUSTIC}`,
        )
        .replace('#include <color_fragment>', `#include <color_fragment>\n${extraColor}`)
        .replace(
          '#include <opaque_fragment>',
          `float cst = caustic(vWP.xz * 0.55 + vWP.y * 0.12, uTime * 0.6);
          float topLit = smoothstep(-0.25, 0.8, vWN.y);
          outgoingLight += diffuseColor.rgb * mix(vec3(1.0), uShallow, 0.45) * cst * topLit * 1.5;
          float fr = pow(1.0 - saturate(dot(normalize(normal), normalize(vViewPosition))), 3.0);
          outgoingLight += uShallow * fr * (0.18 + uGlow * 0.2);
          #ifdef USE_COLOR_ALPHA
            float deep = 1.0 - smoothstep(0.0, 0.55, vColor.a);
            float pulse = 0.55 + 0.45 * sin(uTime * 1.6 - vWP.y * 4.0 + vWP.x * 2.0);
            outgoingLight += uShallow * deep * uGlow * pulse * 0.22;
          #endif
          float depthMix = smoothstep(2.3, 0.2, vWP.y) * 0.14;
          outgoingLight = mix(outgoingLight, uDeep * 0.6, depthMix);
          #include <opaque_fragment>`,
        );
    };
    return mat;
  };

  const brain = node('BrainRoot');
  jar.add(brain);
  const fleshMat = underwater(
    new THREE.MeshPhysicalMaterial({
      vertexColors: true,
      roughness: 0.42,
      clearcoat: 0.55,
      clearcoatRoughness: 0.22,
      envMapIntensity: 0.55,
    }),
  );
  meshes(brain).forEach((m) => {
    m.material = fleshMat;
    m.castShadow = m.receiveShadow = true;
  });

  bannerTex.colorSpace = THREE.SRGBColorSpace;
  bannerTex.flipY = false;
  bannerTex.anisotropy = 8;
  // Sticker klebt außen auf dem Glas: kippt mit dem Glas, liegt nicht unter Wasser
  const sticker = new THREE.MeshStandardMaterial({
    map: bannerTex,
    alphaTest: 0.5,
    side: THREE.DoubleSide,
    roughness: 0.75,
    envMapIntensity: 0.8,
    // leichtes Eigenleuchten, damit die Schrift auch auf der Schattenseite lesbar bleibt
    emissive: 0xffffff,
    emissiveMap: bannerTex,
    emissiveIntensity: 0.28,
  });
  const banner = node('Banner');
  jar.add(banner);
  meshes(banner).forEach((m) => {
    m.material = sticker;
    m.castShadow = true;
  });

  // ---------- Augen ----------
  const eyeMat = underwater(
    new THREE.MeshPhysicalMaterial({ roughness: 0.18, clearcoat: 1, clearcoatRoughness: 0.04, envMapIntensity: 0.8 }),
    /* glsl */ `
    vec3 lp = normalize(vLP);
    float th = acos(clamp(lp.z, -1.0, 1.0));
    // Blinky-Look: weißer Augapfel, kleine schwarze Pupille
    float inPupil = smoothstep(uPupil, uPupil - 0.02, th);
    vec3 eyeC = mix(vec3(0.93, 0.93, 0.88), vec3(0.004), inPupil);
    diffuseColor.rgb = eyeC;`,
  );
  const pupil = { value: 0.24 };
  const inner = eyeMat.onBeforeCompile;
  eyeMat.onBeforeCompile = (s) => {
    inner(s);
    s.uniforms.uPupil = pupil;
    s.fragmentShader = s.fragmentShader
      .replace('uniform float uTime, uGlow;', 'uniform float uTime, uGlow, uPupil;')
      .replace('#include <opaque_fragment>', 'outgoingLight += eyeC * uGlow * 0.22;\n#include <opaque_fragment>');
  };
  eyeMat.customProgramCacheKey = () => 'eye';

  const eyes = ['EyeL', 'EyeMid', 'EyeR'].map((name, i) => {
    const root = node(name);
    const ball = node(`${name}_Ball`);
    meshes(ball).forEach((m) => (m.material = eyeMat));
    return {
      root,
      ball,
      up: node(`${name}_LidUp`),
      low: node(`${name}_LidLow`),
      size: root.scale.x,
      delay: i * 0.22,
      pop: new Spring(130, 13),
      lid: 0,
      blink: 0,
    };
  });

  // ---------- Glas ----------
  const addGlass = (src, order, side, strength) => {
    meshes(src).forEach((m) => {
      const g = new THREE.Mesh(m.geometry, shader(glass, { uStrength: { value: strength } }, { side }));
      m.updateWorldMatrix(true, false);
      g.applyMatrix4(m.matrixWorld);
      g.renderOrder = order;
      jar.add(g);
    });
  };
  addGlass(node('JarGlass'), 1, THREE.BackSide, 0.3);
  addGlass(node('JarGlass'), 8, THREE.FrontSide, 1);
  addGlass(node('JarLid'), 5, THREE.BackSide, 0.35);
  addGlass(node('JarLid'), 9, THREE.FrontSide, 0.9);

  // ---------- Wasser ----------
  const side = new THREE.PlaneGeometry(Math.PI * 2, 1, 96, 24).translate(0, 0.5, 0);
  const top = new THREE.RingGeometry(0.0001, 1, 96, 24).rotateX(-Math.PI / 2);
  const water = (geo, mat, order) => {
    const m = new THREE.Mesh(geo, mat);
    m.frustumCulled = false;
    m.renderOrder = order;
    jar.add(m);
  };
  water(side, shader(waterSide, { uBack: { value: 1 } }, { side: THREE.BackSide }), 2);
  water(
    new THREE.CircleGeometry(0.935, 96).rotateX(-Math.PI / 2).translate(0, 0.108, 0),
    shader(waterBottom),
    3,
  );
  water(top, shader(waterTop, {}, { side: THREE.DoubleSide }), 6);
  water(side, shader(waterSide, { uBack: { value: 0 } }, { side: THREE.FrontSide }), 7);

  // ---------- Blasen ----------
  const bubbles = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 20, 14), shader(bubble), BUBBLES);
  bubbles.frustumCulled = false;
  bubbles.renderOrder = 4;
  jar.add(bubbles);
  const spawn = (b, y = 0.14) => {
    const a = rand(0, Math.PI * 2);
    const d = Math.sqrt(Math.random()) * 0.85;
    // zwei Drittel steigen aus drei Quellen am Boden auf, der Rest überall
    const src = [[-0.62, 0.45], [0.55, 0.55], [0.1, -0.6]][(Math.random() * 3) | 0];
    const chain = Math.random() < 0.66;
    b.x = chain ? src[0] + rand(-0.05, 0.05) : Math.cos(a) * d;
    b.z = chain ? src[1] + rand(-0.05, 0.05) : Math.sin(a) * d;
    b.y = y;
    b.r = 0.012 + Math.random() ** 2.5 * 0.042;
    b.v = 0.28 + b.r * 9 + rand(0, 0.12);
    b.ph = rand(0, 6.28);
    b.age = 0;
    b.wait = y > 0.2 ? 0 : rand(0, 2.5);
    return b;
  };
  const bubs = Array.from({ length: BUBBLES }, () => spawn({}, rand(0.2, LEVEL - 0.1)));
  const M = new THREE.Matrix4();
  let ripple = 0;

  const surfaceAt = (x, z) => LEVEL + x * U.uSlosh.value.x + z * U.uSlosh.value.y;
  function stepBubbles(t, dt) {
    bubs.forEach((b, i) => {
      if (b.wait > 0) {
        b.wait -= dt;
        M.makeScale(0, 0, 0);
        bubbles.setMatrixAt(i, M);
        return;
      }
      b.age += dt;
      b.y += b.v * dt;
      let x = b.x + Math.sin(t * 3.1 + b.ph) * 0.018;
      let z = b.z + Math.cos(t * 2.6 + b.ph) * 0.018;
      // am Gehirn vorbeigleiten (Ellipsoid um das Gehirn)
      const h = 1 - ((b.y - brain.position.y) / 1.0) ** 2;
      if (h > 0) {
        const ex = 0.95 * Math.sqrt(h);
        const ez = 0.86 * Math.sqrt(h);
        const q = Math.hypot(x / ex, z / ez) || 0.001;
        if (q < 1) {
          x /= q;
          z /= q;
          b.x += (x - b.x) * Math.min(1, dt * 6);
          b.z += (z - b.z) * Math.min(1, dt * 6);
        }
      }
      const max = 0.96 + b.y * 0.06 - b.r;
      const d = Math.hypot(x, z);
      if (d > max) {
        x *= max / d;
        z *= max / d;
      }
      const left = surfaceAt(x, z) - b.r - b.y;
      if (left < 0) {
        if (b.r > 0.02) {
          U.uRipples.value[ripple].set(x, z, 0);
          ripple = (ripple + 1) % 4;
        }
        spawn(b);
        M.makeScale(0, 0, 0);
      } else {
        const s = b.r * Math.min(1, b.age * 4) * (1 + b.y * 0.18);
        const w = 1 + Math.sin(t * 9 + b.ph) * 0.08;
        M.makeScale(s * w, s / w, s * w).setPosition(x, b.y, z);
      }
      bubbles.setMatrixAt(i, M);
    });
    bubbles.instanceMatrix.needsUpdate = true;
    U.uRipples.value.forEach((r) => (r.z += dt));
  }

  // ---------- Boden ----------
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(5.2, 5.2), shader(floor));
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.012;
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(5, 5), new THREE.ShadowMaterial({ opacity: 0.16 }));
  // zum Rand hin ausblenden, sonst sieht man die Kante der Fläche
  shadow.material.color.set('#1a2550');
  shadow.material.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec2 vFloor;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvFloor = position.xy;');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec2 vFloor;')
      .replace('#include <tonemapping_fragment>', 'gl_FragColor.a *= smoothstep(2.1, 0.7, length(vFloor));');
  };
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = -0.01;
  shadow.receiveShadow = true;
  shadow.renderOrder = 0.5;
  scene.add(ground, shadow);

  // ---------- Zustand ----------
  let dark = opts.dark;
  let mix = dark ? 1 : 0;
  let darkSince = -9;
  let time = 0;
  const pointer = new THREE.Vector2();
  const look = new THREE.Vector2();
  const tiltX = new Spring(38, 5.2);
  const tiltZ = new Spring(38, 5.2);
  const yaw = new Spring(26, 7);
  const sloshX = new Spring(55, 2.4);
  const sloshZ = new Spring(55, 2.4);
  const lagX = new Spring(16, 2.6);
  const lagZ = new Spring(16, 2.6);
  const excite = new Spring(20, 7);
  let nextBlink = 2.5;

  function applyMix() {
    for (const k of Object.keys(COLORS)) if (U[k]) U[k].value.lerpColors(COLORS[k][0], COLORS[k][1], mix);
    U.uGlow.value = mix;
    key.color.lerpColors(...COLORS.key, mix);
    rim.color.lerpColors(...COLORS.rim, mix);
    under.color.lerpColors(...COLORS.under, mix);
    key.intensity = lerp(165, 135, mix);
    rim.intensity = lerp(2.2, 4.5, mix);
    under.intensity = lerp(1.2, 2.6, mix);
    scene.environmentIntensity = lerp(0.6, 0.4, mix);
    shadow.material.opacity = lerp(0.2, 0.45, mix);
  }

  function stepEyes(t, dt) {
    if (dark && t > nextBlink) {
      const solo = Math.random() < 0.25 ? (Math.random() * 3) | 0 : -1;
      eyes.forEach((e, i) => (solo < 0 || solo === i) && (e.blink = 1));
      nextBlink = t + rand(1.8, 5.5);
    }
    pupil.value = 0.24 + Math.sin(t * 0.7) * 0.015 - clamp(Math.abs(excite.x), 0, 1) * 0.09;
    eyes.forEach((e) => {
      const on = dark && t - darkSince > e.delay;
      const s = e.pop.step(on ? 1 : 0, dt);
      e.root.visible = s > 0.02;
      e.root.scale.setScalar(e.size * Math.max(s, 0.001));
      // Lider öffnen erst, wenn das Auge draußen ist
      e.lid += ((on && s > 0.7 ? 1 : 0) - e.lid) * Math.min(1, dt * 7);
      e.blink = Math.max(0, e.blink - dt * 5);
      const open = e.lid * (1 - Math.sin(Math.PI * e.blink));
      e.up.rotation.x = -0.95 * open;
      e.low.rotation.x = 0.75 * open;
      e.ball.rotation.set(-look.y * 0.42 + e.root.rotation.x * -0.6, look.x * 0.55 - e.root.rotation.y * 0.8, 0);
    });
  }

  function step(dt) {
    time += dt;
    U.uTime.value = time;
    const target = dark ? 1 : 0;
    if (mix !== target) {
      mix = clamp(mix + Math.sign(target - mix) * dt * 1.6, 0, 1);
      applyMix();
    }

    // Glas kippt mit der Maus und steht dabei auf seiner Kante
    const rx = tiltX.step(-pointer.y * MAX_TILT * 0.7 + Math.sin(time * 0.6) * 0.008, dt);
    const rz = tiltZ.step(-pointer.x * MAX_TILT + Math.sin(time * 0.8 + 1) * 0.012, dt);
    const ry = yaw.step(pointer.x * 0.28, dt);
    jar.rotation.set(rx, ry, rz);
    const lift = Math.sin(Math.min(Math.hypot(rx, rz), 0.5)) * BASE_R;
    jar.position.y = lift;
    U.uLift.value = lift;
    U.uLean.value.set(-rz, -rx).multiplyScalar(1.6);

    // Wasser bleibt waagrecht und schwappt nach
    const sx = sloshX.step(-Math.tan(rz), dt);
    const sz = sloshZ.step(Math.tan(rx), dt);
    U.uSlosh.value.set(clamp(sx, -0.24, 0.24), clamp(sz, -0.24, 0.24));
    const speed = Math.hypot(sloshX.v, sloshZ.v);
    U.uChop.value += (0.01 + Math.min(speed, 1.2) * 0.016 - U.uChop.value) * Math.min(1, dt * 3);
    excite.step(Math.min(speed * 1.2, 1), dt);

    // Gehirn wippt im Wasser und hängt der Bewegung nach
    const lx = lagX.step(rz, dt);
    const lz = lagZ.step(rx, dt);
    brain.position.set(
      clamp((lx - rz) * 0.5 + Math.sin(time * 0.53) * 0.016, -0.05, 0.05),
      BRAIN_Y + Math.sin(time * 1.15) * 0.05 + Math.sin(time * 0.47) * 0.018,
      clamp((rx - lz) * 0.4, -0.04, 0.04),
    );
    brain.rotation.set(
      (lz - rx) * 0.8 + Math.sin(time * 0.9 + 0.6) * 0.022,
      Math.sin(time * 0.41) * 0.06,
      (lx - rz) * 0.9 + Math.sin(time * 0.75) * 0.028,
    );

    look.lerp(pointer, Math.min(1, dt * 9));
    stepEyes(time, dt);
    stepBubbles(time, dt);
  }

  // ---------- Größe, Schleife ----------
  function resize() {
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, w < 420 ? 1.75 : 2));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.position.set(0, 3.0, 10.2);
    camera.lookAt(0, 1.5, 0);
    camera.updateProjectionMatrix();
    if (!running) renderer.render(scene, camera);
  }

  let running = false;
  let last = 0;
  function frame(now) {
    // in kleinen Schritten rechnen, damit die Federn bei Rucklern stabil bleiben
    let dt = Math.min((now - last) / 1000, 0.1);
    last = now;
    while (dt > 0) {
      step(Math.min(dt, 1 / 60));
      dt -= 1 / 60;
    }
    renderer.render(scene, camera);
  }
  const settle = (seconds) => {
    for (let i = 0; i < seconds * 60; i++) step(1 / 60);
  };

  applyMix();
  settle(2);
  resize();

  return {
    resize,
    start() {
      if (running || opts.still) return;
      running = true;
      last = performance.now();
      renderer.setAnimationLoop(frame);
    },
    stop() {
      running = false;
      renderer.setAnimationLoop(null);
    },
    setPointer(x, y) {
      pointer.set(clamp(x, -1, 1), clamp(y, -1, 1));
    },
    /** Anstupsen: Glas wackelt, Blasen steigen auf */
    poke(x) {
      tiltZ.v += (x < 0 ? -1 : 1) * 0.9;
      sloshX.v += (x < 0 ? 1 : -1) * 1.2;
      bubs.forEach((b) => b.wait > 0 && (b.wait *= 0.1));
    },
    setDark(v) {
      if (v === dark) return;
      dark = v;
      darkSince = time;
      nextBlink = time + 2.5;
      if (opts.still) {
        settle(2);
        renderer.render(scene, camera);
      }
    },
    dispose() {
      this.stop();
      scene.traverse((o) => {
        o.geometry?.dispose();
        o.material?.dispose();
      });
      bannerTex.dispose();
      scene.environment.dispose();
      renderer.dispose();
    },
  };
}
