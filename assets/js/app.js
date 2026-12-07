/* =========================================================================
   EVAC-NET · Application
   -------------------------------------------------------------------------
   Two central pieces of state drive everything:

     state.view    'overview' | 'street' | 'building' | 'floors'
     state.focus   { buildingId, floorId, roomId } | null

   Every view-mode button, floor chip and search result writes to those two
   objects and calls render(). That is why picking a search result can switch
   the view mode, the building, the floor and the highlighted room in one
   atomic step — there is only one source of truth.
   ========================================================================= */

const D = window.EvacData;
const R = window.EvacRouter;
const P = window.EvacPlan;

/* ------------------------------------------------------------------ */
/* Icons                                                              */
/* ------------------------------------------------------------------ */

const I = {
  campus: '<path d="M3 21h18"/><path d="M5 21V8l7-4 7 4v13"/><path d="M9 21v-6h6v6"/><path d="M9 10h1M14 10h1"/>',
  street: '<path d="M12 21s7-6.2 7-11a7 7 0 1 0-14 0c0 4.8 7 11 7 11Z"/><circle cx="12" cy="10" r="2.6"/>',
  building: '<path d="M4 21V5a1 1 0 0 1 1-1h9a1 1 0 0 1 1 1v16"/><path d="M15 21V11h3a1 1 0 0 1 1 1v9"/><path d="M7 8h4M7 12h4M7 16h4"/>',
  layers: '<path d="M12 3 3 8l9 5 9-5-9-5Z"/><path d="m3 13 9 5 9-5"/><path d="m3 17.5 9 5 9-5"/>',
  search: '<circle cx="11" cy="11" r="6.5"/><path d="m16 16 4.5 4.5"/>',
  chevronDown: '<path d="m6 9 6 6 6-6"/>',
  chevronRight: '<path d="m9 6 6 6-6 6"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  minus: '<path d="M5 12h14"/>',
  rotate: '<path d="M4 9a8 8 0 1 1 .6 6"/><path d="M4 4v5h5"/>',
  route: '<circle cx="5" cy="19" r="2.4"/><circle cx="19" cy="5" r="2.4"/><path d="M5 16.6V11a4 4 0 0 1 4-4h3.4"/><path d="M15.6 7h1.4a2 2 0 0 1 0 4h-4.2a2 2 0 0 0 0 4H14"/>',
  alert: '<path d="M12 3 2.5 20h19L12 3Z"/><path d="M12 9v5"/><circle cx="12" cy="17" r=".6" fill="currentColor" stroke="none"/>',
  close: '<path d="m6 6 12 12M18 6 6 18"/>',
  target: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2"/>',
  door: '<path d="M4 21h16"/><path d="M6 21V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v17"/><circle cx="14.5" cy="12" r="1" fill="currentColor" stroke="none"/>',
  stairs: '<path d="M3 19h4v-4h4v-4h4V7h4"/>',
  exit: '<path d="M10 4H5v16h5"/><path d="M14 8l4 4-4 4"/><path d="M9 12h9"/>',
  check: '<path d="m5 13 4 4L19 7"/>',
  info: '<circle cx="12" cy="12" r="8.5"/><path d="M12 11v5"/><circle cx="12" cy="8" r=".7" fill="currentColor" stroke="none"/>',
  play: '<path d="M7 4.5 19 12 7 19.5Z"/>',
  pause: '<rect x="7" y="5" width="3.5" height="14" rx="1"/><rect x="13.5" y="5" width="3.5" height="14" rx="1"/>',
  flame: '<path d="M12 3s5 3.6 5 8.2A5 5 0 0 1 7 11.2C7 8.6 9 6.4 12 3Z"/><path d="M12 21a3 3 0 0 1-3-3c0-1.8 3-4 3-4s3 2.2 3 4a3 3 0 0 1-3 3Z"/>',
  pin: '<path d="M12 21s7-6.2 7-11a7 7 0 1 0-14 0c0 4.8 7 11 7 11Z"/><circle cx="12" cy="10" r="2.6"/>',
  eye: '<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z"/><circle cx="12" cy="12" r="3"/>',
  clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5 19 19M19 5l-1.5 1.5M6.5 17.5 5 19"/>',
  moon: '<path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5Z"/>',
  users: '<circle cx="9" cy="8" r="3.4"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0"/><path d="M16 5.2a3.4 3.4 0 0 1 0 5.6"/><path d="M17.8 14.2A6.5 6.5 0 0 1 21.5 20"/>',
  phone: '<path d="M6.5 3h2.2l1.6 4-2 1.4a12.5 12.5 0 0 0 5.3 5.3l1.4-2 4 1.6v2.2A2.5 2.5 0 0 1 16.5 18C9.6 17.6 4.4 12.4 4 5.5A2.5 2.5 0 0 1 6.5 3Z"/>'
};

function icon(name, size = 18, cls = '') {
  return `<svg class="ic ${cls}" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none"
    stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"
    aria-hidden="true">${I[name] || ''}</svg>`;
}

/* ------------------------------------------------------------------ */
/* State                                                              */
/* ------------------------------------------------------------------ */

