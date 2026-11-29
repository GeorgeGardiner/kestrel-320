// Static 12-Level World Engine for KESTREL // 320
// Supports 5 distinct biomes ('flora', 'cavern', 'debris', 'base', 'bedroom')
// with authored terrain keyframes, custom surface props, and deterministic spawns.

import { LEVELS, sampleLevelTerrain } from './levels.js';

export const WORLD_W = 320;
export const WORLD_H = 200;
export const HUD_H = 18;
export const COL_W = 4;

export const LEVEL_SPANS = (() => {
  const spans = [];
  let cursor = 0;
  for (const lvl of LEVELS) {
    spans.push({ level: lvl, startWx: cursor, endWx: cursor + lvl.length });
    cursor += lvl.length;
  }
  return spans;
})();

export const TOTAL_CAMPAIGN_LENGTH = LEVEL_SPANS[LEVEL_SPANS.length - 1].endWx;

const BAYER4 = [
  [0, 8, 2, 10],
  [12, 4, 14, 6],
  [3, 11, 1, 9],
  [15, 7, 13, 5],
];

const GROUND_KINDS = new Set(['fuel', 'bomb_crate', 'rocket', 'turret']);

function buildDebrisMesh(variant, w, h, seed) {
  if (variant === 'girder') {
    const hx = Math.max(4, w * 0.44);
    const hy = Math.max(7, h * 0.52);
    const hz = hx;
    const verts = [
      [-hx, -hy, -hz], [hx, -hy, -hz], [hx, hy, -hz], [-hx, hy, -hz],
      [-hx, -hy, hz], [hx, -hy, hz], [hx, hy, hz], [-hx, hy, hz],
    ];
    const faces = [
      [0, 1, 2, 3], [5, 4, 7, 6], [4, 0, 3, 7],
      [1, 5, 6, 2], [4, 5, 1, 0], [3, 2, 6, 7],
    ];
    // Outer frame + X-truss diagonal bracing on all 4 long sides
    const edges = [
      [0, 1], [1, 2], [2, 3], [3, 0],
      [4, 5], [5, 6], [6, 7], [7, 4],
      [0, 4], [1, 5], [2, 6], [3, 7],
      [0, 2], [1, 3], [4, 6], [5, 7],
      [0, 7], [3, 4], [1, 6], [2, 5],
    ];
    return { verts, faces, edges };
  }

  if (variant === 'plate') {
    const hx = w * 0.54;
    const hy = h * 0.48;
    const hz = 2.6;
    const verts = [
      [-hx, -hy, -hz], [hx, -hy, -hz], [hx, hy, -hz], [-hx, hy, -hz],
      [-hx, -hy, hz], [hx, -hy, hz], [hx, hy, hz], [-hx, hy, hz],
    ];
    const faces = [
      [0, 1, 2, 3], [5, 4, 7, 6], [4, 0, 3, 7],
      [1, 5, 6, 2], [4, 5, 1, 0], [3, 2, 6, 7],
    ];
    const edges = [
      [0, 1], [1, 2], [2, 3], [3, 0],
      [4, 5], [5, 6], [6, 7], [7, 4],
      [0, 4], [1, 5], [2, 6], [3, 7],
      [0, 2],
    ];
    return { verts, faces, edges };
  }

  // 'asteroid': Irregular perturbed icosahedron (12 vertices, 20 triangle faces)
  const phi = (1 + Math.sqrt(5)) / 2;
  const raw = [
    [-1, phi, 0], [1, phi, 0], [-1, -phi, 0], [1, -phi, 0],
    [0, -1, phi], [0, 1, phi], [0, -1, -phi], [0, 1, -phi],
    [phi, 0, -1], [phi, 0, 1], [-phi, 0, -1], [-phi, 0, 1],
  ];
  const rx = w * 0.34;
  const ry = h * 0.34;
  const rz = (w + h) * 0.16;
  const verts = raw.map(([vx, vy, vz], idx) => {
    const jitter = 0.78 + ((Math.abs(Math.sin((seed + idx) * 19.73)) * 437.5) % 0.42);
    return [vx * rx * jitter, vy * ry * jitter, vz * rz * jitter];
  });
  const faces = [
    [0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11],
    [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8],
    [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9],
    [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1],
  ];
  return { verts, faces, edges: null };
}

export class World {
  constructor() {
    this.reset(0);
  }

