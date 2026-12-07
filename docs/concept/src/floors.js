/* =========================================================================
   EVAC-NET · Design concept data layer
   -------------------------------------------------------------------------
   Every room, stair, exit and assembly area below is transcribed from the
   four evacuation-plan PDFs in the repository root:
     CEIT-BUILDING-EVACUATION-PLAN-FINAL-1.pdf   (24 pages)
     DCEEE-DCEA_EVACUATION-PLAN_2026.pdf         (11 pages)
     DIET_EVACUATION-PLAN_2026.pdf               (23 pages)
     DIT_EVACUATION-PLAN_LANDSCAPE.pdf           (15 pages)

   Geometry is *schematic*: it reproduces the plan topology (which room sits
   where, which stair serves which corridor, where each exit is) but is not
   yet traced at 1:1 architectural scale. That is a production step, not a
   design step.

   Floors flagged `provisional: true` carry generic room numbers because the
   source PDF has no room labels on that storey. They are shown so the layout
   is complete, and must be verified with a building walk-through.
   ========================================================================= */

(function () {
  'use strict';

  /* 1 canvas unit = 0.05 m, so a 1100-unit façade is a ~55 m building.
     Travel model: 1.20 m/s corridor, 0.55 m/s stair, 1.35 m/s outdoors.   */
  var METERS_PER_UNIT = 0.05;

  var TYPE_LABEL = {
    office: 'Office',
    lab: 'Laboratory',
    classroom: 'Classroom',
    restroom: 'Restroom',
    storage: 'Storage',
    lobby: 'Lobby',
    court: 'Open area',
    terrace: 'Terrace',
    bridge: 'Bridge',
    stair: 'Stairwell',
    elevator: 'Elevator',
    mechanical: 'Mechanical',
    hazard: 'Hazard room',
    void: 'Unassigned',
    exit: 'Exit'
  };

  /* ------------------------------------------------------------------ */
  /* Shared building shells (canvas 1240 x 720, DIET is wider)          */
  /* ------------------------------------------------------------------ */

  var CEIT_SHELL = [70, 130, 1100, 410];          // x, y, w, h
  var CEIT_CORR = [[104, 333], [1136, 333]];
  var CEIT_STAIR_A = { id: 'sa', n: 'Stair A (West)', x: 520, y: 160, w: 70, h: 156, attach: [555, 333] };
  var CEIT_STAIR_B = { id: 'sb', n: 'Stair B (East)', x: 930, y: 160, w: 70, h: 156, attach: [965, 333] };

  var ESE_SHELL = [90, 150, 1060, 380];           // Engineering Science Building
  var ESE_CORR = [[124, 370], [1116, 370]];

  var DIET_SHELL = [80, 150, 1280, 380];
  var DIET_CORR = [[110, 330], [1330, 330]];

  var DIT_SHELL = [90, 160, 1060, 380];
  var DIT_CORR = [[124, 360], [1116, 360]];

  /* ------------------------------------------------------------------ */
  /* Helpers                                                            */
  /* ------------------------------------------------------------------ */

  function r(id, n, x, y, w, h, t) {
    return { id: id, n: n, x: x, y: y, w: w, h: h, t: t || 'office' };
  }
  function v(id, x, y, w, h) {              // unassigned block
    return { id: id, n: '', x: x, y: y, w: w, h: h, t: 'void' };
  }

  /* ================================================================== */
  /* CEIT — College of Engineering and Information Technology building   */
  /* ================================================================== */

  var CEIT_GF = {
    id: 'gf', label: 'Ground Floor', short: 'GF', level: 0,
    canvas: { w: 1240, h: 720 },
    shell: CEIT_SHELL,
    corridor: CEIT_CORR,
    corridorWidth: 54,
    rooms: [
      r('gf-cr', 'Comfort Room', 100, 160, 90, 143, 'restroom'),
      r('gf-court', 'Open Court', 190, 160, 180, 143, 'court'),
      r('gf-registrar', "College Registrar's Office", 370, 160, 150, 143, 'office'),
      r('gf-stock-a', 'Stock Room', 590, 160, 110, 143, 'storage'),
      r('gf-dafe', 'DAFE Faculty Room', 700, 160, 230, 143, 'office'),
      r('gf-male-cr', 'Male Restroom', 1000, 160, 140, 143, 'restroom'),
      r('gf-icto-dir', "ICTO Director's Office", 100, 360, 120, 153, 'office'),
      r('gf-stock-b', 'Stock Room', 220, 360, 90, 153, 'storage'),
      r('gf-icto', 'ICTO Office', 310, 360, 200, 153, 'office'),
      r('gf-lobby', 'Lobby', 510, 360, 220, 153, 'lobby'),
      r('gf-reading', 'CEIT Reading Room', 730, 360, 210, 153, 'classroom'),
      r('gf-bac', 'BAC - TWG Office', 940, 360, 200, 153, 'office')
    ],
    stairs: [CEIT_STAIR_A, CEIT_STAIR_B],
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
    canvas: { w: 1240, h: 720 },
    shell: CEIT_SHELL,
    corridor: CEIT_CORR,
    corridorWidth: 54,
    rooms: [
      r('f2-terrace', 'Terrace', 100, 160, 200, 143, 'terrace'),
      r('f2-receiving', 'Receiving Area', 300, 160, 120, 143, 'lobby'),
      r('f2-conf-a', 'Conference Room', 420, 160, 100, 143, 'office'),
      r('f2-dean', "CEIT Dean's Office", 590, 160, 170, 143, 'office'),
      r('f2-stock-a', 'Stock Room', 760, 160, 70, 143, 'storage'),
      r('f2-conf-b', 'College Conference Room', 830, 160, 100, 143, 'office'),
      r('f2-cr', 'Comfort Room', 1000, 160, 140, 143, 'restroom'),
      r('f2-research', "College Research Coordinator's Office", 100, 360, 200, 153, 'office'),
      r('f2-ojt', "College OJT Coordinator's Office", 300, 360, 180, 153, 'office'),
      r('f2-lobby', 'Lobby', 480, 360, 240, 153, 'lobby'),
      r('f2-guidance', "College Guidance Counselor's Office", 720, 360, 180, 153, 'office'),
      r('f2-itc', 'To ITC', 900, 360, 110, 153, 'bridge'),
      r('f2-accred', 'College Accreditation Room', 1010, 360, 130, 153, 'office')
    ],
    stairs: [CEIT_STAIR_A, CEIT_STAIR_B],
    exits: [],
    equipment: [{ x: 300, y: 320, t: 'ext' }, { x: 860, y: 320, t: 'hose' }, { x: 620, y: 312, t: 'alarm' }]
  };

  /* ================================================================== */
  /* DCEEE / DCEA — Engineering Science Building                        */
  /* ================================================================== */

  function eseFloor(cfg) {
    var f = {
      id: cfg.id, label: cfg.label, short: cfg.short, level: cfg.level,
      canvas: { w: 1240, h: 720 },
      shell: ESE_SHELL,
      corridor: ESE_CORR,
      corridorWidth: 54,
      rooms: cfg.rooms,
      stairs: [
        { id: 'sa', n: 'Stair A (Lobby)', x: 620, y: 190, w: 70, h: 160, attach: [655, 370] },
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
    rooms: [
      r('gf-101', 'DCEEE Room 101', 190, 190, 330, 143, 'classroom'),
      r('gf-lobby', 'Lobby', 520, 190, 150, 143, 'lobby'),
      r('gf-elev', 'Elevator', 670, 190, 60, 143, 'elevator'),
      r('gf-cr-f', 'Female CR', 730, 190, 105, 143, 'restroom'),
      r('gf-cr-m', 'Male CR', 835, 190, 105, 143, 'restroom'),
      r('gf-pump', 'Pump Room', 940, 190, 90, 143, 'mechanical'),
      r('gf-cr-pwd', 'PWD CR', 1030, 190, 90, 143, 'restroom'),
      v('gf-s1', 120, 397, 200, 113), v('gf-s2', 320, 397, 200, 113),
      v('gf-s3', 520, 397, 200, 113), v('gf-s4', 720, 397, 200, 113),
      v('gf-s5', 920, 397, 200, 113)
    ],
    exits: [
      { id: 'x-west', n: 'West Emergency Exit', x: 90, y: 370, side: 'w', kind: 'fire', exterior: [50, 370] },
      { id: 'x-east', n: 'East Fire Exit', x: 1150, y: 370, side: 'e', kind: 'fire', exterior: [1190, 370] },
      { id: 'x-main', n: 'Main Entrance', x: 570, y: 150, side: 'n', kind: 'main', exterior: [570, 100] }
    ]
  });

  var ESE_2F = eseFloor({
    id: 'f2', label: 'Second Floor', short: '2F', level: 1,
    rooms: [
      r('f2-faculty', 'DCEEE Faculty Office', 190, 190, 330, 143, 'office'),
      r('f2-lobby', 'Lobby', 520, 190, 150, 143, 'lobby'),
      r('f2-elev', 'Elevator', 670, 190, 60, 143, 'elevator'),
      r('f2-cr-f', 'Female CR', 730, 190, 105, 143, 'restroom'),
      r('f2-cr-m', 'Male CR', 835, 190, 105, 143, 'restroom'),
      r('f2-pump', 'Pump Room', 940, 190, 90, 143, 'mechanical'),
      r('f2-cr-pwd', 'PWD CR', 1030, 190, 90, 143, 'restroom'),
      r('f2-stock', 'Stock Room', 120, 397, 140, 113, 'storage'),
      r('f2-204', 'DCEEE Room 204', 260, 397, 190, 113, 'classroom'),
      r('f2-203', 'DCEEE Room 203', 450, 397, 190, 113, 'classroom'),
      r('f2-202', 'DCEEE Room 202', 640, 397, 190, 113, 'classroom'),
      r('f2-201', 'DCEEE Room 201', 830, 397, 190, 113, 'classroom'),
      r('f2-205', 'DCEEE Room 205', 1020, 397, 100, 113, 'classroom')
    ]
  });

  var ESE_3F = eseFloor({
    id: 'f3', label: 'Third Floor', short: '3F', level: 2,
    rooms: [
      r('f3-faculty', 'DCEA Faculty Office', 190, 190, 330, 143, 'office'),
      r('f3-lobby', 'Lobby', 520, 190, 150, 143, 'lobby'),
      r('f3-elev', 'Elevator', 670, 190, 60, 143, 'elevator'),
      r('f3-cr-f', 'Female CR', 730, 190, 105, 143, 'restroom'),
      r('f3-cr-m', 'Male CR', 835, 190, 105, 143, 'restroom'),
      r('f3-cr-pwd', 'PWD CR', 940, 190, 90, 143, 'restroom'),
      v('f3-n', 1030, 190, 90, 143),
      v('f3-s1', 120, 397, 170, 113), v('f3-s2', 290, 397, 170, 113),
      v('f3-s3', 460, 397, 170, 113), v('f3-s4', 630, 397, 170, 113),
      v('f3-s5', 800, 397, 170, 113), v('f3-s6', 970, 397, 150, 113)
    ]
  });

  var ESE_4F = eseFloor({
    id: 'f4', label: 'Fourth Floor', short: '4F', level: 3, provisional: true,
    rooms: [
      r('f4-401', 'Room 401', 190, 190, 160, 143, 'classroom'),
      r('f4-402', 'Room 402', 350, 190, 170, 143, 'classroom'),
      r('f4-lobby', 'Lobby', 520, 190, 150, 143, 'lobby'),
      r('f4-elev', 'Elevator', 670, 190, 60, 143, 'elevator'),
      r('f4-cr-f', 'Female CR', 730, 190, 105, 143, 'restroom'),
      r('f4-cr-m', 'Male CR', 835, 190, 105, 143, 'restroom'),
      v('f4-n', 940, 190, 180, 143),
      r('f4-403', 'Room 403', 120, 397, 200, 113, 'classroom'),
      r('f4-404', 'Room 404', 320, 397, 200, 113, 'classroom'),
      r('f4-405', 'Room 405', 520, 397, 200, 113, 'classroom'),
      v('f4-s4', 720, 397, 200, 113), v('f4-s5', 920, 397, 200, 113)
    ]
  });

  /* ================================================================== */
  /* DIET — Industrial Engineering and Technology Building              */
  /* ================================================================== */

  function dietFloor(cfg) {
    var f = {
      id: cfg.id, label: cfg.label, short: cfg.short, level: cfg.level,
      canvas: { w: 1440, h: 640 },
      shell: cfg.shell || DIET_SHELL,
      corridor: cfg.corridor || DIET_CORR,
      corridorWidth: 54,
      rooms: cfg.rooms,
      stairs: [
        { id: 'sw', n: 'Stair W (West)', x: 100, y: 150, w: 100, h: 153, attach: [150, 330] },
        { id: 'se', n: 'Stair E (East)', x: 1240, y: 150, w: 100, h: 153, attach: [1290, 330] }
      ],
      exits: cfg.exits || [],
      equipment: cfg.equipment || [{ x: 300, y: 317, t: 'ext' }, { x: 1000, y: 317, t: 'hose' }, { x: 660, y: 310, t: 'alarm' }]
    };
    if (cfg.provisional) f.provisional = true;
    return f;
  }

  /* DIET ground floor: the workshop block sits on one corridor band, with a
     north spur that runs through the open service bay up to the lifter-room
     door. The spur is drawn *over* the bay rather than through a wall. */
  var DIET_GF = dietFloor({
    id: 'gf', label: 'Ground Floor', short: 'GF', level: 0,
    shell: [80, 60, 1280, 470],
    walkways: [
      [[100, 330], [1340, 330]],
      [[750, 330], [750, 88]]
    ],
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
    ],
    equipment: [
      { x: 220, y: 317, t: 'ext' }, { x: 420, y: 317, t: 'ext' },
      { x: 900, y: 317, t: 'hose' }, { x: 1180, y: 317, t: 'alarm' }
    ]
  });

  var DIET_2F = dietFloor({
    id: 'f2', label: 'Second Floor', short: '2F', level: 1,
    rooms: [
      r('f2-display', 'Display Room', 200, 150, 120, 153, 'classroom'),
      r('f2-206', 'DIET 206 · IE Lab', 320, 150, 140, 153, 'lab'),
      r('f2-205', 'DIET 205', 460, 150, 140, 153, 'classroom'),
      r('f2-elex3', 'ELEX Laboratory Room 3', 600, 150, 140, 153, 'lab'),
      r('f2-204', 'DIET 204', 740, 150, 140, 153, 'classroom'),
      r('f2-elex2', 'ELEX Laboratory Room 2', 880, 150, 140, 153, 'lab'),
      r('f2-203', 'DIET 203', 1020, 150, 120, 153, 'classroom'),
      r('f2-202', 'DIET 202', 1140, 150, 100, 153, 'classroom'),
      r('f2-faculty', 'DIET Faculty Office', 200, 357, 220, 153, 'office'),
      r('f2-tech', 'Technician / Tool Room', 420, 357, 140, 153, 'storage'),
      r('f2-elex1', 'ELEX Laboratory Room 1', 560, 357, 140, 153, 'lab'),
      r('f2-cr-w', 'Comfort Room', 100, 357, 100, 153, 'restroom'),
      r('f2-cr-e', 'Comfort Room', 1240, 357, 100, 153, 'restroom'),
      v('f2-s3', 700, 357, 200, 153), v('f2-s4', 900, 357, 180, 153),
      v('f2-s5', 1080, 357, 160, 153)
    ]
  });

  var DIET_3F = dietFloor({
    id: 'f3', label: 'Third Floor', short: '3F', level: 2, provisional: true,
    rooms: [
      r('f3-301', 'Room 301', 200, 150, 180, 153, 'classroom'),
      r('f3-302', 'Room 302', 380, 150, 180, 153, 'classroom'),
      r('f3-303', 'Room 303', 560, 150, 180, 153, 'classroom'),
      r('f3-304', 'Room 304', 740, 150, 180, 153, 'classroom'),
      r('f3-305', 'Room 305', 920, 150, 180, 153, 'classroom'),
      r('f3-cr-w', 'Comfort Room', 100, 357, 100, 153, 'restroom'),
      r('f3-cr-e', 'Comfort Room', 1240, 357, 100, 153, 'restroom'),
      v('f3-n1', 1100, 150, 140, 153),
      v('f3-s1', 200, 357, 220, 153), v('f3-s2', 420, 357, 220, 153),
      v('f3-s3', 640, 357, 220, 153), v('f3-s4', 860, 357, 220, 153),
      v('f3-s5', 1080, 357, 160, 153)
    ]
  });

  /* ================================================================== */
  /* DIT — Information Technology Building                              */
  /* ================================================================== */

  function ditFloor(cfg) {
    var f = {
      id: cfg.id, label: cfg.label, short: cfg.short, level: cfg.level,
      canvas: { w: 1240, h: 720 },
      shell: cfg.shell || DIT_SHELL,
      corridor: cfg.corridor || DIT_CORR,
      corridorWidth: 54,
      rooms: cfg.rooms,
      stairs: [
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
      r('gf-fac1', 'DIT Faculty Office 1', 190, 190, 200, 143, 'office'),
      r('gf-fac2', 'DIT Faculty Office 2', 390, 190, 160, 143, 'office'),
      r('gf-lobby', 'Lobby', 550, 190, 160, 143, 'lobby'),
      r('gf-stock', 'Stock Room', 710, 190, 110, 143, 'storage'),
      r('gf-cr', 'Comfort Room', 820, 190, 230, 143, 'restroom'),
      r('gf-lounge', 'Student Lounge', 190, 397, 260, 113, 'classroom'),
      v('gf-s2', 450, 397, 250, 113), v('gf-s3', 700, 397, 200, 113),
      v('gf-s4', 900, 397, 150, 113)
    ],
    exits: [
      { id: 'x-west', n: 'West Emergency Exit', x: 90, y: 360, side: 'w', kind: 'fire', exterior: [50, 360] },
      { id: 'x-east', n: 'East Fire Exit', x: 1150, y: 360, side: 'e', kind: 'fire', exterior: [1190, 360] },
      { id: 'x-main', n: 'Main Entrance', x: 630, y: 540, side: 's', kind: 'main', exterior: [630, 620] }
    ]
  });

  var DIT_2F = ditFloor({
    id: 'f2', label: 'Second Floor', short: '2F', level: 1,
    shell: [90, 120, 1060, 420],
    rooms: [
      r('f2-stock', 'Stock Room', 190, 190, 100, 143, 'storage'),
      r('f2-ccl4', 'CCL 4', 290, 190, 220, 143, 'classroom'),
      r('f2-lobby', 'Lobby', 510, 190, 140, 143, 'lobby'),
      r('f2-ccl2', 'CCL 2', 650, 190, 200, 143, 'classroom'),
      r('f2-ccl1', 'CCL 1', 850, 190, 200, 143, 'classroom'),
      r('f2-ccl5', 'CCL 5', 190, 397, 240, 113, 'classroom'),
      r('f2-ccl3', 'CCL 3', 430, 397, 240, 113, 'classroom'),
      r('f2-itc201', 'ITC 201', 670, 397, 230, 113, 'classroom'),
      r('f2-lobby-e', 'East Lobby', 900, 397, 100, 113, 'lobby'),
      r('f2-elev', 'Elevator', 1000, 397, 60, 113, 'elevator')
    ],
    stairs: [
      { id: 'sw', n: 'Stair W (West)', x: 120, y: 190, w: 70, h: 143, attach: [155, 360] },
      { id: 'se', n: 'Stair E (East)', x: 1050, y: 190, w: 70, h: 143, attach: [1085, 360] }
    ],
    exits: []
  });

  var DIT_3F = ditFloor({
    id: 'f3', label: 'Third Floor', short: '3F', level: 2, provisional: true,
    rooms: [
      r('f3-301', 'Room 301', 190, 190, 180, 143, 'classroom'),
      r('f3-302', 'Room 302', 370, 190, 180, 143, 'classroom'),
      r('f3-303', 'Room 303', 550, 190, 160, 143, 'classroom'),
      r('f3-304', 'Room 304', 710, 190, 160, 143, 'classroom'),
      r('f3-305', 'Room 305', 870, 190, 180, 143, 'classroom'),
      r('f3-306', 'Room 306', 190, 397, 220, 113, 'classroom'),
      r('f3-307', 'Room 307', 410, 397, 220, 113, 'classroom'),
      r('f3-308', 'Room 308', 630, 397, 220, 113, 'classroom'),
      v('f3-s4', 850, 397, 200, 113)
    ]
  });

  var DIT_4F = ditFloor({
    id: 'f4', label: 'Fourth Floor', short: '4F', level: 3, provisional: true,
    rooms: [
      r('f4-401', 'Room 401', 190, 190, 200, 143, 'classroom'),
      r('f4-402', 'Room 402', 390, 190, 200, 143, 'classroom'),
      r('f4-403', 'Room 403', 590, 190, 200, 143, 'classroom'),
      r('f4-404', 'Room 404', 790, 190, 160, 143, 'classroom'),
      r('f4-405', 'Room 405', 190, 397, 240, 113, 'classroom'),
      r('f4-406', 'Room 406', 430, 397, 240, 113, 'classroom'),
      r('f4-407', 'Room 407', 670, 397, 240, 113, 'classroom'),
      v('f4-s4', 910, 397, 140, 113)
    ]
  });

  var DIT_5F = ditFloor({
    id: 'f5', label: 'Fifth Floor', short: '5F', level: 4, provisional: true,
    rooms: [
      r('f5-501', 'Room 501', 190, 190, 220, 143, 'classroom'),
      r('f5-502', 'Room 502', 410, 190, 220, 143, 'classroom'),
      r('f5-503', 'Room 503', 630, 190, 220, 143, 'classroom'),
      r('f5-504', 'Room 504', 850, 190, 100, 143, 'classroom'),
      r('f5-505', 'Room 505', 190, 397, 260, 113, 'classroom'),
      r('f5-506', 'Room 506', 450, 397, 260, 113, 'classroom'),
      v('f5-s3', 710, 397, 180, 113), v('f5-s4', 890, 397, 160, 113)
    ]
  });

  /* ================================================================== */
  /* Buildings                                                          */
  /* ================================================================== */

  var BUILDINGS = [
    {
      id: 'ceit',
      code: 'CEIT',
      name: 'CEIT Building',
      subtitle: 'College of Engineering and Information Technology',
      college: 'CEIT',
      address: 'CvSU Indang Campus, Indang, Cavite',
      photo: 'src/photos/ceit.jpg',
      corridorPhoto: 'src/photos/ceit-corr.jpg',
      accent: '#0EA5A4',
      built: 'Multi-storey academic building',
      floors: [CEIT_GF, CEIT_2F],
      assembly: [
        { id: 'alpha', name: 'Assembly Area Alpha · Front Court', x: 620, y: 655 },
        { id: 'bravo', name: 'Assembly Area Bravo · East Lawn', x: 1200, y: 620 },
        { id: 'charlie', name: 'Assembly Area Charlie · West Grounds', x: 44, y: 620 }
      ]
    },
    {
      id: 'dceee',
      code: 'DCEEE',
      name: 'Engineering Science Building',
      subtitle: 'DCEEE & DCEA',
      college: 'DCEEE / DCEA',
      address: 'CvSU Indang Campus, Indang, Cavite',
      photo: 'src/photos/dceee.jpg',
      corridorPhoto: 'src/photos/dceee-corr.jpg',
      accent: '#2563EB',
      built: '4 storeys + roof deck',
      floors: [ESE_GF, ESE_2F, ESE_3F, ESE_4F],
      assembly: [
        { id: 'alpha', name: 'Assembly Area Alpha · North Plaza', x: 570, y: 66 },
        { id: 'bravo', name: 'Assembly Area Bravo · East Drive', x: 1206, y: 600 },
        { id: 'charlie', name: 'Assembly Area Charlie · West Gate', x: 34, y: 600 }
      ]
    },
    {
      id: 'diet',
      code: 'DIET',
      name: 'Industrial Engineering & Technology Building',
      subtitle: 'DIET',
      college: 'DIET',
      address: 'CvSU Indang Campus, Indang, Cavite',
      photo: 'src/photos/diet.jpg',
      corridorPhoto: 'src/photos/diet-corr.jpg',
      accent: '#EA580C',
      built: '3 storeys · workshop block',
      floors: [DIET_GF, DIET_2F, DIET_3F],
      assembly: [
        { id: 'alpha', name: 'Assembly Area Alpha · South Yard', x: 720, y: 590 },
        { id: 'bravo', name: 'Assembly Area Bravo · West Open Lot', x: 30, y: 570 },
        { id: 'charlie', name: 'Assembly Area Charlie · East Lot', x: 1410, y: 570 }
      ]
    },
    {
      id: 'dit',
      code: 'DIT',
      name: 'Information Technology Building',
      subtitle: 'DIT',
      college: 'DIT',
      address: 'CvSU Indang Campus, Indang, Cavite',
      photo: 'src/photos/dit.jpg',
      corridorPhoto: 'src/photos/dit-exit.jpg',
      accent: '#7C3AED',
      built: '5 storeys · linked to CEIT via RC Bridge',
      floors: [DIT_GF, DIT_2F, DIT_3F, DIT_4F, DIT_5F],
      assembly: [
        { id: 'alpha', name: 'Assembly Area Alpha · Front Grounds', x: 630, y: 655 },
        { id: 'bravo', name: 'Assembly Area Bravo · East Drive', x: 1206, y: 620 },
        { id: 'charlie', name: 'Assembly Area Charlie · West Gate', x: 34, y: 620 }
      ]
    }
  ];

  /* Normalise: give every floor a resolved stair/exits array and a
     lookup of rooms, so the router and the renderer stay simple. */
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
