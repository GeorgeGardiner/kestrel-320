// Solid Opaque Retro Near-Field Foreground Parallax for KESTREL // 320
// Zero alpha blending: authentic chunky monochrome shades whipping past at 2.15x-2.70x camera speed.

const PROP_KINDS_BY_BIOME = {
  flora: ['alien_tree', 'orchid', 'hanging_orchid', 'alien_tree', 'orchid'],
  cavern: ['crystal_tree', 'crystal_spire', 'cavern_orchid', 'crystal_tree', 'crystal_spire'],
  debris: ['rigging', 'chain', 'cable_rig', 'chain'],
  base: ['rigging', 'chain', 'rigging', 'cable_rig', 'chain'],
  bedroom: ['bunting', 'toy_cord', 'bunting'],
};

const SPRITE_FILES = {
  flora_tree: 'assets/sprites/flora_tree.png',
  flora_orchid: 'assets/sprites/flora_orchid.png',
  flora_hanging: 'assets/sprites/flora_hanging.png',
  cavern_crystal: 'assets/sprites/cavern_crystal.png',
  cavern_spire: 'assets/sprites/cavern_spire.png',
  space_rigging: 'assets/sprites/space_rigging.png',
  space_chain: 'assets/sprites/space_chain.png',
  space_cable: 'assets/sprites/space_cable.png',
  bedroom_bunting: 'assets/sprites/bedroom_bunting.png',
  bedroom_mobile: 'assets/sprites/bedroom_mobile.png',
};

export class ForegroundParallax {
  constructor() {
    this.items = [];
    this.nextSeed = 0;
    this.sprites = {};
    for (const [key, src] of Object.entries(SPRITE_FILES)) {
      const img = new Image();
      img.src = src;
      this.sprites[key] = img;
    }
    this.reset('flora');
  }

  _drawSpriteProp(ctx, spriteKey, x, y, options = {}) {
    const img = this.sprites[spriteKey];
    if (!img || !img.complete || img.naturalWidth === 0) return false;
    const {
      flip = false,
      anchorTop = false,
      time = 0,
      seed = 0,
      amp = 1.8,
      speed = 2.0,
      freq = 0.08,
    } = options;
    const w = img.width;
    const h = img.height;
    const denom = Math.max(1, h - 1);

    ctx.save();
    ctx.imageSmoothingEnabled = false;
    if (flip) {
      ctx.translate(x + w, y);
      ctx.scale(-1, 1);
    }

    for (let row = 0; row < h; row++) {
      const t = anchorTop ? row / denom : 1 - row / denom;
      const ease = Math.pow(t, 1.35);
      const wave = Math.sin(time * speed + seed + (anchorTop ? -row : row) * freq);
      const dx = Math.round(wave * amp * ease);
      if (flip) {
        ctx.drawImage(img, 0, row, w, 1, dx, row, w, 1);
      } else {
        ctx.drawImage(img, 0, row, w, 1, x + dx, y + row, w, 1);
      }
    }
    ctx.restore();
    return true;
  }

  reset(biome = 'flora') {
    this.items = [];
    this.nextSeed = 0;
    let cursor = 135;
    for (let i = 0; i < 3; i++) {
      this.items.push(this._makeItem(cursor, this.nextSeed++, biome));
      cursor += 210 + (i % 2) * 75;
    }
  }

  _makeItem(x, seedIdx, biome) {
    const pool = PROP_KINDS_BY_BIOME[biome] || PROP_KINDS_BY_BIOME.base;
    const kind = pool[Math.abs(seedIdx) % pool.length];
    const r1 = Math.abs(Math.sin(seedIdx * 17.31 + 3.7) * 43758.54) % 1;
    const r2 = Math.abs(Math.sin(seedIdx * 43.19 + 9.1) * 19283.17) % 1;
    const speed = 2.15 + r1 * 0.55; // 2.15x to 2.70x near-camera foreground speed
    return {
      x,
      seed: seedIdx + r1 * 10,
      r1,
      r2,
      kind,
      speed,
    };
  }

  update(dt, scrollSpeed, worldW, biome) {
    let maxRight = worldW + 90;
    for (let i = 0; i < this.items.length; i++) {
      if (this.items[i].x > maxRight) maxRight = this.items[i].x;
    }

    for (let i = 0; i < this.items.length; i++) {
      const it = this.items[i];
      it.x -= scrollSpeed * it.speed * dt;
      if (it.x < -115) {
        const nextX = Math.max(worldW + 90, maxRight + 190 + Math.random() * 140);
        maxRight = nextX;
        this.items[i] = this._makeItem(nextX, this.nextSeed++, biome);
      }
    }
  }

