/* =========================================================================
   EVAC-NET · SVG floor renderer + interactive viewer
   -------------------------------------------------------------------------
   Rendering is pure SVG built from data, not from a traced raster. That is
   the single most important decision in this project: because every room is
   a data record, we can highlight it, hit-test it, route to it and animate
   through it without owning a second "hit layer" image.
   ========================================================================= */

(function () {
  'use strict';

  var NS = 'http://www.w3.org/2000/svg';
  var SVG_ONLY = 'http://www.w3.org/2000/svg';

  function el(tag, attrs, parent) {
    var n = document.createElementNS(NS, tag);
    if (attrs) for (var k in attrs) {
      if (attrs[k] === null || attrs[k] === undefined) continue;
      n.setAttribute(k, attrs[k]);
    }
    if (parent) parent.appendChild(n);
    return n;
  }

  function wrap(text, maxChars) {
    var words = String(text || '').split(/\s+/);
    var lines = [], cur = '';
    words.forEach(function (w) {
      if (!cur.length) cur = w;
      else if ((cur + ' ' + w).length <= maxChars) cur += ' ' + w;
      else { lines.push(cur); cur = w; }
    });
    if (cur.length) lines.push(cur);
    return lines;
  }

  /* Shrink the label until it genuinely fits its box. A room label that
     overflows into its neighbour is worse than a small label, and much
     worse than no label — so this gives up gracefully. */
  function fitLabel(name, w, h) {
    var size = w < 96 || h < 76 ? 10.5 : 12;
    var padX = 12, padY = 10;
    for (; size >= 8; size -= 0.5) {
      var maxChars = Math.max(4, Math.floor((w - padX) / (size * 0.665)));
      var lines = wrap(name, maxChars);
      if (lines.length * size * 1.2 <= h - padY && lines.length <= 4) {
        return { size: size, lines: lines };
      }
    }
    var mc = Math.max(4, Math.floor((w - padX) / (8.5 * 0.665)));
    var ls = wrap(name, mc);
    if (ls.length <= 4 && ls.length * 8 * 1.2 <= h - padY) return { size: 8, lines: ls };
    return null;   // signal: no label, use the hover card instead
  }

  var COLORS = {
    slab: '#101F3C',
    room: '#16294C',
    roomHover: '#1D3763',
    roomSel: '#0F3F53',
    roomHazard: '#3A1526',
    wall: '#2C466E',
    wallStrong: '#3B5C8C',
    label: '#A9BDDA',
    labelStrong: '#E8F0FB',
    corridor: '#1A3055',
    corridorLine: '#2E4C7A',
    stair: '#F59E0B',
    exit: '#22C55E',
    hazard: '#EF4444',
    route: '#22C55E',
    routeAlt: '#34D399'
  };

  /* ------------------------------------------------------------------ */
  /* Floor renderer                                                      */
  /* ------------------------------------------------------------------ */

  function renderFloor(svg, building, floor, opts) {
    opts = opts || {};
    var hazards = opts.hazards || [];
    while (svg.firstChild) svg.removeChild(svg.firstChild);

    var W = floor.canvas.w, H = floor.canvas.h;
    svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);

    var defs = el('defs', {}, svg);

    /* soft glow used by exits and the avatar */
    var glow = el('filter', { id: 'glow', x: '-60%', y: '-60%', width: '220%', height: '220%' }, defs);
    el('feGaussianBlur', { stdDeviation: '6', result: 'b' }, glow);
    var m = el('feMerge', {}, glow);
    el('feMergeNode', { in: 'b' }, m);
    el('feMergeNode', { in: 'SourceGraphic' }, m);

    var glowSm = el('filter', { id: 'glowSm', x: '-60%', y: '-60%', width: '220%', height: '220%' }, defs);
    el('feGaussianBlur', { stdDeviation: '2.4', result: 'b' }, glowSm);
    var m2 = el('feMerge', {}, glowSm);
    el('feMergeNode', { in: 'b' }, m2);
    el('feMergeNode', { in: 'SourceGraphic' }, m2);

    /* grid texture */
    var grid = el('pattern', { id: 'grid', width: '40', height: '40', patternUnits: 'userSpaceOnUse' }, defs);
    el('path', { d: 'M40 0H0V40', fill: 'none', stroke: '#FFFFFF', 'stroke-opacity': '0.035', 'stroke-width': '1' }, grid);

    var root = el('g', { 'class': 'plan-root' }, svg);

    /* ground plane */
    el('rect', { x: 0, y: 0, width: W, height: H, fill: 'url(#grid)' }, root);
    el('rect', { x: 0, y: 0, width: W, height: H, fill: 'none' }, root);

    /* building slab */
    var sh = floor.shell;
    el('rect', {
      x: sh[0] - 12, y: sh[1] - 12, width: sh[2] + 24, height: sh[3] + 24, rx: 14,
      fill: COLORS.slab, stroke: COLORS.wall, 'stroke-width': 2
    }, root);

    var gRooms = el('g', { 'class': 'g-rooms' }, root);
    var gCorr = el('g', { 'class': 'g-corridor' }, root);
    var gStairs = el('g', { 'class': 'g-stairs' }, root);
    var gEquip = el('g', { 'class': 'g-equip' }, root);
    var gHaz = el('g', { 'class': 'g-hazard' }, root);
    var gExits = el('g', { 'class': 'g-exits' }, root);
    var gRoute = el('g', { 'class': 'g-route' }, root);
    var gAvatar = el('g', { 'class': 'g-avatar', visibility: 'hidden' }, root);

    /* ---- rooms ---------------------------------------------------- */
    var roomEls = {};
    floor.rooms.forEach(function (room) {
      var isHazard = hazards.some(function (h) {
        return h.floorId === floor.id &&
          room.x + room.w > h.rect[0] && room.x < h.rect[0] + h.rect[2] &&
          room.y + room.h > h.rect[1] && room.y < h.rect[1] + h.rect[3];
      });

      if (room.t === 'void') {
        el('rect', {
          x: room.x, y: room.y, width: room.w, height: room.h, rx: 4,
          fill: 'none', stroke: COLORS.wall, 'stroke-width': 1.2, 'stroke-dasharray': '5 6',
          'stroke-opacity': .5
        }, gRooms);
        return;
      }

      var g = el('g', { 'class': 'room', 'data-room': room.id, tabindex: 0, role: 'button' }, gRooms);
      g.setAttribute('aria-label', room.n + ', ' + (building.code) + ' ' + floor.label);

      var rect = el('rect', {
        x: room.x, y: room.y, width: room.w, height: room.h, rx: 5,
        fill: isHazard ? COLORS.roomHazard : COLORS.room,
        stroke: isHazard ? COLORS.hazard : COLORS.wall,
        'stroke-width': isHazard ? 2 : 1.3
      }, g);
      el('rect', {
        x: room.x, y: room.y, width: room.w, height: room.h, rx: 5,
        fill: 'transparent', stroke: 'none', 'class': 'hit'
      }, g);

      /* room type tick */
      if (room.w > 74) {
        el('rect', { x: room.x + 8, y: room.y + 8, width: 3, height: 12, rx: 1.5, fill: typeColor(room.t), opacity: .9 }, g);
      }

      var fit = fitLabel(room.n, room.w, room.h);
      if (fit) {
        var fs = fit.size, lines = fit.lines;
        var lh = fs * 1.2;
        var startY = room.y + room.h / 2 - ((lines.length - 1) * lh) / 2 + fs * 0.35;
        var t = el('text', {
          x: room.x + room.w / 2, y: startY, 'text-anchor': 'middle',
          fill: isHazard ? '#FCA5A5' : COLORS.label,
          'font-size': fs, 'font-weight': 600, 'letter-spacing': '.03em',
          'pointer-events': 'none', 'class': 'room-label'
        }, g);
        lines.forEach(function (line, i) {
          var ts = el('tspan', { x: room.x + room.w / 2, dy: i === 0 ? 0 : lh }, t);
          ts.textContent = line.toUpperCase();
        });
      } else {
        /* too small to label honestly: draw a dot, the hover card carries the name */
        el('circle', { cx: room.x + room.w / 2, cy: room.y + room.h / 2, r: 2.4, fill: typeColor(room.t), opacity: .55, 'pointer-events': 'none' }, g);
      }

      if (isHazard) {
        var badge = el('g', { transform: 'translate(' + (room.x + room.w - 16) + ',' + (room.y + 16) + ')' }, g);
        el('circle', { r: 8, fill: COLORS.hazard }, badge);
        el('path', { d: 'M0 -4V1', stroke: '#fff', 'stroke-width': 2, 'stroke-linecap': 'round' }, badge);
        el('circle', { cy: 3.4, r: 1.2, fill: '#fff' }, badge);
      }

      roomEls[room.id] = { g: g, rect: rect };
    });

    /* ---- corridor / walkways ---------------------------------------- */
    var pathways = floor.walkways || (floor.corridor ? [floor.corridor] : []);
    var markerG = el('g', { opacity: .34 }, gCorr);

    pathways.forEach(function (pts) {
      if (!pts || pts.length < 2) return;
      var dLine = 'M' + pts[0][0] + ' ' + pts[0][1] +
        pts.slice(1).map(function (p) { return ' L' + p[0] + ' ' + p[1]; }).join('');

      el('path', {
        d: dLine, fill: 'none', stroke: COLORS.corridor,
        'stroke-width': floor.corridorWidth, 'stroke-linecap': 'round', 'stroke-linejoin': 'round'
      }, gCorr);
      el('path', {
        d: dLine, fill: 'none', stroke: '#FFFFFF', 'stroke-opacity': .055,
        'stroke-width': floor.corridorWidth - 6, 'stroke-linecap': 'round', 'stroke-linejoin': 'round'
      }, gCorr);
      el('path', {
        d: dLine, fill: 'none', stroke: COLORS.corridorLine,
        'stroke-width': 1.3, 'stroke-dasharray': '9 13', opacity: .5
      }, gCorr);

      for (var i = 0; i < pts.length - 1; i++) {
        var a = pts[i], b = pts[i + 1];
        var len = Math.hypot(b[0] - a[0], b[1] - a[1]);
        for (var dd = 60; dd < len - 30; dd += 150) {
          var t = dd / len;
          var x = a[0] + (b[0] - a[0]) * t, y = a[1] + (b[1] - a[1]) * t;
          var ang = Math.atan2(b[1] - a[1], b[0] - a[0]) * 180 / Math.PI;
          el('path', {
            d: 'M-5 -4.5 L2 0 L-5 4.5', fill: 'none', stroke: '#8CBCEA', 'stroke-width': 1.6,
            'stroke-linecap': 'round', 'stroke-linejoin': 'round',
            transform: 'translate(' + x + ',' + y + ') rotate(' + ang + ')'
          }, markerG);
        }
      }
    });

    /* ---- stairs ---------------------------------------------------- */
    floor.stairs.forEach(function (st) {
      var g = el('g', { 'class': 'stair' }, gStairs);
      el('rect', {
        x: st.x, y: st.y, width: st.w, height: st.h, rx: 4,
        fill: 'rgba(245,158,11,.09)', stroke: 'rgba(245,158,11,.42)', 'stroke-width': 1.3
      }, g);

      /* step ticks */
      var steps = 8, gap = (st.h - 26) / steps;
      for (var s = 1; s < steps; s++) {
        el('line', {
          x1: st.x + 7, y1: st.y + 22 + s * gap, x2: st.x + st.w - 7, y2: st.y + 22 + s * gap,
          stroke: 'rgba(245,158,11,.34)', 'stroke-width': 1.1
        }, g);
      }
      /* down arrow (evacuation flow is downward) */
      el('path', {
        d: 'M' + (st.x + st.w / 2) + ' ' + (st.y + 26) + ' v' + (st.h - 58) +
           ' m-4.5 -5 l4.5 6.5 l4.5 -6.5',
        fill: 'none', stroke: COLORS.stair, 'stroke-width': 1.8, 'stroke-linecap': 'round', 'stroke-linejoin': 'round'
      }, g);

      /* short code pill at the top of the shaft so it never collides with
         the corridor band below */
      var code = st.n.indexOf('West') >= 0 ? 'STAIR W'
        : st.n.indexOf('East') >= 0 ? 'STAIR E'
        : st.n.replace(/^Stair\s*/i, 'STAIR ').replace(/\s*\(.*\)$/, '').toUpperCase();
      var pillW = Math.min(st.w - 8, code.length * 5.4 + 12);
      el('rect', {
        x: st.x + st.w / 2 - pillW / 2, y: st.y + 4, width: pillW, height: 14, rx: 7,
        fill: 'rgba(245,158,11,.16)', stroke: 'rgba(245,158,11,.45)', 'stroke-width': .9
      }, g);
      el('text', {
        x: st.x + st.w / 2, y: st.y + 14.2, 'text-anchor': 'middle',
        fill: '#FCD34D', 'font-size': 7.8, 'font-weight': 800, 'letter-spacing': '.05em'
      }, g).textContent = code;
    });

    /* ---- equipment markers ---------------------------------------- */
    floor.equipment.forEach(function (eq) {
      var g = el('g', { transform: 'translate(' + eq.x + ',' + eq.y + ')' }, gEquip);
      if (eq.t === 'ext') {
        el('rect', { x: -4, y: -7, width: 8, height: 14, rx: 2, fill: '#DC2626', opacity: .95 }, g);
        el('rect', { x: -2, y: -10, width: 4, height: 4, rx: 1, fill: '#DC2626', opacity: .95 }, g);
      } else if (eq.t === 'hose') {
        el('circle', { r: 5.4, fill: 'none', stroke: '#DC2626', 'stroke-width': 2.4, opacity: .95 }, g);
        el('circle', { r: 1.6, fill: '#DC2626', opacity: .95 }, g);
      } else if (eq.t === 'alarm') {
        el('circle', { r: 4.6, fill: '#F97316', opacity: .95 }, g);
        el('circle', { r: 2, fill: '#0B1F3A' }, g);
      }
    });

    /* ---- hazards --------------------------------------------------- */
    hazards.filter(function (h) { return h.floorId === floor.id; }).forEach(function (h) {
      var g = el('g', { 'class': 'hazard-zone' }, gHaz);
      el('rect', {
        x: h.rect[0], y: h.rect[1], width: h.rect[2], height: h.rect[3], rx: 6,
        fill: 'rgba(239,68,68,.20)', stroke: COLORS.hazard, 'stroke-width': 2, 'stroke-dasharray': '8 6'
      }, g);
      var lx = h.rect[0] + h.rect[2] / 2, ly = h.rect[1] + h.rect[3] / 2;
      var pill = el('g', { transform: 'translate(' + lx + ',' + ly + ')' }, g);
      el('rect', { x: -46, y: -11, width: 92, height: 22, rx: 11, fill: COLORS.hazard }, pill);
      el('text', {
        'text-anchor': 'middle', y: 4, fill: '#fff', 'font-size': 10.5, 'font-weight': 800, 'letter-spacing': '.09em'
      }, pill).textContent = 'BLOCKED';
    });

    /* ---- exits ----------------------------------------------------- */
    /* Marker geometry is derived from the shell, not from the stored point,
       so an exit always reads as a door cut into the wall it belongs to. */
    var shl = floor.shell, shR = shl[0] + shl[2], shB = shl[1] + shl[3];
    floor.exits.forEach(function (ex) {
      var g = el('g', { 'class': 'exit-marker' }, gExits);
      var mx = ex.x, my = ex.y;
      if (ex.side === 'w') mx = shl[0];
      if (ex.side === 'e') mx = shR;
      if (ex.side === 'n') my = shl[1];
      if (ex.side === 's') my = shB;

      var horiz = ex.side === 'n' || ex.side === 's';      // door in a horizontal wall
      var bw = horiz ? 46 : 15;   // block-out rectangle (knocks the wall open)
      var bh = horiz ? 15 : 46;

      /* knock the wall open */
      el('rect', {
        x: mx - bw / 2, y: my - bh / 2, width: bw, height: bh,
        fill: COLORS.slab
      }, g);

      /* green door leaf on the wall line */
      if (horiz) {
        el('line', { x1: mx - 20, y1: my, x2: mx + 20, y2: my, stroke: COLORS.exit, 'stroke-width': 4, 'stroke-linecap': 'round', filter: 'url(#glowSm)' }, g);
      } else {
        el('line', { x1: mx, y1: my - 20, x2: mx, y2: my + 20, stroke: COLORS.exit, 'stroke-width': 4, 'stroke-linecap': 'round', filter: 'url(#glowSm)' }, g);
      }

      /* label pill, offset inwards so it never floats outside the building */
      var pw = 40, ph = 15;
      var px = mx, py = my;
      if (ex.side === 'w') { px = mx + 26; }
      if (ex.side === 'e') { px = mx - 26; }
      if (ex.side === 'n') { py = my + 20; }
      if (ex.side === 's') { py = my - 20; }

      el('rect', { x: px - pw / 2, y: py - ph / 2, width: pw, height: ph, rx: 7.5, fill: 'rgba(10,32,22,.92)', stroke: COLORS.exit, 'stroke-width': 1.2 }, g);
      el('text', {
        x: px, y: py + 3.2, 'text-anchor': 'middle', fill: '#5EEAD4',
        'font-size': 8.6, 'font-weight': 900, 'letter-spacing': '.08em'
      }, g).textContent = 'EXIT';
    });

    /* ---- compass + scale ------------------------------------------- */
    var comp = el('g', { transform: 'translate(' + (W - 44) + ',' + Math.max(34, sh[1] - 22) + ')' }, root);
    el('circle', { r: 19, fill: 'rgba(255,255,255,.04)', stroke: 'rgba(255,255,255,.16)' }, comp);
    el('path', { d: 'M0 -13 L5 3 L0 0 L-5 3 Z', fill: '#E8F0FB' }, comp);
    el('text', { y: 15, 'text-anchor': 'middle', fill: '#93A9C8', 'font-size': 8.5, 'font-weight': 800 }, comp).textContent = 'N';

    var sx = sh[0], sy = Math.min(H - 18, shB + 30);
    el('line', { x1: sx, y1: sy, x2: sx + 100, y2: sy, stroke: '#93A9C8', 'stroke-width': 2 }, root);
    el('line', { x1: sx, y1: sy - 4, x2: sx, y2: sy + 4, stroke: '#93A9C8', 'stroke-width': 2 }, root);
    el('line', { x1: sx + 100, y1: sy - 4, x2: sx + 100, y2: sy + 4, stroke: '#93A9C8', 'stroke-width': 2 }, root);
    el('text', { x: sx + 54, y: sy - 7, 'text-anchor': 'middle', fill: '#93A9C8', 'font-size': 10, 'font-weight': 600 }, root).textContent = '5 m';

    return { roomEls: roomEls, gRoute: gRoute, gAvatar: gAvatar, root: root };
  }

  function typeColor(t) {
    return ({ office: '#60A5FA', lab: '#A78BFA', classroom: '#38BDF8', restroom: '#94A3B8',
      storage: '#64748B', lobby: '#2DD4BF', court: '#34D399', terrace: '#34D399',
      bridge: '#F472B6', stair: '#F59E0B', elevator: '#FBBF24', mechanical: '#FB923C',
      hazard: '#EF4444' })[t] || '#94A3B8';
  }

  /* ------------------------------------------------------------------ */
  /* Interactive viewer                                                  */
  /* ------------------------------------------------------------------ */

  function Viewer(host, opts) {
    opts = opts || {};
    var self = this;
    this.host = host;
    this.opts = opts;

    while (host.firstChild) host.removeChild(host.firstChild);

    var svg = el('svg', { 'class': 'plan-svg', xmlns: SVG_ONLY, role: 'img' });
    host.appendChild(svg);
    this.svg = svg;

    this.layer = el('g', { 'class': 'panzoom' }, svg);
    this.zoom = 1;
    this.pan = { x: 0, y: 0 };
    this.building = null;
    this.floor = null;
    this.scene = null;
    this.selectedRoom = null;
    this.playing = null;

    /* ---- pointer pan + wheel zoom --------------------------------- */
    var dragging = false, start = null, moved = false;
    svg.addEventListener('pointerdown', function (e) {
      if (e.button !== 0 && e.pointerType === 'mouse') return;
      dragging = true; moved = false;
      start = { x: e.clientX, y: e.clientY, px: self.pan.x, py: self.pan.y };
      svg.setPointerCapture(e.pointerId);
      svg.classList.add('is-grabbing');
    });
    svg.addEventListener('pointermove', function (e) {
      if (!dragging) return;
      var dx = e.clientX - start.x, dy = e.clientY - start.y;
      if (Math.abs(dx) > 4 || Math.abs(dy) > 4) moved = true;
      self.pan.x = start.px + dx;
      self.pan.y = start.py + dy;
      self.apply();
    });
    function endDrag(e) {
      if (!dragging) return;
      dragging = false;
      svg.classList.remove('is-grabbing');
      try { svg.releasePointerCapture(e.pointerId); } catch (err) {}
    }
    svg.addEventListener('pointerup', endDrag);
    svg.addEventListener('pointercancel', endDrag);

    svg.addEventListener('wheel', function (e) {
      e.preventDefault();
      var k = e.deltaY < 0 ? 1.12 : 1 / 1.12;
      self.zoomAt(e.clientX, e.clientY, k);
    }, { passive: false });

    /* click to pick a room (ignored if the gesture was a pan) */
    svg.addEventListener('click', function (e) {
      if (moved) return;
      var roomEl = e.target.closest ? e.target.closest('.room') : null;
      var id = roomEl ? roomEl.getAttribute('data-room') : null;
      self.select(id);
      if (opts.onRoomClick) opts.onRoomClick(id);
    });
    svg.addEventListener('keydown', function (e) {
      var roomEl = e.target.closest && e.target.closest('.room');
      if (!roomEl) return;
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        var id = roomEl.getAttribute('data-room');
        self.select(id);
        if (opts.onRoomClick) opts.onRoomClick(id);
      }
    });

    /* pinch zoom */
    var pts = {};
    svg.addEventListener('pointerdown', function (e) { pts[e.pointerId] = e; });
    svg.addEventListener('pointermove', function (e) {
      pts[e.pointerId] = e;
      var ids = Object.keys(pts);
      if (ids.length === 2) {
        var a = pts[ids[0]], b = pts[ids[1]];
        var d = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
        if (self._pinch) {
          var k = d / self._pinch;
          if (Math.abs(k - 1) > 0.01) self.zoomAt((a.clientX + b.clientX) / 2, (a.clientY + b.clientY) / 2, k);
        }
        self._pinch = d;
        dragging = false;
      }
    });
    svg.addEventListener('pointerup', function (e) { delete pts[e.pointerId]; if (Object.keys(pts).length < 2) self._pinch = null; });
    svg.addEventListener('pointercancel', function (e) { delete pts[e.pointerId]; self._pinch = null; });

    window.addEventListener('resize', function () { self.fit(); });

    this.apply();
  }

  Viewer.prototype.apply = function () {
    this.layer.setAttribute('transform', 'translate(' + this.pan.x + ',' + this.pan.y + ') scale(' + this.zoom + ')');
    /* stroke widths are in canvas units; keep hairlines readable when zoomed out */
    var inv = 1 / Math.max(this.zoom, 0.55);
    if (this.scene && this.scene.root) this.scene.root.style.setProperty('--s', inv);
  };

  Viewer.prototype.zoomAt = function (clientX, clientY, k) {
    var rect = this.svg.getBoundingClientRect();
    var cx = clientX - rect.left, cy = clientY - rect.top;
    var nz = Math.min(4, Math.max(0.6, this.zoom * k));
    var real = nz / this.zoom;
    this.pan.x = cx - (cx - this.pan.x) * real;
    this.pan.y = cy - (cy - this.pan.y) * real;
    this.zoom = nz;
    this.apply();
    if (this.opts.onZoom) this.opts.onZoom(nz);
  };

  Viewer.prototype.zoomBy = function (k) {
    var rect = this.svg.getBoundingClientRect();
    this.zoomAt(rect.left + rect.width / 2, rect.top + rect.height / 2, k);
  };

  Viewer.prototype.fit = function () {
    this.zoom = 1;
    this.pan = { x: 0, y: 0 };
    this.apply();
    if (this.opts.onZoom) this.opts.onZoom(1);
  };

  Viewer.prototype.setFloor = function (building, floor, renderOpts) {
    this.building = building;
    this.floor = floor;
    this.renderOpts = renderOpts || {};
    this.scene = renderFloor(this.svg, building, floor, this.renderOpts);
    this.apply();
    if (this.selectedRoom) this.select(this.selectedRoom);
    if (this.route) this.drawRoute(this.route);
  };

  Viewer.prototype.select = function (roomId) {
    this.selectedRoom = roomId;
    if (!this.scene) return;
    Object.keys(this.scene.roomEls).forEach(function (id) {
      var o = this.scene.roomEls[id];
      var on = id === roomId;
      o.rect.setAttribute('fill', on ? COLORS.roomSel : COLORS.room);
      o.rect.setAttribute('stroke', on ? '#2DD4BF' : COLORS.wall);
      o.rect.setAttribute('stroke-width', on ? 2.4 : 1.3);
      o.g.classList.toggle('is-selected', on);
    }, this);
  };

  /* ---- route drawing ---------------------------------------------- */

  Viewer.prototype.drawRoute = function (route, showOutdoor) {
    this.route = route;
    var g = this.scene && this.scene.gRoute;
    if (!g) return;
    while (g.firstChild) g.removeChild(g.firstChild);
    if (!route || !route.ok) return;

    var self = this;
    var seg = route.segments.filter(function (s) { return s.floorId === self.floor.id; })[0];
    var d = '';
    var startPt = null;

    if (seg) {
      startPt = seg.pts[0];
      d = 'M' + seg.pts.map(function (p) { return p[0] + ' ' + p[1]; }).join(' L');
    }

    if (route.outdoor && route.outdoor.floorId === this.floor.id) {
      var o = route.outdoor;
      if (d) d += ' L' + o.pts[1][0] + ' ' + o.pts[1][1] + ' L' + o.pts[2][0] + ' ' + o.pts[2][1];
      else d = 'M' + o.pts.map(function (p) { return p[0] + ' ' + p[1]; }).join(' L');
    }

    if (!d) return;

    el('path', { d: d, fill: 'none', stroke: COLORS.route, 'stroke-width': 12, 'stroke-opacity': .16, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, g);
    var line = el('path', {
      d: d, fill: 'none', stroke: COLORS.route, 'stroke-width': 5, 'stroke-linecap': 'round',
      'stroke-linejoin': 'round', 'class': 'route-line'
    }, g);
    el('path', {
      d: d, fill: 'none', stroke: '#D9F99D', 'stroke-width': 1.6, 'stroke-dasharray': '2 16',
      'stroke-linecap': 'round', 'class': 'route-flow'
    }, g);

    /* start pin */
    if (startPt) {
      var sp = el('g', { transform: 'translate(' + startPt[0] + ',' + startPt[1] + ')' }, g);
      el('circle', { r: 11, fill: 'rgba(45,212,191,.18)' }, sp);
      el('circle', { r: 5, fill: '#2DD4BF', stroke: '#04121F', 'stroke-width': 2 }, sp);
    }

    /* assembly marker */
    if (route.assembly && route.outdoor && route.outdoor.floorId === this.floor.id) {
      var a = route.assembly;
      var ag = el('g', { transform: 'translate(' + a.x + ',' + a.y + ')' }, g);
      el('circle', { r: 17, fill: 'rgba(34,197,94,.14)', stroke: COLORS.exit, 'stroke-width': 1.4, 'stroke-dasharray': '4 4' }, ag);
      el('path', { d: 'M-6 0 l4 5 l8 -10', fill: 'none', stroke: '#4ADE80', 'stroke-width': 2.4, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, ag);
      var lbl = el('text', {
        y: 30, 'text-anchor': 'middle', fill: '#4ADE80', 'font-size': 10.5, 'font-weight': 800, 'letter-spacing': '.06em'
      }, ag);
      lbl.textContent = 'ASSEMBLY AREA';
    }

    /* draw-in animation */
    try {
      var len = line.getTotalLength();
      line.style.strokeDasharray = len;
      line.style.strokeDashoffset = len;
      line.style.transition = 'stroke-dashoffset 1.1s cubic-bezier(.4,0,.2,1)';
      requestAnimationFrame(function () { requestAnimationFrame(function () { line.style.strokeDashoffset = 0; }); });
      setTimeout(function () { line.style.strokeDasharray = 'none'; line.style.transition = ''; }, 1250);
    } catch (e) {}
  };

  Viewer.prototype.clearRoute = function () {
    this.route = null;
    if (this.scene && this.scene.gRoute) {
      while (this.scene.gRoute.firstChild) this.scene.gRoute.removeChild(this.scene.gRoute.firstChild);
    }
    if (this.scene && this.scene.gAvatar) {
      this.scene.gAvatar.setAttribute('visibility', 'hidden');
      while (this.scene.gAvatar.firstChild) this.scene.gAvatar.removeChild(this.scene.gAvatar.firstChild);
    }
  };

  /* ---- avatar walk ------------------------------------------------ */

  Viewer.prototype.play = function (route, hooks) {
    var self = this;
    if (!route || !route.ok) return;
    hooks = hooks || {};
    this.stop();

    var flat = [];
    route.segments.forEach(function (s) { flat.push({ floorId: s.floorId, pts: s.pts, kind: 'indoor' }); });
    if (route.outdoor) flat.push({ floorId: route.outdoor.floorId, pts: route.outdoor.pts, kind: 'outdoor' });

    var total = 0;
    var dists = flat.map(function (s) {
      var d = 0;
      for (var i = 1; i < s.pts.length; i++) {
        d += Math.hypot(s.pts[i][0] - s.pts[i - 1][0], s.pts[i][1] - s.pts[i - 1][1]);
      }
      total += d;
      return d;
    });
    if (!total) return;

    var DUR = Math.min(16, Math.max(6, total / 120));  // seconds of playback
    var t0 = null;
    var lastFloor = null;
    var avatar = this.scene.gAvatar;

    function buildAvatar() {
      while (avatar.firstChild) avatar.removeChild(avatar.firstChild);
      el('circle', { r: 13, fill: 'rgba(45,212,191,.20)' }, avatar);
      el('circle', { r: 15.5, fill: 'none', stroke: '#2DD4BF', 'stroke-width': 1, opacity: .5, 'class': 'pulse-ring' }, avatar);
      el('circle', { r: 8, fill: '#2DD4BF', stroke: '#04121F', 'stroke-width': 2.5 }, avatar);
      el('path', { d: 'M-3 -2.6 L6 0 L-3 2.6 Z', fill: '#04121F' }, avatar);
      avatar.setAttribute('visibility', 'visible');
    }

    var raf;
    function frame(ts) {
      if (!t0) t0 = ts;
      var p = Math.min(1, (ts - t0) / (DUR * 1000));
      var target = p * total;

      var acc = 0, segIdx = 0, local = 0;
      for (var i = 0; i < flat.length; i++) {
        if (acc + dists[i] >= target) { segIdx = i; local = target - acc; break; }
        acc += dists[i]; segIdx = i; local = dists[i];
      }
      var s = flat[segIdx];
      var walked = 0, px = s.pts[0][0], py = s.pts[0][1], ang = 0;
      for (var j = 1; j < s.pts.length; j++) {
        var d = Math.hypot(s.pts[j][0] - s.pts[j - 1][0], s.pts[j][1] - s.pts[j - 1][1]);
        if (walked + d >= local) {
          var t = d ? (local - walked) / d : 0;
          px = s.pts[j - 1][0] + (s.pts[j][0] - s.pts[j - 1][0]) * t;
          py = s.pts[j - 1][1] + (s.pts[j][1] - s.pts[j - 1][1]) * t;
          ang = Math.atan2(s.pts[j][1] - s.pts[j - 1][1], s.pts[j][0] - s.pts[j - 1][0]) * 180 / Math.PI;
          break;
        }
        walked += d;
        px = s.pts[j][0]; py = s.pts[j][1];
      }

      if (s.floorId !== lastFloor) {
        lastFloor = s.floorId;
        if (hooks.onFloor && self.floor.id !== s.floorId) hooks.onFloor(s.floorId);
      }

      avatar.setAttribute('transform', 'translate(' + px + ',' + py + ')');
      avatar.querySelector('path').setAttribute('transform', 'rotate(' + ang + ')');

      if (hooks.onProgress) hooks.onProgress(p, px, py, s.floorId);

      if (p < 1) raf = requestAnimationFrame(frame);
      else if (hooks.onDone) hooks.onDone();
    }

    if (this.floor.id !== flat[0].floorId && hooks.onFloor) hooks.onFloor(flat[0].floorId);
    buildAvatar();
    raf = requestAnimationFrame(frame);
    this.playing = raf;
  };

  Viewer.prototype.stop = function () {
    if (this.playing) cancelAnimationFrame(this.playing);
    this.playing = null;
  };

  window.EvacPlan = { Viewer: Viewer, renderFloor: renderFloor, COLORS: COLORS };
})();