  reset(startLevelIndex = 0) {
    const safeIdx = Math.max(0, Math.min(LEVELS.length - 1, startLevelIndex));
    const span = LEVEL_SPANS[safeIdx];

    this.scrollDist = span.startWx;
    this.nextColIndex = Math.floor(span.startWx / COL_W);
    this.columns = [];
    this.enemies = [];
    this.enemyBullets = [];
    this.pixelParticles = [];
    this.popups = [];

    this.boss = null;
    this.bossDefeatedCount = 0;
    this.loopCount = 1;
    this.campaignCleared = false;

    this.pendingSpawns = [];
    for (let li = safeIdx; li < LEVEL_SPANS.length; li++) {
      const s = LEVEL_SPANS[li];
      for (let si = 0; si < s.level.spawns.length; si++) {
        const sp = s.level.spawns[si];
        this.pendingSpawns.push({
          ...sp,
          levelNum: s.level.num,
          wx: s.startWx + sp.x,
          id: `L${s.level.num}_${si}_${sp.kind}`,
        });
      }
    }
    this.pendingSpawns.sort((a, b) => a.wx - b.wx);
    this.nextSpawnIdx = 0;

    this.ensureColumns(this.scrollDist + WORLD_W + 64);
    this.triggerAuthoredSpawns();
  }

  getLevelInfoAt(wx = this.scrollDist) {
    for (let i = 0; i < LEVEL_SPANS.length; i++) {
      const s = LEVEL_SPANS[i];
      if (wx < s.endWx || i === LEVEL_SPANS.length - 1) {
        const localX = Math.max(0, Math.min(s.level.length, wx - s.startWx));
        return {
          index: i,
          level: s.level,
          startWx: s.startWx,
          endWx: s.endWx,
          progress: localX / s.level.length,
        };
      }
    }
    return { index: 0, level: LEVELS[0], startWx: 0, endWx: LEVELS[0].length, progress: 0 };
  }

  getCurrentSectorGlobal() {
    return this.getLevelInfoAt(this.scrollDist).level.musicSector;
  }

  ensureColumns(targetWorldX) {
    const neededCol = Math.ceil(targetWorldX / COL_W);
    while (this.nextColIndex <= neededCol) {
      this._generateColumn(this.nextColIndex);
      this.nextColIndex++;
    }
  }

  _generateColumn(colIdx) {
    const wx = colIdx * COL_W;
    const info = this.getLevelInfoAt(wx);
    const localX = wx - info.startWx;
    const sample = sampleLevelTerrain(info.level, localX);

    this.columns.push({
      colIdx,
      wx,
      floorY: sample.floorY,
      ceilY: sample.ceilY,
      style: info.level.style,
      feature: sample.feature,
    });
  }

  triggerAuthoredSpawns() {
    const triggerWx = this.scrollDist + WORLD_W + 22;
    while (
      this.nextSpawnIdx < this.pendingSpawns.length &&
      this.pendingSpawns[this.nextSpawnIdx].wx <= triggerWx
    ) {
      const sp = this.pendingSpawns[this.nextSpawnIdx];
      this.nextSpawnIdx++;
      this._instantiateSpawn(sp);
    }
  }

