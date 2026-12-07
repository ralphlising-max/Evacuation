/* =========================================================================
   EVAC-NET · 3D campus & building viewer
   -------------------------------------------------------------------------
   Built on three.js (vendored, no CDN, no build step).

   WHY "Preparing the 3D campus" NEVER FINISHED
   --------------------------------------------
   The most common causes, all of which this module defends against:

     1. WebGL is unavailable or software-blocked. Three throws on context
        creation and the promise never settles -> the loader spins forever.
     2. The one-time import of `three` fails (offline, CDN blocked, CSP,
        wrong MIME type from the server) -> the module never executes.
     3. `GLTFLoader.load()` errors without a callback being wired, or the
        .glb 404s because the path is relative to the wrong base URL.
     4. The render loop starts but nothing is lit: no environment/light, so
        the scene renders pure black and looks like a permanent loader.

   This module therefore:
     - tests WebGL *before* doing anything expensive,
     - imports three inside try/catch with an explicit timeout,
     - loads every model with an explicit onError and a watchdog timer,
     - has a real light rig (hemisphere + key + rim + soft ground),
     - ALWAYS resolves to one of: ready | error. Never "loading" forever.
   ========================================================================= */

const THREE_URL = new URL('../vendor/three.module.min.js', import.meta.url).href;
const GLTF_URL = new URL('../vendor/loaders/GLTFLoader.js', import.meta.url).href;
const ORBIT_URL = new URL('../vendor/OrbitControls.js', import.meta.url).href;

let THREE = null;
let GLTFLoader = null;
let OrbitControls = null;
let loadError = null;

/* ------------------------------------------------------------------ */
/* One-time library import, with a hard timeout                       */
/* ------------------------------------------------------------------ */

const libPromise = (async () => {
  const timeout = new Promise((_, reject) =>
    setTimeout(() => reject(new Error('3D library timed out after 20 s')), 20000)
  );
  const load = (async () => {
    THREE = await import(THREE_URL);
    const gl = await import(GLTF_URL);
    const oc = await import(ORBIT_URL);
    GLTFLoader = gl.GLTFLoader;
    OrbitControls = oc.OrbitControls;
    return true;
  })();
  try {
    await Promise.race([load, timeout]);
    return true;
  } catch (err) {
    loadError = err;
    return false;
  }
})();

/* ------------------------------------------------------------------ */
/* Capability probe                                                   */
/* ------------------------------------------------------------------ */

export function probeWebGL() {
  try {
    const c = document.createElement('canvas');
    const gl = c.getContext('webgl2') || c.getContext('webgl') || c.getContext('experimental-webgl');
    if (!gl) return { ok: false, reason: 'WebGL is not available in this browser.' };
    const dbg = gl.getExtension('WEBGL_debug_renderer_info');
    const renderer = dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : 'unknown';
    const isSW = /swiftshader|software|llvmpipe|basic render/i.test(String(renderer));
    return { ok: true, software: isSW, renderer: String(renderer) };
  } catch (e) {
    return { ok: false, reason: 'WebGL threw while initialising: ' + e.message };
  }
}

/* ------------------------------------------------------------------ */
/* Model loading with cached promises + per-model watchdog            */
/* ------------------------------------------------------------------ */

const modelCache = new Map();

function modelUrl(id) {
  /* models live in the repository root, one level above assets/ */
  return new URL('../../' + id + '_building.glb', import.meta.url).href;
}

function loadModel(id, Loader, timeoutMs = 30000) {
  if (modelCache.has(id)) return modelCache.get(id);

  const p = new Promise((resolve, reject) => {
    let settled = false;
    const finish = (fn, arg) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      fn(arg);
    };
    const timer = setTimeout(() => {
      finish(reject, new Error(`${id}_building.glb did not finish loading within ${timeoutMs / 1000}s`));
    }, timeoutMs);

    const loader = new Loader();
    loader.load(
      modelUrl(id),
      (gltf) => finish(resolve, gltf),
      undefined,
      (err) => finish(reject, new Error(
        (err && (err.message || err.type)) ? `Could not load ${id}_building.glb (${err.message || err.type})` :
          `Could not load ${id}_building.glb — check that the file is served from the repository root.`
      ))
    );
  });

  /* cache failures too, so a retry shows the same message instead of
     hammering a missing file */
  modelCache.set(id, p);
  p.catch(() => {});
  return p;
}

