// True 3D Solid-Face Wireframe Meshes for All Enemies & Fuel Water Towers.
// Uses the shared drawWireSolid3D() renderer for cohesive monochrome vector-raster look.

import { drawPixelText } from './font.js';
import { drawWireSolid3D } from './ship3d.js';

function makePrismParts(sides, rTop, rBot, yTop, yBot, options = {}) {
  const verts = [];
  const faces = [];
  for (let i = 0; i < sides; i++) {
    const a = (i / sides) * Math.PI * 2;
    verts.push([Math.cos(a) * rTop, yTop, Math.sin(a) * rTop]);
  }
  for (let i = 0; i < sides; i++) {
    const a = (i / sides) * Math.PI * 2;
    verts.push([Math.cos(a) * rBot, yBot, Math.sin(a) * rBot]);
  }
  for (let i = 0; i < sides; i++) {
    const n = (i + 1) % sides;
    faces.push([i, n, sides + n, sides + i]);
  }
  // Top & bottom caps
  const topCap = [];
  const botCap = [];
  for (let i = 0; i < sides; i++) {
    topCap.push(i);
    botCap.push(sides + (sides - 1 - i));
  }
  if (rTop > 0.2) faces.push(topCap);
  if (rBot > 0.2) faces.push(botCap);

  return {
    center: [0, (yTop + yBot) * 0.5, 0],
    verts,
    faces,
    ...options,
  };
}

// =========================================================================
// 1. FUEL WATER TOWER (Elevated 6-sided tank + conical cap + 4 splayed truss legs)
//    Stands ~17px tall so it towers unmistakably above terrain!
// =========================================================================
const WATER_TOWER_PARTS = [
  // 4 splayed steel support legs + horizontal X cross-brace struts
  {
    verts: [
      [-3.4, -1.0, -3.4], [3.4, -1.0, -3.4], [3.4, -1.0, 3.4], [-3.4, -1.0, 3.4],
      [-5.2, 7.5, -5.2],  [5.2, 7.5, -5.2],  [5.2, 7.5, 5.2],  [-5.2, 7.5, 5.2],
      [-4.4, 3.8, -4.4],  [4.4, 3.8, -4.4],  [4.4, 3.8, 4.4],  [-4.4, 3.8, 4.4],
    ],
    struts: [
      // 4 main legs
      [0, 4], [1, 5], [2, 6], [3, 7],
      // Mid-height cross collar
      [8, 9], [9, 10], [10, 11], [11, 8],
      // Diagonal truss braces
      [0, 9], [1, 8], [2, 11], [3, 10],
    ],
    strutColor: '#b8b8c4',
  },
  // Elevated cylindrical/hexagonal water tank drum
  makePrismParts(6, 5.2, 5.2, -6.5, -0.8, {
    fillColor: '#07070a',
    strokeColor: '#ffffff',
  }),
  // Conical water tower roof cap
  {
    center: [0, -7.8, 0],
    verts: [
      [0, -10.0, 0],
      ...Array.from({ length: 6 }, (_, i) => {
        const a = (i / 6) * Math.PI * 2;
        return [Math.cos(a) * 5.7, -6.4, Math.sin(a) * 5.7];
      }),
    ],
    faces: Array.from({ length: 6 }, (_, i) => [0, 1 + i, 1 + ((i + 1) % 6)]),
    fillColor: '#0b0b0f',
    strokeColor: '#ffffff',
  },
];

// =========================================================================
// 2. BOMB SUPPLY CRATE (3D beveled octa-cube)
// =========================================================================
const BOMB_CRATE_PARTS = [
  {
    center: [0, 0, 0],
    verts: [
      [-4.5, -4.5, -4.5], [4.5, -4.5, -4.5], [4.5, 4.5, -4.5], [-4.5, 4.5, -4.5],
      [-4.5, -4.5, 4.5],  [4.5, -4.5, 4.5],  [4.5, 4.5, 4.5],  [-4.5, 4.5, 4.5],
    ],
    faces: [
      [0, 1, 2, 3], [5, 4, 7, 6], [4, 0, 3, 7],
      [1, 5, 6, 2], [4, 5, 1, 0], [3, 2, 6, 7],
    ],
    struts: [[0, 2], [1, 3], [4, 6], [5, 7]],
    strutColor: '#a4a4b0',
  },
];