  _instantiateSpawn(sp) {
    const col = this.sampleTerrainAt(sp.wx);

    if (sp.kind === 'boss') {
      const maxHp = sp.hp ?? 20;
      this.boss = {
        wx: sp.wx,
        wy: sp.y ?? 104,
        baseY: sp.y ?? 104,
        w: 28,
        h: 44,
        hp: maxHp,
        maxHp,
        name: sp.name || 'CORE REACTOR',
        levelNum: sp.levelNum,
        fireTimer: 1.0,
        phase: 0,
        flash: 0,
        locked: false,
      };
      return;
    }

    if (GROUND_KINDS.has(sp.kind)) {
      const floorSafe = Math.min(WORLD_H - 6, col.floorY);
      if (sp.kind === 'fuel') {
        this.enemies.push({
          id: sp.id, kind: 'fuel', wx: sp.wx, wy: floorSafe - 7.5,
          vx: 0, vy: 0, w: 12, h: 17, hp: 1, score: 150, flash: 0, phase: 0,
        });
      } else if (sp.kind === 'bomb_crate') {
        this.enemies.push({
          id: sp.id, kind: 'bomb_crate', wx: sp.wx, wy: floorSafe - 5,
          vx: 0, vy: 0, w: 10, h: 10, hp: 1, score: 120, flash: 0, phase: 0,
        });
      } else if (sp.kind === 'rocket') {
        this.enemies.push({
          id: sp.id,
          kind: 'rocket',
          wx: sp.wx,
          wy: floorSafe - 6,
          vx: 0,
          vy: 0,
          w: 8,
          h: 11,
          hp: 1,
          score: 100,
          launched: false,
          igniting: false,
          willLaunch: sp.willLaunch ?? Math.random() >= 0.18,
          launchDist: sp.launchDist ?? (64 + Math.random() * 116),
          fuseDelay: sp.fuseDelay ?? (Math.random() * 0.34),
          vyScale: sp.vyScale ?? (0.86 + Math.random() * 0.34),
          flash: 0,
          phase: 0,
        });
      } else if (sp.kind === 'turret') {
        const isCeil = Boolean(sp.ceiling);
        this.enemies.push({
          id: sp.id,
          kind: 'turret',
          wx: sp.wx,
          wy: isCeil ? col.ceilY + 4.5 : floorSafe - 4.5,
          vx: 0,
          vy: 0,
          w: 12,
          h: 9,
          hp: 3,
          score: 220,
          cooldown: sp.cooldown ?? 1.4,
          baseCooldown: sp.cooldown ?? 1.4,
          burstPending: false,
          ceiling: isCeil,
          flash: 0,
          phase: 0,
        });
      }
      return;
    }

    // Air, Debris & Power-up entities
    const minY = col.ceilY + 12;
    const maxY = Math.min(WORLD_H - 14, col.floorY - 14);
    const y = Math.max(minY, Math.min(maxY, sp.y ?? 92));

    if (sp.kind === 'debris') {
      const variant = sp.variant || 'asteroid';
      const w = sp.w ?? 18;
      const h = sp.h ?? 18;
      const seed = sp.wx * 0.03;
      const dir = (Math.floor(sp.wx) % 2 === 0) ? 1 : -1;
      this.enemies.push({
        id: sp.id,
        kind: 'debris',
        variant,
        mesh: buildDebrisMesh(variant, w, h, seed),
        rx: seed,
        ry: seed * 1.7,
        rz: seed * 0.9,
        vrx: (0.85 + (seed % 0.6)) * dir,
        vry: (1.15 + ((seed * 1.3) % 0.7)) * -dir,
        vrz: (0.65 + ((seed * 0.7) % 0.5)) * dir,
        wx: sp.wx,
        wy: y,
        baseY: y,
        vx: sp.vx ?? -10,
        vy: 0,
        w,
        h,
        hp: sp.hp ?? 4,
        score: 180,
        flash: 0,
        phase: seed % (Math.PI * 2),
      });
    } else if (sp.kind === 'fuel_float') {
      this.enemies.push({
        id: sp.id,
        kind: 'fuel',
        wx: sp.wx,
        wy: y,
        vx: -6,
        vy: 0,
        w: 10,
        h: 12,
        hp: 1,
        score: 150,
        flash: 0,
        phase: 0,
      });
    } else if (sp.kind.startsWith('pwr_')) {
      this.enemies.push({
        id: sp.id,
        kind: sp.kind,
        wx: sp.wx,
        wy: y,
        baseY: y,
        vx: -8,
        vy: 0,
        w: 11,
        h: 11,
        hp: 999,
        isPowerup: true,
        score: 250,
        flash: 0,
        phase: 0,
      });
    } else if (sp.kind === 'pod') {
      this.enemies.push({
        id: sp.id,
        kind: 'pod',
        wx: sp.wx,
        wy: col.ceilY + 12,
        vx: -6,
        vy: 12,
        w: 10,
        h: 12,
        hp: 1,
        score: 150,
        payload: sp.payload || 'bomb',
        flash: 0,
        phase: 0,
      });
    } else if (sp.kind === 'mine') {
      this.enemies.push({
        id: sp.id,
        kind: 'mine',
        wx: sp.wx,
        wy: y,
        vx: sp.vx ?? -8,
        vy: 0,
        w: 9,
        h: 9,
        hp: 1,
        score: 90,
        flash: 0,
        phase: 0,
      });
    } else if (sp.kind === 'drone') {
      this.enemies.push({
        id: sp.id,
        kind: 'drone',
        wx: sp.wx,
        wy: y,
        baseY: y,
        amp: sp.amp ?? 14,
        vx: sp.vx ?? -18,
        vy: 0,
        w: 12,
        h: 7,
        hp: 1,
        score: 120,
        flash: 0,
        phase: 0,
      });
    } else if (sp.kind === 'interceptor') {
      this.enemies.push({
        id: sp.id,
        kind: 'interceptor',
        wx: sp.wx,
        wy: y,
        vx: sp.vx ?? -40,
        vy: sp.vy ?? 0,
        w: 13,
        h: 7,
        hp: 1,
        score: 160,
        flash: 0,
        phase: 0,
      });
    } else if (sp.kind === 'ufo') {
      this.enemies.push({
        id: sp.id,
        kind: 'ufo',
        wx: sp.wx,
        wy: y,
        baseY: y,
        amp: sp.amp ?? 16,
        vx: sp.vx ?? -18,
        vy: 0,
        w: 14,
        h: 7,
        hp: 2,
        score: 260,
        cooldown: sp.cooldown ?? 1.6,
        baseCooldown: sp.cooldown ?? 1.6,
        flash: 0,
        phase: 0,
      });
    } else if (sp.kind === 'gate') {
      const ceilY = Math.max(HUD_H, col.ceilY);
      const floorY = col.floorY >= WORLD_H ? WORLD_H - 4 : Math.min(WORLD_H - 2, col.floorY);
      const span = Math.max(40, floorY - ceilY);
      const openGap = Math.min(sp.gap ?? 48, Math.max(36, span - 14));
      const midY = Math.round((ceilY + floorY) * 0.5);
      this.enemies.push({
        id: sp.id,
        kind: 'gate',
        isHazard: true,
        indestructible: true,
        style: sp.style || col.style,
        wx: sp.wx,
        wy: midY,
        ceilY,
        floorY,
        midY,
        openGap,
        period: sp.period ?? 2.8,
        phaseOffset: sp.phase ?? 0,
        closeFactor: 0,
        gateState: 'open',
        wasClosed: false,
        w: 14,
        h: span,
        hp: 9999,
        score: 0,
        flash: 0,
      });
    } else if (sp.kind === 'laser_barrier') {
      const yTop = Math.max(HUD_H, col.ceilY);
      const yBot = col.floorY >= WORLD_H ? WORLD_H - 4 : Math.min(WORLD_H - 2, col.floorY);
      this.enemies.push({
        id: sp.id,
        kind: 'laser_barrier',
        isHazard: true,
        indestructible: true,
        style: sp.style || col.style,
        wx: sp.wx,
        wy: Math.round((yTop + yBot) * 0.5),
        yTop,
        yBot,
        beamTop: yTop + 5,
        beamBot: yBot - 5,
        period: sp.period ?? 2.6,
        phaseOffset: sp.phase ?? 0,
        laserState: 'off',
        wasActive: false,
        w: 10,
        h: Math.max(24, yBot - yTop),
        hp: 9999,
        score: 0,
        flash: 0,
      });
    } else if (sp.kind === 'falling_block') {
      const variant = sp.variant && sp.variant !== 'auto' ? sp.variant : col.style;
      const w = sp.w ?? 16;
      const h = sp.h ?? 14;
      const ceilTop = col.ceilY > HUD_H + 1 ? col.ceilY : HUD_H + 2;
      const startY = ceilTop + h * 0.5;
      this.enemies.push({
        id: sp.id,
        kind: 'falling_block',
        isHazard: true,
        armored: true,
        variant,
        wx: sp.wx,
        wy: startY,
        startY,
        vx: 0,
        vy: 0,
        w,
        h,
        hp: 14,
        score: 200,
        triggerDist: sp.triggerDist ?? 104,
        shakeDur: sp.shakeDur ?? 0.55,
        fallState: 'hanging',
        shakeTimer: sp.shakeDur ?? 0.55,
        flash: 0,
        phase: 0,
      });
    }
  }