  render(ctx, time, hudH, worldH, biome) {
    ctx.save();
    for (let i = 0; i < this.items.length; i++) {
      const it = this.items[i];
      const pool = PROP_KINDS_BY_BIOME[biome] || PROP_KINDS_BY_BIOME.base;
      const kind = pool.includes(it.kind) ? it.kind : pool[Math.floor(it.seed) % pool.length];

      switch (kind) {
        case 'alien_tree':
          this._drawAlienTree(ctx, it, time, hudH, worldH);
          break;
        case 'orchid':
          this._drawOrchid(ctx, it, time, hudH, worldH, false);
          break;
        case 'hanging_orchid':
          this._drawOrchid(ctx, it, time, hudH, worldH, true);
          break;
        case 'crystal_tree':
          this._drawCrystalTree(ctx, it, time, hudH, worldH);
          break;
        case 'cavern_orchid':
          this._drawOrchid(ctx, it, time, hudH, worldH, it.r2 > 0.55);
          break;
        case 'crystal_spire':
          this._drawCrystalSpire(ctx, it, hudH, worldH);
          break;
        case 'rigging':
          this._drawMetalRigging(ctx, it, hudH, worldH, biome === 'debris');
          break;
        case 'chain':
          this._drawChain(ctx, it, time, hudH, worldH, biome === 'debris');
          break;
        case 'cable_rig':
          this._drawCableRig(ctx, it, time, hudH);
          break;
        case 'bunting':
          this._drawBunting(ctx, it, time, hudH);
          break;
        case 'toy_cord':
          this._drawToyCord(ctx, it, time, hudH);
          break;
        default:
          break;
      }
    }
    ctx.restore();
  }

  // Solid retro foreground alien tree: generated & Bayer-dithered raster sprite (with fallback)
  _drawAlienTree(ctx, it, time, hudH, worldH) {
    const img = this.sprites.flora_tree;
    if (img && img.complete && img.naturalWidth > 0) {
      const x = Math.round(it.x - img.width * 0.5);
      const y = worldH - img.height + 2;
      this._drawSpriteProp(ctx, 'flora_tree', x, y, {
        flip: it.r2 > 0.5,
        anchorTop: false,
        time,
        seed: it.seed,
        amp: 1.6,
        speed: 1.8,
        freq: 0.065,
      });
      return;
    }
    const x = Math.round(it.x);
    const sway = Math.round(Math.sin(time * 1.1 + it.seed) * 2);
    const trunkW = 6 + Math.round(it.r1 * 2);
    const splitY = Math.round(worldH * 0.34 + it.r2 * 18);

    // Solid mid-light gray trunk with dark bark core & crisp white rim highlights
    ctx.fillStyle = '#5a5a68';
    ctx.beginPath();
    ctx.moveTo(x - trunkW * 0.65, worldH);
    ctx.quadraticCurveTo(x - trunkW * 0.3, splitY + 35, x - trunkW * 0.25 + sway * 0.4, splitY);
    ctx.lineTo(x + trunkW * 0.35 + sway * 0.4, splitY);
    ctx.quadraticCurveTo(x + trunkW * 0.4, splitY + 35, x + trunkW * 0.75, worldH);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = '#ececf6';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x - trunkW * 0.65, worldH);
    ctx.quadraticCurveTo(x - trunkW * 0.3, splitY + 35, x - trunkW * 0.25 + sway * 0.4, splitY);
    ctx.stroke();

    ctx.strokeStyle = '#9c9cae';
    ctx.beginPath();
    ctx.moveTo(x + trunkW * 0.75, worldH);
    ctx.quadraticCurveTo(x + trunkW * 0.4, splitY + 35, x + trunkW * 0.35 + sway * 0.4, splitY);
    ctx.stroke();