const state = {
  view: 'overview',            // overview | street | building | floors
  buildingId: 'dit',
  floorId: 'f2',
  roomId: null,                // focused room (drives highlight + centring)
  startRoomId: null,           // evacuation origin
  route: null,
  hazards: [],
  floorMode: 'all',            // 'all' or numeric level for Building Focus
  theme: localStorage.getItem('evac-theme') || 'dark',
  directoryOpen: true,
  expandedBuildings: {},       // buildingId -> bool
  expandedFloors: {},          // "bId::fId" -> bool
  dirQuery: '',
  dirBuilding: 'all',
  alertLevel: 'normal',
  three: null,                 // Viewer3D instance
  threeReady: false,
  viewer: null,                // 2D plan Viewer
  pendingFocus: null,
  bootErrors: []
};

document.documentElement.setAttribute('data-theme', state.theme);

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

function esc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, (c) =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
function bld() { return D.get(state.buildingId) || D.BUILDINGS[0]; }
function floorOf(b, id) {
  if (!b) return null;
  return (id && b.floorById[id]) || b.floors[0];
}
function roomCount(f) { return f.rooms.filter((r) => r.t !== 'void').length; }
function toast(msg, kind = 'ok') {
  const host = $('#toasts');
  if (!host) return;
  const el = document.createElement('div');
  el.className = `toast toast--${kind}`;
  el.innerHTML = icon(kind === 'warn' ? 'alert' : 'check', 16) + `<span>${esc(msg)}</span>`;
  host.appendChild(el);
  requestAnimationFrame(() => el.classList.add('in'));
  setTimeout(() => {
    el.classList.remove('in');
    setTimeout(() => el.remove(), 300);
  }, 3200);
}

/* ------------------------------------------------------------------ */
/* VIEW MODE definitions                                              */
/* ------------------------------------------------------------------ */

const VIEW_MODES = [
  {
    id: 'overview', label: 'Campus Overview', short: 'Campus', icon: 'campus',
    hint: 'All four buildings on one site. Click a building to inspect it.'
  },
  {
    id: 'street', label: 'Walk / Street View', short: 'Walk', icon: 'street',
    hint: 'Eye-level view. Drag to look around, scroll to walk closer.'
  },
  {
    id: 'building', label: 'Building Focus', short: 'Building', icon: 'building',
    hint: 'One building in 3D. Pick a storey to isolate it.'
  },
  {
    id: 'floors', label: 'Floor Levels & Legend', short: 'Floors', icon: 'layers',
    hint: 'The 2D floor plan with rooms, stairs, exits and evacuation routes.'
  }
];

/* ------------------------------------------------------------------ */
/* Markup · chrome                                                    */
/* ------------------------------------------------------------------ */

function renderShell() {
  $('#viewmode').innerHTML = VIEW_MODES.map((m) => `
    <button class="vmode" data-view="${m.id}" role="tab" aria-selected="${state.view === m.id}"
            title="${esc(m.hint)}">
      ${icon(m.icon, 18)}
      <span>${m.label}</span>
      <em>${m.short}</em>
    </button>`).join('');

  $('#viewhint').textContent = (VIEW_MODES.find((m) => m.id === state.view) || {}).hint || '';

  const b = bld();
  const f = floorOf(b, state.floorId);

  $('#crumbs').innerHTML = `
    <a href="#" data-crumb="overview">Campus</a>
    <span class="sep">/</span>
    <a href="#" data-crumb="building">${esc(b.code)}</a>
    <span class="sep">/</span>
    <span class="now">${esc(f.label)}</span>`;

  const lv = state.alertLevel;
  const pill = $('#statusPill');
  pill.className = `status-pill status-pill--${lv}`;
  pill.innerHTML = `<span class="dot"></span><span>Campus status: <b>${lv === 'emergency' ? 'Emergency' : lv === 'warning' ? 'Warning' : 'Normal'}</b></span>`;

  $('#bselect').innerHTML = D.BUILDINGS.map((x) =>
    `<option value="${x.id}" ${x.id === b.id ? 'selected' : ''}>${esc(x.code)} — ${esc(x.subtitle)}</option>`
  ).join('');

  $('#fselect').innerHTML = b.floors.map((x) =>
    `<option value="${x.id}" ${x.id === f.id ? 'selected' : ''}>${esc(x.label)} · ${roomCount(x)} rooms</option>`
  ).join('');
}

/* ------------------------------------------------------------------ */
/* Markup · stage                                                     */
/* ------------------------------------------------------------------ */

function renderStage() {
  const host = $('#stage');
  if (state.view === 'floors') {
    renderPlanStage(host);
  } else {
    render3DStage(host);
  }
  renderFocusCard();
}

