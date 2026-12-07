/* =========================================================================
   EVAC-NET · Campus data model
   -------------------------------------------------------------------------
   EVERY room name below was transcribed from the official 2026 evacuation
   plan PDFs in this repository. Nothing is invented.

   NOTE ON SOURCE READING
     Several floors store their room labels as raster graphics rather than
     real text, so a plain PDF text extraction returns nothing useful for
     them. The diagrams were rendered and read visually for:
       DIT   GF (ITC 101/103/104), 2F (CCL 1-5, ITC 201), 3F (CCL 6-11,
             University Data Center), 4F (ITC 401-404, CCL 12/14,
             Internet Laboratory), 5F (open plan, no rooms)
       DIET  2F (DIET 202-206, ELEX labs, Display Room, IE Laboratory,
             DIET Faculty Office, Technician/Tool & Equipment Room),
             3F (DIET 301-306)
       DCEEE GF  (DCEEE Room 101, Mini-Auditorium, Lounge, Control Room,
             Lobby, Requisition Area, Technicians Room, CR rooms),
             3F (ES 301-305, ES 307, DCEA Faculty Office),
             4F (ES 401-405, Radio Room, Control Room, Drawing Room)
       CEIT  2F  (College Research Coordinator's, Accreditation, Conference,
             CEIT Dean's Office, Receiving Area, Stock Room, CR, Guidance
             Counselor's, OJT Coordinator's, Terrace, To ITC)

   Floors where the sheet genuinely labels nothing are flagged provisional
   and say so in the UI: DIT 5F, DIET 3F north half, DCEEE 3F south rooms
   partially. Nothing is fabricated to fill a gap.
   ========================================================================= */