// =========================================================================
// 3. AA ROCKET (3D fuselage + nose cone + 4 swept tail fins)
// =========================================================================
const ROCKET_PARTS = [
  makePrismParts(4, 2.2, 2.5, -3.5, 4.2, { fillColor: '#060609', strokeColor: '#ffffff' }),
  {
    center: [0, -5.2, 0],
    verts: [
      [0, -7.5, 0],
      [2.2, -3.5, 0], [0, -3.5, 2.2], [-2.2, -3.5, 0], [0, -3.5, -2.2],
    ],
    faces: [[0, 1, 2], [0, 2, 3], [0, 3, 4], [0, 4, 1]],
  },
  // 4 tail stabilizer fins
  {
    verts: [
      [2.0, 1.5, 0], [4.6, 5.2, 0], [2.2, 4.4, 0],
      [-2.0, 1.5, 0], [-4.6, 5.2, 0], [-2.2, 4.4, 0],
    ],
    struts: [[0, 1], [1, 2], [3, 4], [4, 5]],
    strutColor: '#ffffff',
  },
];

// =========================================================================
// 4. TURRET (3D octagonal armored base + elevated gun cupola & barrel)
// =========================================================================
const TURRET_BASE_PARTS = [
  makePrismParts(6, 4.8, 6.2, -1.5, 3.8, { fillColor: '#060609', strokeColor: '#ffffff' }),
  makePrismParts(6, 2.6, 4.0, -4.0, -1.4, { fillColor: '#0a0a0e', strokeColor: '#e4e4ee' }),
];

// =========================================================================
// 5. SCRAMBLE DRONE (3D winged diamond stingray facing -X)
// =========================================================================
const DRONE_PARTS = [
  {
    center: [0, 0, 0],
    verts: [
      [-7.0, 0, 0],     // Nose (-X)
      [1.5, -2.6, 0],   // Top ridge
      [1.5, 2.0, 0],    // Belly
      [2.5, 0.2, -6.5], // Port wingtip
      [2.5, 0.2, 6.5],  // Starboard wingtip
      [6.2, 0, 0],      // Tail
    ],
    faces: [
      [0, 1, 3], [0, 4, 1], [0, 3, 2], [0, 2, 4],
      [5, 3, 1], [5, 1, 4], [5, 2, 3], [5, 4, 2],
    ],
  },
];

// =========================================================================
// 6. FAST INTERCEPTOR DART (Sleek 3D delta needle facing -X)
// =========================================================================
const INTERCEPTOR_PARTS = [
  {
    center: [0, 0, 0],
    verts: [
      [-8.5, 0, 0],
      [3.5, -2.0, 0],
      [4.5, 0.4, -5.8],
      [4.5, 0.4, 5.8],
      [3.5, 1.6, 0],
      [7.0, 0, 0],
    ],
    faces: [
      [0, 1, 2], [0, 3, 1], [0, 2, 4], [0, 4, 3],
      [5, 2, 1], [5, 1, 3], [5, 4, 2], [5, 3, 4],
    ],
  },
];

// =========================================================================
// 7. UFO SAUCER (3D 8-sided beveled flying disc + upper dome)
// =========================================================================
const UFO_PARTS = [
  makePrismParts(8, 3.6, 7.6, -2.2, 0.2, { fillColor: '#07070a', strokeColor: '#ffffff' }),
  makePrismParts(8, 7.6, 3.8, 0.2, 2.4, { fillColor: '#050507', strokeColor: '#b4b4c0' }),
  makePrismParts(6, 1.6, 3.2, -4.0, -2.0, { fillColor: '#0b0b10', strokeColor: '#ffffff' }),
];

// =========================================================================
// 8. TETHERED MINE (3D octahedron core + protruding spike struts)
// =========================================================================
const MINE_PARTS = [
  {
    center: [0, 0, 0],
    verts: [
      [0, -4.0, 0], [0, 4.0, 0], [4.0, 0, 0], [-4.0, 0, 0], [0, 0, 4.0], [0, 0, -4.0],
      // Outer spike tips
      [0, -6.5, 0], [0, 6.5, 0], [6.5, 0, 0], [-6.5, 0, 0], [0, 0, 6.5], [0, 0, -6.5],
    ],
    faces: [
      [0, 2, 4], [0, 4, 3], [0, 3, 5], [0, 5, 2],
      [1, 4, 2], [1, 3, 4], [1, 5, 3], [1, 2, 5],
    ],
    struts: [[0, 6], [1, 7], [2, 8], [3, 9], [4, 10], [5, 11]],
    strutColor: '#ffffff',
  },
];