function render3DStage(host) {
  const b = bld();
  const f = floorOf(b, state.floorId);

  host.innerHTML = `
    <div class="gl-host" id="glHost">
      <div class="gl-loader" id="glLoader">
        <div class="gl-loader__ring"></div>
        <b id="glLoaderTitle">Preparing the 3D campus…</b>
        <span id="glLoaderSub">Loading three.js and reading the building models</span>
        <div class="gl-loader__bar"><i></i></div>
      </div>
      <div class="gl-fallback" id="glFallback" hidden>
        <div class="gl-fallback__ic">${icon('alert', 26)}</div>
        <h3 id="fbTitle">3D could not start</h3>
        <p id="fbMsg"></p>
        <div class="gl-fallback__actions">
          <button class="btn btn--primary" id="fbRetry">${icon('rotate', 15)} Try again</button>
          <button class="btn btn--ghost" id="fbFlat">${icon('layers', 15)} Open floor plan instead</button>
        </div>
        <details class="gl-fallback__more">
          <summary>Technical detail</summary>
          <pre id="fbDetail"></pre>
        </details>
      </div>

      ${state.view === 'overview' ? '<div class="gl-labels" id="glLabels"></div>' : ''}

      <div class="gl-hud">
        <div class="gl-hud__left">
          <span class="gl-chip">${icon(state.view === 'overview' ? 'campus' : state.view === 'street' ? 'street' : 'building', 14)}
            ${VIEW_MODES.find((m) => m.id === state.view).label}</span>
          ${state.view === 'overview' ? '<span class="gl-chip gl-chip--muted">Drag to orbit · click a building</span>' : ''}
          ${state.view === 'street' ? '<span class="gl-chip gl-chip--muted">Eye height 1.7 m · drag to look</span>' : ''}
        </div>
        <div class="gl-hud__right">
          <button class="gl-btn" id="glReset" title="Reset camera">${icon('rotate', 15)}</button>
          <button class="gl-btn" id="glFull" title="Toggle fullscreen">${icon('eye', 15)}</button>
        </div>
      </div>

      <div class="gl-badge" id="glBadge">${esc(b.code)} · ${esc(f.label)}</div>
    </div>`;

  mount3D();
}

function mount3D() {
  const host = $('#glHost');
  const loader = $('#glLoader');
  const fallback = $('#glFallback');

  const showError = (title, detail) => {
    if (loader) loader.remove();
    fallback.hidden = false;
    fallback.classList.add('is-in');
    $('#fbTitle').textContent = title;
    $('#fbMsg').textContent = detail.split('\n')[0];
    $('#fbDetail').textContent = detail;
    $('#fbRetry').onclick = () => {
      state.bootErrors = [];
      renderStage();
    };
    $('#fbFlat').onclick = () => setView('floors');
  };

  /* Show the loader, but it is *always* replaced — success or failure. */
  const withTimeout = (promise, ms, label) => Promise.race([
    promise,
    new Promise((_, rej) => setTimeout(() => rej(new Error(`${label} timed out after ${ms / 1000}s`)), ms))
  ]);

  import('./viewer3d.js')
    .then(async (mod) => {
      const v = new mod.Viewer3D(host);
      state.three = v;
      await withTimeout(v.init(), 25000, '3D initialisation');

      if (state.view === 'overview') {
        await withTimeout(v.buildCampus(D.BUILDINGS, D.BUILDINGS.reduce((acc, x) => {
          acc[x.id] = x.campus; return acc;
        }, {})), 40000, 'Campus model loading');

        buildLabels(v);
        v.enablePicking(D.BUILDINGS, (id) => {
          selectBuilding(id, 'building');
          toast(`${D.get(id).code} selected`);
        });
        v.onHover = (id) => {
          D.BUILDINGS.forEach((x) => { if (x.__label) x.__label.classList.toggle('is-hot', x.id === id); });
        };
      } else {
        await withTimeout(v.buildBuilding(bld()), 40000, 'Building model loading');
        if (state.view === 'street') v.frameStreet(bld().__rec);
        v.applyFloorMode(state.floorMode === 'all' ? 'all' : state.floorMode);
      }

      /* success: drop the loader for good */
      const l = $('#glLoader');
      if (l) {
        l.classList.add('is-done');
        setTimeout(() => l.remove(), 420);
      }
      state.threeReady = true;
      state.bootErrors = state.bootErrors.filter((e) => !/3D/.test(e));
      wire3DControls();

      /* a search result that arrived before the model finished */
      if (state.pendingFocus) {
        const p = state.pendingFocus;
        state.pendingFocus = null;
        await focusRoom(p.buildingId, p.floorId, p.roomId, { silent: true });
      }
    })
    .catch((err) => {
      state.threeReady = false;
      const msg = (err && err.message) || String(err);
      state.bootErrors.push('3D: ' + msg);
      showError('3D view is not available', msg);
    });
}

function buildLabels(v) {
  const host = $('#glLabels');
  if (!host) return;
  host.innerHTML = D.BUILDINGS.map((b) => `
    <button class="gl-label" data-label="${b.id}">
      <b>${esc(b.code)}</b><span>${esc(b.subtitle)}</span>
    </button>`).join('');
  D.BUILDINGS.forEach((b) => {
    b.__label = host.querySelector(`[data-label="${b.id}"]`);
    if (b.__label) {
      b.__label.addEventListener('click', (e) => {
        e.stopPropagation();
        selectBuilding(b.id, 'building');
      });
    }
  });
  v.addLabels(D.BUILDINGS);
}

function wire3DControls() {
  const v = state.three;
  if (!v) return;
  const reset = $('#glReset');
  if (reset) reset.onclick = () => {
    if (state.view === 'overview') {
      v.camera.position.set(78, 96, 132);
      v.controls.target.set(0, 6, 6);
      v.controls.update();
    } else if (state.view === 'street') {
      v.frameStreet(bld().__rec);
    } else {
      v.frameBuilding(bld().__rec);
    }
  };
  const full = $('#glFull');
  if (full) full.onclick = () => {
    const host = $('#glHost');
    if (!document.fullscreenElement) host.requestFullscreen && host.requestFullscreen();
    else document.exitFullscreen && document.exitFullscreen();
  };
}