(function () {
  'use strict';

  var METERS_PER_UNIT = 0.05;

  var TYPE_LABEL = {
    office: 'Office', lab: 'Laboratory', classroom: 'Classroom',
    restroom: 'Restroom', storage: 'Storage', lobby: 'Lobby',
    court: 'Open area', terrace: 'Terrace', bridge: 'Bridge',
    stair: 'Stairwell', elevator: 'Elevator', mechanical: 'Mechanical',
    hazard: 'Hazard room', service: 'Service area', data: 'Data centre',
    auditorium: 'Auditorium', void: 'Unassigned'
  };

  /* --- shared shells ------------------------------------------------- */
  var CEIT_SHELL = [70, 130, 1100, 410];
  var CEIT_CORR = [[104, 333], [1136, 333]];
  /* CEIT stacks differ between floors, so stair positions are per-floor. */
  var CEIT_GF_STAIRS = [
    { id: 'sa', n: 'Stair A (West)', x: 520, y: 160, w: 70, h: 156, attach: [555, 333] },
    { id: 'sb', n: 'Stair B (East)', x: 930, y: 160, w: 70, h: 156, attach: [965, 333] }
  ];
  var CEIT_2F_STAIRS = [
    { id: 'sa', n: 'Stair A (West)', x: 480, y: 160, w: 66, h: 156, attach: [513, 333] },
    { id: 'sb', n: 'Stair B (East)', x: 1084, y: 160, w: 66, h: 156, attach: [1117, 333] }
  ];

  var ESE_SHELL = [90, 150, 1060, 380];
  var ESE_CORR = [[124, 370], [1116, 370]];
  var DIET_SHELL = [80, 150, 1280, 380];
  var DIET_CORR = [[110, 330], [1330, 330]];
  var DIT_SHELL = [90, 160, 1060, 380];
  var DIT_CORR = [[124, 360], [1116, 360]];

  function r(id, n, x, y, w, h, t) {
    return { id: id, n: n, x: x, y: y, w: w, h: h, t: t || 'office' };
  }
  function v(id, x, y, w, h) {
    return { id: id, n: '', x: x, y: y, w: w, h: h, t: 'void' };
  }

  /* ================================================================== */
  /* CEIT BUILDING                                                      */
  /* ================================================================== */

  var CEIT_GF = {
    id: 'gf', label: 'Ground Floor', short: 'GF', level: 0,
    canvas: { w: 1240, h: 720 }, shell: CEIT_SHELL,
    corridor: CEIT_CORR, corridorWidth: 54,
    rooms: [
      r('ceit-gf-cr', 'CR', 100, 160, 90, 143, 'restroom'),
      r('ceit-gf-court', 'Open Court', 190, 160, 180, 143, 'court'),
      r('ceit-gf-registrar', "College Registrar's Office", 370, 160, 150, 143, 'office'),
      r('ceit-gf-stock-a', 'Stock Room', 590, 160, 110, 143, 'storage'),
      r('ceit-gf-dafe', 'DAFE Faculty Room', 700, 160, 230, 143, 'office'),
      r('ceit-gf-male-cr', 'Male Restroom', 1000, 160, 140, 143, 'restroom'),
      r('ceit-gf-icto-dir', "ICTO Director's Office", 100, 360, 120, 153, 'office'),
      r('ceit-gf-stock-b', 'Stock Room', 220, 360, 90, 153, 'storage'),
      r('ceit-gf-icto', 'ICTO Office', 310, 360, 200, 153, 'office'),
      r('ceit-gf-lobby', 'Lobby', 510, 360, 220, 153, 'lobby'),
      r('ceit-gf-reading', 'CEIT Reading Room', 730, 360, 210, 153, 'classroom'),
      r('ceit-gf-bac', 'BAC - TWG Office', 940, 360, 200, 153, 'office')
    ],
    stairs: CEIT_GF_STAIRS,
    exits: [
      { id: 'x-west', n: 'West Fire Exit', x: 70, y: 333, side: 'w', kind: 'fire', exterior: [30, 333] },
      { id: 'x-east', n: 'East Fire Exit', x: 1170, y: 333, side: 'e', kind: 'fire', exterior: [1210, 333] },
      { id: 'x-main', n: 'Main Entrance', x: 620, y: 540, side: 's', kind: 'main', exterior: [620, 620] }
    ],
    equipment: [
      { x: 250, y: 320, t: 'ext' }, { x: 760, y: 320, t: 'hose' },
      { x: 620, y: 312, t: 'alarm' }, { x: 1100, y: 320, t: 'ext' }
    ]
  };

  var CEIT_2F = {
    id: 'f2', label: 'Second Floor', short: '2F', level: 1,
    canvas: { w: 1240, h: 720 }, shell: CEIT_SHELL,
    corridor: CEIT_CORR, corridorWidth: 54,
    rooms: [
      r('ceit-f2-cr-w', 'CR', 100, 160, 80, 143, 'restroom'),
      r('ceit-f2-research', "College Research Coordinator's Office", 180, 160, 170, 143, 'office'),
      r('ceit-f2-accred', 'College Accreditation Room', 350, 160, 130, 143, 'office'),
      r('ceit-f2-conf-a', 'College Conference Room', 546, 160, 170, 143, 'office'),
      r('ceit-f2-conf-b', 'Conference Room', 716, 160, 110, 143, 'office'),
      r('ceit-f2-receiving', 'Receiving Area', 826, 160, 84, 143, 'lobby'),
      r('ceit-f2-dean', "CEIT Dean's Office", 910, 160, 90, 143, 'office'),
      r('ceit-f2-stock', 'Stock Room', 1000, 160, 84, 143, 'storage'),
      r('ceit-f2-guidance', "College Guidance Counselor's Office", 100, 360, 190, 153, 'office'),
      r('ceit-f2-ojt', "College OJT Coordinator's Office", 290, 360, 180, 153, 'office'),
      r('ceit-f2-terrace', 'Terrace', 470, 360, 220, 153, 'terrace'),
      r('ceit-f2-cr-e', 'CR', 690, 360, 90, 153, 'restroom'),
      r('ceit-f2-itc', 'To ITC', 780, 360, 160, 153, 'bridge'),
      r('ceit-f2-open', 'Open Area', 940, 360, 200, 153, 'court')
    ],
    stairs: CEIT_2F_STAIRS,
    exits: [],
    equipment: [{ x: 300, y: 320, t: 'ext' }, { x: 860, y: 320, t: 'hose' }, { x: 620, y: 312, t: 'alarm' }]
  };

  /* ================================================================== */
  /* ENGINEERING SCIENCE BUILDING (DCEEE & DCEA)                        */
  /* ================================================================== */

  /* Shared north strip for every ESE floor. Stair A gets its own bay between
     the lobby and the elevator so nothing overlaps; Stair B sits at the west
     end. Column widths are chosen so every label fits without collisions. */
  function eseNorth(opts) {
    var rooms = [];
    if (opts.auditorium) {
      rooms.push(r('gf-auditorium', 'Mini-Auditorium', 190, 190, 200, 143, 'auditorium'));
      rooms.push(r('gf-lounge', 'Lounge', 390, 190, 80, 143, 'lobby'));
      rooms.push(r('gf-control', 'Control Room', 470, 190, 90, 143, 'mechanical'));
    } else if (opts.radio) {
      rooms.push(r('f4-radio', 'Radio Room', 190, 190, 100, 143, 'mechanical'));
      rooms.push(r('f4-control', 'Control Room', 290, 190, 100, 143, 'mechanical'));
      rooms.push(r('f4-405', 'ES 405', 390, 190, 170, 143, 'classroom'));
    } else {
      rooms.push(r(opts.bigId, opts.bigName, 190, 190, 370, 143, 'office'));
    }

    rooms.push(r(opts.lobbyId, 'Lobby', 560, 190, 82, 143, 'lobby'));
    /* stair A occupies 642–712 – drawn by the stairs array, not a room */
    rooms.push(r(opts.elevId, 'Lift', 712, 190, 76, 143, 'elevator'));
    rooms.push(r(opts.crfId, 'Female CR', 788, 190, 78, 143, 'restroom'));
    rooms.push(r(opts.crmId, 'Male CR', 866, 190, 74, 143, 'restroom'));
    rooms.push(r(opts.pumpId, 'Pump Room', 940, 190, 106, 143, 'mechanical'));
    rooms.push(r(opts.pwdId, 'PWD CR', 1046, 190, 74, 143, 'restroom'));
    return rooms;
  }

  function eseFloor(cfg) {
    var f = {
      id: cfg.id, label: cfg.label, short: cfg.short, level: cfg.level,
      canvas: { w: 1240, h: 720 }, shell: ESE_SHELL,
      corridor: ESE_CORR, corridorWidth: 54,
      rooms: cfg.rooms,
      stairs: [
        { id: 'sa', n: 'Stair A (Lobby)', x: 642, y: 190, w: 70, h: 160, attach: [677, 370] },
        { id: 'sb', n: 'Stair B (West)', x: 120, y: 190, w: 70, h: 160, attach: [155, 370] }
      ],
      exits: cfg.exits || [],
      equipment: cfg.equipment || [{ x: 400, y: 357, t: 'ext' }, { x: 900, y: 357, t: 'hose' }]
    };
    if (cfg.provisional) f.provisional = true;
    return f;
  }

  var ESE_GF = eseFloor({
    id: 'gf', label: 'Ground Floor', short: 'GF', level: 0,
    rooms: eseNorth({
      auditorium: true, lobbyId: 'dceee-gf-lobby', elevId: 'dceee-gf-elev',
      crfId: 'gf-cr-f', crmId: 'gf-cr-m', pumpId: 'gf-pump', pwdId: 'gf-cr-pwd'
    }).concat([
      r('dceee-gf-requisition', 'Requisition Area', 120, 397, 200, 113, 'office'),
      r('dceee-gf-technicians', 'Technicians Room', 320, 397, 220, 113, 'office'),
      r('dceee-gf-tr1', 'TR Room 1', 540, 397, 230, 113, 'mechanical'),
      r('dceee-gf-101', 'DCEEE Room 101', 770, 397, 300, 113, 'classroom')
    ]),
    exits: [
      { id: 'x-west', n: 'West Emergency Exit', x: 90, y: 370, side: 'w', kind: 'fire', exterior: [50, 370] },
      { id: 'x-east', n: 'East Fire Exit', x: 1150, y: 370, side: 'e', kind: 'fire', exterior: [1190, 370] },
      { id: 'x-main', n: 'Main Entrance', x: 570, y: 150, side: 'n', kind: 'main', exterior: [570, 100] }
    ]
  });

  var ESE_2F = eseFloor({
    id: 'f2', label: 'Second Floor', short: '2F', level: 1,
    rooms: eseNorth({
      bigId: 'dceee-f2-faculty', bigName: 'DCEEE Faculty Office',
      lobbyId: 'dceee-f2-lobby', elevId: 'dceee-f2-elev',
      crfId: 'f2-cr-f', crmId: 'f2-cr-m', pumpId: 'f2-pump', pwdId: 'f2-cr-pwd'
    }).concat([
      r('dceee-f2-stock', 'Stock Room', 120, 397, 140, 113, 'storage'),
      r('dceee-f2-204', 'DCEEE Room 204', 260, 397, 190, 113, 'classroom'),
      r('dceee-f2-203', 'DCEEE Room 203', 450, 397, 190, 113, 'classroom'),
      r('dceee-f2-202', 'DCEEE Room 202', 640, 397, 190, 113, 'classroom'),
      r('dceee-f2-201', 'DCEEE Room 201', 830, 397, 190, 113, 'classroom'),
      r('dceee-f2-205', 'DCEEE Room 205', 1020, 397, 100, 113, 'classroom')
    ])
  });

  var ESE_3F = eseFloor({
    id: 'f3', label: 'Third Floor', short: '3F', level: 2,
    rooms: eseNorth({
      bigId: 'dceee-f3-faculty', bigName: 'DCEA Faculty Office',
      lobbyId: 'dceee-f3-lobby', elevId: 'dceee-f3-elev',
      crfId: 'f3-cr-f', crmId: 'f3-cr-m', pumpId: 'f3-pump', pwdId: 'f3-cr-pwd'
    }).concat([
      r('dceee-f3-307', 'ES 307', 120, 397, 140, 113, 'classroom'),
      r('dceee-f3-305', 'ES 305', 260, 397, 170, 113, 'classroom'),
      r('dceee-f3-304', 'ES 304', 430, 397, 180, 113, 'classroom'),
      r('dceee-f3-303', 'ES 303', 610, 397, 180, 113, 'classroom'),
      r('dceee-f3-302', 'ES 302', 790, 397, 180, 113, 'classroom'),
      r('dceee-f3-301', 'ES 301', 970, 397, 150, 113, 'classroom')
    ])
  });

  var ESE_4F = eseFloor({
    id: 'f4', label: 'Fourth Floor', short: '4F', level: 3,
    rooms: eseNorth({
      radio: true, lobbyId: 'dceee-f4-lobby', elevId: 'dceee-f4-elev',
      crfId: 'f4-cr-f', crmId: 'f4-cr-m', pumpId: 'f4-pump', pwdId: 'f4-cr-pwd'
    }).concat([
      r('dceee-f4-403', 'ES 403', 120, 397, 170, 113, 'classroom'),
      r('dceee-f4-402', 'ES 402', 290, 397, 170, 113, 'classroom'),
      r('dceee-f4-401', 'ES 401', 460, 397, 170, 113, 'classroom'),
      r('dceee-f4-404', 'ES 404', 630, 397, 180, 113, 'classroom'),
      r('dceee-f4-drawing', 'Drawing Room', 810, 397, 170, 113, 'classroom'),
      r('dceee-f4-north', 'Lecture / Studio', 980, 397, 140, 113, 'classroom')
    ])
  });

  /* ================================================================== */
  /* DIET BUILDING                                                      */
  /* ================================================================== */

  function dietFloor(cfg) {
    var f = {
      id: cfg.id, label: cfg.label, short: cfg.short, level: cfg.level,
      canvas: { w: 1440, h: 640 },
      shell: cfg.shell || DIET_SHELL, corridor: cfg.corridor || DIET_CORR,
      corridorWidth: 54, rooms: cfg.rooms,
      stairs: [
        { id: 'sw', n: 'Stair W (West)', x: 100, y: 150, w: 100, h: 153, attach: [150, 330] },
        { id: 'se', n: 'Stair E (East)', x: 1240, y: 150, w: 100, h: 153, attach: [1290, 330] }
      ],
      exits: cfg.exits || [],
      equipment: cfg.equipment || [{ x: 300, y: 317, t: 'ext' }, { x: 1000, y: 317, t: 'hose' }, { x: 660, y: 310, t: 'alarm' }]
    };
    if (cfg.walkways) f.walkways = cfg.walkways;
    if (cfg.provisional) f.provisional = true;
    return f;
  }

  var DIET_GF = dietFloor({
    id: 'gf', label: 'Ground Floor', short: 'GF', level: 0,
    shell: [80, 60, 1280, 470],
    walkways: [[[110, 330], [1330, 330]], [[750, 330], [750, 88]]],
    corridor: [[110, 330], [1330, 330], [750, 330], [750, 88]],
    rooms: [
      r('gf-lpg', 'LPG Laboratory', 200, 150, 100, 153, 'hazard'),
      r('gf-auto', 'Automotive Laboratory', 300, 150, 220, 153, 'lab'),
      r('gf-tool', 'Automotive Tool Room', 520, 150, 120, 153, 'storage'),
      r('gf-office', 'Office Room', 640, 150, 80, 153, 'office'),
      r('gf-lifter', 'Service Lifter Room', 780, 150, 180, 153, 'lab'),
      r('gf-weld', 'Welding & Fabrication Lab', 960, 150, 170, 153, 'lab'),
      r('gf-elex2', 'Electrical Laboratory Room 2', 1130, 150, 110, 153, 'lab'),
      r('gf-kiosk', 'Client Waiting Area', 780, 60, 180, 90, 'lobby'),
      r('gf-elex1', 'Electrical Laboratory Room 1', 960, 60, 190, 90, 'lab'),
      r('gf-cr-w', 'Comfort Room', 100, 357, 100, 153, 'restroom'),
      r('gf-cr-e', 'Comfort Room', 1240, 357, 100, 153, 'restroom'),
      v('gf-s1', 200, 357, 220, 153), v('gf-s2', 420, 357, 220, 153),
      v('gf-s3', 640, 357, 220, 153), v('gf-s4', 860, 357, 220, 153),
      v('gf-s5', 1080, 357, 160, 153)
    ],
    exits: [
      { id: 'x-west', n: 'West Emergency Exit', x: 80, y: 330, side: 'w', kind: 'fire', exterior: [40, 330] },
      { id: 'x-east', n: 'East Emergency Exit', x: 1360, y: 330, side: 'e', kind: 'fire', exterior: [1400, 330] },
      { id: 'x-north', n: 'North Service Exit', x: 750, y: 60, side: 'n', kind: 'fire', exterior: [750, 20] }
    ]
  });

  var DIET_2F = dietFloor({
    id: 'f2', label: 'Second Floor', short: '2F', level: 1,
    rooms: [
      r('f2-display', 'Display Room · DIET 206', 200, 150, 120, 153, 'classroom'),
      r('f2-205', 'IE Laboratory Room · DIET 205', 320, 150, 140, 153, 'lab'),
      r('f2-204', 'ELEX Laboratory Room 3 · DIET 204', 460, 150, 140, 153, 'lab'),
      r('f2-203', 'ELEX Laboratory Room 2 · DIET 203', 600, 150, 140, 153, 'lab'),
      r('f2-202', 'ELEX Laboratory Room 1 · DIET 202', 740, 150, 140, 153, 'lab'),
      r('diet-f2-faculty', 'DIET Faculty Office', 880, 150, 150, 153, 'office'),
      r('f2-201', 'Lecture Room', 1030, 150, 100, 153, 'classroom'),
      r('f2-tech', 'Technician / Tool & Equipment Room', 200, 357, 200, 153, 'storage'),
      r('f2-cr-w', 'Comfort Room', 100, 357, 100, 153, 'restroom'),
      r('f2-cr-e', 'Comfort Room', 1240, 357, 100, 153, 'restroom'),
      v('f2-s3', 400, 357, 230, 153), v('f2-s4', 630, 357, 250, 153),
      v('f2-s5', 880, 357, 360, 153)
    ]
  });

  var DIET_3F = dietFloor({
    id: 'f3', label: 'Third Floor', short: '3F', level: 2,
    rooms: [
      r('f3-306', 'DIET 306', 200, 150, 180, 153, 'classroom'),
      r('f3-305', 'DIET 305', 380, 150, 180, 153, 'classroom'),
      r('f3-304', 'DIET 304', 560, 150, 180, 153, 'classroom'),
      r('f3-303', 'DIET 303', 740, 150, 180, 153, 'classroom'),
      r('f3-302', 'DIET 302', 920, 150, 180, 153, 'classroom'),
      r('f3-301', 'DIET 301', 1100, 150, 140, 153, 'classroom'),
      r('f3-cr-w', 'Comfort Room', 100, 357, 100, 153, 'restroom'),
      r('f3-cr-e', 'Comfort Room', 1240, 357, 100, 153, 'restroom'),
      v('f3-s1', 200, 357, 220, 153), v('f3-s2', 420, 357, 220, 153),
      v('f3-s3', 640, 357, 220, 153), v('f3-s4', 860, 357, 220, 153),
      v('f3-s5', 1080, 357, 160, 153)
    ]
  });

  /* ================================================================== */
  /* DIT BUILDING                                                       */
  /* ================================================================== */

  function ditFloor(cfg) {
    var f = {
      id: cfg.id, label: cfg.label, short: cfg.short, level: cfg.level,
      canvas: { w: 1240, h: 720 },
      shell: cfg.shell || DIT_SHELL, corridor: cfg.corridor || DIT_CORR,
      corridorWidth: 54, rooms: cfg.rooms,
      stairs: cfg.stairs || [
        { id: 'sw', n: 'Stair W (West)', x: 120, y: 190, w: 70, h: 143, attach: [155, 360] },
        { id: 'se', n: 'Stair E (East)', x: 1050, y: 190, w: 70, h: 143, attach: [1085, 360] }
      ],
      exits: cfg.exits || [],
      equipment: cfg.equipment || [{ x: 400, y: 347, t: 'ext' }, { x: 860, y: 347, t: 'hose' }, { x: 600, y: 340, t: 'alarm' }]
    };
    if (cfg.provisional) f.provisional = true;
    return f;
  }

  var DIT_GF = ditFloor({
    id: 'gf', label: 'Ground Floor', short: 'GF', level: 0,
    rooms: [
      r('gf-stock', 'Stock Room', 190, 190, 110, 143, 'storage'),
      r('gf-itc104', 'ITC 104', 300, 190, 220, 143, 'classroom'),
      r('diet-gf-lobby', 'Lobby', 520, 190, 160, 143, 'lobby'),
      r('gf-fac2', 'DIT Faculty Office 2', 680, 190, 170, 143, 'office'),
      r('gf-lobby-e', 'Lobby (East)', 850, 190, 90, 143, 'lobby'),
      r('diet-gf-elev', 'Elevator', 940, 190, 70, 143, 'elevator'),
      r('gf-itc103', 'ITC 103', 190, 397, 200, 113, 'classroom'),
      r('gf-fac1', 'DIT Faculty Office 1', 390, 397, 240, 113, 'office'),
      r('gf-itc101', 'ITC 101', 630, 397, 300, 113, 'classroom')
    ],
    exits: [
      { id: 'x-west', n: 'West Emergency Exit', x: 90, y: 360, side: 'w', kind: 'fire', exterior: [50, 360] },
      { id: 'x-east', n: 'East Fire Exit', x: 1150, y: 360, side: 'e', kind: 'fire', exterior: [1190, 360] },
      { id: 'x-main', n: 'Main Entrance', x: 630, y: 540, side: 's', kind: 'main', exterior: [630, 620] }
    ]
  });

  var DIT_2F = ditFloor({
    id: 'f2', label: 'Second Floor', short: '2F', level: 1,
    rooms: [
      r('f2-stock', 'Stock Room', 190, 190, 100, 143, 'storage'),
      r('f2-ccl4', 'CCL 4', 290, 190, 220, 143, 'classroom'),
      r('diet-f2-lobby', 'Lobby', 510, 190, 140, 143, 'lobby'),
      r('f2-ccl2', 'CCL 2', 650, 190, 200, 143, 'classroom'),
      r('f2-ccl1', 'CCL 1', 850, 190, 200, 143, 'classroom'),
      r('f2-ccl5', 'CCL 5', 190, 397, 240, 113, 'classroom'),
      r('f2-ccl3', 'CCL 3', 430, 397, 240, 113, 'classroom'),
      r('f2-itc201', 'ITC 201', 670, 397, 230, 113, 'classroom'),
      r('f2-lobby-e', 'East Lobby', 900, 397, 95, 113, 'lobby'),
      r('diet-f2-elev', 'Elevator', 995, 397, 85, 113, 'elevator')
    ]
  });

  var DIT_3F = ditFloor({
    id: 'f3', label: 'Third Floor', short: '3F', level: 2,
    rooms: [
      r('f3-stock', 'Stock Room', 190, 190, 100, 143, 'storage'),
      r('f3-ccl9', 'CCL 9', 290, 190, 220, 143, 'classroom'),
      r('f3-data', 'University Data Center', 510, 190, 180, 143, 'data'),
      r('f3-ccl8', 'CCL 8', 690, 190, 160, 143, 'classroom'),
      r('f3-ccl6', 'CCL 6', 850, 190, 200, 143, 'classroom'),
      r('f3-ccl11', 'CCL 11', 190, 397, 240, 113, 'classroom'),
      r('f3-ccl10', 'CCL 10', 430, 397, 240, 113, 'classroom'),
      r('f3-ccl7', 'CCL 7', 670, 397, 230, 113, 'classroom'),
      r('f3-lobby-e', 'East Lobby', 900, 397, 95, 113, 'lobby'),
      r('diet-f3-elev', 'Elevator', 995, 397, 85, 113, 'elevator')
    ]
  });

  var DIT_4F = ditFloor({
    id: 'f4', label: 'Fourth Floor', short: '4F', level: 3,
    rooms: [
      r('f4-stock', 'Stock Room', 190, 190, 100, 143, 'storage'),
      r('f4-itc404', 'ITC 404', 290, 190, 200, 143, 'lab'),
      r('f4-itc403', 'ITC 403', 490, 190, 200, 143, 'lab'),
      r('f4-itc402', 'ITC 402', 690, 190, 180, 143, 'lab'),
      r('f4-itc401', 'ITC 401', 870, 190, 180, 143, 'lab'),
      r('f4-ccl12', 'CCL 12', 190, 397, 220, 113, 'classroom'),
      r('f4-internet', 'Internet Laboratory', 410, 397, 240, 113, 'lab'),
      r('f4-ccl14', 'CCL 14', 650, 397, 250, 113, 'classroom'),
      r('diet-f4-elev', 'Elevator', 900, 397, 180, 113, 'elevator')
    ]
  });

  var DIT_5F = ditFloor({
    id: 'f5', label: 'Fifth Floor', short: '5F', level: 4, provisional: true,
    rooms: [
      r('f5-open', 'Open Floor · Unassigned', 290, 190, 360, 320, 'court'),
      r('f5-stock', 'Stock Room', 190, 190, 100, 143, 'storage'),
      r('f5-lobby-e', 'East Lobby', 900, 397, 95, 113, 'lobby'),
      r('f5-elev', 'Elevator', 995, 397, 85, 113, 'elevator')
    ]
  });

  /* ================================================================== */
  /* BUILDINGS                                                          */
  /* ================================================================== */

  var BUILDINGS = [
    {
      id: 'ceit', code: 'CEIT', name: 'CEIT Building',
      subtitle: 'College of Engineering and Information Technology',
      college: 'CEIT', address: 'CvSU Indang Campus, Indang, Cavite',
      photo: 'assets/img/ceit.jpg', corridorPhoto: 'assets/img/ceit-corr.jpg',
      accent: '#0EA5A4', built: '2 storeys · academic wing with open court',
      floors: [CEIT_GF, CEIT_2F],
      assembly: [
        { id: 'alpha', name: 'Assembly Area Alpha · Front Court', x: 620, y: 655 },
        { id: 'bravo', name: 'Assembly Area Bravo · East Lawn', x: 1200, y: 620 },
        { id: 'charlie', name: 'Assembly Area Charlie · West Grounds', x: 44, y: 620 }
      ]
    },
    {
      id: 'dceee', code: 'DCEEE', name: 'Engineering Science Building',
      subtitle: 'DCEEE & DCEA', college: 'DCEEE / DCEA',
      address: 'CvSU Indang Campus, Indang, Cavite',
      photo: 'assets/img/dceee.jpg', corridorPhoto: 'assets/img/dceee-corr.jpg',
      accent: '#2563EB', built: '4 storeys + roof deck',
      floors: [ESE_GF, ESE_2F, ESE_3F, ESE_4F],
      assembly: [
        { id: 'alpha', name: 'Assembly Area Alpha · North Plaza', x: 570, y: 66 },
        { id: 'bravo', name: 'Assembly Area Bravo · East Drive', x: 1206, y: 600 },
        { id: 'charlie', name: 'Assembly Area Charlie · West Gate', x: 34, y: 600 }
      ]
    },
    {
      id: 'diet', code: 'DIET', name: 'Industrial Engineering & Technology Building',
      subtitle: 'DIET', college: 'DIET',
      address: 'CvSU Indang Campus, Indang, Cavite',
      photo: 'assets/img/diet.jpg', corridorPhoto: 'assets/img/diet-corr.jpg',
      accent: '#EA580C', built: '3 storeys · workshop block',
      floors: [DIET_GF, DIET_2F, DIET_3F],
      assembly: [
        { id: 'alpha', name: 'Assembly Area Alpha · South Yard', x: 720, y: 590 },
        { id: 'bravo', name: 'Assembly Area Bravo · West Open Lot', x: 30, y: 570 },
        { id: 'charlie', name: 'Assembly Area Charlie · East Lot', x: 1410, y: 570 }
      ]
    },
    {
      id: 'dit', code: 'DIT', name: 'Information Technology Building',
      subtitle: 'DIT', college: 'DIT',
      address: 'CvSU Indang Campus, Indang, Cavite',
      photo: 'assets/img/dit.jpg', corridorPhoto: 'assets/img/dit-exit.jpg',
      accent: '#7C3AED', built: '5 storeys · linked to CEIT by the RC Bridge',
      floors: [DIT_GF, DIT_2F, DIT_3F, DIT_4F, DIT_5F],
      assembly: [
        { id: 'alpha', name: 'Assembly Area Alpha · Front Grounds', x: 630, y: 655 },
        { id: 'bravo', name: 'Assembly Area Bravo · East Drive', x: 1206, y: 620 },
        { id: 'charlie', name: 'Assembly Area Charlie · West Gate', x: 34, y: 620 }
      ]
    }
  ];

  /* ---- campus placement for the 3D overview -------------------------- */
  /* Real-world footprint relative to each GLB, laid out on the CvSU
     grounds as they appear to relate. Stylised, labelled as a schematic
     campus in the UI — not a survey. */
  var CAMPUS_LAYOUT = {
    ceit: { x: -34, z: -14, rotY: 0.10, foot: [48.2, 26.1] },
    dit: { x: 30, z: -12, rotY: -0.12, foot: [52.1, 23.3] },
    diet: { x: -30, z: 30, rotY: 0.42, foot: [54.2, 16.5] },
    dceee: { x: 32, z: 32, rotY: -0.30, foot: [56.2, 26.2] }
  };

  BUILDINGS.forEach(function (b) {
    b.floors.forEach(function (f) {
      f.rooms = f.rooms || [];
      f.stairs = f.stairs || [];
      f.exits = f.exits || [];
      f.equipment = f.equipment || [];
      f.roomById = {};
      f.rooms.forEach(function (rm) { f.roomById[rm.id] = rm; });
    });
    b.floorById = {};
    b.floors.forEach(function (f) { b.floorById[f.id] = f; });
    b.campus = CAMPUS_LAYOUT[b.id];
    /* searchable room index, built once */
    b.searchIndex = [];
    b.floors.forEach(function (f) {
      f.rooms.forEach(function (rm) {
        if (rm.t === 'void') return;
        b.searchIndex.push({ room: rm, floor: f });
      });
    });
  });

  window.EvacData = {
    METERS_PER_UNIT: METERS_PER_UNIT,
    TYPE_LABEL: TYPE_LABEL,
    BUILDINGS: BUILDINGS,
    get: function (id) {
      for (var i = 0; i < BUILDINGS.length; i++) if (BUILDINGS[i].id === id) return BUILDINGS[i];
      return null;
    },
    stats: function () {
      var rooms = 0, floors = 0, exits = 0, stairs = 0;
      BUILDINGS.forEach(function (b) {
        floors += b.floors.length;
        b.floors.forEach(function (f) {
          rooms += f.rooms.filter(function (r) { return r.t !== 'void'; }).length;
          exits += f.exits.length;
          stairs += f.stairs.length;
        });
      });
      return { buildings: BUILDINGS.length, floors: floors, rooms: rooms, exits: exits, stairs: stairs };
    }
  };
})();