// =========================================================================
// 9. PARACHUTE SUPPLY POD (3D canopy dome + cords + 3D dangling crate)
// =========================================================================
const POD_PARTS = [
  // Canopy dome
  {
    center: [0, -5.0, 0],
    verts: [
      [0, -8.5, 0],
      ...Array.from({ length: 6 }, (_, i) => {
        const a = (i / 6) * Math.PI * 2;
        return [Math.cos(a) * 5.8, -4.5, Math.sin(a) * 5.8];
      }),
    ],
    faces: Array.from({ length: 6 }, (_, i) => [0, 1 + i, 1 + ((i + 1) % 6)]),
    doubleSided: true,
    fillColor: '#0b0b0f',
    strokeColor: '#ffffff',
  },
  // Suspension cords + crate
  {
    center: [0, 3.0, 0],
    verts: [
      [-5.2, -4.5, 0], [5.2, -4.5, 0], [0, -4.5, -5.2], [0, -4.5, 5.2],
      [-2.8, 0.5, -2.8], [2.8, 0.5, -2.8], [2.8, 5.5, -2.8], [-2.8, 5.5, -2.8],
      [-2.8, 0.5, 2.8],  [2.8, 0.5, 2.8],  [2.8, 5.5, 2.8],  [-2.8, 5.5, 2.8],
    ],
    struts: [[0, 4], [1, 5], [2, 4], [3, 9]],
    strutColor: '#a4a4b2',
    faces: [
      [4, 5, 6, 7], [9, 8, 11, 10], [8, 4, 7, 11],
      [5, 9, 10, 6], [8, 9, 5, 4], [7, 6, 10, 11],
    ],
  },
];

// =========================================================================
// 10. BOSS CORE FORTRESS (Massive 3D armored monolith + rotating shield fins)
// =========================================================================
const BOSS_HULL_PARTS = [
  makePrismParts(6, 12, 14, -21, 21, { fillColor: '#07070a', strokeColor: '#ffffff' }),
  // Armored wings
  {
    center: [-11, 0, 0],
    verts: [
      [-10, -18, -5], [-17, -10, -2], [-17, 10, -2], [-10, 18, -5],
      [-10, -18, 5],  [-17, -10, 2],  [-17, 10, 2],  [-10, 18, 5],
    ],
    faces: [
      [0, 1, 2, 3], [4, 7, 6, 5], [0, 4, 5, 1], [3, 2, 6, 7], [1, 5, 6, 2],
    ],
    fillColor: '#0c0c12',
    strokeColor: '#ffffff',
  },
];

