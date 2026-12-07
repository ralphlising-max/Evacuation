/* =========================================================================
   EVAC-NET · Routing engine  (A*, time-weighted, multi-floor)
   Production copy · no DOM dependency · testable in isolation
   -------------------------------------------------------------------------
   This file is written to survive the move from prototype to production:
   it has no DOM dependency, takes the data layer as input, and returns a
   plain route object that any renderer can draw.

   Graph model
     · Each floor's walkway network (corridors + lobby spurs) is subdivided
       into nodes every ~0.4 m, so room doors, stairwells and exits can snap
       onto it exactly.
     · Rooms connect to the nearest walkway node (the door edge).
     · Stairwell ids are shared between adjacent floors, which creates the
       vertical edges automatically.
     · Edge cost is *travel seconds*, not distance, so a route will happily
       walk further to a fast ground-floor exit instead of queueing at a
       slow stairwell. That single change is what makes the routing feel
       credible to a safety officer.

   Speeds (m/s) are deliberately conservative and live in SPEED.
   ========================================================================= */

(function () {
  'use strict';

  var SPEED = {
    corridor: 1.20,   // walking, clear corridor
    room: 1.10,       // between desks inside a room
    stairs: 0.55,     // effective vertical rate, descending
    stairsUp: 0.45,   // ascending (penalised: evacuation flows down)
    outdoor: 1.35     // assembly area walk
  };
  var M = 0.05;                 // canvas units -> metres
  var STEP = 8;                 // walkway subdivision, canvas units (~0.4 m)

  /* ---------------------------------------------------------------- */
  /* Build the graph once                                              */
  /* ---------------------------------------------------------------- */

  function buildGraph(buildings) {
    var nodes = {};          // id -> {id, x, y, floor, bId, kind, roomId?}
    var adj = {};            // id -> [{to, sec, kind}]
    var floorsByBuilding = {};

    function addNode(id, x, y, floor, bId, kind, extra) {
      if (nodes[id]) return id;
      nodes[id] = { id: id, x: x, y: y, floor: floor, bId: bId, kind: kind };
      if (extra) for (var k in extra) nodes[id][k] = extra[k];
      adj[id] = [];
      return id;
    }
    function link(a, b, sec, kind) {
      if (!adj[a] || !adj[b]) return;
      adj[a].push({ to: b, sec: sec, kind: kind });
      adj[b].push({ to: a, sec: sec, kind: kind });
    }
    function dist(a, b) {
      var dx = nodes[a].x - nodes[b].x, dy = nodes[a].y - nodes[b].y;
      return Math.sqrt(dx * dx + dy * dy);
    }

    buildings.forEach(function (b) {
      floorsByBuilding[b.id] = {};
      var walkIndex = [];     // {floorId, nodes:[id]} to snap onto later

      b.floors.forEach(function (f) {
        floorsByBuilding[b.id][f.id] = [];

        /* 1. Walkway network ------------------------------------------------- */
        var walkways = f.walkways || [f.corridor];
        var floorWalkNodes = [];

        walkways.forEach(function (poly, wi) {
          if (!poly || poly.length < 2) return;
          var chain = [];
          for (var i = 0; i < poly.length - 1; i++) {
            var p = poly[i], q = poly[i + 1];
            var len = Math.hypot(q[0] - p[0], q[1] - p[1]);
            var n = Math.max(1, Math.round(len / STEP));
            for (var s = 0; s < n; s++) {
              var t = s / n;
              var x = p[0] + (q[0] - p[0]) * t;
              var y = p[1] + (q[1] - p[1]) * t;
              chain.push(addNode('W|' + f.id + '|' + wi + '|' + s, x, y, f.id, b.id, 'walk'));
            }
            /* last vertex of this segment (shared with next segment start) */
            chain.push(addNode('W|' + f.id + '|' + wi + '|' + n + 'e', q[0], q[1], f.id, b.id, 'walk'));
          }
          for (var c = 1; c < chain.length; c++) {
            /* collapse duplicate points created at polyline joints */
            if (chain[c] === chain[c - 1]) continue;
            link(chain[c - 1], chain[c], dist(chain[c - 1], chain[c]) * M / SPEED.corridor, 'walk');
          }
          floorWalkNodes = floorWalkNodes.concat(chain);
        });

        walkIndex.push({ floorId: f.id, nodes: floorWalkNodes });

        /* nearest walkway node to an arbitrary point on this floor */
        function snap(x, y) {
          var best = null, bd = Infinity;
          floorWalkNodes.forEach(function (id) {
            var d = Math.hypot(nodes[id].x - x, nodes[id].y - y);
            if (d < bd) { bd = d; best = id; }
          });
          return best ? { id: best, d: bd } : null;
        }
        f.__snap = snap;   // cached on the floor object (mutated deliberately)

        /* 2. Rooms -------------------------------------------------------- */
        f.rooms.forEach(function (room) {
          if (room.t === 'void') return;
          var cx = room.x + room.w / 2, cy = room.y + room.h / 2;
          var rn = addNode('R|' + f.id + '|' + room.id, cx, cy, f.id, b.id, 'room', { roomId: room.id, label: room.n });
          var target = snap(cx, cy);
          if (!target) return;
          var sec = Math.max(target.d, 12) * M / SPEED.room;
          link(rn, target.id, sec, 'door');
          room.__node = rn;
          room.__doorNode = target.id;
        });

        /* 3. Stairwells ---------------------------------------------------- */
        (f.stairs || []).forEach(function (st) {
          var ax = st.attach ? st.attach[0] : st.x + st.w / 2;
          var ay = st.attach ? st.attach[1] : st.y + st.h / 2;
          var sn = addNode('S|' + f.id + '|' + st.id, ax, ay, f.id, b.id, 'stair', { stairId: st.id, label: st.n });
          var target = snap(ax, ay);
          if (target) link(sn, target.id, Math.max(target.d, 8) * M / SPEED.corridor, 'walk');
        });

        /* 4. Exits --------------------------------------------------------- */
        (f.exits || []).forEach(function (ex) {
          var xn = addNode('X|' + f.id + '|' + ex.id, ex.x, ex.y, f.id, b.id, 'exit', { exitId: ex.id, label: ex.n });
          var target = snap(ex.x, ex.y);
          if (target) link(xn, target.id, Math.max(target.d, 8) * M / SPEED.corridor, 'walk');
        });
      });

      /* 5. Vertical stair edges between adjacent floors -------------------- */
      for (var i = 0; i < b.floors.length - 1; i++) {
        var lo = b.floors[i], hi = b.floors[i + 1];
        var loIds = (lo.stairs || []).map(function (s) { return s.id; });
        (hi.stairs || []).forEach(function (s) {
          if (loIds.indexOf(s.id) === -1) return;
          var a = 'S|' + lo.id + '|' + s.id;
          var c = 'S|' + hi.id + '|' + s.id;
          if (!nodes[a] || !nodes[c]) return;
          link(a, c, 3.2 / SPEED.stairs, 'stairs-down');
          /* A* is undirected; the up-penalty is applied in the heuristic-cost
             function below when the traversal is upward. */
        });
      }
    });

    return { nodes: nodes, adj: adj };
  }

  /* ---------------------------------------------------------------- */
  /* A*                                                               */
  /* ---------------------------------------------------------------- */

  function heuristic(nodes, fromId, goalIds) {
    var a = nodes[fromId], best = Infinity;
    for (var i = 0; i < goalIds.length; i++) {
      var b = nodes[goalIds[i]];
      if (!b) continue;
      var d = Math.hypot(a.x - b.x, a.y - b.y) * M / SPEED.outdoor;
      if (d < best) best = d;
    }
    return best;
  }

  function astar(graph, startId, goalIds, opts) {
    var nodes = graph.nodes, adj = graph.adj;
    var goalSet = {};
    goalIds.forEach(function (g) { goalSet[g] = true; });

    var open = [startId];
    var g = {}, came = {}, inOpen = {};
    g[startId] = 0;
    inOpen[startId] = true;
    var guard = 0;

    while (open.length && guard++ < 200000) {
      /* pick lowest f — small graphs, a linear scan is fine and keeps this
         dependency-free */
      var bi = 0, bf = Infinity;
      for (var i = 0; i < open.length; i++) {
        var id = open[i];
        var f = g[id] + heuristic(nodes, id, goalIds);
        if (f < bf) { bf = f; bi = i; }
      }
      var cur = open.splice(bi, 1)[0];
      inOpen[cur] = false;

      if (goalSet[cur]) {
        /* reconstruct */
        var path = [cur];
        while (came[cur]) { cur = came[cur]; path.unshift(cur); }
        return path;
      }

      var edges = adj[cur] || [];
      for (var e = 0; e < edges.length; e++) {
        var ed = edges[e];
        var cost = ed.sec;
        if (ed.kind === 'stairs-down' || ed.kind === 'stairs-up') {
          /* upward travel is slower; detect direction from floor level */
          var from = nodes[cur], to = nodes[ed.to];
          if (from && to) {
            var fLvl = (opts.levels && opts.levels[from.floor]) || 0;
            var tLvl = (opts.levels && opts.levels[to.floor]) || 0;
            if (tLvl > fLvl) cost = 3.2 / SPEED.stairsUp;
          }
        }
        if (opts.blocked && opts.blocked[ed.to]) continue;
        if (opts.blocked && opts.blocked[cur]) continue;
        var ng = g[cur] + cost;
        if (g[ed.to] === undefined || ng < g[ed.to] - 1e-9) {
          g[ed.to] = ng;
          came[ed.to] = cur;
          if (!inOpen[ed.to]) { open.push(ed.to); inOpen[ed.to] = true; }
        }
      }
    }
    return null;
  }

  /* ---------------------------------------------------------------- */
  /* Route a request                                                  */
  /* ---------------------------------------------------------------- */

  function route(building, opts) {
    var graph = building.__graph || (building.__graph = buildGraph([building]));
    var levels = {};
    building.floors.forEach(function (f) { levels[f.id] = f.level; });

    var startFloor = building.floorById[opts.floorId];
    if (!startFloor) return { ok: false, reason: 'Unknown floor' };

    var blocked = {};
    /* hazard zones: drop every walkway node inside a blocked rectangle,
       plus the door edge of any room that sits inside it */
    (opts.hazards || []).forEach(function (h) {
      var f = building.floorById[h.floorId];
      if (!f) return;
      Object.keys(graph.nodes).forEach(function (id) {
        var n = graph.nodes[id];
        if (n.floor !== h.floorId) return;
        if (n.x >= h.rect[0] && n.x <= h.rect[0] + h.rect[2] &&
            n.y >= h.rect[1] && n.y <= h.rect[1] + h.rect[3]) {
          blocked[id] = true;
        }
      });
      /* rooms overlapping the hazard are unreachable from the corridor */
      f.rooms.forEach(function (room) {
        if (room.x + room.w > h.rect[0] && room.x < h.rect[0] + h.rect[2] &&
            room.y + room.h > h.rect[1] && room.y < h.rect[1] + h.rect[3]) {
          if (room.__doorNode) blocked['D|' + room.id] = true;
          var rn = 'R|' + f.id + '|' + room.id;
          blocked[rn] = true;
        }
      });
    });

    /* candidate exits: every exit in the building */
    var goalIds = [];
    building.floors.forEach(function (f) {
      (f.exits || []).forEach(function (ex) { goalIds.push('X|' + f.id + '|' + ex.id); });
    });
    if (!goalIds.length) return { ok: false, reason: 'This building has no mapped exits' };

    var start = opts.startRoomId
      ? 'R|' + opts.floorId + '|' + opts.startRoomId
      : null;

    if (!start || !graph.nodes[start]) return { ok: false, reason: 'Pick a starting room' };
    if (blocked[start]) return { ok: false, reason: 'That room is inside a hazard zone' };

    var path = astar(graph, start, goalIds, { levels: levels, blocked: blocked });
    if (!path) return { ok: false, reason: 'No safe route found — every exit may be blocked' };

    /* ---- turn the node path into drawable per-floor segments ---------- */
    var segments = [];
    var seconds = 0, meters = 0, stairsUsed = 0, stairsUp = 0;
    var exitNode = graph.nodes[path[path.length - 1]];
    var cur = null;

    function pushPt(seg, n) {
      if (!seg) return;
      var last = seg.pts[seg.pts.length - 1];
      if (last && Math.abs(last[0] - n.x) < 0.01 && Math.abs(last[1] - n.y) < 0.01) return;
      seg.pts.push([n.x, n.y]);
    }

    for (var i = 0; i < path.length; i++) {
      var n = graph.nodes[path[i]];
      if (!n) continue;
      if (!cur || cur.floorId !== n.floor) {
        cur = { floorId: n.floor, pts: [] };
        segments.push(cur);
      }
      pushPt(cur, n);

      if (i > 0) {
        var prev = graph.nodes[path[i - 1]];
        var d = Math.hypot(n.x - prev.x, n.y - prev.y) * M;
        var sec;
        if (n.floor !== prev.floor) {
          var up = (levels[n.floor] || 0) > (levels[prev.floor] || 0);
          sec = 3.2 / (up ? SPEED.stairsUp : SPEED.stairs);
          stairsUsed++;
          if (up) stairsUp++;
        } else if (n.kind === 'room' || prev.kind === 'room') {
          sec = d / SPEED.room;
        } else {
          sec = d / SPEED.corridor;
        }
        seconds += sec;
        meters += d;
      }
    }

    /* ---- exit -> exterior -> assembly area --------------------------- */
    var exitFloor = building.floorById[exitNode.floor];
    var exitDef = (exitFloor.exits || []).filter(function (e) { return e.id === exitNode.exitId; })[0];

    var assembly = null;
    if (exitDef && exitDef.exterior) {
      var best = null, bd = Infinity;
      (building.assembly || []).forEach(function (a) {
        var d = Math.hypot(a.x - exitDef.exterior[0], a.y - exitDef.exterior[1]);
        if (d < bd) { bd = d; best = a; }
      });
      assembly = best;
    }

    var outdoor = null;
    if (exitDef && assembly) {
      var ex0 = exitDef.exterior;
      outdoor = { floorId: exitFloor.id, pts: [[exitDef.x, exitDef.y], [ex0[0], ex0[1]], [assembly.x, assembly.y]] };
      var od = Math.hypot(assembly.x - ex0[0], assembly.y - ex0[1]) * M;
      meters += od;
      seconds += od / SPEED.outdoor;
    }

    /* ---- human-readable steps --------------------------------------- */
    var steps = [];
    var startRoom = startFloor.roomById[opts.startRoomId];
    steps.push({ k: 'start', t: 'Start in ' + (startRoom ? startRoom.n : 'your location') + ' · ' + startFloor.label });
    var floorsCrossed = segments.length - 1;
    if (floorsCrossed > 0) {
      var dirs = segments.length > 1 && (levels[segments[segments.length - 1].floorId] < levels[segments[0].floorId]) ? 'down' : 'up';
      steps.push({ k: 'stairs', t: 'Take the stairwell ' + dirs + ' — ' + floorsCrossed + ' floor' + (floorsCrossed > 1 ? 's' : '') });
    }
    steps.push({ k: 'exit', t: 'Exit via ' + (exitDef ? exitDef.n : 'nearest exit') + ' · ' + exitFloor.label });
    if (assembly) steps.push({ k: 'assembly', t: 'Proceed to ' + assembly.name });

    return {
      ok: true,
      seconds: seconds,
      meters: meters,
      segments: segments,
      outdoor: outdoor,
      exit: exitDef ? { id: exitDef.id, name: exitDef.n, floorId: exitFloor.id, floorLabel: exitFloor.label, x: exitDef.x, y: exitDef.y, exterior: exitDef.exterior, kind: exitDef.kind } : null,
      assembly: assembly,
      stairsUsed: stairsUsed,
      stairsUp: stairsUp,
      steps: steps,
      path: path
    };
  }

  window.EvacRouter = {
    route: route,
    SPEED: SPEED,
    buildGraph: buildGraph
  };
})();