/* ---------------- 2D plan stage ---------------- */

function renderPlanStage(host) {
  const b = bld();
  const f = floorOf(b, state.floorId);

  host.innerHTML = `
    <div class="plan-host">
      <div class="plan-toolbar">
        <div class="floor-switch" role="tablist" aria-label="Floor">
          ${b.floors.map((fl) => `
            <button class="floor-tab ${fl.id === f.id ? 'is-on' : ''}" data-floor="${fl.id}" role="tab"
                    aria-selected="${fl.id === f.id}">
              <b>${fl.short}</b><span>${roomCount(fl)}</span>
            </button>`).join('')}
        </div>
        <div class="plan-tools">
          <button class="icon-btn" id="pzIn" title="Zoom in" aria-label="Zoom in">${icon('plus', 17)}</button>
          <button class="icon-btn" id="pzOut" title="Zoom out" aria-label="Zoom out">${icon('minus', 17)}</button>
          <button class="icon-btn" id="pzFit" title="Reset view" aria-label="Reset view">${icon('rotate', 16)}</button>
          <span class="toolsep"></span>
          <button class="btn btn--ghost btn--sm ${state.hazards.length ? 'is-on' : ''}" id="hazBtn"
                  aria-pressed="${state.hazards.length ? 'true' : 'false'}">${icon('flame', 15)} ${state.hazards.length ? 'Clear' : 'Hazard'}</button>
          <button class="btn btn--primary btn--sm" id="evacBtn">${icon('route', 15)} Evacuate from here</button>
        </div>
      </div>
      <div class="plan-stage" id="planStage">
        <div class="plan-wrap" id="planWrap"></div>
        ${f.provisional ? `<div class="plan-note">${icon('alert', 13)} This storey is largely unlabelled on the source sheet.</div>` : ''}
        <div class="legend" id="legend">
          <b>Legend</b>
          <span><i class="lg lg--room"></i>Rooms</span>
          <span><i class="lg lg--wall"></i>Walls</span>
          <span><i class="lg lg--door"></i>Doors</span>
          <span><i class="lg lg--stair"></i>Staircase</span>
          <span><i class="lg lg--entry"></i>Entrance</span>
          <span><i class="lg lg--exit"></i>Exit</span>
          <span><i class="lg lg--route"></i>Evacuation route</span>
        </div>
        <div class="playbar" id="playbar">
          <button class="playbtn" id="playBtn" aria-label="Play evacuation walkthrough">${icon('play', 17)}</button>
          <div class="playbar__track"><div class="playbar__fill" id="playFill"></div></div>
          <span class="playbar__time" id="playTime">0:00</span>
        </div>
      </div>
    </div>`;

  mountPlan();
}

function mountPlan() {
  const b = bld();
  const f = floorOf(b, state.floorId);
  const wrap = $('#planWrap');
  if (!wrap) return;

  state.viewer = new P.Viewer(wrap, {
    onRoomClick: (id) => {
      state.roomId = id;
      renderFocusCard();
    }
  });
  state.viewer.setFloor(b, f, { hazards: state.hazards });

  $('#pzIn').onclick = () => state.viewer.zoomBy(1.2);
  $('#pzOut').onclick = () => state.viewer.zoomBy(1 / 1.2);
  $('#pzFit').onclick = () => state.viewer.fit();
  $('#hazBtn').onclick = () => toggleHazard();
  $('#evacBtn').onclick = () => {
    if (state.roomId) state.startRoomId = state.roomId;
    runEvacuation();
  };
  $('#playBtn').onclick = playRoute;

  $$('.floor-tab').forEach((btn) => {
    btn.onclick = () => selectFloor(btn.dataset.floor, { keepView: true });
  });

  /* re-apply a search focus after the plan is rebuilt */
  if (state.roomId && state.pendingFocus) {
    state.pendingFocus = null;
    requestAnimationFrame(() => {
      if (state.viewer && state.viewer.focusOn(state.roomId)) {
        renderFocusCard();
      }
    });
  } else if (state.roomId && f.roomById[state.roomId]) {
    state.viewer.select(state.roomId);
    state.viewer.highlight(state.roomId);
  }

  if (state.route) {
    state.viewer.drawRoute(state.route);
  }
}

/* ------------------------------------------------------------------ */
/* Markup · right rail                                                */
/* ------------------------------------------------------------------ */