export function drawEnemy3D(ctx, e, sx, sy, time, playerX, playerY) {
  const flash = e.flash > 0;
  const blink = Math.floor(time * 8) % 2 === 0;

  switch (e.kind) {
    case 'fuel': {
      // Water Tower: static on ground with crisp 'F' emblem on the tank drum!
      drawWireSolid3D(ctx, WATER_TOWER_PARTS, sx, sy, 0.22, 0.35, 0, {
        flash,
        lineWidth: 0.9,
      });
      // Crisp 'F' badge on the front of the elevated tank drum
      drawPixelText(ctx, 'F', Math.round(sx), Math.round(sy) - 6, {
        align: 'center',
        color: flash ? '#050507' : '#ffffff',
        shadowColor: null,
      });
      // Pulsing top roof beacon
      if (blink && !flash) {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(Math.round(sx) - 1, Math.round(sy) - 11, 2, 2);
      }
      break;
    }

    case 'bomb_crate': {
      drawWireSolid3D(ctx, BOMB_CRATE_PARTS, sx, sy, 0.4 + time * 1.1, time * 1.5 + e.wx * 0.03, 0.25, {
        flash,
        lineWidth: 0.85,
      });
      if (blink && !flash) {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(Math.round(sx) - 1, Math.round(sy) - 7, 2, 1);
      }
      break;
    }

    case 'rocket': {
      // Static on launch pad; spins around axis once launched!
      const spin = e.launched ? time * 7.5 + e.wx * 0.05 : 0.38;
      drawWireSolid3D(ctx, ROCKET_PARTS, sx, sy, 0.18, spin, 0, {
        flash,
        lineWidth: 0.85,
      });
      if (e.launched) {
        ctx.fillStyle = blink ? '#ffffff' : '#9c9ca8';
        ctx.fillRect(Math.round(sx) - 1, Math.round(sy) + 5, 2, 4);
      }
      break;
    }

    case 'turret': {
      const flipZ = e.ceiling ? Math.PI : 0;
      drawWireSolid3D(ctx, TURRET_BASE_PARTS, sx, sy, 0.22, 0.28, flipZ, {
        flash,
        lineWidth: 0.85,
      });
      // Aimed 3D gun barrel pointing toward player!
      const dx = playerX - sx;
      const dy = playerY - sy;
      const ang = Math.atan2(dy, dx);
      ctx.save();
      ctx.strokeStyle = flash ? '#ffffff' : '#ffffff';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(sx, sy + (e.ceiling ? 2 : -2));
      ctx.lineTo(sx + Math.cos(ang) * 7.5, sy + (e.ceiling ? 2 : -2) + Math.sin(ang) * 7.5);
      ctx.stroke();
      ctx.restore();
      break;
    }

    case 'drone': {
      const bank = Math.cos(e.phase) * 0.55;
      drawWireSolid3D(ctx, DRONE_PARTS, sx, sy, 0.45 + bank, -0.25, Math.sin(e.phase) * 0.2, {
        flash,
        lineWidth: 0.85,
      });
      break;
    }

    case 'interceptor': {
      drawWireSolid3D(ctx, INTERCEPTOR_PARTS, sx, sy, time * 3.4 + e.wx * 0.02, -0.18, 0, {
        flash,
        lineWidth: 0.85,
      });
      break;
    }

    case 'ufo': {
      drawWireSolid3D(ctx, UFO_PARTS, sx, sy, 0.42, time * 3.8 + e.wx * 0.02, Math.sin(time * 2.5) * 0.14, {
        flash,
        lineWidth: 0.85,
      });
      break;
    }

    case 'mine': {
      drawWireSolid3D(ctx, MINE_PARTS, sx, sy, time * 1.4 + e.wx, time * 1.8, time * 0.9, {
        flash,
        lineWidth: 0.85,
      });
      break;
    }

    case 'pod': {
      drawWireSolid3D(ctx, POD_PARTS, sx, sy, 0.2, time * 1.4, Math.sin(e.phase) * 0.16, {
        flash,
        lineWidth: 0.85,
      });
      break;
    }

    case 'gate': {
      _drawGateHazard(ctx, e, Math.round(sx), time);
      break;
    }

    case 'laser_barrier': {
      _drawLaserBarrierHazard(ctx, e, Math.round(sx), time);
      break;
    }

    case 'falling_block': {
      _drawFallingBlockHazard(ctx, e, Math.round(sx), Math.round(sy), time, flash);
      break;
    }

    default:
      break;
  }
}

