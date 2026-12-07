/* =========================================================================
   EVAC-NET · Concept application shell
   -------------------------------------------------------------------------
   Hash-routed, dependency-free SPA used to *show* the proposed IA in a
   browser. In production these screens map 1:1 onto PHP views:
     #/overview     -> index.php
     #/buildings    -> buildings.php
     #/building/:id -> building.php?id=ceit
     #/plan/:id     -> floorplan.php?id=ceit&floor=f2
     #/navigate/:id -> navigate.php?id=ceit&floor=f2&room=f2-dean
     #/hotlines     -> hotlines.php
     #/safety       -> safety.php
   The markup, classes and interactions carry over unchanged.
   ========================================================================= */

(function () {
  'use strict';

  var D = window.EvacData;
  var R = window.EvacRouter;
  var P = window.EvacPlan;

  /* --------------------------------------------------------------- */
  /* Icons                                                            */
  /* --------------------------------------------------------------- */

  var ICONS = {
    dashboard: '<rect x="3" y="3" width="7" height="9" rx="1.5"/><rect x="14" y="3" width="7" height="5" rx="1.5"/><rect x="14" y="12" width="7" height="9" rx="1.5"/><rect x="3" y="16" width="7" height="5" rx="1.5"/>',
    buildings: '<path d="M3 21h18"/><path d="M5 21V6a1 1 0 0 1 1-1h6v16"/><path d="M16 21V10h2a1 1 0 0 1 1 1v10"/><path d="M8 8h2M8 12h2M8 16h2"/>',
    layers: '<path d="M12 3 3 8l9 5 9-5-9-5Z"/><path d="m3 13 9 5 9-5"/><path d="m3 17.5 9 5 9-5"/>',
    route: '<circle cx="5" cy="19" r="2.4"/><circle cx="19" cy="5" r="2.4"/><path d="M5 16.6V11a4 4 0 0 1 4-4h3.4"/><path d="M15.6 7h1.4a2 2 0 0 1 0 4h-4.2a2 2 0 0 0 0 4H14"/>',
    phone: '<path d="M6.5 3h2.2l1.6 4-2 1.4a12.5 12.5 0 0 0 5.3 5.3l1.4-2 4 1.6v2.2A2.5 2.5 0 0 1 16.5 18C9.6 17.6 4.4 12.4 4 5.5A2.5 2.5 0 0 1 6.5 3Z"/>',
    shield: '<path d="M12 3 4.5 6v5.5c0 4.4 3 8.4 7.5 9.5 4.5-1.1 7.5-5.1 7.5-9.5V6L12 3Z"/><path d="m9 12 2 2 4-4"/>',
    flame: '<path d="M12 3s5 3.6 5 8.2A5 5 0 0 1 7 11.2C7 8.6 9 6.4 12 3Z"/><path d="M12 21a3 3 0 0 1-3-3c0-1.8 3-4 3-4s3 2.2 3 4a3 3 0 0 1-3 3Z"/>',
    search: '<circle cx="11" cy="11" r="6.5"/><path d="m16 16 4.5 4.5"/>',
    chevronLeft: '<path d="m14 6-6 6 6 6"/>',
    chevronRight: '<path d="m10 6 6 6-6 6"/>',
    chevronDown: '<path d="m6 9 6 6 6-6"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    minus: '<path d="M5 12h14"/>',
    target: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2"/>',
    play: '<path d="M7 4.5 19 12 7 19.5Z"/>',
    pause: '<rect x="7" y="5" width="3.5" height="14" rx="1"/><rect x="13.5" y="5" width="3.5" height="14" rx="1"/>',
    rotate: '<path d="M4 9a8 8 0 1 1 .6 6"/><path d="M4 4v5h5"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5 19 19M19 5l-1.5 1.5M6.5 17.5 5 19"/>',
    moon: '<path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5Z"/>',
    alert: '<path d="M12 3 2.5 20h19L12 3Z"/><path d="M12 9v5"/><circle cx="12" cy="17" r=".6" fill="currentColor" stroke="none"/>',
    exit: '<path d="M10 4H5v16h5"/><path d="M14 8l4 4-4 4"/><path d="M9 12h9"/>',
    stairs: '<path d="M3 19h4v-4h4v-4h4V7h4"/>',
    clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
    ruler: '<path d="m4 15 11-11 5 5-11 11-5-5Z"/><path d="m8 11 2 2M11 8l2 2M14 5l2 2"/>',
    users: '<circle cx="9" cy="8" r="3.4"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0"/><path d="M16 5.2a3.4 3.4 0 0 1 0 5.6"/><path d="M17.8 14.2A6.5 6.5 0 0 1 21.5 20"/>',
    bell: '<path d="M18 9a6 6 0 1 0-12 0c0 5-2 6-2 6h16s-2-1-2-6Z"/><path d="M10.5 20a2 2 0 0 0 3 0"/>',
    menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
    close: '<path d="m6 6 12 12M18 6 6 18"/>',
    check: '<path d="m5 13 4 4L19 7"/>',
    arrowRight: '<path d="M4 12h15"/><path d="m13 6 6 6-6 6"/>',
    pin: '<path d="M12 21s7-6.2 7-11a7 7 0 1 0-14 0c0 4.8 7 11 7 11Z"/><circle cx="12" cy="10" r="2.6"/>',
    info: '<circle cx="12" cy="12" r="8.5"/><path d="M12 11v5"/><circle cx="12" cy="8" r=".7" fill="currentColor" stroke="none"/>',
    copy: '<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M15 5.5A2.5 2.5 0 0 0 12.5 3H6a2.5 2.5 0 0 0-2.5 2.5V15"/>',
    map: '<path d="m3 6 6-3 6 3 6-3v15l-6 3-6-3-6 3V6Z"/><path d="M9 3v15M15 6v15"/>',
    lightning: '<path d="M13 2 4 14h6l-1 8 9-12h-6l1-8Z"/>',
    door: '<path d="M4 21h16"/><path d="M6 21V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v17"/><circle cx="14.5" cy="12" r="1" fill="currentColor" stroke="none"/>',
    download: '<path d="M12 3v11"/><path d="m8 10 4 4 4-4"/><path d="M4 19h16"/>',
    eye: '<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z"/><circle cx="12" cy="12" r="3"/>'
  };

  function icon(name, size, cls) {
    var body = ICONS[name] || '';
    return '<svg class="ic ' + (cls || '') + '" width="' + (size || 18) + '" height="' + (size || 18) +
      '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      body + '</svg>';
  }

  /* --------------------------------------------------------------- */
  /* State                                                            */
  /* --------------------------------------------------------------- */

  var state = {
    screen: 'overview',
    buildingId: null,
    floorId: null,
    startRoomId: null,
    route: null,
    hazards: [],
    alertLevel: 'normal',
    theme: localStorage.getItem('evac-theme') || 'dark'
  };
  document.documentElement.setAttribute('data-theme', state.theme);

  var view = document.getElementById('view');
  var sidebar = document.getElementById('sidebar');
  var scrim = document.getElementById('scrim');
  var toastHost = document.getElementById('toasts');

  var viewer = null;   // current plan viewer instance

  /* --------------------------------------------------------------- */
  /* Small helpers                                                    */
  /* --------------------------------------------------------------- */

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c];
    });
  }
  function fmtTime(sec) {
    var m = Math.floor(sec / 60), s = Math.round(sec % 60);
    if (s === 60) { m++; s = 0; }
    return m + ':' + (s < 10 ? '0' : '') + s;
  }
  function toast(msg, kind) {
    var t = document.createElement('div');
    t.className = 'toast ' + (kind ? 'toast--' + kind : '');
    t.innerHTML = icon(kind === 'warn' ? 'alert' : 'check', 16) + '<span>' + esc(msg) + '</span>';
    toastHost.appendChild(t);
    requestAnimationFrame(function () { t.classList.add('in'); });
    setTimeout(function () {
      t.classList.remove('in');
      setTimeout(function () { t.remove(); }, 300);
    }, 2600);
  }
  function building() { return D.get(state.buildingId) || D.BUILDINGS[0]; }
  function floorOf(b, id) {
    if (!b) return null;
    if (id && b.floorById[id]) return b.floorById[id];
    return b.floors[0];
  }
  function roomCount(f) { return f.rooms.filter(function (r) { return r.t !== 'void'; }).length; }
  function initials(s) { return s.split(/\s+/).map(function (w) { return w[0]; }).slice(0, 2).join('').toUpperCase(); }

  /* --------------------------------------------------------------- */
  /* Chrome                                                           */
  /* --------------------------------------------------------------- */

  var NAV = [
    { id: 'overview', label: 'Dashboard', icon: 'dashboard' },
    { id: 'buildings', label: 'Building Explorer', icon: 'buildings' },
    { id: 'plan', label: 'Floor Plans', icon: 'layers' },
    { id: 'navigate', label: 'Evacuation', icon: 'route' },
    { id: 'hotlines', label: 'Hotlines', icon: 'phone' },
    { id: 'safety', label: 'Safety Guide', icon: 'shield' }
  ];

  function renderNav() {
    var nav = document.getElementById('nav');
    nav.innerHTML = NAV.map(function (n) {
      var active = state.screen === n.id || (n.id === 'buildings' && state.screen === 'building') ||
        (n.id === 'plan' && state.screen === 'plan') || (n.id === 'navigate' && state.screen === 'navigate');
      var href = n.id === 'plan' ? '#/plan/' + (state.buildingId || 'ceit') + '/' + (state.floorId || '') :
        n.id === 'navigate' ? '#/navigate/' + (state.buildingId || 'ceit') :
        '#/' + n.id;
      return '<a class="nav-item' + (active ? ' is-active' : '') + '" href="' + href + '" data-nav="' + n.id + '">' +
        icon(n.icon, 19) + '<span>' + n.label + '</span>' +
        (n.id === 'hotlines' ? '<em class="nav-badge">24/7</em>' : '') +
        '</a>';
    }).join('');
  }

  function renderTopbar() {
    var b = state.screen === 'building' || state.screen === 'plan' || state.screen === 'navigate' ? building() : null;
    var crumb = '<a href="#/overview">Campus</a>';
    if (b) crumb += '<span class="sep">/</span><a href="#/building/' + b.id + '">' + esc(b.code) + '</a>';
    if (state.screen === 'plan' || state.screen === 'navigate') {
      var f = floorOf(b, state.floorId);
      if (f) crumb += '<span class="sep">/</span><span class="now">' + esc(f.label) + '</span>';
    }
    if (!b) {
      var cur = NAV.filter(function (n) { return n.id === state.screen; })[0];
      if (cur) crumb += '<span class="sep">/</span><span class="now">' + cur.label + '</span>';
    }
    document.getElementById('crumbs').innerHTML = crumb;

    var lv = state.alertLevel;
    var label = lv === 'emergency' ? 'Emergency' : lv === 'warning' ? 'Warning' : 'Normal';
    document.getElementById('statusPill').className = 'status-pill status-pill--' + lv;
    document.getElementById('statusPill').innerHTML =
      '<span class="dot"></span><span class="status-pill__txt">Campus status: <b>' + label + '</b></span>';
  }

  function syncShell() {
    renderNav();
    renderTopbar();
    document.querySelectorAll('.nav-item').forEach(function (a) { a.classList.remove('is-active'); });
  }

  /* --------------------------------------------------------------- */
  /* Shared partials                                                  */
  /* --------------------------------------------------------------- */

  function alertBar() {
    var lv = state.alertLevel;
    var copy = {
      normal: { t: 'No active emergency', s: 'All 4 buildings are monitored. Routes verified 2 min ago.', icon: 'shield' },
      warning: { t: 'Advisory · Scheduled drill at 14:00', s: 'CEIT and DIT will run a full evacuation drill. Expect movement on floors 1–3.', icon: 'alert' },
      emergency: { t: 'Emergency · Fire reported in CEIT Building', s: 'Evacuate via nearest fire exit. Assembly Area Alpha is active. Do not use elevators.', icon: 'flame' }
    }[lv];

    return '<div class="alertbar alertbar--' + lv + '">' +
      '<div class="alertbar__icon">' + icon(copy.icon, 20) + '</div>' +
      '<div class="alertbar__body"><strong>' + esc(copy.t) + '</strong><span>' + esc(copy.s) + '</span></div>' +
      '<div class="alertbar__preview" role="group" aria-label="Preview alert state">' +
      '<span class="alertbar__preview-label">Preview</span>' +
      ['normal', 'warning', 'emergency'].map(function (l) {
        return '<button class="chip chip--sm' + (l === lv ? ' is-on' : '') + '" data-alert="' + l + '">' + l[0].toUpperCase() + l.slice(1) + '</button>';
      }).join('') +
      '</div></div>';
  }

  function buildingCard(b, wide) {
    var roomTotal = 0, exitTotal = 0;
    b.floors.forEach(function (f) { roomTotal += roomCount(f); exitTotal += f.exits.length; });
    var live = state.alertLevel === 'emergency' && b.id === 'ceit';
    var status = live ? 'evacuating' : (b.id === 'dit' ? 'drill' : 'normal');
    var statusLabel = { normal: 'Normal', drill: 'Drill scheduled', evacuating: 'Evacuating' }[status];

    return '<article class="bcard' + (wide ? ' bcard--wide' : '') + '" data-open="' + b.id + '">' +
      '<div class="bcard__media">' +
      '<img src="' + b.photo + '" alt="' + esc(b.name) + '" loading="lazy">' +
      '<div class="bcard__scrim"></div>' +
      '<span class="badge badge--' + status + '"><i></i>' + statusLabel + '</span>' +
      '<span class="bcard__code">' + esc(b.code) + '</span>' +
      '</div>' +
      '<div class="bcard__body">' +
      '<h3>' + esc(b.name) + '</h3>' +
      '<p>' + esc(b.subtitle) + '</p>' +
      '<div class="bcard__meta">' +
      '<span>' + icon('layers', 14) + b.floors.length + ' floors</span>' +
      '<span>' + icon('door', 14) + roomTotal + ' rooms</span>' +
      '<span>' + icon('exit', 14) + exitTotal + ' exits</span>' +
      '</div>' +
      '<div class="bcard__foot">' +
      '<a class="btn btn--ghost btn--sm" href="#/plan/' + b.id + '/' + b.floors[0].id + '">' + icon('layers', 15) + 'Floor plan</a>' +
      '<a class="btn btn--primary btn--sm" href="#/navigate/' + b.id + '">' + icon('route', 15) + 'Navigate</a>' +
      '</div></div></article>';
  }

  function statCard(iconName, value, label, note, tone) {
    return '<div class="statcard' + (tone ? ' statcard--' + tone : '') + '">' +
      '<div class="statcard__ic">' + icon(iconName, 18) + '</div>' +
      '<div class="statcard__val">' + value + '</div>' +
      '<div class="statcard__label">' + label + '</div>' +
      (note ? '<div class="statcard__note">' + note + '</div>' : '') +
      '</div>';
  }

  function pageHead(eyebrow, title, sub, actions) {
    return '<header class="pagehead">' +
      '<div><div class="eyebrow">' + esc(eyebrow) + '</div><h1>' + title + '</h1>' +
      (sub ? '<p class="pagehead__sub">' + sub + '</p>' : '') + '</div>' +
      (actions ? '<div class="pagehead__actions">' + actions + '</div>' : '') +
      '</header>';
  }

  /* --------------------------------------------------------------- */
  /* Screen · Dashboard                                               */
  /* --------------------------------------------------------------- */

  function screenOverview() {
    var s = D.stats();
    var readiness = [92, 88, 96, 90];
    var next = D.BUILDINGS[0];

    return pageHead('Emergency operations overview', 'Campus Evacuation Dashboard',
      'Live status, building readiness and one-click access to every evacuation route on campus.',
      '<button class="btn btn--ghost" id="goHotlines">' + icon('phone', 16) + 'Hotlines</button>' +
      '<a class="btn btn--danger" href="#/navigate/ceit">' + icon('lightning', 16) + 'Start evacuation</a>')
      + alertBar()

      + '<div class="stat-grid">'
      + statCard('buildings', s.buildings, 'Buildings mapped', 'All colleges covered')
      + statCard('layers', s.floors, 'Floors digitised', s.rooms + ' rooms with routes')
      + statCard('exit', s.exits, 'Emergency exits', s.stairs + ' stairwells linked', 'green')
      + statCard('clock', '2:14', 'Avg. predicted clear time', 'Longest: DIT 5F · 4:32', 'amber')
      + '</div>'

      + '<div class="dash-split">'
      + '<section class="panel">'
      + '<div class="panel__head"><div><h2>Building status</h2><p>Select a building to open its floor plans</p></div>'
      + '<div class="seg" role="tablist"><button class="seg__btn is-on" data-filter="all">All</button><button class="seg__btn" data-filter="floor">Multi-floor</button></div></div>'
      + '<div class="bgrid">' + D.BUILDINGS.map(function (b) { return buildingCard(b); }).join('') + '</div>'
      + '</section>'

      + '<aside class="dash-rail">'
      + '<section class="panel panel--tight">'
      + '<div class="panel__head"><h2>Readiness</h2><span class="pill pill--green">98%</span></div>'
      + D.BUILDINGS.map(function (b, i) {
        return '<div class="readrow"><div class="readrow__top"><span>' + esc(b.code) + '</span><b>' + readiness[i] + '%</b></div>' +
          '<div class="meter"><i style="width:' + readiness[i] + '%"></i></div></div>';
      }).join('')
      + '<p class="hint">' + icon('info', 14) + ' Score = exits verified + route coverage + last drill.</p>'
      + '</section>'

      + '<section class="panel panel--tight">'
      + '<div class="panel__head"><h2>Quick actions</h2></div>'
      + '<div class="quick">'
      + '<a class="quick__item" href="#/plan/' + next.id + '/' + next.floors[0].id + '">' + icon('layers', 18) + '<span>Open a floor plan<small>Zoom, inspect rooms</small></span></a>'
      + '<a class="quick__item" href="#/navigate/dit">' + icon('route', 18) + '<span>Plan a route<small>Start from any room</small></span></a>'
      + '<a class="quick__item" href="#/hotlines">' + icon('phone', 18) + '<span>Emergency hotlines<small>PNP · BFP · MDRRMO</small></span></a>'
      + '<a class="quick__item" href="#/safety">' + icon('shield', 18) + '<span>Safety guide<small>Before, during, after</small></span></a>'
      + '</div></section>'

      + '<section class="panel panel--tight">'
      + '<div class="panel__head"><h2>Activity</h2><span class="pill">Today</span></div>'
      + '<ol class="timeline">'
      + '<li><i class="tl-dot tl-dot--green"></i><div><b>Route coverage verified</b><span>DIT · all 5 floors · 09:12</span></div></li>'
      + '<li><i class="tl-dot tl-dot--amber"></i><div><b>Exit 2F-East flagged</b><span>DIET · obstruction · 08:40</span></div></li>'
      + '<li><i class="tl-dot"></i><div><b>Floor plan imported</b><span>DCEEE 4F · 08:05</span></div></li>'
      + '</ol></section>'
      + '</aside></div>';
  }

  /* --------------------------------------------------------------- */
  /* Screen · Building Explorer                                       */
  /* --------------------------------------------------------------- */

  function screenBuildings() {
    return pageHead('Building explorer', 'All buildings',
      'Four academic buildings, ' + D.stats().floors + ' floors and ' + D.stats().rooms + ' rooms are mapped. Choose a building to drill into its layout.',
      '<div class="search"><span>' + icon('search', 16) + '</span><input id="bSearch" type="search" placeholder="Search building or college…" aria-label="Search buildings"></div>')
      + '<div class="filterbar">'
      + '<button class="chip is-on" data-bfilter="all">All buildings <b>' + D.BUILDINGS.length + '</b></button>'
      + '<button class="chip" data-bfilter="multi">Multi-storey <b>4</b></button>'
      + '<button class="chip" data-bfilter="lab">With laboratories <b>2</b></button>'
      + '<span class="filterbar__sep"></span>'
      + '<span class="filterbar__note">' + icon('info', 14) + ' Rooms are transcribed from the official 2026 evacuation-plan PDFs.</span>'
      + '</div>'
      + '<div class="browse-list" id="browseList">' + D.BUILDINGS.map(browseRow).join('') + '</div>';
  }

  function browseRow(b) {
    var rooms = 0, exits = 0;
    b.floors.forEach(function (f) { rooms += roomCount(f); exits += f.exits.length; });
    var prov = b.floors.filter(function (f) { return f.provisional; }).length;
    return '<article class="brow" data-search="' + esc((b.name + ' ' + b.subtitle + ' ' + b.code).toLowerCase()) + '">' +
      '<div class="brow__thumb"><img src="' + b.photo + '" alt="" loading="lazy"><span class="brow__code">' + esc(b.code) + '</span></div>' +
      '<div class="brow__main">' +
      '<div class="brow__title"><h3>' + esc(b.name) + '</h3><span class="badge badge--normal"><i></i>Ready</span></div>' +
      '<p>' + esc(b.subtitle) + ' · ' + esc(b.address) + '</p>' +
      '<div class="brow__stats">'
      + '<span>' + icon('layers', 14) + '<b>' + b.floors.length + '</b> floors</span>'
      + '<span>' + icon('door', 14) + '<b>' + rooms + '</b> rooms</span>'
      + '<span>' + icon('exit', 14) + '<b>' + exits + '</b> exits</span>'
      + (prov ? '<span class="warn">' + icon('info', 14) + prov + ' floor(s) provisional</span>' : '<span class="ok">' + icon('check', 14) + 'Fully labelled</span>')
      + '</div></div>' +
      '<div class="brow__floors">' + b.floors.map(function (f) {
        return '<button class="floorchip" data-floor="' + b.id + '|' + f.id + '">' + f.short + (f.provisional ? '<i>*</i>' : '') + '</button>';
      }).join('') + '</div>' +
      '<div class="brow__actions">'
      + '<a class="btn btn--ghost btn--sm" href="#/building/' + b.id + '">Details</a>'
      + '<a class="btn btn--primary btn--sm" href="#/navigate/' + b.id + '">' + icon('route', 15) + 'Evacuate</a>'
      + '</div></article>';
  }

  /* --------------------------------------------------------------- */
  /* Screen · Building detail                                         */
  /* --------------------------------------------------------------- */

  function screenBuilding() {
    var b = building();
    var rooms = 0, exits = 0;
    b.floors.forEach(function (f) { rooms += roomCount(f); exits += f.exits.length; });

    return '<div class="breadline"><a href="#/buildings">' + icon('chevronLeft', 15) + 'All buildings</a></div>'
      + '<section class="bhero" style="--accent:' + b.accent + '">'
      + '<img class="bhero__img" src="' + b.photo + '" alt="' + esc(b.name) + '">'
      + '<div class="bhero__fade"></div>'
      + '<div class="bhero__body">'
      + '<span class="badge badge--normal"><i></i>Operational</span>'
      + '<h1>' + esc(b.name) + '</h1>'
      + '<p>' + esc(b.subtitle) + ' · ' + esc(b.address) + '</p>'
      + '<div class="bhero__stats">'
      + '<span>' + icon('layers', 15) + b.floors.length + ' floors</span>'
      + '<span>' + icon('door', 15) + rooms + ' rooms</span>'
      + '<span>' + icon('exit', 15) + exits + ' exits</span>'
      + '<span>' + icon('stairs', 15) + (b.floors[0].stairs || []).length + ' stairwells</span>'
      + '</div>'
      + '<div class="bhero__actions">'
      + '<a class="btn btn--primary" href="#/navigate/' + b.id + '">' + icon('route', 16) + 'Plan evacuation</a>'
      + '<a class="btn btn--glass" href="#/plan/' + b.id + '/' + b.floors[0].id + '">' + icon('layers', 16) + 'Floor plans</a>'
      + '</div></div></section>'

      + '<div class="two-col">'
      + '<section class="panel">'
      + '<div class="panel__head"><div><h2>Floors</h2><p>Open a floor to inspect rooms, exits and equipment</p></div></div>'
      + '<div class="floorlist">' + b.floors.map(function (f, i) {
        return '<a class="floorrow" href="#/plan/' + b.id + '/' + f.id + '">'
          + '<span class="floorrow__lvl">' + f.short + '</span>'
          + '<span class="floorrow__name">' + esc(f.label) + (f.provisional ? ' <em class="tag tag--amber">provisional</em>' : '') + '</span>'
          + '<span class="floorrow__meta">' + roomCount(f) + ' rooms · ' + f.exits.length + ' exits</span>'
          + icon('chevronRight', 16) + '</a>';
      }).join('') + '</div></section>'

      + '<aside class="stack">'
      + '<section class="panel panel--tight">'
      + '<div class="panel__head"><h2>Building profile</h2></div>'
      + '<dl class="kv">'
      + '<div><dt>College</dt><dd>' + esc(b.college) + '</dd></div>'
      + '<div><dt>Structure</dt><dd>' + esc(b.built) + '</dd></div>'
      + '<div><dt>Exits mapped</dt><dd>' + exits + '</dd></div>'
      + '<div><dt>Last drill</dt><dd>18 Nov 2026</dd></div>'
      + '<div><dt>Plan source</dt><dd>2026 Evacuation Plan (PDF)</dd></div>'
      + '</dl></section>'
      + '<section class="panel panel--tight">'
      + '<div class="panel__head"><h2>Assembly areas</h2></div>'
      + b.assembly.map(function (a, i) {
        return '<div class="assembly-row"><span class="assembly-row__pin">' + (i + 1) + '</span><div><b>' + esc(a.name.split('·')[0].trim()) + '</b><span>' + esc(a.name.split('·')[1] || '') + '</span></div></div>';
      }).join('')
      + '<a class="link-inline" href="#/plan/' + b.id + '/' + b.floors[0].id + '">' + icon('map', 14) + 'Show on floor plan</a>'
      + '</section>'
      + '<section class="panel panel--tight photo-panel">'
      + '<img src="' + b.corridorPhoto + '" alt="Interior corridor of ' + esc(b.code) + '" loading="lazy">'
      + '<div class="photo-panel__cap">' + icon('eye', 14) + 'Interior reference · ' + esc(b.code) + '</div>'
      + '</section>'
      + '</aside></div>';
  }

  /* --------------------------------------------------------------- */
  /* Screen · Floor plan                                              */
  /* --------------------------------------------------------------- */

  var planUI = { q: '', selected: null, hazardsOn: false, legend: true };

  function screenPlan() {
    var b = building();
    var f = floorOf(b, state.floorId);

    return '<div class="breadline"><a href="#/building/' + b.id + '">' + icon('chevronLeft', 15) + esc(b.code) + '</a>'
      + '<span>/</span><span class="now">' + esc(f.label) + '</span></div>'
      + '<h1 class="sr-only">' + esc(b.code) + ' floor plans — ' + esc(f.label) + '</h1>'
      + '<div class="planpage">'
      + '<section class="panel panel--flush planpanel">'
      + '<div class="plantoolbar">'
      + '<div class="floorswl" role="tablist" aria-label="Select floor">'
      + b.floors.map(function (fl) {
        return '<a class="floorsw' + (fl.id === f.id ? ' is-on' : '') + '" href="#/plan/' + b.id + '/' + fl.id + '" role="tab" aria-selected="' + (fl.id === f.id) + '">' +
          '<b>' + fl.short + '</b><span>' + roomCount(fl) + ' rooms</span></a>';
      }).join('') + '</div>'
      + '<div class="plantools">'
      + '<button class="icon-btn" id="pzIn" title="Zoom in" aria-label="Zoom in">' + icon('plus', 17) + '</button>'
      + '<button class="icon-btn" id="pzOut" title="Zoom out" aria-label="Zoom out">' + icon('minus', 17) + '</button>'
      + '<button class="icon-btn" id="pzFit" title="Reset view" aria-label="Reset view">' + icon('rotate', 16) + '</button>'
      + '<span class="toolsep"></span>'
      + '<button class="btn btn--ghost btn--sm" id="hazToggle">' + icon('flame', 15) + 'Simulate hazard</button>'
      + '<a class="btn btn--primary btn--sm" href="#/navigate/' + b.id + '/' + f.id + '">' + icon('route', 15) + 'Route from here</a>'
      + '</div></div>'
      + '<div class="planstage" id="planStage">'
      + '<div class="planstage__hint">' + icon('info', 14) + '<span>Drag to pan · scroll or pinch to zoom · click a room to inspect</span></div>'
      + '<div class="planwrap" id="planWrap"></div>'
      + '<div class="legend" id="legend">'
      + '<span><i class="lg lg--room"></i>Room</span>'
      + '<span><i class="lg lg--corr"></i>Corridor</span>'
      + '<span><i class="lg lg--stair"></i>Stairwell</span>'
      + '<span><i class="lg lg--exit"></i>Exit</span>'
      + '<span><i class="lg lg--ext"></i>Extinguisher</span>'
      + '<span><i class="lg lg--alarm"></i>Alarm</span>'
      + '</div>'
      + '<div class="provisional-note' + (f.provisional ? '' : ' is-hidden') + '">' + icon('alert', 14) + 'This floor has no room labels on the source PDF — numbers are provisional.</div>'
      + '</div></section>'

      + '<aside class="planrail">'
      + '<section class="panel panel--tight" id="roomCard">' + roomCard(f) + '</section>'
      + '<section class="panel panel--tight roomindex">'
      + '<div class="panel__head"><h2>Rooms on this floor</h2><span class="pill">' + roomCount(f) + '</span></div>'
      + '<div class="roomsearch">' + icon('search', 15) + '<input id="roomQ" type="search" placeholder="Find a room…" aria-label="Find a room"></div>'
      + '<div class="roomlist" id="roomList">' + roomListHTML(f, '') + '</div>'
      + '</section>'
      + '</aside></div>';
  }

  function roomCard(f) {
    var id = planUI.selected;
    var room = id ? f.roomById[id] : null;
    if (!room) {
      return '<div class="roomcard roomcard--empty">'
        + '<div class="roomcard__hint">' + icon('target', 22) + '</div>'
        + '<h3>Inspect a room</h3>'
        + '<p>Click any room on the plan to see its type, capacity and nearest way out.</p>'
        + '<div class="roomcard__facts">'
        + '<div><span>Floor</span><b>' + esc(f.label) + '</b></div>'
        + '<div><span>Rooms</span><b>' + roomCount(f) + '</b></div>'
        + '<div><span>Exits</span><b>' + f.exits.length + '</b></div>'
        + '<div><span>Stairs</span><b>' + (f.stairs || []).length + '</b></div>'
        + '</div></div>';
    }
    var label = D.TYPE_LABEL[room.t] || 'Room';
    return '<div class="roomcard">'
      + '<div class="roomcard__type"><i style="background:' + typeColor(room.t) + '"></i>' + esc(label) + '</div>'
      + '<h3>' + esc(room.n) + '</h3>'
      + '<p class="roomcard__loc">' + esc(building().code) + ' · ' + esc(f.label) + '</p>'
      + '<div class="roomcard__facts">'
      + '<div><span>Approx. area</span><b>' + Math.round(room.w * room.h * 0.0025) + ' m²</b></div>'
      + '<div><span>Nearest stair</span><b>' + esc(nearestStair(f, room)) + '</b></div>'
      + '<div><span>Nearest exit</span><b>' + esc(nearestExitName(f, room)) + '</b></div>'
      + '<div><span>Walk to exit</span><b>~' + nearestExitSeconds(f, room) + 's</b></div>'
      + '</div>'
      + '<a class="btn btn--primary btn--block" href="#/navigate/' + building().id + '/' + f.id + '/' + room.id + '">'
      + icon('route', 16) + 'Evacuate from ' + esc(shortName(room.n)) + '</a>'
      + '</div>';
  }

  function roomListHTML(f, q) {
    var groups = {};
    f.rooms.forEach(function (r) {
      if (r.t === 'void') return;
      if (q && r.n.toLowerCase().indexOf(q.toLowerCase()) === -1) return;
      (groups[r.t] = groups[r.t] || []).push(r);
    });
    var keys = Object.keys(groups);
    if (!keys.length) return '<p class="empty">No room matches “' + esc(q) + '”.</p>';
    return keys.map(function (t) {
      return '<div class="roomgroup"><div class="roomgroup__head"><i style="background:' + typeColor(t) + '"></i>' +
        (D.TYPE_LABEL[t] || t) + '<span>' + groups[t].length + '</span></div>'
        + groups[t].map(function (r) {
          return '<button class="roomrow' + (planUI.selected === r.id ? ' is-on' : '') + '" data-room="' + r.id + '">'
            + '<span>' + esc(r.n) + '</span>' + icon('chevronRight', 14) + '</button>';
        }).join('') + '</div>';
    }).join('');
  }

  function typeColor(t) {
    return ({ office: '#60A5FA', lab: '#A78BFA', classroom: '#38BDF8', restroom: '#94A3B8',
      storage: '#64748B', lobby: '#2DD4BF', court: '#34D399', terrace: '#34D399',
      bridge: '#F472B6', elevator: '#FBBF24', mechanical: '#FB923C', hazard: '#EF4444' })[t] || '#94A3B8';
  }
  function shortName(n) { return n.length > 22 ? n.slice(0, 21) + '…' : n; }

  function nearestStair(f, room) {
    var best = null, bd = Infinity;
    (f.stairs || []).forEach(function (s) {
      var d = Math.hypot((s.attach ? s.attach[0] : s.x) - (room.x + room.w / 2), (s.attach ? s.attach[1] : s.y) - (room.y + room.h / 2));
      if (d < bd) { bd = d; best = s; }
    });
    return best ? best.n : '—';
  }
  function nearestExitObj(f, room) {
    /* nearest exit on this floor, or on ground floor if none here */
    var fl = f;
    if (!fl.exits.length) fl = building().floors[0];
    var best = null, bd = Infinity;
    fl.exits.forEach(function (x) {
      var d = Math.hypot(x.x - (room.x + room.w / 2), x.y - (room.y + room.h / 2));
      if (d < bd) { bd = d; best = x; }
    });
    return { exit: best, onFloor: fl, dist: bd };
  }
  function nearestExitName(f, room) {
    var o = nearestExitObj(f, room);
    return o.exit ? o.exit.n + (o.onFloor.id !== f.id ? ' (GF)' : '') : '—';
  }
  function nearestExitSeconds(f, room) {
    var o = nearestExitObj(f, room);
    if (!o.exit) return '—';
    var extra = (building().floors.indexOf(o.onFloor) - building().floors.indexOf(f)) * 26;
    return Math.max(6, Math.round(o.dist * 0.05 / 1.2) + Math.max(0, extra));
  }

  /* ---------- plan screen wiring ---------- */

  function mountPlan() {
    var b = building();
    var f = floorOf(b, state.floorId);
    var wrap = document.getElementById('planWrap');
    if (!wrap) return;

    viewer = new P.Viewer(wrap, {
      onRoomClick: function (id) {
        planUI.selected = id;
        document.getElementById('roomCard').innerHTML = roomCard(f);
        var list = document.getElementById('roomList');
        if (list) list.innerHTML = roomListHTML(f, planUI.q);
        bindRoomList(f);
      }
    });
    viewer.setFloor(b, f, { hazards: state.hazards });

    document.getElementById('pzIn').onclick = function () { viewer.zoomBy(1.2); };
    document.getElementById('pzOut').onclick = function () { viewer.zoomBy(1 / 1.2); };
    document.getElementById('pzFit').onclick = function () { viewer.fit(); };
    document.getElementById('hazToggle').onclick = function () {
      planUI.hazardsOn = !planUI.hazardsOn;
      state.hazards = planUI.hazardsOn ? demoHazards(f) : [];
      this.classList.toggle('is-on', planUI.hazardsOn);
      this.innerHTML = icon('flame', 15) + (planUI.hazardsOn ? 'Clear hazard' : 'Simulate hazard');
      viewer.renderOpts = { hazards: state.hazards };
      viewer.setFloor(b, f, { hazards: state.hazards });
      if (state.hazards.length) toast('Hazard zone active — routes now avoid it', 'warn');
    };

    var q = document.getElementById('roomQ');
    if (q) q.addEventListener('input', function () {
      planUI.q = this.value;
      document.getElementById('roomList').innerHTML = roomListHTML(f, planUI.q);
      bindRoomList(f);
    });
    bindRoomList(f);

    if (planUI.selected) viewer.select(planUI.selected);
  }

  function bindRoomList(f) {
    document.querySelectorAll('#roomList .roomrow').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var id = this.getAttribute('data-room');
        planUI.selected = id;
        viewer.select(id);
        document.getElementById('roomCard').innerHTML = roomCard(f);
        document.querySelectorAll('#roomList .roomrow').forEach(function (x) { x.classList.remove('is-on'); });
        this.classList.add('is-on');
      });
    });
  }

  function demoHazards(f) {
    var sh = f.shell;
    /* a corridor blockage roughly a third of the way along, drawn from the
       building's own geometry so it works on every floor */
    var y = f.corridor[0][1];
    return [{
      floorId: f.id,
      rect: [sh[0] + sh[2] * 0.30, y - 42, sh[2] * 0.22, 84],
      label: 'Corridor fire'
    }];
  }

  /* --------------------------------------------------------------- */
  /* Screen · Evacuation navigation                                   */
  /* --------------------------------------------------------------- */

  function screenNavigate() {
    var b = building();
    var f = floorOf(b, state.floorId);
    if (!state.startRoomId || !f.roomById[state.startRoomId]) {
      var first = f.rooms.filter(function (r) { return r.t !== 'void' && r.t !== 'restroom'; })[0];
      state.startRoomId = first ? first.id : null;
    }
    return '<div class="breadline"><a href="#/building/' + b.id + '">' + icon('chevronLeft', 15) + esc(b.code) + '</a>'
      + '<span>/</span><span class="now">Evacuation</span></div>'
      + '<h1 class="sr-only">Evacuation route planner — ' + esc(b.code) + '</h1>'
      + '<div class="evacpage">'
      + '<div class="evacmain">'
      + '<section class="panel panel--flush">'
      + '<div class="evacbar">'
      + '<div class="evacbar__pick">'
      + '<label for="startSel">' + icon('pin', 15) + 'Starting location</label>'
      + '<div class="picker">'
      + '<select id="startSel">' + b.floors.map(function (fl) {
        return '<optgroup label="' + esc(fl.label) + '">' + fl.rooms.filter(function (r) { return r.t !== 'void'; }).map(function (r) {
          return '<option value="' + fl.id + '|' + r.id + '"' + (fl.id === f.id && r.id === state.startRoomId ? ' selected' : '') + '>' + esc(r.n) + '</option>';
        }).join('') + '</optgroup>';
      }).join('') + '</select>' + icon('chevronDown', 15, 'picker__chev') + '</div>'
      + '</div>'
      + '<div class="evacbar__haz">'
      + '<button class="btn btn--ghost btn--sm" id="evacHaz">' + icon('flame', 15) + 'Hazard' + '</button>'
      + '<button class="btn btn--primary btn--sm" id="evacCalc">' + icon('lightning', 15) + 'Recalculate</button>'
      + '</div></div>'
      + '<div class="floortabs" id="floorTabs"></div>'
      + '<div class="planstage planstage--evac" id="planStage">'
      + '<div class="planwrap" id="planWrap"></div>'
      + '<div class="legend legend--compact">'
      + '<span><i class="lg lg--route"></i>Evacuation route</span>'
      + '<span><i class="lg lg--exit"></i>Exit</span>'
      + '<span><i class="lg lg--assembly"></i>Assembly</span>'
      + '</div>'
      + '<div class="playbar" id="playbar">'
      + '<button class="playbtn" id="playBtn" aria-label="Play evacuation walkthrough">' + icon('play', 18) + '</button>'
      + '<div class="playbar__track"><div class="playbar__fill" id="playFill"></div></div>'
      + '<span class="playbar__time" id="playTime">0:00</span>'
      + '</div>'
      + '</div></section>'
      + '<section class="steps" id="steps"></section>'
      + '</div>'
      + '<aside class="evacrail" id="evacRail"></aside>'
      + '</div>';
  }

  function mountNavigate() {
    var b = building();
    var f = floorOf(b, state.floorId);
    var wrap = document.getElementById('planWrap');
    if (!wrap) return;

    viewer = new P.Viewer(wrap, {});
    viewer.setFloor(b, f, { hazards: state.hazards });

    /* floor tabs reflect the floors the route actually uses */
    renderFloorTabs();

    var sel = document.getElementById('startSel');
    sel.addEventListener('change', function () {
      var parts = this.value.split('|');
      state.floorId = parts[0];
      state.startRoomId = parts[1];
      state.hazards = [];
      planUI.hazardsOn = false;
      location.hash = '#/navigate/' + b.id + '/' + parts[0] + '/' + parts[1];
    });

    document.getElementById('evacCalc').onclick = function () {
      computeAndDraw(true);
    };
    document.getElementById('evacHaz').onclick = function () {
      var st = state.hazards.length ? [] : demoHazards(floorOf(b, state.floorId));
      state.hazards = st;
      this.classList.toggle('is-on', st.length > 0);
      this.innerHTML = icon('flame', 15) + (st.length ? 'Clear hazard' : 'Hazard');
      viewer.setFloor(b, floorOf(b, state.floorId), { hazards: st });
      computeAndDraw(false, true);
      if (st.length) toast('Simulated fire on ' + floorOf(b, state.floorId).label + ' — route re-optimised', 'warn');
    };

    document.getElementById('playBtn').onclick = playRoute;

    computeAndDraw(false);
  }

  function renderFloorTabs() {
    var b = building();
    var host = document.getElementById('floorTabs');
    if (!host) return;
    var used = state.route && state.route.ok
      ? state.route.segments.map(function (s) { return s.floorId; })
      : [state.floorId];
    host.innerHTML = b.floors.map(function (fl) {
      var on = fl.id === floorOf(b, state.floorId).id;
      var inRoute = used.indexOf(fl.id) >= 0;
      return '<button class="floortab' + (on ? ' is-on' : '') + (inRoute ? ' in-route' : '') + '" data-floor="' + fl.id + '">'
        + '<b>' + fl.short + '</b>' + (inRoute ? '<i class="floortab__dot"></i>' : '') + '</button>';
    }).join('');
    host.querySelectorAll('.floortab').forEach(function (btn) {
      btn.onclick = function () {
        var id = this.getAttribute('data-floor');
        state.floorId = id;
        var hist = '#/navigate/' + building().id + '/' + id + '/' + state.startRoomId;
        history.replaceState(null, '', hist);
        viewer.setFloor(building(), building().floorById[id], { hazards: state.hazards });
        if (state.route && state.route.ok) {
          viewer.drawRoute(state.route);
          viewer.select(state.startRoomId);
        }
        renderFloorTabs();
        renderTopbar();
      };
    });
  }

  function computeAndDraw(announce, keepFloor) {
    var b = building();
    var f = floorOf(b, state.floorId);
    var res = R.route(b, {
      floorId: f.id,
      startRoomId: state.startRoomId,
      hazards: state.hazards
    });
    state.route = res;

    if (!res.ok) {
      viewer.clearRoute();
      document.getElementById('evacRail').innerHTML = errorRail(res.reason);
      document.getElementById('steps').innerHTML = '';
      renderFloorTabs();
      if (announce) toast(res.reason, 'warn');
      return;
    }

    /* follow the route: show the departure floor */
    if (!keepFloor) {
      var firstSegFloor = res.segments[0].floorId;
      if (viewer.floor.id !== firstSegFloor) {
        state.floorId = firstSegFloor;
        viewer.setFloor(b, b.floorById[firstSegFloor], { hazards: state.hazards });
      }
    }

    viewer.select(state.startRoomId);
    viewer.drawRoute(res);
    document.getElementById('evacRail').innerHTML = routeRail(res);
    document.getElementById('steps').innerHTML = stepsHTML(res);
    renderFloorTabs();
    renderTopbar();

    document.getElementById('playFill').style.width = '0%';
    document.getElementById('playTime').textContent = '0:00';
    if (announce) toast('Route updated · ' + fmtTime(res.seconds) + ' to ' + (res.assembly ? res.assembly.name.split('·')[0].trim() : 'safety'));
  }

  function errorRail(reason) {
    return '<section class="panel panel--tight state state--danger">'
      + '<div class="state__ic">' + icon('alert', 22) + '</div>'
      + '<h3>No safe route</h3><p>' + esc(reason) + '</p>'
      + '<button class="btn btn--ghost btn--block" id="clearHaz">' + icon('rotate', 15) + 'Clear hazard and retry</button>'
      + '</section>';
  }

  function routeRail(res) {
    var startFloorLabel = (building().floorById[res.segments[0].floorId] || {}).label || '';
    return '<section class="panel panel--tight">'
      + '<div class="panel__head"><div><h2>Your route</h2><p>' + esc(building().code) + ' · from ' + esc(startFloorLabel) + '</p></div>'
      + '<span class="pill pill--green">' + icon('check', 12) + 'Safe</span></div>'
      + '<div class="route-stats">'
      + '<div class="route-stat route-stat--lg"><span>Est. time</span><b>' + fmtTime(res.seconds) + '</b><em>min:sec</em></div>'
      + '<div class="route-stat"><span>Distance</span><b>' + Math.round(res.meters) + ' m</b></div>'
      + '<div class="route-stat"><span>Floors</span><b>' + (res.segments.length > 1 ? '-' + (res.segments.length - 1) : 'Same') + '</b></div>'
      + '<div class="route-stat"><span>Stairwells</span><b>' + res.stairsUsed + '</b></div>'
      + '</div>'
      + '<div class="dest">'
      + '<div class="dest__row"><span class="dest__ic dest__ic--exit">' + icon('exit', 17) + '</span><div><span>Exit</span><b>' + esc(res.exit.name) + '</b><em>' + esc(res.exit.floorLabel) + '</em></div></div>'
      + (res.assembly ? '<div class="dest__row"><span class="dest__ic dest__ic--asm">' + icon('pin', 17) + '</span><div><span>Assembly area</span><b>' + esc(res.assembly.name.split('·')[0].trim()) + '</b><em>' + esc(res.assembly.name.split('·')[1] || '') + '</em></div></div>' : '')
      + '</div>'
      + '<button class="btn btn--primary btn--block" id="railPlay">' + icon('play', 15) + 'Play walkthrough</button>'
      + '</section>'
      + '<section class="panel panel--tight note-panel">'
      + '<div class="note-panel__head">' + icon('info', 15) + 'Why this route?</div>'
      + '<p>Cost is measured in <b>travel seconds</b>, not distance. A longer corridor to a ground-floor door can beat a shorter queue at a stairwell — exactly how a real evacuation behaves.</p>'
      + '<div class="note-panel__speeds">'
      + '<span>Corridor 1.2 m/s</span><span>Stairs 0.55 m/s</span><span>Outdoor 1.35 m/s</span>'
      + '</div></section>';
  }

  function stepsHTML(res) {
    return '<div class="steps__head"><h2>Turn-by-turn</h2><span>' + res.steps.length + ' steps</span></div>'
      + '<ol class="step">' + res.steps.map(function (s, i) {
        var ic = { start: 'pin', stairs: 'stairs', exit: 'exit', assembly: 'users' }[s.k] || 'arrowRight';
        return '<li class="step__item"><span class="step__dot">' + icon(ic, 15) + '</span>'
          + '<div><b>' + esc(s.t) + '</b></div>'
          + (i === res.steps.length - 1 ? '<span class="step__end">' + icon('check', 14) + '</span>' : '')
          + '</li>';
      }).join('') + '</ol>';
  }

  function playRoute() {
    var b = building();
    if (!state.route || !state.route.ok) { computeAndDraw(false); }
    if (!state.route || !state.route.ok) return;

    var btn = document.getElementById('playBtn');
    btn.innerHTML = icon('pause', 18);
    btn.classList.add('is-playing');

    viewer.play(state.route, {
      onFloor: function (fid) {
        var fl = b.floorById[fid];
        if (!fl || viewer.floor.id === fid) return;
        state.floorId = fid;
        viewer.setFloor(b, fl, { hazards: state.hazards });
        viewer.drawRoute(state.route);
        renderFloorTabs();
        renderTopbar();
      },
      onProgress: function (p) {
        var fill = document.getElementById('playFill');
        var time = document.getElementById('playTime');
        if (fill) fill.style.width = (p * 100).toFixed(1) + '%';
        if (time) time.textContent = fmtTime(state.route.seconds * p);
      },
      onDone: function () {
        btn.innerHTML = icon('rotate', 17);
        btn.classList.remove('is-playing');
        toast('Evacuation complete — proceed to ' + (state.route.assembly ? state.route.assembly.name.split('·')[0].trim() : 'the assembly area'));
      }
    });
  }

  /* --------------------------------------------------------------- */
  /* Screen · Hotlines                                                */
  /* --------------------------------------------------------------- */

  var HOTLINES = [
    {
      id: 'pnp', org: 'PNP Indang', role: 'Philippine National Police',
      addr: 'Brgy. Gregorio, TMC, Cavite', email: 'indangmpspcr@gmail.com',
      numbers: ['0949-184-9145'],
      note: 'Crime, security threats, crowd control during evacuation.',
      icon: 'shield', tone: 'blue'
    },
    {
      id: 'bfp', org: 'BFP Indang', role: 'Bureau of Fire Protection',
      addr: 'J. Dimabiling St., Indang, Cavite', email: 'facebook.com/BFPIndangFSCavite',
      numbers: ['415-1217', '0947-228-4106', '0915-603-4245'],
      note: 'Fire, smoke, rescue and hazardous-material incidents.',
      icon: 'flame', tone: 'red', primary: true
    },
    {
      id: 'mdrrmo', org: 'Indang MDRRMO', role: 'Disaster Risk Reduction & Management',
      addr: 'Poblacion III, Indang, Cavite', email: 'facebook.com/Indang-Mdrrmo',
      numbers: ['433-9220', '0969-518-7504', '0952-652-9265'],
      note: 'Earthquake, typhoon, flood and evacuation coordination.',
      icon: 'alert', tone: 'amber'
    },
    {
      id: 'pdrrmo', org: 'PDRRMO Cavite', role: 'Provincial Disaster Risk Reduction Office',
      addr: 'Provincial Capitol Compound, Trece Martires City', email: 'fcavite.pdrrmo@gmail.com',
      numbers: ['(046) 419-1652', '0917-858-8263'],
      note: 'Province-wide response and resource mobilisation.',
      icon: 'map', tone: 'violet'
    },
    {
      id: 'cvsu', org: 'CvSU Civil Security', role: 'Campus security office',
      addr: 'CvSU Indang Campus', email: '',
      numbers: ['0998-937-0124', '0967-016-0231'],
      note: 'Campus gates, incident reporting and assembly-area control.',
      icon: 'shield', tone: 'green', campus: true
    }
  ];

  function screenHotlines() {
    return pageHead('Emergency contacts', 'Emergency hotlines',
      'Verified from the 2026 evacuation-plan sheets. Tap any number to call it from a mobile device.',
      '<a class="btn btn--ghost" href="#/safety">' + icon('shield', 16) + 'Safety guide</a>')
      + '<div class="alertbar alertbar--emergency alertbar--slim">'
      + '<div class="alertbar__icon">' + icon('alert', 20) + '</div>'
      + '<div class="alertbar__body"><strong>Life-threatening emergency?</strong><span>Call 911 first, then campus security. Give your building, floor and room.</span></div>'
      + '<a class="btn btn--danger btn--sm" href="tel:911">' + icon('phone', 15) + 'Call 911</a></div>'

      + '<div class="hotgrid">' + HOTLINES.map(function (hl) {
        return '<article class="hotcard hotcard--' + hl.tone + (hl.primary ? ' hotcard--primary' : '') + '">'
          + '<div class="hotcard__top"><span class="hotcard__ic">' + icon(hl.icon, 20) + '</span>'
          + (hl.campus ? '<span class="tag tag--green">Campus · 24/7</span>' : '<span class="tag">External agency</span>') + '</div>'
          + '<h3>' + esc(hl.org) + '</h3>'
          + '<p class="hotcard__role">' + esc(hl.role) + '</p>'
          + '<div class="hotcard__nums">' + hl.numbers.map(function (n) {
            var tel = n.replace(/[^0-9+]/g, '');
            return '<a class="num" href="tel:' + tel + '"><span class="num__ic">' + icon('phone', 15) + '</span>'
              + '<b>' + esc(n) + '</b><em>Call</em></a>';
          }).join('') + '</div>'
          + (hl.email ? '<p class="hotcard__meta">' + icon('info', 13) + esc(hl.email) + '</p>' : '')
          + '<p class="hotcard__note">' + esc(hl.note) + '</p>'
          + '</article>';
      }).join('') + '</div>'

      + '<div class="two-col two-col--even">'
      + '<section class="panel">'
      + '<div class="panel__head"><div><h2>What to say when you call</h2><p>A 20-second script that helps responders dispatch correctly</p></div></div>'
      + '<ol class="callscript">'
      + '<li><b>Where</b><span>Building code, floor, room — e.g. “CEIT, second floor, Conference Room”.</span></li>'
      + '<li><b>What</b><span>Fire, smoke, collapse, medical, or security threat.</span></li>'
      + '<li><b>Who</b><span>People trapped, mobility needs, injuries. Give a rough count.</span></li>'
      + '<li><b>You</b><span>Your name and a callback number. Stay on the line.</span></li>'
      + '</ol></section>'
      + '<section class="panel">'
      + '<div class="panel__head"><div><h2>Campus escalation path</h2><p>Order of contact during an evacuation</p></div></div>'
      + '<div class="calltree">'
      + '<div class="calltree__node calltree__node--green"><b>Floor marshal</b><span>sweeps rooms, reports clear</span></div>'
      + '<div class="calltree__line"></div>'
      + '<div class="calltree__node"><b>Building coordinator</b><span>confirms exits, opens gates</span></div>'
      + '<div class="calltree__line"></div>'
      + '<div class="calltree__node calltree__node--blue"><b>Civil Security</b><span>0998-937-0124</span></div>'
      + '<div class="calltree__line"></div>'
      + '<div class="calltree__node calltree__node--red"><b>BFP / MDRRMO / 911</b><span>outside agencies</span></div>'
      + '</div></section></div>';
  }

  /* --------------------------------------------------------------- */
  /* Screen · Safety                                                  */
  /* --------------------------------------------------------------- */

  var safetyTab = 'during';

  function screenSafety() {
    return pageHead('About the system', 'Evacuation system & safety guide',
      'How the navigation works, what it can and cannot do, and what to do before, during and after an evacuation.',
      '<a class="btn btn--ghost" href="#/hotlines">' + icon('phone', 16) + 'Hotlines</a>')
      + '<div class="two-col">'
      + '<section class="panel">'
      + '<div class="safetytabs">'
      + [['before', 'Before'], ['during', 'During'], ['after', 'After']].map(function (t) {
        return '<button class="safetytab' + (safetyTab === t[0] ? ' is-on' : '') + '" data-safety="' + t[0] + '">' + t[1] + '</button>';
      }).join('') + '</div>'
      + '<div id="safetyBody">' + safetyBody(safetyTab) + '</div>'
      + '</section>'
      + '<aside class="stack">'
      + '<section class="panel panel--tight">'
      + '<div class="panel__head"><h2>How the routing works</h2></div>'
      + '<ol class="howto">'
      + '<li><span>1</span><div><b>Floor graphs</b><p>Each plan is stored as room polygons on a corridor network — not as an image.</p></div></li>'
      + '<li><span>2</span><div><b>Weighted A*</b><p>Edges cost travel seconds by type: corridor, stair, outdoor.</p></div></li>'
      + '<li><span>3</span><div><b>Verticals</b><p>Stairwells are shared nodes between floors, so multi-floor routes are automatic.</p></div></li>'
      + '<li><span>4</span><div><b>Hazards</b><p>Blocked rectangles remove nodes, forcing the solver around the danger.</p></div></li>'
      + '</ol></section>'
      + '<section class="panel panel--tight">'
      + '<div class="panel__head"><h2>Honest limitations</h2></div>'
      + '<ul class="limits">'
      + '<li>' + icon('alert', 14) + 'Geometry is schematic, not survey-grade yet.</li>'
      + '<li>' + icon('alert', 14) + 'Occupancy and congestion are not modelled in v1.</li>'
      + '<li>' + icon('alert', 14) + 'Mobile signal inside concrete buildings is unreliable — print the plan too.</li>'
      + '<li>' + icon('alert', 14) + 'Static exit signs always take priority over this app.</li>'
      + '</ul></section>'
      + '<section class="panel panel--tight">'
      + '<div class="panel__head"><h2>System credits</h2></div>'
      + '<dl class="kv kv--tight">'
      + '<div><dt>Plans</dt><dd>2026 Evacuation Plan PDFs</dd></div>'
      + '<div><dt>Buildings</dt><dd>CEIT · DCEEE/DCEA · DIET · DIT</dd></div>'
      + '<div><dt>Stack</dt><dd>HTML · CSS · JS · SVG · PHP · MySQL</dd></div>'
      + '<div><dt>Status</dt><dd>Design concept v1</dd></div>'
      + '</dl></section>'
      + '</aside></div>'
      + '<section class="panel faqpanel">'
      + '<div class="panel__head"><div><h2>Frequently asked</h2><p>Questions the panel will ask about a project like this</p></div></div>'
      + '<div class="faq">'
      + faqItem('Does it work offline?', 'The plan viewer and router are static assets, so yes — they can be cached by a service worker and run with no signal once a building has been opened. Only the admin CRUD and drill logs need the server.')
      + faqItem('Why SVG instead of a 3D model?', 'You already have GLB models, but a 3D model cannot be hit-tested cheaply on a low-end phone, cannot label rooms semantically, and adds megabytes. SVG keeps a floor at ~40–80 KB and every room stays a data record — which is what routing and accessibility need.')
      + faqItem('Can exits be closed during an incident?', 'Yes — the router already accepts blocked nodes. Phase 2 adds a marshal console where a coordinator closes an exit or stairwell and every live route re-solves.')
      + faqItem('Is the route legally compliant?', 'No. This is an aid. Posted egress signs, fire marshal instructions and drills remain the authority. Treat the app as a wayfinding assistant, not a life-safety system, until it is formally commissioned.')
      + '</div></section>';
  }

  function safetyBody(tab) {
    var items = {
      before: [
        ['Know two ways out', 'From every room you use, find the nearest exit and one alternative. Count doors, not directions.'],
        ['Note your stairwell', 'West or East. In smoke, the route you know beats the route you guess.'],
        ['Keep the path clear', 'Corridors and stairwells must stay empty. Report blocked exits to Civil Security the same day.'],
        ['Agree a meeting point', 'Your assembly area is printed on every plan — know which one your class uses.']
      ],
      during: [
        ['Stop, look, listen', 'Stop what you are doing. Listen for the alarm and marshal instructions before moving.'],
        ['Leave everything', 'Bags, laptops and vehicles slow the flow. Take nothing.'],
        ['Use stairs, never lifts', 'A lift called during a fire can open onto the fire floor.'],
        ['Stay low in smoke', 'Crawl under the smoke layer, close doors behind you, and feel doors before opening.'],
        ['Follow the green route', 'Use the highlighted path, but never walk into smoke or fire to follow it.'],
        ['Go to your assembly area', 'Report to your marshal so you are counted. Do not return for belongings.']
      ],
      after: [
        ['Stay at the assembly area', 'Do not re-enter until the fire marshal or building coordinator declares it safe.'],
        ['Report who is missing', 'Give names, last known floor and room to your marshal.'],
        ['Expect aftershocks', 'If the evacuation was seismic, stay clear of façades, glass and overhangs.'],
        ['Debrief the route', 'If the route failed in practice, report it — the plan gets updated, not ignored.']
      ]
    }[tab];

    return '<div class="safetygrid">' + items.map(function (it, i) {
      return '<div class="safetycard"><span class="safetycard__n">' + (i + 1) + '</span>'
        + '<h4>' + esc(it[0]) + '</h4><p>' + esc(it[1]) + '</p></div>';
    }).join('') + '</div>';
  }

  function faqItem(q, a) {
    return '<details class="faq__item"><summary>' + esc(q) + icon('chevronDown', 16) + '</summary><p>' + esc(a) + '</p></details>';
  }

  /* --------------------------------------------------------------- */
  /* Router                                                           */
  /* --------------------------------------------------------------- */

  function parseHash() {
    var raw = (location.hash || '#/overview').replace(/^#\/?/, '');
    var parts = raw.split('/').filter(Boolean);
    return { screen: parts[0] || 'overview', id: parts[1] || null, floor: parts[2] || null, room: parts[3] || null };
  }

  function render() {
    var r = parseHash();
    state.screen = ({ '': 'overview' })[r.screen] || r.screen;
    if (r.id && ['building', 'plan', 'navigate'].indexOf(r.screen) >= 0) state.buildingId = r.id;
    if (r.floor && r.screen !== 'navigate') state.floorId = r.floor;
    if (r.screen === 'navigate' && r.floor) state.floorId = r.floor;
    if (r.room) state.startRoomId = r.room;

    viewer = null;
    var html = '';
    switch (state.screen) {
      case 'overview': html = screenOverview(); break;
      case 'buildings': html = screenBuildings(); break;
      case 'building': html = screenBuilding(); break;
      case 'plan': html = screenPlan(); break;
      case 'navigate': html = screenNavigate(); break;
      case 'hotlines': html = screenHotlines(); break;
      case 'safety': html = screenSafety(); break;
      default: html = screenOverview();
    }
    view.innerHTML = html;
    view.scrollTop = 0;
    window.scrollTo(0, 0);
    syncShell();
    wire();
    document.getElementById('sidebar').classList.remove('is-open');
    scrim.classList.remove('is-on');
  }

  function wire() {
    /* dashboard alert preview */
    document.querySelectorAll('[data-alert]').forEach(function (btn) {
      btn.onclick = function () {
        state.alertLevel = this.getAttribute('data-alert');
        render();
      };
    });

    /* building cards / rows */
    document.querySelectorAll('[data-open]').forEach(function (el2) {
      el2.onclick = function (e) {
        if (e.target.closest('a,button')) return;
        location.hash = '#/building/' + this.getAttribute('data-open');
      };
    });

    /* explorer search + filters */
    var bi = document.getElementById('bSearch');
    if (bi) {
      bi.addEventListener('input', function () {
        var q = this.value.toLowerCase();
        document.querySelectorAll('.brow').forEach(function (row) {
          var hay = row.getAttribute('data-search') || '';
          row.style.display = hay.indexOf(q) >= 0 ? '' : 'none';
        });
      });
    }
    document.querySelectorAll('[data-bfilter]').forEach(function (btn) {
      btn.onclick = function () {
        document.querySelectorAll('[data-bfilter]').forEach(function (x) { x.classList.remove('is-on'); });
        this.classList.add('is-on');
        var f = this.getAttribute('data-bfilter');
        document.querySelectorAll('.brow').forEach(function (row, i) {
          var b = D.BUILDINGS[i];
          var show = f === 'all' || (f === 'multi' && b.floors.length > 2) ||
            (f === 'lab' && b.floors.some(function (fl) { return fl.rooms.some(function (rm) { return rm.t === 'lab' || rm.t === 'hazard'; }); }));
          row.style.display = show ? '' : 'none';
        });
      };
    });
    document.querySelectorAll('[data-floor]').forEach(function (btn) {
      if (btn.classList.contains('floortab')) return;
      btn.onclick = function () {
        var p = this.getAttribute('data-floor').split('|');
        location.hash = '#/plan/' + p[0] + '/' + p[1];
      };
    });

    /* dashboard filter chips (cosmetic) */
    document.querySelectorAll('[data-filter]').forEach(function (btn) {
      btn.onclick = function () {
        document.querySelectorAll('[data-filter]').forEach(function (x) { x.classList.remove('is-on'); });
        this.classList.add('is-on');
        var f = this.getAttribute('data-filter');
        var cards = document.querySelectorAll('.bgrid .bcard');
        cards.forEach(function (c, i) {
          c.style.display = (f === 'all' || D.BUILDINGS[i].floors.length > 2) ? '' : 'none';
        });
      };
    });

    /* safety tabs */
    document.querySelectorAll('[data-safety]').forEach(function (btn) {
      btn.onclick = function () {
        safetyTab = this.getAttribute('data-safety');
        document.querySelectorAll('[data-safety]').forEach(function (x) { x.classList.remove('is-on'); });
        this.classList.add('is-on');
        document.getElementById('safetyBody').innerHTML = safetyBody(safetyTab);
      };
    });

    var topSearch = document.querySelector('.topsrch input');
    if (topSearch && !topSearch.__wired) {
      topSearch.__wired = true;
      topSearch.addEventListener('keydown', function (e) {
        if (e.key !== 'Enter') return;
        var q = this.value.trim();
        if (!q) return;
        location.hash = '#/buildings';
        setTimeout(function () {
          var field = document.getElementById('bSearch');
          if (field) {
            field.value = q;
            field.dispatchEvent(new Event('input'));
            field.focus();
          }
        }, 60);
      });
    }

    var gh = document.getElementById('goHotlines');
    if (gh) gh.onclick = function () { location.hash = '#/hotlines'; };

    /* screens with a plan */
    if (state.screen === 'plan') mountPlan();
    if (state.screen === 'navigate') mountNavigate();

    var clear = document.getElementById('clearHaz');
    if (clear) clear.onclick = function () {
      state.hazards = [];
      var b = building();
      var f = floorOf(b, state.floorId);
      viewer.setFloor(b, f, { hazards: [] });
      computeAndDraw(true);
    };
    var rail = document.getElementById('railPlay');
    if (rail) rail.onclick = playRoute;
  }

  /* --------------------------------------------------------------- */
  /* Global chrome wiring                                             */
  /* --------------------------------------------------------------- */

  window.addEventListener('hashchange', render);

  document.getElementById('menuBtn').onclick = function () {
    sidebar.classList.toggle('is-open');
    scrim.classList.toggle('is-on');
  };
  scrim.onclick = function () {
    sidebar.classList.remove('is-open');
    scrim.classList.remove('is-on');
  };

  document.getElementById('themeBtn').onclick = function () {
    state.theme = state.theme === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', state.theme);
    localStorage.setItem('evac-theme', state.theme);
    this.innerHTML = icon(state.theme === 'dark' ? 'sun' : 'moon', 17);
    if (viewer) viewer.apply();
  };
  document.getElementById('themeBtn').innerHTML = icon(state.theme === 'dark' ? 'sun' : 'moon', 17);

  /* status pill cycles the three alert levels (demo affordance) */
  document.getElementById('statusPill').onclick = function () {
    var order = ['normal', 'warning', 'emergency'];
    state.alertLevel = order[(order.indexOf(state.alertLevel) + 1) % 3];
    render();
  };

  /* keyboard: g then key is overkill — provide 1..6 direct nav */
  document.addEventListener('keydown', function (e) {
    if (e.target.matches('input,select,textarea')) return;
    var keys = { '1': 'overview', '2': 'buildings', '3': 'plan', '4': 'navigate', '5': 'hotlines', '6': 'safety' };
    if (keys[e.key]) {
      var target = keys[e.key];
      location.hash = target === 'plan' ? '#/plan/' + (state.buildingId || 'ceit') + '/' + (state.floorId || '') : '#/' + target;
    }
    if (e.key === 'Escape') {
      sidebar.classList.remove('is-open');
      scrim.classList.remove('is-on');
    }
  });

  /* boot */
  var bootStats = document.getElementById('bootStats');
  if (bootStats) {
    var st = D.stats();
    bootStats.textContent = st.buildings + ' buildings · ' + st.floors + ' floors · ' +
      st.rooms + ' rooms · ' + st.exits + ' exits mapped';
  }
  setTimeout(function () {
    var boot = document.getElementById('boot');
    if (boot) { boot.classList.add('is-done'); setTimeout(function () { boot.remove(); }, 500); }
  }, 520);

  render();
})();