/* ------------------------------------------------------------------ */
/* Scene helpers                                                      */
/* ------------------------------------------------------------------ */

const PALETTE = {
  bg: 0x081726,
  fog: 0x081726,
  ground: 0x0d2238,
  plaza: 0x12314e,
  grid: 0x1d4b73,
  ridge: 0x16324f
};

function lightRig(scene) {
  const hemi = new THREE.HemisphereLight(0xbcd8ff, 0x1a2b40, 1.25);
  scene.add(hemi);

  const key = new THREE.DirectionalLight(0xffffff, 2.1);
  key.position.set(60, 110, 70);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  key.shadow.camera.near = 10;
  key.shadow.camera.far = 400;
  const d = 110;
  key.shadow.camera.left = -d;
  key.shadow.camera.right = d;
  key.shadow.camera.top = d;
  key.shadow.camera.bottom = -d;
  key.shadow.bias = -0.0006;
  scene.add(key);

  const rim = new THREE.DirectionalLight(0x6ee7d0, 0.85);
  rim.position.set(-80, 45, -60);
  scene.add(rim);

  const fill = new THREE.DirectionalLight(0x93c5fd, 0.35);
  fill.position.set(-20, 30, 90);
  scene.add(fill);

  return { hemi, key, rim, fill };
}

function makeGround(scene) {
  const g = new THREE.Group();
  g.name = 'ground';

  const plane = new THREE.Mesh(
    new THREE.PlaneGeometry(900, 900),
    new THREE.MeshStandardMaterial({ color: PALETTE.ground, roughness: 0.98, metalness: 0.0 })
  );
  plane.rotation.x = -Math.PI / 2;
  plane.position.y = -0.28;
  plane.receiveShadow = true;
  g.add(plane);

  const grid = new THREE.GridHelper(900, 90, PALETTE.grid, PALETTE.grid);
  grid.material.opacity = 0.28;
  grid.material.transparent = true;
  grid.position.y = -0.24;
  g.add(grid);

  scene.add(g);
  return g;
}

/* Soft contact shadow so a building doesn't float on the ground plane */
function contactShadow(w, d) {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const ctx = c.getContext('2d');
  const grd = ctx.createRadialGradient(64, 64, 4, 64, 64, 62);
  grd.addColorStop(0, 'rgba(0,0,0,0.55)');
  grd.addColorStop(0.6, 'rgba(0,0,0,0.22)');
  grd.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = grd;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(c);
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(w * 1.35, d * 1.35),
    new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false })
  );
  m.rotation.x = -Math.PI / 2;
  m.position.y = -0.2;
  m.renderOrder = -1;
  return m;
}

/* ------------------------------------------------------------------ */
/* Viewer                                                             */
/* ------------------------------------------------------------------ */

export class Viewer3D {
  constructor(host) {
    this.host = host;
    this.ready = false;
    this.disposed = false;
    this.mode = 'overview';
    this.models = new Map();     // id -> { root, floors: Map(y -> group) }
    this.handles = [];
    this.clock = null;
    this.frame = 0;
    this.onFrame = null;
    this.activeId = null;
    this.floorMode = 'all';
    this._raf = null;
    this._resize = this._resize.bind(this);
    this._loop = this._loop.bind(this);
  }

  /* ---------------- boot ---------------- */
  async init(opts = {}) {
    this.opts = opts;

    const probe = probeWebGL();
    if (!probe.ok) throw new Error(probe.reason);

    const libsOk = await libPromise;
    if (!libsOk || !THREE) {
      throw new Error(
        (loadError && loadError.message) ||
        'The three.js modules could not be imported. Serve the project over HTTP (not file://).'
      );
    }

    const w = this.host.clientWidth || 900;
    const h = this.host.clientHeight || 520;

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(w, h, false);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.domElement.className = 'gl-canvas';
    renderer.domElement.setAttribute('aria-label', 'Interactive 3D campus view');
    this.host.appendChild(renderer.domElement);
    this.renderer = renderer;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(PALETTE.bg);
    scene.fog = new THREE.Fog(PALETTE.fog, 190, 460);
    this.scene = scene;

    const camera = new THREE.PerspectiveCamera(46, w / h, 0.5, 1200);
    camera.position.set(70, 88, 118);
    this.camera = camera;

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.075;
    controls.maxPolarAngle = Math.PI * 0.487;   // never below the ground
    controls.minDistance = 8;
    controls.maxDistance = 420;
    controls.target.set(0, 5, 8);
    this.controls = controls;

    this.lights = lightRig(scene);
    this.ground = makeGround(scene);
    this.clock = new THREE.Clock();

    window.addEventListener('resize', this._resize);
    if (typeof ResizeObserver !== 'undefined') {
      this._ro = new ResizeObserver(this._resize);
      this._ro.observe(this.host);
    }

    this.ready = true;
    this._loop();
    return { software: probe.software, renderer: probe.renderer };
  }