function _drawGateHazard(ctx, e, sx, time) {
  const halfW = Math.round(e.w * 0.5);
  const halfGap = e.openGap * 0.5 * (1 - e.closeFactor);
  const topJawBot = Math.round(e.midY - halfGap);
  const botJawTop = Math.round(e.midY + halfGap);
  const topH = Math.max(0, topJawBot - e.ceilY);
  const botH = Math.max(0, e.floorY - botJawTop);
  const strobe = Math.floor(time * 16) % 2 === 0;
  const warn = e.gateState === 'closing' || e.gateState === 'closed';

  // Hydraulic guide rails on housing sides
  ctx.fillStyle = '#32323c';
  ctx.fillRect(sx - halfW - 1, e.ceilY, 1, e.floorY - e.ceilY);
  ctx.fillRect(sx + halfW, e.ceilY, 1, e.floorY - e.ceilY);

  const drawJaw = (y, h, isTop) => {
    if (h <= 0) return;
    // Armored solid dark core
    ctx.fillStyle = '#09090d';
    ctx.fillRect(sx - halfW, y, e.w, h);
    // Crisp bright edge wireframe + inner piston rib
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1;
    ctx.strokeRect(sx - halfW + 0.5, y + 0.5, e.w - 1, h - 1);

    ctx.fillStyle = '#6c6c78';
    ctx.fillRect(sx - 2, y + 2, 4, Math.max(1, h - 4));

    if (e.style === 'bedroom') {
      // Giant LEGO studs on the gate lips
      const studY = isTop ? y + h - 2 : y + 1;
      ctx.fillStyle = '#dcdce8';
      ctx.fillRect(sx - 4, studY, 3, 1);
      ctx.fillRect(sx + 1, studY, 3, 1);
    } else {
      // Diagonal hazard stripes & interlocking tooth edge
      const lipY = isTop ? y + h - 4 : y + 1;
      ctx.fillStyle = warn && strobe ? '#ffffff' : '#9c9ca8';
      for (let x = sx - halfW + 2; x < sx + halfW - 1; x += 4) {
        ctx.fillRect(x, lipY, 2, 3);
      }
    }

    // Strobe warning beacon near the jaw mouth
    const lampY = isTop ? Math.max(y + 1, y + h - 7) : Math.min(y + h - 3, y + 5);
    ctx.fillStyle = e.gateState === 'closing' ? (strobe ? '#ffffff' : '#4a4a54') : e.gateState === 'closed' ? '#ffffff' : '#787884';
    ctx.fillRect(sx - 1, lampY, 2, 2);
  };

  drawJaw(e.ceilY, topH, true);
  drawJaw(botJawTop, botH, false);
}

function _drawLaserBarrierHazard(ctx, e, sx, time) {
  const pulse = Math.floor(time * 24) % 2 === 0;
  const rapid = Math.floor(time * 16) % 2 === 0;

  // Draw top & bottom 3D emitter pods
  for (const [py, isTop] of [[e.yTop, true], [e.yBot - 6, false]]) {
    ctx.fillStyle = '#07070b';
    ctx.fillRect(sx - 5, py, 10, 6);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1;
    ctx.strokeRect(sx - 4.5, py + 0.5, 9, 5);
    // Emitter lens nozzle
    const tipY = isTop ? py + 5 : py - 1;
    ctx.fillStyle = e.laserState === 'off' ? '#6c6c78' : '#ffffff';
    ctx.fillRect(sx - 2, tipY, 4, 2);
  }

  const bTop = e.beamTop;
  const bBot = e.beamBot;
  if (bBot <= bTop) return;

  if (e.laserState === 'charging') {
    // Unmistakable flashing dashed sight-line telegraph!
    ctx.save();
    ctx.strokeStyle = rapid ? '#ffffff' : '#8a8a98';
    ctx.lineWidth = 1;
    ctx.setLineDash([3, 4]);
    ctx.beginPath();
    ctx.moveTo(sx + 0.5, bTop);
    ctx.lineTo(sx + 0.5, bBot);
    ctx.stroke();
    ctx.restore();

    // Sizzling flare dots at both nozzles
    if (rapid) {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(sx - 3, bTop, 6, 2);
      ctx.fillRect(sx - 3, bBot - 2, 6, 2);
    }
  } else if (e.laserState === 'active') {
    // Outer incandescent plasma aura
    ctx.fillStyle = 'rgba(255, 255, 255, 0.34)';
    ctx.fillRect(sx - 3, bTop, 6, bBot - bTop);
    // Blazing core beam
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(sx - (pulse ? 2 : 1), bTop, pulse ? 4 : 2, bBot - bTop);

    // Traveling energy pulses along vertical beam
    const offset = Math.floor(time * 95) % 10;
    ctx.fillStyle = '#dcdce8';
    for (let y = bTop + offset; y < bBot - 1; y += 10) {
      ctx.fillRect(sx - 3, y, 6, 2);
    }
  }
}