    // Crown limbs arching toward top margin
    const limbSpan = 30 + Math.round(it.r2 * 14);
    ctx.strokeStyle = '#c8c8d8';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x + sway * 0.4, splitY);
    ctx.quadraticCurveTo(x - limbSpan * 0.45, splitY - 20, x - limbSpan + sway, hudH + 2);
    ctx.moveTo(x + sway * 0.4, splitY);
    ctx.quadraticCurveTo(x + limbSpan * 0.45, splitY - 22, x + limbSpan + sway, hudH + 4);
    ctx.stroke();

    // Solid canopy frond caps tucked high near ceiling
    ctx.fillStyle = '#6c6c7c';
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1;
    for (const [cx, cy, rx] of [
      [x - limbSpan * 0.65 + sway * 0.8, Math.max(hudH + 14, splitY - 28), 15],
      [x + limbSpan * 0.55 + sway * 0.8, Math.max(hudH + 12, splitY - 32), 14],
      [x + sway * 0.6, Math.max(hudH + 10, splitY - 40), 18],
    ]) {
      ctx.beginPath();
      ctx.ellipse(cx, cy, rx, 5.5, 0, Math.PI, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    // Hanging spore droplets
    const bright = Math.floor(time * 6 + it.seed) % 2 === 0;
    ctx.strokeStyle = '#a4a4b4';
    ctx.lineWidth = 1;
    for (let v = -1; v <= 1; v++) {
      const vx = Math.round(x + v * 14 + sway * 0.7);
      const vy0 = Math.max(hudH + 14, splitY - 26);
      const len = 12 + Math.abs(v) * 5;
      ctx.beginPath();
      ctx.moveTo(vx, vy0);
      ctx.lineTo(vx + Math.round(sway * 0.5), vy0 + len);
      ctx.stroke();
      ctx.fillStyle = bright ? '#ffffff' : '#bcbccc';
      ctx.fillRect(vx + Math.round(sway * 0.5) - 1, vy0 + len, 2, 2);
    }
  }

  // Solid Retro Orchid-Looking Alien Flower (generated & Bayer-dithered sprite, bottom or hanging)
  _drawOrchid(ctx, it, time, hudH, worldH, hanging) {
    if (hanging && this.sprites.flora_hanging?.complete && this.sprites.flora_hanging.naturalWidth > 0) {
      const img = this.sprites.flora_hanging;
      const x = Math.round(it.x - img.width * 0.5);
      this._drawSpriteProp(ctx, 'flora_hanging', x, hudH, {
        flip: it.r2 > 0.5,
        anchorTop: true,
        time,
        seed: it.seed,
        amp: 2.2,
        speed: 2.0,
        freq: 0.085,
      });
      return;
    }
    if (!hanging && this.sprites.flora_orchid?.complete && this.sprites.flora_orchid.naturalWidth > 0) {
      const img = this.sprites.flora_orchid;
      const x = Math.round(it.x - img.width * 0.5);
      const y = worldH - img.height + 1;
      this._drawSpriteProp(ctx, 'flora_orchid', x, y, {
        flip: it.r2 > 0.5,
        anchorTop: false,
        time,
        seed: it.seed,
        amp: 2.0,
        speed: 2.1,
        freq: 0.095,
      });
      return;
    }
    const x = Math.round(it.x);
    const sway = Math.round(Math.sin(time * 2.0 + it.seed) * 3);
    const stemLen = 40 + Math.round(it.r1 * 22);
    const baseY = hanging ? hudH : worldH;
    const dir = hanging ? 1 : -1;
    const headX = Math.round(x + sway);
    const headY = baseY + dir * stemLen;

    // Crisp opaque curved stalk
    ctx.strokeStyle = '#bcbccc';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x, baseY);
    ctx.quadraticCurveTo(x + Math.round(sway * 0.3) + 4, baseY + dir * (stemLen * 0.5), headX, headY);
    ctx.stroke();

    // Solid shaded basal leaves
    ctx.fillStyle = '#5c5c6a';
    ctx.strokeStyle = '#e4e4f2';
    ctx.lineWidth = 1;
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(x, baseY);
      ctx.quadraticCurveTo(x + s * 9, baseY + dir * 15, x + s * 15, baseY + dir * 8);
      ctx.quadraticCurveTo(x + s * 5, baseY + dir * 4, x, baseY);
      ctx.fill();
      ctx.stroke();
    }

    // Orchid Blossom: crisp solid bright petals + dark inner throat + bright core
    ctx.save();
    ctx.translate(headX, headY);
    if (hanging) ctx.scale(1, -1);

    ctx.fillStyle = '#848494';
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(-5, -10, 0, -16);
    ctx.quadraticCurveTo(5, -10, 0, 0);
    ctx.fill();
    ctx.stroke();

    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(s * 9, -8, s * 14, -2);
      ctx.quadraticCurveTo(s * 9, 4, 0, 2);
      ctx.fill();
      ctx.stroke();
    }

    ctx.fillStyle = '#bcbccc';
    ctx.beginPath();
    ctx.moveTo(-4, 1);
    ctx.quadraticCurveTo(-7, 8, -3, 11);
    ctx.lineTo(0, 9);
    ctx.lineTo(3, 11);
    ctx.quadraticCurveTo(7, 8, 4, 1);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Crisp retro spotted center
    const blink = Math.floor(time * 8 + it.seed) % 2 === 0;
    ctx.fillStyle = '#181820';
    ctx.fillRect(-2, -1, 4, 3);
    ctx.fillStyle = blink ? '#ffffff' : '#dcdce8';
    ctx.fillRect(-1, -2, 2, 4);
    ctx.fillRect(-3, 5, 1, 1);
    ctx.fillRect(2, 5, 1, 1);
    ctx.fillRect(0, -10, 1, 1);

    ctx.restore();
  }

  // Solid Crystalline Subterranean Tree Cluster (Generated raster sprite with fallback)
  _drawCrystalTree(ctx, it, time, hudH, worldH) {
    const img = this.sprites.cavern_crystal;
    if (img && img.complete && img.naturalWidth > 0) {
      const x = Math.round(it.x - img.width * 0.5);
      const y = worldH - img.height + 2;
      this._drawSpriteProp(ctx, 'cavern_crystal', x, y, {
        flip: it.r2 > 0.5,
        amp: 0,
      });
      return;
    }
    const x = Math.round(it.x);
    const h = 62 + Math.round(it.r1 * 38);
    const topY = worldH - h;
    const blink = Math.floor(time * 5 + it.seed) % 2 === 0;

    ctx.fillStyle = '#4e4e5c';
    ctx.strokeStyle = blink ? '#ffffff' : '#dcdce8';
    ctx.lineWidth = 1;

    for (const [dx, tipY, w] of [
      [0, topY, 5],
      [-12, topY + 22, 3.5],
      [12, topY + 28, 3.5],
    ]) {
      ctx.beginPath();
      ctx.moveTo(x - w, worldH);
      ctx.lineTo(x + dx - w * 0.5, tipY + 11);
      ctx.lineTo(x + dx, tipY);
      ctx.lineTo(x + dx + w * 0.5, tipY + 11);
      ctx.lineTo(x + w, worldH);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    // Center ridge highlight
    ctx.fillStyle = '#9c9cae';
    ctx.fillRect(x, topY + 4, 1, h - 4);
  }

  _drawCrystalSpire(ctx, it, hudH, worldH) {
    const img = this.sprites.cavern_spire;
    if (img && img.complete && img.naturalWidth > 0) {
      const x = Math.round(it.x - img.width * 0.5);
      this._drawSpriteProp(ctx, 'cavern_spire', x, hudH, {
        flip: it.r2 > 0.5,
        amp: 0,
      });
      return;
    }
    const x = Math.round(it.x);
    const len = 28 + Math.round(it.r1 * 24);
    ctx.fillStyle = '#5a5a68';
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x - 5, hudH);
    ctx.lineTo(x - 2.5, hudH + len * 0.65);
    ctx.lineTo(x, hudH + len);
    ctx.lineTo(x + 2.5, hudH + len * 0.65);
    ctx.lineTo(x + 5, hudH);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  // Solid Open-Truss Metal Rigging (Generated crane truss sprite in Base & drifting in Debris)
  _drawMetalRigging(ctx, it, hudH, worldH, fractured) {
    const img = this.sprites.space_rigging;
    if (img && img.complete && img.naturalWidth > 0) {
      const x = Math.round(it.x - img.width * 0.5);
      const y = fractured
        ? Math.round(hudH + 24 + it.r2 * (worldH - hudH - img.height - 28))
        : worldH - img.height + 2;
      this._drawSpriteProp(ctx, 'space_rigging', x, y, {
        flip: it.r2 > 0.5,
        amp: 0,
      });
      return;
    }
    const x = Math.round(it.x);
    const w = 9 + Math.round(it.r1 * 3);
    const skew = fractured ? Math.round((it.r2 - 0.5) * 20) : 0;
    const yStart = fractured ? hudH + 10 : hudH;
    const yEnd = fractured ? worldH - 14 : worldH;

    // Solid light steel X-truss diagonal bracing
    ctx.strokeStyle = '#9494a4';
    ctx.lineWidth = 1;
    const step = 13;
    ctx.beginPath();
    for (let y = yStart; y < yEnd - 4; y += step) {
      const t0 = (y - yStart) / Math.max(1, yEnd - yStart);
      const t1 = Math.min(1, (y + step - yStart) / Math.max(1, yEnd - yStart));
      const x0 = x + skew * t0;
      const x1 = x + skew * t1;
      const ny = Math.min(yEnd, y + step);
      ctx.moveTo(x0, y);
      ctx.lineTo(x0 + w, y);
      ctx.moveTo(x0, y);
      ctx.lineTo(x1 + w, ny);
      ctx.moveTo(x0 + w, y);
      ctx.lineTo(x1, ny);
    }
    ctx.stroke();

    // Solid outer I-beam rails
    ctx.strokeStyle = '#ececf6';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(x, yStart);
    ctx.lineTo(x + skew, yEnd);
    ctx.moveTo(x + w, yStart);
    ctx.lineTo(x + w + skew, yEnd);
    ctx.stroke();

    // Crisp white gusset rivets
    ctx.fillStyle = '#ffffff';
    for (let y = yStart + 6; y < yEnd - 6; y += step * 2) {
      const t = (y - yStart) / Math.max(1, yEnd - yStart);
      ctx.fillRect(Math.round(x + skew * t), y, 2, 2);
      ctx.fillRect(Math.round(x + w + skew * t) - 1, y, 2, 2);
    }
  }

  // Solid Hanging Industrial Chain (Generated hoist chain + pulley hook with pendulum sway)
  _drawChain(ctx, it, time, hudH, worldH, severed) {
    const img = this.sprites.space_chain;
    if (img && img.complete && img.naturalWidth > 0) {
      const x = Math.round(it.x - img.width * 0.5);
      this._drawSpriteProp(ctx, 'space_chain', x, hudH, {
        flip: it.r2 > 0.5,
        anchorTop: true,
        time,
        seed: it.seed,
        amp: 2.6,
        speed: 1.5,
        freq: 0.045,
      });
      return;
    }
    const x = Math.round(it.x);
    const length = severed
      ? 44 + Math.round(it.r1 * 38)
      : 58 + Math.round(it.r1 * 52);
    const sway = Math.sin(time * 1.6 + it.seed) * 4;
    const linkH = 7;
    const count = Math.floor(length / linkH);

    for (let k = 0; k < count; k++) {
      const t = k / Math.max(1, count);
      const lx = Math.round(x + sway * t * t);
      const ly = hudH + k * linkH;
      const wide = k % 2 === 0;

      if (wide) {
        ctx.fillStyle = '#2a2a34';
        ctx.fillRect(lx - 2, ly + 1, 4, linkH - 1);
        ctx.strokeStyle = '#ececf6';
        ctx.lineWidth = 1;
        ctx.strokeRect(lx - 2.5, ly + 0.5, 5, linkH);
      } else {
        ctx.fillStyle = '#b4b4c4';
        ctx.fillRect(lx, ly, 1, linkH + 1);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(lx, ly + 2, 1, 2);
      }
    }

    const tipX = Math.round(x + sway);
    const tipY = hudH + count * linkH;
    if (!severed && tipY < worldH - 12) {
      ctx.fillStyle = '#5c5c6a';
      ctx.fillRect(tipX - 3, tipY, 7, 5);
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1;
      ctx.strokeRect(tipX - 3.5, tipY + 0.5, 7, 5);
      ctx.beginPath();
      ctx.moveTo(tipX, tipY + 6);
      ctx.lineTo(tipX, tipY + 9);
      ctx.lineTo(tipX + 3, tipY + 9);
      ctx.lineTo(tipX + 3, tipY + 7);
      ctx.stroke();
    }
  }

  // Solid Overhead Cable Festoon (Generated cable harness sprite with gentle sag wave)
  _drawCableRig(ctx, it, time, hudH) {
    const img = this.sprites.space_cable;
    if (img && img.complete && img.naturalWidth > 0) {
      const x = Math.round(it.x - img.width * 0.5);
      this._drawSpriteProp(ctx, 'space_cable', x, hudH, {
        flip: it.r2 > 0.5,
        anchorTop: true,
        time,
        seed: it.seed,
        amp: 1.4,
        speed: 1.9,
        freq: 0.055,
      });
      return;
    }
    const x = Math.round(it.x);
    const span = 54 + Math.round(it.r1 * 24);
    const sag = 15 + Math.round(it.r2 * 10) + Math.sin(time * 2.0 + it.seed) * 1.5;

    ctx.strokeStyle = '#dcdce8';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(x, hudH);
    ctx.quadraticCurveTo(x + span * 0.5, hudH + sag * 2, x + span, hudH);
    ctx.stroke();

    ctx.strokeStyle = '#8e8e9e';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x + 6, hudH);
    ctx.quadraticCurveTo(x + span * 0.5, hudH + sag * 1.35, x + span - 6, hudH);
    ctx.stroke();

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(x - 1, hudH, 3, 4);
    ctx.fillRect(x + span - 1, hudH, 3, 4);
  }

  // Solid Retro Bedroom Bunting Garland (Generated fabric pennant garland with soft flutter)
  _drawBunting(ctx, it, time, hudH) {
    const img = this.sprites.bedroom_bunting;
    if (img && img.complete && img.naturalWidth > 0) {
      const x = Math.round(it.x - img.width * 0.5);
      this._drawSpriteProp(ctx, 'bedroom_bunting', x, hudH, {
        flip: it.r2 > 0.5,
        anchorTop: true,
        time,
        seed: it.seed,
        amp: 1.5,
        speed: 2.4,
        freq: 0.08,
      });
      return;
    }
    const x = Math.round(it.x);
    const span = 72 + Math.round(it.r1 * 20);
    const sag = 15 + Math.round(it.r2 * 8);

    ctx.strokeStyle = '#ececf6';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x, hudH + 1);
    ctx.quadraticCurveTo(x + span * 0.5, hudH + sag * 1.9, x + span, hudH + 1);
    ctx.stroke();

    const count = 6;
    const shades = ['#dcdce8', '#8a8a9a', '#484856'];
    for (let f = 0; f < count; f++) {
      const t = (f + 0.5) / count;
      const omt = 1 - t;
      const cx = omt * omt * x + 2 * omt * t * (x + span * 0.5) + t * t * (x + span);
      const cy = omt * omt * (hudH + 1) + 2 * omt * t * (hudH + sag * 1.9) + t * t * (hudH + 1);
      const flutter = Math.round(Math.sin(time * 3.4 + it.seed + f * 0.9) * 1.5);

      ctx.beginPath();
      ctx.moveTo(cx - 4, cy);
      ctx.lineTo(cx + 4, cy);
      ctx.lineTo(cx + flutter, cy + 9);
      ctx.closePath();

      ctx.fillStyle = shades[f % shades.length];
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1;
      ctx.stroke();
    }
  }

  // Solid Bedroom Ceiling Mobile (Generated mobile sprite + crisp pixel suspension cords)
  _drawToyCord(ctx, it, time, hudH) {
    const img = this.sprites.bedroom_mobile;
    if (img && img.complete && img.naturalWidth > 0) {
      const flip = it.r2 > 0.5;
      const x = Math.round(it.x - img.width * 0.5);
      const topY = hudH + 10;
      const centerX = Math.round(it.x);
      // Crisp 1px top drop cord + internal ornament suspension cords aligned to crossbar
      ctx.fillStyle = '#9c9cae';
      ctx.fillRect(centerX, hudH, 1, 11);
      const swing = Math.round(Math.sin(time * 1.4 + it.seed) * 1.5);
      for (const offset of [-14, 0, 17]) {
        const cx = centerX + (flip ? -offset : offset);
        ctx.fillRect(cx, topY + 2, 1, 26);
      }
      this._drawSpriteProp(ctx, 'bedroom_mobile', x + swing * 0.3, topY, {
        flip,
        anchorTop: true,
        time,
        seed: it.seed,
        amp: 2.0,
        speed: 1.4,
        freq: 0.045,
      });
      return;
    }
    const x = Math.round(it.x);
    const len = 30 + Math.round(it.r1 * 20);
    const sway = Math.round(Math.sin(time * 1.6 + it.seed) * 3.5);
    const tipX = Math.round(x + sway);
    const tipY = hudH + len;

    ctx.strokeStyle = '#a6a6b6';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x, hudH);
    ctx.lineTo(tipX, tipY);
    ctx.stroke();

    const bright = Math.floor(time * 6 + it.seed) % 2 === 0;
    ctx.fillStyle = bright ? '#ffffff' : '#c8c8d6';
    ctx.fillRect(tipX - 3, tipY, 7, 1);
    ctx.fillRect(tipX, tipY - 3, 1, 7);
    ctx.fillRect(tipX - 1, tipY - 1, 3, 3);
  }
}