function renderRail() {
  const b = bld();
  const f = floorOf(b, state.floorId);

  $('#railBuilding').innerHTML = `
    <div class="rail-head">
      <span class="rail-eyebrow">${icon('building', 13)} Selected building</span>
      <button class="rail-link" id="openBuildingView">${icon('eye', 13)} Focus</button>
    </div>
    <div class="bcard-mini">
      <img src="${b.photo}" alt="" loading="lazy">
      <div>
        <b>${esc(b.code)}</b>
        <span>${esc(b.subtitle)}</span>
      </div>
    </div>
    <dl class="kv">
      <div><dt>Storeys</dt><dd>${b.floors.length}</dd></div>
      <div><dt>Rooms</dt><dd>${b.searchIndex.length}</dd></div>
      <div><dt>Exits</dt><dd>${b.floors.reduce((n, x) => n + x.exits.length, 0)}</dd></div>
      <div><dt>Stairwells</dt><dd>${Math.max(...b.floors.map((x) => x.stairs.length))}</dd></div>
    </dl>
    <div class="floor-list">
      ${b.floors.map((fl) => `
        <button class="floor-row ${fl.id === f.id ? 'is-on' : ''}" data-floor="${fl.id}">
          <span class="floor-row__lvl">${fl.short}</span>
          <span class="floor-row__n">${esc(fl.label)}</span>
          <span class="floor-row__meta">${roomCount(fl)} rooms</span>
          ${icon('chevronRight', 14)}
        </button>`).join('')}
    </div>`;

  $$('#railBuilding [data-floor]').forEach((btn) => {
    btn.onclick = () => selectFloor(btn.dataset.floor);
  });
  const of = $('#openBuildingView');
  if (of) of.onclick = () => setView('building');

  $('#railStatus').innerHTML = state.route && state.route.ok ? routeStatus(state.route) : emptyStatus();
}

function emptyStatus() {
  return `
    <div class="rail-head">
      <span class="rail-eyebrow">${icon('target', 13)} Status</span>
    </div>
    <p class="rail-empty">Pick a room from the directory, or click a room on the floor plan,
      to centre it and see its nearest way out.</p>`;
}

function routeStatus(route) {
  return `
    <div class="rail-head">
      <span class="rail-eyebrow">${icon('route', 13)} Evacuation route</span>
      <span class="pill pill--green">${icon('check', 11)} Safe</span>
    </div>
    <div class="route-stats">
      <div class="route-stat route-stat--lg"><span>Est. time</span><b>${fmt(route.seconds)}</b><em>min:sec</em></div>
      <div class="route-stat"><span>Distance</span><b>${Math.round(route.meters)} m</b></div>
      <div class="route-stat"><span>Stairwells</span><b>${route.stairsUsed}</b></div>
    </div>
    <div class="dest">
      <div class="dest__row">
        <span class="dest__ic dest__ic--exit">${icon('exit', 16)}</span>
        <div><span>Exit</span><b>${esc(route.exit.name)}</b><em>${esc(route.exit.floorLabel)}</em></div>
      </div>
      ${route.assembly ? `<div class="dest__row">
        <span class="dest__ic dest__ic--asm">${icon('pin', 16)}</span>
        <div><span>Assembly area</span><b>${esc(route.assembly.name.split('·')[0].trim())}</b>
        <em>${esc((route.assembly.name.split('·')[1] || '').trim())}</em></div>
      </div>` : ''}
    </div>
    <ol class="mini-steps">
      ${route.steps.map((s) => `<li>${esc(s.t)}</li>`).join('')}
    </ol>`;
}

function fmt(sec) {
  const m = Math.floor(sec / 60), s = Math.round(sec % 60);
  return `${m}:${s < 10 ? '0' : ''}${s === 60 ? '00' : s}`;
}

/* Focus card under the stage: what is selected, and how to act on it */
function renderFocusCard() {
  const el = $('#focusCard');
  if (!el) return;
  const b = bld();
  const f = floorOf(b, state.floorId);
  const room = state.roomId ? f.roomById[state.roomId] : null;

  if (!room) {
    el.innerHTML = `
      <div class="focuscard focuscard--empty">
        <span class="focuscard__ic">${icon('target', 20)}</span>
        <div><b>No room selected</b><span>Search the directory on the right, or click any room on the plan.</span></div>
      </div>`;
    return;
  }

  el.innerHTML = `
    <div class="focuscard">
      <span class="focuscard__ic">${icon('target', 20)}</span>
      <div class="focuscard__body">
        <b>${esc(room.n)}</b>
        <span>${esc(b.code)} · ${esc(f.label)} · ${esc(D.TYPE_LABEL[room.t] || 'Room')}</span>
      </div>
      <div class="focuscard__actions">
        <button class="btn btn--ghost btn--sm" id="fcRoute">${icon('route', 14)} Evacuate from here</button>
        <button class="btn btn--ghost btn--sm" id="fcClear" title="Clear selection">${icon('close', 14)}</button>
      </div>
    </div>`;

  $('#fcRoute').onclick = () => {
    state.startRoomId = room.id;
    setView('floors');
    setTimeout(runEvacuation, 30);
  };
  $('#fcClear').onclick = () => {
    state.roomId = null;
    if (state.viewer) { state.viewer.clearHighlight(); state.viewer.clearRoute(); }
    state.route = null;
    renderFocusCard();
    renderRail();
  };
}

/* ------------------------------------------------------------------ */
/* Markup · room directory (Search Rooms)                             */
/* ------------------------------------------------------------------ */