  sampleTerrainAt(wx) {
    const idx = Math.floor(wx / COL_W) - (this.columns[0]?.colIdx ?? 0);
    if (idx < 0 || idx >= this.columns.length) {
      return { floorY: 176, ceilY: HUD_H, style: 'steel', feature: 'plate' };
    }
    return this.columns[idx];
  }

  pruneBehind() {
    const cutoff = this.scrollDist - 60;
    while (this.columns.length > 0 && this.columns[0].wx < cutoff) {
      this.columns.shift();
    }
    this.enemies = this.enemies.filter((e) => e.wx > cutoff && e.wy > -30 && e.wy < WORLD_H + 30);
    this.enemyBullets = this.enemyBullets.filter(
      (b) => b.wx > cutoff && b.wx < this.scrollDist + WORLD_W + 40 && b.wy > HUD_H && b.wy < WORLD_H
    );
  }

  addPixelBurst(wx, wy, count = 10, speed = 45) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const s = (0.3 + Math.random() * 0.9) * speed;
      this.pixelParticles.push({
        wx,
        wy,
        vx: Math.cos(a) * s,
        vy: Math.sin(a) * s,
        life: 0,
        maxLife: 0.22 + Math.random() * 0.25,
        size: Math.random() < 0.35 ? 2 : 1,
        shade: Math.random() < 0.55 ? '#ffffff' : '#a8a8b2',
      });
    }
  }

  addPopup(wx, wy, text) {
    this.popups.push({ wx, wy, text, life: 0, maxLife: 0.9 });
  }

  drawTerrain(ctx, time = 0) {
    const startWx = this.scrollDist;
    const endWx = startWx + WORLD_W + COL_W;

    for (let i = 0; i < this.columns.length; i++) {
      const col = this.columns[i];
      if (col.wx + COL_W < startWx || col.wx > endWx) continue;

      const sx = Math.round(col.wx - startWx);
      const colPhase = Math.abs(col.colIdx) & 3;

      if (col.floorY < WORLD_H) {
        this._drawTerrainColumn(ctx, sx, col.floorY, WORLD_H, col, colPhase, false, time);
      }
      if (col.ceilY > HUD_H + 1) {
        this._drawTerrainColumn(ctx, sx, HUD_H, col.ceilY, col, colPhase, true, time);
      }
    }
  }

  _drawTerrainColumn(ctx, sx, yTop, yBottom, col, colPhase, isCeiling, time) {
    const h = yBottom - yTop;
    if (h <= 0) return;

    const { style, feature, colIdx } = col;

    // -----------------------------------------------------------------------
    // BIOME: ALIEN FLORA & FAUNA ('flora')
    // -----------------------------------------------------------------------
    if (style === 'flora') {
      ctx.fillStyle = '#0c0c0f';
      ctx.fillRect(sx, yTop, COL_W, h);

      const depthMax = Math.min(h, 28);
      for (let dy = 0; dy < depthMax; dy++) {
        const y = isCeiling ? yBottom - 1 - dy : yTop + dy;
        if (dy === 0) {
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(sx, y, COL_W, 1);
        } else if (dy === 1) {
          ctx.fillStyle = '#bcbcc6';
          ctx.fillRect(sx, y, COL_W, 1);
        } else {
          const density = 1 - dy / depthMax;
          const row = BAYER4[y & 3];
          for (let px = 0; px < COL_W; px++) {
            if (row[(sx + px) & 3] < density * 11) {
              ctx.fillStyle = dy < 8 ? '#6d6d76' : '#323239';
              ctx.fillRect(sx + px, y, 1, 1);
            }
          }
        }
      }

      // Decorative alien plants & critters along surface
      const edgeY = isCeiling ? yBottom : yTop;
      const dir = isCeiling ? 1 : -1;
      if (colPhase === 1) {
        if (feature === 'flora_moss') {
          // Alien glow-cap mushroom cluster
          ctx.fillStyle = '#9e9ea8';
          ctx.fillRect(sx + 1, edgeY + dir * 3, 1, 3);
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(sx, edgeY + dir * 5, 4, 2);
          ctx.fillRect(sx + 1, edgeY + dir * 6, 2, 1);
          // Tiny hopping/hovering bioluminescent sky-fauna critter
          if ((colIdx % 12) === 1 && !isCeiling) {
            const hop = Math.round(Math.abs(Math.sin(time * 4 + colIdx)) * 5);
            const cy = edgeY - 5 - hop;
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(sx + 1, cy, 2, 2);
            ctx.fillStyle = '#a4a4ae';
            ctx.fillRect(sx, cy - 1, 1, 1);
            ctx.fillRect(sx + 3, cy - 1, 1, 1);
          }
        } else if (feature === 'flora_fern') {
          // Curling alien tendril swaying gently
          const sway = Math.round(Math.sin(time * 2.5 + colIdx) * 1.5);
          ctx.fillStyle = '#c8c8d2';
          for (let s = 1; s <= 7; s++) {
            ctx.fillRect(sx + 1 + Math.round((s / 7) * sway), edgeY + dir * s, 1, 1);
          }
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(sx + 2 + sway, edgeY + dir * 8, 2, 2);
        } else if (feature === 'flora_pods') {
          // Pulsing bulbous alien spore pod
          const pulse = Math.floor(time * 5 + colIdx) % 2 === 0;
          ctx.fillStyle = '#7e7e88';
          ctx.fillRect(sx + 1, edgeY + dir * 3, 2, 3);
          ctx.fillStyle = pulse ? '#ffffff' : '#b8b8c2';
          ctx.fillRect(sx, edgeY + dir * 6, 4, 3);
          if (pulse && Math.random() < 0.06) {
            this.pixelParticles.push({
              wx: col.wx + 2,
              wy: edgeY + dir * 8,
              vx: (Math.random() - 0.5) * 8,
              vy: dir * (10 + Math.random() * 10),
              life: 0,
              maxLife: 0.5,
              size: 1,
              shade: '#ffffff',
            });
          }
        }
      }
      return;
    }

    // -----------------------------------------------------------------------
    // BIOME: ROCKY PLANET & CAVERNS ('rock')
    // -----------------------------------------------------------------------
    if (style === 'rock') {
      ctx.fillStyle = '#0b0b0d';
      ctx.fillRect(sx, yTop, COL_W, h);

      const depthMax = Math.min(h, 30);
      for (let dy = 0; dy < depthMax; dy++) {
        const y = isCeiling ? yBottom - 1 - dy : yTop + dy;
        if (dy === 0) {
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(sx, y, COL_W, 1);
        } else if (dy === 1) {
          ctx.fillStyle = '#a8a8b2';
          ctx.fillRect(sx, y, COL_W, 1);
        } else if (((dy + colIdx * 2) % 9) === 0) {
          // Diagonal geological rock strata line
          ctx.fillStyle = '#4e4e56';
          ctx.fillRect(sx, y, COL_W, 1);
        } else {
          const density = 1 - dy / depthMax;
          const row = BAYER4[y & 3];
          for (let px = 0; px < COL_W; px++) {
            if (row[(sx + px) & 3] < density * 12) {
              ctx.fillStyle = dy < 8 ? '#72727a' : '#35353c';
              ctx.fillRect(sx + px, y, 1, 1);
            }
          }
        }
      }

      // Stalactite/stalagmite teeth or crystal spires
      const edgeY = isCeiling ? yBottom : yTop;
      const dir = isCeiling ? 1 : -1;
      if (feature === 'rock_crystal' && colPhase === 2) {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(sx + 1, edgeY + dir * 3, 2, 3);
        ctx.fillRect(sx + 1, edgeY + dir * 5, 1, 2);
      } else if (feature === 'rock_crag' && (colPhase === 0 || colPhase === 2)) {
        ctx.fillStyle = '#b4b4be';
        ctx.fillRect(sx + 1, edgeY + dir * 2, 2, 2);
      }
      return;
    }

    // -----------------------------------------------------------------------
    // BIOME: SURREAL LITTLE BOY'S BEDROOM ('bedroom') — LEGO BRICK BUILDS!
    // -----------------------------------------------------------------------
    if (style === 'bedroom') {
      ctx.fillStyle = '#09090c';
      ctx.fillRect(sx, yTop, COL_W, h);

      if (feature === 'bed_carpet') {
        // Tufted bedroom carpet + baseboard + scattered LEGO bricks sitting on top!
        const depthMax = Math.min(h, 24);
        for (let dy = 0; dy < depthMax; dy++) {
          const y = isCeiling ? yBottom - 1 - dy : yTop + dy;
          if (dy === 0) {
            ctx.fillStyle = colPhase % 2 === 0 ? '#ffffff' : '#c0c0ca';
            ctx.fillRect(sx, y, COL_W, 1);
          } else if (dy === 1 || dy === 2) {
            ctx.fillStyle = ((colIdx + dy) & 1) === 0 ? '#84848e' : '#4a4a52';
            ctx.fillRect(sx, y, COL_W, 1);
          } else if (dy === 4 || dy === 7) {
            ctx.fillStyle = '#323239';
            ctx.fillRect(sx, y, COL_W, 1);
          }
        }
        // Loose 4-stud LEGO brick or tiny LEGO rocket resting on the bedroom carpet!
        if (!isCeiling && (colIdx % 16) >= 3 && (colIdx % 16) <= 6) {
          const isStart = (colIdx % 16) === 3;
          const isEnd = (colIdx % 16) === 6;
          // Stud sticking up
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(sx + 1, yTop - 6, 2, 1);
          // Brick body
          ctx.fillStyle = '#c8c8d4';
          ctx.fillRect(sx, yTop - 5, COL_W, 5);
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(sx, yTop - 5, COL_W, 1);
          ctx.fillStyle = '#050506';
          if (isStart) ctx.fillRect(sx, yTop - 5, 1, 5);
          if (isEnd) ctx.fillRect(sx + 3, yTop - 5, 1, 5);
        }
        return;
      }

      // LEGO Brick / Plate Structures ('bed_blocks' = 8px bricks, 'bed_books' = 4px stacked LEGO plates)
      const isPlates = feature === 'bed_books';
      const brickH = isPlates ? 4 : 8;
      const depthMax = Math.min(h, 36);

      const LEGO_SHADES = [
        { top: '#ffffff', body: '#d6d6e0', bot: '#7a7a86' }, // White brick
        { top: '#e4e4ee', body: '#7c7c88', bot: '#3e3e46' }, // Silver brick
        { top: '#b0b0bc', body: '#34343c', bot: '#18181d' }, // Dark charcoal brick
      ];

      for (let dy = 0; dy < depthMax; dy++) {
        const y = isCeiling ? yBottom - 1 - dy : yTop + dy;

        // Top (or underside) stud row at dy = 0..1
        if (dy === 0) {
          if (!isCeiling) {
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(sx + 1, y, 2, 1);
          } else {
            // Ceiling LEGO flat underside with dark anti-stud rim
            ctx.fillStyle = '#c8c8d2';
            ctx.fillRect(sx, y, COL_W, 1);
          }
          continue;
        }
        if (dy === 1) {
          if (!isCeiling) {
            ctx.fillStyle = '#b4b4c0';
            ctx.fillRect(sx + 1, y, 2, 1);
          } else {
            ctx.fillStyle = '#5a5a64';
            ctx.fillRect(sx, y, COL_W, 1);
            ctx.fillStyle = '#050506';
            ctx.fillRect(sx + 1, y, 2, 1);
          }
          continue;
        }

        const localDy = dy - 2;
        const course = Math.floor(localDy / brickH);
        const rowInBrick = localDy % brickH;
        const stagger = (course & 1) * 2;
        const brickSlot = colIdx + stagger;
        const seamLeft = (brickSlot & 3) === 0;
        const brickId = Math.abs(Math.floor(brickSlot / 4) * 13 + course * 7);
        const shade = LEGO_SHADES[brickId % LEGO_SHADES.length];

        if (rowInBrick === 0) {
          ctx.fillStyle = shade.top;
          ctx.fillRect(sx, y, COL_W, 1);
        } else if (rowInBrick === brickH - 1) {
          ctx.fillStyle = '#060608';
          ctx.fillRect(sx, y, COL_W, 1);
        } else if (rowInBrick === brickH - 2 && !isPlates) {
          ctx.fillStyle = shade.bot;
          ctx.fillRect(sx, y, COL_W, 1);
        } else {
          ctx.fillStyle = shade.body;
          ctx.fillRect(sx, y, COL_W, 1);
        }

        // Crisp 1px vertical LEGO brick seam
        if (seamLeft) {
          ctx.fillStyle = '#060608';
          ctx.fillRect(sx, y, 1, 1);
        }
      }

      // If ceiling LEGO assembly, hang a tiny LEGO micro-plane silhouette
      if (isCeiling && feature === 'bed_blocks' && colPhase === 2) {
        ctx.fillStyle = '#888894';
        ctx.fillRect(sx + 1, yBottom, 1, 5);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(sx - 2, yBottom + 5, 7, 2);
        ctx.fillRect(sx, yBottom + 4, 3, 1);
      }
      return;
    }

    // -----------------------------------------------------------------------
    // BIOME: INDUSTRIAL SPACE BASE ('steel')
    // -----------------------------------------------------------------------
    ctx.fillStyle = '#131317';
    ctx.fillRect(sx, yTop, COL_W, h);

    const depthMax = Math.min(h, 34);
    const fanFrame = Math.floor(time * 12) & 3;

    for (let dy = 0; dy < depthMax; dy++) {
      const y = isCeiling ? yBottom - 1 - dy : yTop + dy;

      if (dy === 0) {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(sx, y, COL_W, 1);
        continue;
      }
      if (dy === 1) {
        ctx.fillStyle = (colIdx & 1) === 0 ? '#74747e' : '#c0c0c8';
        ctx.fillRect(sx, y, COL_W, 1);
        continue;
      }
      if (dy === 2) {
        ctx.fillStyle = '#202026';
        ctx.fillRect(sx, y, COL_W, 1);
        continue;
      }

      if (dy >= 3 && dy <= 15) {
        if (feature === 'pipe') {
          const pipeRow = (dy - 4) % 6;
          if (dy >= 4 && dy <= 14) {
            if (colPhase === 0) {
              ctx.fillStyle = pipeRow === 0 ? '#ffffff' : '#90909a';
              ctx.fillRect(sx + 1, y, 2, 1);
            } else if (pipeRow === 0) {
              ctx.fillStyle = '#e8e8f0';
              ctx.fillRect(sx, y, COL_W, 1);
            } else if (pipeRow === 1 || pipeRow === 2) {
              ctx.fillStyle = '#7e7e88';
              ctx.fillRect(sx, y, COL_W, 1);
            } else if (pipeRow === 3) {
              ctx.fillStyle = '#383840';
              ctx.fillRect(sx, y, COL_W, 1);
            } else {
              ctx.fillStyle = '#060608';
              ctx.fillRect(sx, y, COL_W, 1);
            }
          }
          continue;
        }

        if (feature === 'girder') {
          ctx.fillStyle = '#060608';
          ctx.fillRect(sx, y, COL_W, 1);
          if (dy === 3 || dy === 15) {
            ctx.fillStyle = '#8e8e98';
            ctx.fillRect(sx, y, COL_W, 1);
          } else if (colPhase === 0) {
            ctx.fillStyle = '#9c9ca6';
            ctx.fillRect(sx, y, 1, 1);
            ctx.fillStyle = '#4e4e56';
            ctx.fillRect(sx + 1, y, 1, 1);
          } else {
            const localY = (dy - 4) % 8;
            const xA = Math.floor(localY / 2);
            const xB = 3 - xA;
            ctx.fillStyle = '#787882';
            ctx.fillRect(sx + xA, y, 1, 1);
            ctx.fillRect(sx + xB, y, 1, 1);
          }
          continue;
        }

        if (feature === 'filter') {
          if (dy === 3 || dy === 15) {
            ctx.fillStyle = '#a4a4ae';
            ctx.fillRect(sx, y, COL_W, 1);
          } else if (colPhase === 0 || colPhase === 3) {
            ctx.fillStyle = '#3e3e46';
            ctx.fillRect(sx + (colPhase === 0 ? 0 : 3), y, 1, 1);
            ctx.fillStyle = '#08080a';
            ctx.fillRect(sx + (colPhase === 0 ? 1 : 0), y, 3, 1);
          } else {
            ctx.fillStyle = '#060608';
            ctx.fillRect(sx, y, COL_W, 1);
            if (((dy + fanFrame) & 3) === 0) {
              ctx.fillStyle = '#dcdce6';
              ctx.fillRect(sx, y, COL_W, 1);
            } else if (((dy + fanFrame) & 3) === 1) {
              ctx.fillStyle = '#686872';
              ctx.fillRect(sx, y, COL_W, 1);
            }
          }
          continue;
        }

        if (dy === 8 || dy === 15) {
          ctx.fillStyle = '#4c4c54';
          ctx.fillRect(sx, y, COL_W, 1);
        } else if (colPhase === 0) {
          ctx.fillStyle = '#34343c';
          ctx.fillRect(sx, y, 1, 1);
          if (dy === 5 || dy === 11) {
            ctx.fillStyle = '#9a9aa4';
            ctx.fillRect(sx + 1, y, 1, 1);
          }
        }
        continue;
      }

      if (dy === 19 || dy === 20) {
        ctx.fillStyle = dy === 19 ? '#64646e' : '#2a2a30';
        ctx.fillRect(sx, y, COL_W, 1);
      } else {
        const density = 1 - (dy - 14) / Math.max(10, depthMax - 14);
        const threshold = density * 8;
        const row = BAYER4[y & 3];
        for (let px = 0; px < COL_W; px++) {
          if (row[(sx + px) & 3] < threshold) {
            ctx.fillStyle = '#2d2d34';
            ctx.fillRect(sx + px, y, 1, 1);
          }
        }
      }
    }

    if (feature === 'filter' && colPhase === 1 && Math.random() < 0.045) {
      const ventY = isCeiling ? yBottom + 2 : yTop - 2;
      this.pixelParticles.push({
        wx: col.wx + 2,
        wy: ventY,
        vx: -8 + (Math.random() - 0.5) * 8,
        vy: isCeiling ? 14 + Math.random() * 10 : -(14 + Math.random() * 12),
        life: 0,
        maxLife: 0.45 + Math.random() * 0.35,
        size: 1,
        shade: '#8e8e98',
      });
    }
  }
}