  _resize() {
    if (!this.ready || this.disposed) return;
    const w = this.host.clientWidth || 1;
    const h = this.host.clientHeight || 1;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h, false);
  }

  _loop() {
    if (this.disposed) return;
    this._raf = requestAnimationFrame(this._loop);
    const dt = this.clock ? this.clock.getDelta() : 0;
    this.frame++;
    if (this.controls) this.controls.update();
    if (this.onFrame) this.onFrame(dt, this.frame);
    this.renderer.render(this.scene, this.camera);
  }

  /* ---------------- model preparation ---------------- */

  async ensureModel(id) {
    if (this.models.has(id)) return this.models.get(id);
    const gltf = await loadModel(id, GLTFLoader);
    const root = gltf.scene;

    root.traverse((o) => {
      if (o.isMesh) {
        o.castShadow = true;
        o.receiveShadow = true;
        if (o.material) {
          o.material.envMapIntensity = 0.6;
          /* exported double-sided everything; keep it, it looks better */
        }
      }
    });

    const box = new THREE.Box3().setFromObject(root);
    const height = box.max.y - box.min.y;
    const footprint = [box.max.x - box.min.x, box.max.z - box.min.z];

    const rec = { id, root, box, height, footprint };
    this.models.set(id, rec);
    return rec;
  }

  /* Campus overview: all four buildings side by side on a plaza */
  async buildCampus(buildings, layout) {
    this.clearScene();
    this.mode = 'overview';
    this.activeId = null;

    const group = new THREE.Group();
    group.name = 'campus';
    this.scene.add(group);
    this.campusGroup = group;

    const plaza = new THREE.Mesh(
      new THREE.CircleGeometry(96, 64),
      new THREE.MeshStandardMaterial({ color: PALETTE.plaza, roughness: 0.95, metalness: 0.02 })
    );
    plaza.rotation.x = -Math.PI / 2;
    plaza.position.y = -0.26;
    plaza.receiveShadow = true;
    group.add(plaza);

    const ring = new THREE.Mesh(
      new THREE.RingGeometry(95.4, 97.6, 96),
      new THREE.MeshBasicMaterial({ color: 0x2dd4bf, transparent: true, opacity: 0.28, side: THREE.DoubleSide })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = -0.22;
    group.add(ring);

    const results = [];
    for (const b of buildings) {
      try {
        const rec = await this.ensureModel(b.id);
        const inst = rec.root.clone(true);
        inst.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });

        const L = layout[b.id] || { x: 0, z: 0, rotY: 0 };
        const holder = new THREE.Group();
        holder.name = 'building-' + b.id;
        holder.add(inst);

        /* centre the model on its own origin, then sit it on the ground */
        const c = rec.box.getCenter(new THREE.Vector3());
        inst.position.set(-c.x, -rec.box.min.y, -c.z);
        holder.position.set(L.x, 0, L.z);
        holder.rotation.y = L.rotY || 0;

        const sh = contactShadow(rec.footprint[0], rec.footprint[1]);
        sh.position.set(L.x, -0.2, L.z);
        group.add(sh);

        group.add(holder);
        b.__holder = holder;
        b.__rec = rec;
        results.push({ id: b.id, ok: true });
      } catch (err) {
        results.push({ id: b.id, ok: false, error: err.message });
      }
    }

    this.camera.position.set(78, 96, 132);
    this.controls.target.set(0, 6, 6);
    this.controls.maxDistance = 380;
    this.camera.updateProjectionMatrix();
    this.controls.update();

    return results;
  }

  /* A single building, framed nicely, with per-floor visibility */
  async buildBuilding(building, opts = {}) {
    this.clearScene();
    this.mode = 'building';
    this.activeId = building.id;
    this.floorMode = opts.floorMode || 'all';

    const rec = await this.ensureModel(building.id);
    const inst = rec.root.clone(true);

    const group = new THREE.Group();
    group.name = 'building-' + building.id;
    this.scene.add(group);
    this.buildingGroup = group;

    inst.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    const c = rec.box.getCenter(new THREE.Vector3());
    inst.position.set(-c.x, -rec.box.min.y, -c.z);
    group.add(inst);

    const sh = contactShadow(rec.footprint[0], rec.footprint[1]);
    group.add(sh);

    /* Split visually into floors by Y band. The source models group their
       geometry inconsistently, so we do not trust node names for this: we
       bucket each mesh by the vertical centre of its own bounding box. This
       is deterministic and works for all four buildings. */
    const bands = this._collectFloorBands(inst, rec);
    this.bands = bands;

    building.__rec = rec;
    building.__holder = group;
    this.applyFloorMode(this.floorMode);

    this.frameBuilding(rec, opts.angle);
    return rec;
  }

  _collectFloorBands(inst, rec) {
    /* storeys are ~3.4 m apart in all four models */
    const storey = 3.4;
    const count = Math.max(1, Math.round(rec.height / storey));
    const bands = [];
    for (let i = 0; i < count; i++) {
      bands.push({ level: i, minY: rec.box.min.y + i * storey, maxY: rec.box.min.y + (i + 1) * storey, meshes: [] });
    }

    /* the slab/roof meshes can exceed the band, so clamp rather than drop */
    inst.traverse((o) => {
      if (!o.isMesh) return;
      const bb = new THREE.Box3().setFromObject(o);
      const mid = (bb.min.y + bb.max.y) / 2;
      let idx = Math.floor((mid - rec.box.min.y) / storey);
      idx = Math.max(0, Math.min(bands.length - 1, idx));
      bands[idx].meshes.push(o);
      o.userData.band = idx;
    });
    return bands;
  }

  applyFloorMode(mode) {
    this.floorMode = mode;
    if (!this.bands) return;
    const solo = typeof mode === 'number';
    this.bands.forEach((band) => {
      const visible = solo ? band.level === mode : true;
      band.meshes.forEach((m) => { m.visible = visible; });
    });
  }

  /* ---------------- camera framing ---------------- */

  frameBuilding(rec, angle) {
    const size = rec.footprint;
    const radius = Math.max(size[0], size[1], rec.height) * 0.62;
    const dist = radius / Math.tan((this.camera.fov * Math.PI) / 360) * 1.28;

    const a = angle === undefined ? Math.PI * 0.72 : angle;
    const elev = 0.62;
    const target = new THREE.Vector3(0, rec.height * 0.45, 0);

    this.camera.position.set(
      Math.cos(a) * dist * Math.cos(elev),
      target.y + Math.sin(elev) * dist,
      Math.sin(a) * dist * Math.cos(elev)
    );
    this.controls.target.copy(target);
    this.controls.minDistance = Math.max(8, radius * 0.55);
    this.controls.maxDistance = dist * 2.4;
    this.camera.updateProjectionMatrix();
    this.controls.update();
    this.defaultView = {
      pos: this.camera.position.clone(),
      target: this.controls.target.clone()
    };
  }

  /* Street level: eye height, close in, looking along the building */
  frameStreet(rec) {
    const d = Math.max(rec.footprint[0], rec.footprint[1]);
    const eye = 1.7;
    this.camera.position.set(-d * 0.46, eye, d * 0.40);
    this.controls.target.set(0, rec.height * 0.32, 0);
    this.controls.minDistance = 1.5;
    this.controls.maxDistance = d * 1.6;
    this.camera.fov = 62;
    this.camera.updateProjectionMatrix();
    this.controls.update();
  }

  resetView() {
    if (!this.deferredView) return;
    this.deferredView();
  }

  /* ---------------- interaction ---------------- */

  enablePicking(buildings, onPick) {
    this._raycaster = new THREE.Raycaster();
    this._pointer = new THREE.Vector2();
    const dom = this.renderer.domElement;

    const move = (e) => {
      const r = dom.getBoundingClientRect();
      this._pointer.x = ((e.clientX - r.left) / r.width) * 2 - 1;
      this._pointer.y = -((e.clientY - r.top) / r.height) * 2 + 1;
      this._raycaster.setFromCamera(this._pointer, this.camera);
      let hit = null;
      for (const b of buildings) {
        if (!b.__holder) continue;
        const inter = this._raycaster.intersectObject(b.__holder, true);
        if (inter.length) { hit = b.id; break; }
      }
      this.hovered = hit;
      dom.style.cursor = hit ? 'pointer' : 'grab';
      if (this.onHover) this.onHover(hit);
    };

    const click = (e) => {
      if (!this.hovered || this._dragged) return;
      onPick(this.hovered);
    };

    let down = null;
    const onDown = (e) => { down = { x: e.clientX, y: e.clientY }; this._dragged = false; };
    const onMove = (e) => {
      if (down && (Math.abs(e.clientX - down.x) > 4 || Math.abs(e.clientY - down.y) > 4)) this._dragged = true;
    };
    const onUp = () => { setTimeout(() => { down = null; this._dragged = false; }, 0); };

    dom.addEventListener('pointermove', move);
    dom.addEventListener('pointermove', onMove);
    dom.addEventListener('pointerdown', onDown);
    dom.addEventListener('pointerup', onUp);
    dom.addEventListener('click', click);
    this.handles.push(() => {
      dom.removeEventListener('pointermove', move);
      dom.removeEventListener('pointermove', onMove);
      dom.removeEventListener('pointerdown', onDown);
      dom.removeEventListener('pointerup', onUp);
      dom.removeEventListener('click', click);
    });
  }

  /* Fade every other building so the picked one reads clearly */
  emphasize(id) {
    this.models.forEach((rec, key) => {
      const b = this.opts.buildings && this.opts.buildings.find((x) => x.id === key);
      if (!b || !b.__holder) return;
      const dim = id && key !== id;
      b.__holder.traverse((o) => {
        if (!o.isMesh || !o.material) return;
        if (!o.userData._mat) o.userData._mat = o.material;
        const m = o.userData._mat;
        if (dim) {
          if (!o.userData._dim) {
            o.userData._dim = m.clone();
            o.userData._dim.color = m.color.clone().lerp(new THREE.Color(0x0a1a2c), 0.72);
            o.userData._dim.transparent = true;
            o.userData._dim.opacity = 0.35;
          }
          o.material = o.userData._dim;
        } else {
          o.material = m;
        }
      });
    });
  }

  addLabels(buildings, onClick) {
    this.labelEls = [];
    const hostRect = () => this.host.getBoundingClientRect();
    this.onFrame = () => {
      if (this.mode !== 'overview') return;
      const r = hostRect();
      buildings.forEach((b) => {
        if (!b.__holder) return;
        const p = new THREE.Vector3(b.__holder.position.x, 0, b.__holder.position.z);
        const h = (b.__rec ? b.__rec.height : 8) + 3;
        p.y = h;
        p.project(this.camera);
        const el = b.__label;
        if (!el) return;
        const visible = p.z < 1;
        el.style.opacity = visible ? '1' : '0';
        const x = (p.x * 0.5 + 0.5) * r.width;
        const y = (-p.y * 0.5 + 0.5) * r.height;
        el.style.transform = `translate(-50%,-100%) translate(${x}px,${y}px)`;
      });
    };
  }

  clearScene() {
    if (this.onFrame) this.onFrame = null;
    this.handles.forEach((fn) => fn());
    this.handles = [];
    if (this.campusGroup) { this.scene.remove(this.campusGroup); this.campusGroup = null; }
    if (this.buildingGroup) { this.scene.remove(this.buildingGroup); this.buildingGroup = null; }
    this.bands = null;
    this.models.forEach((rec) => { if (rec) rec.root = rec.root; });
    this.opts.buildings && this.opts.buildings.forEach((b) => { b.__holder = null; });
  }

  dispose() {
    this.disposed = true;
    if (this._raf) cancelAnimationFrame(this._raf);
    window.removeEventListener('resize', this._resize);
    if (this._ro) this._ro.disconnect();
    this.clearScene();
    if (this.renderer) {
      this.renderer.dispose();
      if (this.renderer.domElement && this.renderer.domElement.parentNode) {
        this.renderer.domElement.parentNode.removeChild(this.renderer.domElement);
      }
    }
  }
}

export { THREE };