function renderDirectory() {
  const q = state.dirQuery.trim().toLowerCase();
  const active = state.dirBuilding;
  const list = $('#dirList');
  if (!list) return;

  const buildings = D.BUILDINGS.filter((b) => active === 'all' || b.id === active);

  let totalHits = 0;
  const ordered = q
    ? buildings
        .map((b) => ({
          b: b,
          best: b.searchIndex.reduce((m, x) => Math.max(m, roomScore(x.room, x.floor, b, q)), 0)
        }))
        .filter((x) => x.best > 0)
        .sort((x, y) => y.best - x.best)
        .map((x) => x.b)
    : buildings;
  const html = ordered.map((b) => {
    const floorBlocks = b.floors.map((f) => {
      const rooms = f.rooms.filter((r) => r.t !== 'void');
      const hits = q
        ? rooms
            .map((r) => ({ r: r, s: roomScore(r, f, b, q) }))
            .filter((x) => x.s > 0)
            .sort((x, y) => y.s - x.s || x.r.n.localeCompare(y.r.n))
            .map((x) => x.r)
        : rooms;
      if (!hits.length) return '';
      totalHits += hits.length;

      const key = b.id + '::' + f.id;
      /* while searching, always expand; otherwise honour the accordion state */
      const open = q ? true : !!state.expandedFloors[key];
      return `
        <div class="dir-floor ${open ? 'is-open' : ''}">
          <button class="dir-floor__btn" data-floor-toggle="${key}">
            ${icon('chevronRight', 13, 'dir-chev')}
            <span>${esc(f.label)}</span>
            <em>${hits.length}${q ? '/' + rooms.length : ''}</em>
          </button>
          <div class="dir-rooms">
            ${hits.map((r) => `
              <button class="dir-room ${state.roomId === r.id && b.id === state.buildingId ? 'is-on' : ''}"
                      data-room="${b.id}|${f.id}|${r.id}"
                      title="${esc(r.n)} — ${esc(b.code)} ${esc(f.label)}">
                <i class="dir-room__dot" style="background:${typeColor(r.t)}"></i>
                <span>${esc(r.n)}</span>
              </button>`).join('')}
          </div>
        </div>`;
    }).filter(Boolean).join('');

    if (!floorBlocks) return '';

    const bKey = b.id;
    const bOpen = q ? true : state.expandedBuildings[bKey] !== false;
    const bCount = b.searchIndex.filter((x) => !q || matchRoom(x.room, x.floor, b, q)).length;

    return `
      <section class="dir-building ${bOpen ? 'is-open' : ''}">
        <button class="dir-building__btn" data-building-toggle="${bKey}">
          ${icon('chevronRight', 15, 'dir-chev')}
          <img src="${b.photo}" alt="" loading="lazy">
          <span class="dir-building__txt">
            <b>${esc(b.name)}</b>
            <em>${esc(b.code)} · ${b.floors.length} floors</em>
          </span>
          <span class="dir-building__count">${bCount}</span>
        </button>
        <div class="dir-building__body">${floorBlocks}</div>
      </section>`;
  }).join('');

  list.innerHTML = html || `
    <div class="dir-empty">
      ${icon('search', 20)}
      <b>No room matches “${esc(state.dirQuery)}”</b>
      <span>Try a number (201, 204), a code (CCL, ITC, ES, DIET) or a word like “laboratory”.</span>
    </div>`;

  $('#dirCount').textContent = totalHits + (q ? ' found' : ' rooms');

  /* wiring */
  $$('#dirList [data-building-toggle]').forEach((btn) => {
    btn.onclick = () => {
      const id = btn.dataset.buildingToggle;
      state.expandedBuildings[id] = !(state.expandedBuildings[id] !== false);
      renderDirectory();
    };
  });
  $$('#dirList [data-floor-toggle]').forEach((btn) => {
    btn.onclick = () => {
      const key = btn.dataset.floorToggle;
      state.expandedFloors[key] = !state.expandedFloors[key];
      renderDirectory();
    };
  });
  $$('#dirList [data-room]').forEach((btn) => {
    btn.onclick = () => {
      const [bId, fId, rId] = btn.dataset.room.split('|');
      focusRoom(bId, fId, rId);
    };
  });
}

/* match a room against the query: name, room number, building code, floor */
/* Search scoring. Returns 0 when the room does not match, higher = better hit.
   Ranking matters: typing "ITC 404" must surface DIT ITC 404 above DCEEE ES 404,
   and a bare number must list every room that ends in it. */
function roomScore(room, floor, building, q) {
  if (!q) return 1;
  const name = room.n.toLowerCase();
  const num = q.replace(/\D/g, '');

  if (name === q) return 100;                        // exact name
  if (name.endsWith(q)) return 90;                   // "404" -> "ITC 404"
  if (name.startsWith(q)) return 80;                 // "itc" -> "ITC 404"

  /* the room's own number matches the digits types */
  const nums = room.n.match(/\d+/g) || [];
  if (num && nums.includes(num)) return 70;

  const hay = [
    name, building.code, building.subtitle, building.name,
    floor.label, floor.short, D.TYPE_LABEL[room.t] || ''
  ].join(' ').toLowerCase();
  if (hay.includes(q)) return 40;

  /* "404" still matches "ES 404" by digits, just below an exact suffix */
  if (num && nums.some((n) => n.startsWith(num))) return 30;
  return 0;
}

function matchRoom(room, floor, building, q) {
  return roomScore(room, floor, building, q) > 0;
}