function _drawFallingBlockHazard(ctx, e, sx, sy, time, flash) {
  const jitterX = e.fallState === 'shaking' ? Math.round(Math.sin(time * 60) * 1.5) : 0;
  const rx = sx + jitterX;
  const halfW = Math.round(e.w * 0.5);
  const halfH = Math.round(e.h * 0.5);
  const top = sy - halfH;
  const blink = Math.floor(time * 14) % 2 === 0;

  // Vertical dotted drop-path warning line while shaking
  if (e.fallState === 'shaking') {
    ctx.save();
    ctx.strokeStyle = blink ? 'rgba(255,255,255,0.65)' : 'rgba(180,180,196,0.3)';
    ctx.lineWidth = 1;
    ctx.setLineDash([2, 4]);
    ctx.beginPath();
    ctx.moveTo(sx + 0.5, sy + halfH);
    ctx.lineTo(sx + 0.5, 192);
    ctx.stroke();
    ctx.restore();
  }

  if (e.variant === 'bedroom') {
    // Giant 3D-shaded LEGO Mega-Brick crusher weight
    ctx.fillStyle = flash ? '#ffffff' : '#0b0b10';
    ctx.fillRect(rx - halfW, top, e.w, e.h);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1;
    ctx.strokeRect(rx - halfW + 0.5, top + 0.5, e.w - 1, e.h - 1);
    // Top studs
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(rx - halfW + 2, top - 2, 4, 2);
    ctx.fillRect(rx + halfW - 6, top - 2, 4, 2);
    // Mid brick seam
    ctx.fillStyle = '#8e8e9c';
    ctx.fillRect(rx - halfW + 1, sy, e.w - 2, 1);
  } else if (e.variant === 'rock' || e.variant === 'flora') {
    // Craggy stalactite boulder pointing downward
    ctx.fillStyle = flash ? '#ffffff' : '#09090d';
    ctx.beginPath();
    ctx.moveTo(rx - halfW, top);
    ctx.lineTo(rx + halfW, top);
    ctx.lineTo(rx + halfW - 2, sy + 2);
    ctx.lineTo(rx + 2, sy + halfH + 2);
    ctx.lineTo(rx - 4, sy + halfH - 1);
    ctx.lineTo(rx - halfW + 1, sy + 1);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1;
    ctx.stroke();
    // Internal rock facet ridge
    ctx.beginPath();
    ctx.moveTo(rx - 2, top + 2);
    ctx.lineTo(rx + 1, sy + 3);
    ctx.lineTo(rx + 2, sy + halfH + 1);
    ctx.stroke();
  } else {
    // Heavy riveted steel station cargo crusher block
    ctx.fillStyle = flash ? '#ffffff' : '#08080c';
    ctx.fillRect(rx - halfW, top, e.w, e.h);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1;
    ctx.strokeRect(rx - halfW + 0.5, top + 0.5, e.w - 1, e.h - 1);
    // Diagonal X-truss
    ctx.strokeStyle = '#bcbcc8';
    ctx.beginPath();
    ctx.moveTo(rx - halfW + 1, top + 1);
    ctx.lineTo(rx + halfW - 1, top + e.h - 1);
    ctx.moveTo(rx + halfW - 1, top + 1);
    ctx.lineTo(rx - halfW + 1, top + e.h - 1);
    ctx.stroke();
    // Warning strobe dot on base
    if (e.fallState !== 'hanging' && blink) {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(rx - 1, top + e.h - 3, 2, 2);
    }
  }
}

export function drawBoss3D(ctx, boss, sx, sy, time) {
  const flash = boss.flash > 0;
  const pulse = Math.floor(time * 10) % 2 === 0;

  drawWireSolid3D(ctx, BOSS_HULL_PARTS, sx, sy, 0.16, Math.sin(time * 0.9) * 0.28, 0, {
    flash,
    lineWidth: 0.95,
    perspDist: 96,
  });

  // Glowing pulsing Reactor Eye inside the 3D citadel core
  ctx.fillStyle = '#050506';
  ctx.fillRect(sx - 5, sy - 7, 10, 14);
  ctx.fillStyle = pulse || flash ? '#ffffff' : '#b4b4be';
  ctx.fillRect(sx - 3, sy - 5, 6, 10);

  // Boss HP bar
  const barW = 28;
  const ratio = Math.max(0, boss.hp / boss.maxHp);
  ctx.fillStyle = '#050506';
  ctx.fillRect(sx - 14, sy - 28, barW, 3);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(sx - 14, sy - 28, Math.round(barW * ratio), 2);
}