function typeColor(t) {
  return ({ office: '#60A5FA', lab: '#A78BFA', classroom: '#38BDF8', restroom: '#94A3B8',
    storage: '#64748B', lobby: '#2DD4BF', court: '#34D399', terrace: '#34D399',
    bridge: '#F472B6', elevator: '#FBBF24', mechanical: '#FB923C', hazard: '#EF4444',
    data: '#22D3EE', auditorium: '#F59E0B', service: '#FB923C' })[t] || '#94A3B8';
}

/* ------------------------------------------------------------------ */
/* Actions — the single path every control goes through               */
/* ------------------------------------------------------------------ */

function setView(view, opts = {}) {
  if (!VIEW_MODES.some((m) => m.id === view)) return;
  const prev = state.view;
  state.view = view;

  /* keep the 3D scene alive when moving between overview/street/building?
     No: they are different scenes (campus vs one building), so rebuilding is
     correct. Only skip the rebuild when nothing scene-relevant changed. */
  renderShell();
  renderStage();
  renderRail();

  /* always re-apply: on first boot prev === view and the class would be lost */
  $$('.vmode').forEach((b) => {
    const on = b.dataset.view === view;
    b.classList.toggle('is-on', on);
    b.setAttribute('aria-selected', on ? 'true' : 'false');
  });
}

function selectBuilding(id, nextView) {
  const b = D.get(id);
  if (!b) return;
  state.buildingId = id;
  /* keep the same floor index if the new building has it, else ground */
  const idx = Math.max(0, bld().floors.findIndex((f) => f.id === state.floorId));
  const cur = D.get(id);
  state.floorId = cur.floors[Math.min(idx, cur.floors.length - 1)].id;
  state.roomId = null;
  state.route = null;
  state.floorMode = 'all';

  if (nextView) setView(nextView);
  else {
    renderShell();
    renderStage();
    renderRail();
    renderDirectory();
  }
}

function selectFloor(floorId, opts = {}) {
  const b = bld();
  if (!b.floorById[floorId]) return;
  state.floorId = floorId;
  state.route = null;

  if (state.view === 'floors') {
    if (state.viewer) {
      state.viewer.clearRoute();
      state.viewer.setFloor(b, b.floorById[floorId], { hazards: state.hazards });
      state.viewer.clearHighlight();
    }
    state.roomId = null;
    renderShell();
    renderStage();
    renderRail();
    renderDirectory();
  } else {
    /* building focus: isolate that storey in 3D */
    const lvl = b.floorById[floorId].level;
    state.floorMode = lvl;
    if (state.three && state.threeReady) {
      state.three.applyFloorMode(lvl);
    }
    renderShell();
    renderRail();
    renderDirectory();
    const badge = $('#glBadge');
    if (badge) badge.textContent = `${b.code} · ${b.floorById[floorId].label}`;
  }
}

async function focusRoom(bId, fId, rId, opts = {}) {
  const b = D.get(bId);
  if (!b) return;
  const f = b.floorById[fId];
  if (!f) return;
  const room = f.roomById[rId];
  if (!room) return;

  state.buildingId = bId;
  state.floorId = fId;
  state.roomId = rId;
  state.route = null;
  state.expandedBuildings[bId] = true;
  state.expandedFloors[bId + '::' + fId] = true;

  /* The contract: picking a search result always lands in the 2D floor plan,
     on the right building and floor, with the room centred and marked. The
     2D plan is the only view that can show a *room* exactly — the 3D models
     have no per-room metadata. From there the user can jump to 3D. */
  setView('floors');

  /* wait a frame so the viewer exists before focusing */
  requestAnimationFrame(() => {
    if (!state.viewer) return;
    const ok = state.viewer.focusOn(rId);
    if (!ok) {
      /* element not laid out yet — retry once */
      setTimeout(() => state.viewer && state.viewer.focusOn(rId), 120);
    }
    renderFocusCard();
    renderRail();
    renderDirectory();
    if (!opts.silent) toast(`${room.n} · ${b.code} ${f.label}`);
  });
}

function toggleHazard() {
  const b = bld();
  const f = floorOf(b, state.floorId);
  if (state.hazards.length) {
    state.hazards = [];
    $('#hazBtn').classList.remove('is-on');
    $('#hazBtn').setAttribute('aria-pressed', 'false');
    $('#hazBtn').innerHTML = icon('flame', 15) + ' Hazard';
  } else {
    const y = f.corridor[0][1];
    state.hazards = [{ floorId: f.id, rect: [f.shell[0] + f.shell[2] * 0.3, y - 42, f.shell[2] * 0.22, 84] }];
    $('#hazBtn').classList.add('is-on');
    $('#hazBtn').setAttribute('aria-pressed', 'true');
    $('#hazBtn').innerHTML = icon('flame', 15) + ' Clear';
    toast('Hazard added — routes now avoid that corridor', 'warn');
  }
  if (state.viewer) {
    state.viewer.hazards = state.hazards;
    state.viewer.setFloor(b, f, { hazards: state.hazards });
    if (state.roomId) state.viewer.highlight(state.roomId);
    if (state.route) runEvacuation();
  }
}

function runEvacuation() {
  const b = bld();
  const f = floorOf(b, state.floorId);
  const startRoom = state.startRoomId && f.roomById[state.startRoomId]
    ? state.startRoomId
    : (state.roomId || null);

  if (!startRoom) {
    toast('Choose a starting room first', 'warn');
    return;
  }

  const res = R.route(b, { floorId: f.id, startRoomId: startRoom, hazards: state.hazards });
  if (!res.ok) {
    toast(res.reason || 'No safe route found', 'warn');
    return;
  }
  state.route = res;
  if (state.viewer) {
    state.viewer.drawRoute(res);
    if (state.roomId) state.viewer.highlight(state.roomId);
  }
  renderRail();
  toast(`Route ready · ${fmt(res.seconds)} to ${res.exit.n}`);
}

function playRoute() {
  /* A route is specific to one starting floor. If the user has since moved to
     another floor, recompute instead of animating a route that does not exist
     on the storey being shown (this used to throw on route.seconds). */
  const onRouteFloor = state.route
    && state.route.segments
    && state.route.segments.some((sg) => sg.floorId === state.floorId);
  if (!state.route || !onRouteFloor) {
    runEvacuation();
    /* No route could be built. runEvacuation already explained why, so stop
       here rather than leaving the button in a half-playing state. */
    if (!state.route) return;
  }
  if (!state.viewer) return;
  const btn = $('#playBtn');
  if (!btn) return;
  btn.innerHTML = icon('pause', 17);
  btn.classList.add('is-playing');

  const activeRoute = state.route;
  state.viewer.play(activeRoute, {
    onFloor: (fid) => {
      const b = bld();
      if (!b.floorById[fid] || state.viewer.floor.id === fid) return;
      state.floorId = fid;
      state.viewer.setFloor(b, b.floorById[fid], { hazards: state.hazards });
      state.viewer.drawRoute(activeRoute);
      renderShell();
    },
    onProgress: (p) => {
      const fill = $('#playFill'), time = $('#playTime');
      if (fill) fill.style.width = (p * 100).toFixed(1) + '%';
      if (time) time.textContent = fmt(activeRoute.seconds * p);
    },
    onDone: () => {
      btn.innerHTML = icon('rotate', 16);
      btn.classList.remove('is-playing');
      toast('Evacuation complete — proceed to the assembly area');
    }
  });
}

/* ------------------------------------------------------------------ */
/* Boot                                                               */
/* ------------------------------------------------------------------ */

function boot() {
  renderShell();
  document.body.classList.remove('booting');

  /* VIEW MODE buttons */
  $$('#viewmode').forEach(() => {});
  document.addEventListener('click', (e) => {
    const vm = e.target.closest('[data-view]');
    if (vm && vm.classList.contains('vmode')) {
      setView(vm.dataset.view);
      return;
    }
    const crumb = e.target.closest('[data-crumb]');
    if (crumb) {
      e.preventDefault();
      if (crumb.dataset.crumb === 'overview') { selectBuilding(state.buildingId, 'overview'); }
      else setView('building');
    }
  });

  $('#bselect').addEventListener('change', (e) => {
    const b = D.get(e.target.value);
    state.buildingId = e.target.value;
    state.floorId = b.floors[0].id;
    state.roomId = null;
    state.route = null;
    if (state.view === 'overview') state.view = 'building';
    renderShell(); renderStage(); renderRail(); renderDirectory();
  });

  $('#fselect').addEventListener('change', (e) => selectFloor(e.target.value));

  /* directory controls */
  $('#dirSearch').addEventListener('input', (e) => {
    state.dirQuery = e.target.value;
    clearTimeout(state._t);
    state._t = setTimeout(renderDirectory, 110);
  });
  $('#dirSearchClear').addEventListener('click', () => {
    state.dirQuery = '';
    $('#dirSearch').value = '';
    renderDirectory();
  });
  $$('#dirFilters .chip').forEach((chip) => {
    chip.onclick = () => {
      state.dirBuilding = chip.dataset.bld;
      $$('#dirFilters .chip').forEach((c) => c.classList.toggle('is-on', c === chip));
      renderDirectory();
    };
  });
  $('#dirToggleAll').addEventListener('click', () => {
    const anyClosed = D.BUILDINGS.some((b) => state.expandedBuildings[b.id] === false);
    D.BUILDINGS.forEach((b) => { state.expandedBuildings[b.id] = anyClosed; });
    renderDirectory();
  });

  /* status preview + theme */
  $('#statusPill').onclick = () => {
    const order = ['normal', 'warning', 'emergency'];
    state.alertLevel = order[(order.indexOf(state.alertLevel) + 1) % 3];
    renderShell();
  };
  $('#themeBtn').innerHTML = icon(state.theme === 'dark' ? 'sun' : 'moon', 17);
  $('#themeBtn').onclick = () => {
    state.theme = state.theme === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', state.theme);
    localStorage.setItem('evac-theme', state.theme);
    $('#themeBtn').innerHTML = icon(state.theme === 'dark' ? 'sun' : 'moon', 17);
  };

  /* default: open the directory with everything collapsed to building level */
  renderDirectory();
  setView('overview');

  setTimeout(() => {
    const b = $('#boot');
    if (b) { b.classList.add('is-done'); setTimeout(() => b.remove(), 450); }
  }, 380);
}

window.addEventListener('DOMContentLoaded', boot);
