// Pixel-Locked 320x200 Bayer-Dithered Background & Midground Biome Parallax for KESTREL // 320
// Replaces smooth vector curves with muted BG_PALETTE generated sprites and integer pixel-art silhouettes.

const BG_W = 320;
const BG_H = 200;

const BAYER4 = [
  [0, 8, 2, 10],
  [12, 4, 14, 6],
  [3, 11, 1, 9],
  [15, 7, 13, 5],
];

const BG_SPRITE_FILES = {
  flora_planet: 'assets/sprites/bg_flora_planet.png',
  flora_tree: 'assets/sprites/bg_flora_tree.png',
  cavern_crystal: 'assets/sprites/bg_cavern_crystal.png',
  cavern_spire: 'assets/sprites/bg_cavern_spire.png',
  space_crane: 'assets/sprites/bg_space_crane.png',
  bedroom_mobile: 'assets/sprites/bg_bedroom_mobile.png',
};

export class BackgroundParallax {
  constructor() {
    this.canvas = document.createElement('canvas');
    this.canvas.width = BG_W;
    this.canvas.height = BG_H;
    this.ctx = this.canvas.getContext('2d');
    this.ctx.imageSmoothingEnabled = false;

    this.sprites = {};
    for (const [key, src] of Object.entries(BG_SPRITE_FILES)) {
      const img = new Image();
      img.src = src;
      this.sprites[key] = img;
    }
  }

  _blit(key, x, y, flip = false) {
    const img = this.sprites[key];
    if (!img || !img.complete || img.naturalWidth === 0) return false;
    const ctx = this.ctx;
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    if (flip) {
      ctx.translate(x + img.width, y);
      ctx.scale(-1, 1);
      ctx.drawImage(img, 0, 0);
    } else {
      ctx.drawImage(img, x, y);
    }
    ctx.restore();
    return true;
  }

  _fillBayerHill(heightFn, farOff, topRim = '#3e3e4a', bodyTop = '#1f1f27', bodyBot = '#0f0f13') {
    const ctx = this.ctx;
    for (let x = 0; x < BG_W; x += 2) {
      const topY = Math.round(heightFn(x + farOff));
      if (topY >= BG_H) continue;
      ctx.fillStyle = bodyBot;
      ctx.fillRect(x, topY, 2, BG_H - topY);
      ctx.fillStyle = topRim;
      ctx.fillRect(x, topY, 2, 1);
      // 4x4 Bayer-dithered gradient band under ridge crest
      const band = Math.min(18, BG_H - topY - 1);
      for (let dy = 1; dy <= band; dy++) {
        const y = topY + dy;
        const density = 1 - dy / band;
        const row = BAYER4[y & 3];
        for (let px = 0; px < 2; px++) {
          if (row[(x + px) & 3] < density * 11) {
            ctx.fillStyle = bodyTop;
            ctx.fillRect(x + px, y, 1, 1);
          }
        }
      }
    }
  }

  render(scrollDist, time, biome) {
    const ctx = this.ctx;
    ctx.clearRect(0, 0, BG_W, BG_H);

    if (biome === 'flora') {
      this._renderFlora(scrollDist, time);
    } else if (biome === 'cavern') {
      this._renderCavern(scrollDist, time);
    } else if (biome === 'debris') {
      this._renderDebris(scrollDist, time);
    } else if (biome === 'bedroom') {
      this._renderBedroom(scrollDist, time);
    } else {
      this._renderBase(scrollDist, time);
    }
    return this.canvas;
  }

  _renderFlora(scrollDist, time) {
    const ctx = this.ctx;

    // Giant ringed Bayer-dithered alien planet drifting slowly in deep sky (0.04x)
    const pImg = this.sprites.flora_planet;
    const pw = pImg?.naturalWidth || 98;
    const ph = pImg?.naturalHeight || 56;
    const moonX = Math.round((((240 - scrollDist * 0.04) % (BG_W + 140)) + BG_W + 140) % (BG_W + 140) - 70 - pw * 0.5);
    const moonY = Math.round(48 - ph * 0.5);
    this._blit('flora_planet', moonX, moonY, false);

    // Tiny pixel sky-fauna jellyfish drifting in atmosphere
    for (let j = 0; j < 5; j++) {
      const jx = Math.round((((j * 68 - scrollDist * (0.14 + (j % 3) * 0.04)) % (BG_W + 40)) + BG_W + 40) % (BG_W + 40) - 20);
      const jy = Math.round(40 + (j % 3) * 24 + Math.sin(time * 1.4 + j * 1.7) * 6);
      const blink = Math.floor(time * 4 + j) % 2 === 0;
      ctx.fillStyle = blink ? '#4e4e5c' : '#3a3a46';
      ctx.fillRect(jx - 3, jy, 6, 2);
      ctx.fillRect(jx - 2, jy - 1, 4, 1);
      ctx.fillStyle = '#2d2d38';
      ctx.fillRect(jx - 2, jy + 2, 1, 4);
      ctx.fillRect(jx + 1, jy + 2, 1, 5);
    }

    // Far alien hills with Bayer-dithered ridge (0.24x)
    this._fillBayerHill(
      (wx) => 140 - Math.abs(Math.sin(wx * 0.024) * 18 + Math.cos(wx * 0.062) * 8),
      scrollDist * 0.24,
      '#464654',
      '#24242d',
      '#101015'
    );

    // Mid-ground muted raster alien trees + pixel spore mushrooms (0.45x)
    const midOff = scrollDist * 0.45;
    const spacing = 74;
    const startIdx = Math.floor(midOff / spacing) - 1;
    const endIdx = startIdx + Math.ceil(BG_W / spacing) + 2;

    for (let i = startIdx; i <= endIdx; i++) {
      const h = Math.abs(Math.sin(i * 33.7 + 5.2) * 43758.5453) % 1;
      const sx = Math.round(i * spacing - midOff);
      if (h < 0.48) {
        const treeImg = this.sprites.flora_tree;
        const th = treeImg?.naturalHeight || 66;
        const tw = treeImg?.naturalWidth || 55;
        this._blit('flora_tree', sx - Math.round(tw * 0.5) + 12, BG_H - th + 6, h > 0.24);
      } else {
        // Pixel mushroom cluster + dithered cap
        const stemH = 34 + Math.round(h * 32);
        const topY = BG_H - stemH;
        const capW = 14 + Math.round(h * 12);
        const cx = sx + 16;
        ctx.fillStyle = '#181820';
        ctx.fillRect(cx - 2, topY + 2, 4, stemH);
        ctx.fillStyle = '#32323c';
        ctx.fillRect(cx - 2, topY + 2, 1, stemH);

        ctx.fillStyle = '#16161c';
        ctx.fillRect(cx - capW, topY, capW * 2, 5);
        ctx.fillRect(cx - capW + 3, topY - 3, capW * 2 - 6, 3);
        ctx.fillStyle = '#4c4c5a';
        ctx.fillRect(cx - capW + 3, topY - 3, capW * 2 - 6, 1);
      }
    }
  }

  _renderCavern(scrollDist, time) {
    const ctx = this.ctx;
    // Far jagged rocky ridge (0.24x)
    this._fillBayerHill(
      (wx) => 148 - Math.abs(Math.sin(wx * 0.032) * 30 + Math.cos(wx * 0.085) * 14),
      scrollDist * 0.24,
      '#424250',
      '#22222a',
      '#0e0e13'
    );

    // Mid-ground crystal formations & ceiling spires (0.46x)
    const midOff = scrollDist * 0.46;
    const spacing = 68;
    const startIdx = Math.floor(midOff / spacing) - 1;
    const endIdx = startIdx + Math.ceil(BG_W / spacing) + 2;
    for (let i = startIdx; i <= endIdx; i++) {
      const h = Math.abs(Math.sin(i * 19.3 + 2.7) * 43758.5453) % 1;
      if (h < 0.25) continue;
      const sx = Math.round(i * spacing - midOff);
      if (h > 0.6) {
        const sp = this.sprites.cavern_spire;
        const sw = sp?.naturalWidth || 32;
        this._blit('cavern_spire', sx - Math.round(sw * 0.5) + 12, 18, h > 0.8);
      }
      const cr = this.sprites.cavern_crystal;
      const ch = cr?.naturalHeight || 62;
      const cw = cr?.naturalWidth || 37;
      this._blit('cavern_crystal', sx - Math.round(cw * 0.5) + 16, BG_H - ch + 8, (i & 1) === 0);
    }
  }

  _renderDebris(scrollDist, time) {
    const ctx = this.ctx;
    const off = scrollDist * 0.36;
    const spacing = 84;
    const startIdx = Math.floor(off / spacing) - 1;
    const endIdx = startIdx + Math.ceil(BG_W / spacing) + 2;

    for (let i = startIdx; i <= endIdx; i++) {
      const h1 = Math.abs(Math.sin(i * 29.1 + 4.1) * 43758.5453) % 1;
      const sx = Math.round(i * spacing - off);
      const sy = Math.round(42 + h1 * 96 + Math.sin(time * 0.7 + i) * 4);
      if (h1 < 0.45) {
        this._blit('space_crane', sx - 24, sy - 20, (i & 1) === 1);
      } else {
        // Chunky Bayer-dithered derelict steel hull module
        const w = 22 + Math.round(h1 * 12);
        const hh = 12 + (i % 3) * 4;
        ctx.fillStyle = '#181820';
        ctx.fillRect(sx, sy, w, hh);
        ctx.fillStyle = '#40404c';
        ctx.fillRect(sx, sy, w, 1);
        ctx.fillRect(sx, sy, 1, hh);
        ctx.fillStyle = '#2c2c36';
        for (let bx = 3; bx < w - 3; bx += 6) {
          ctx.fillRect(sx + bx, sy + 3, 3, hh - 6);
        }
      }
    }
  }

  _renderBedroom(scrollDist, time) {
    const ctx = this.ctx;
    // Pixel wallpaper stripes (0.14x)
    const wallOff = scrollDist * 0.14;
    const stripeW = 16;
    const sStart = Math.floor(wallOff / stripeW) - 1;
    ctx.fillStyle = '#111116';
    for (let i = sStart; i < sStart + Math.ceil(BG_W / stripeW) + 2; i++) {
      ctx.fillRect(Math.round(i * stripeW - wallOff), 18, 1, BG_H - 18);
    }

    // Moonlit bedroom windows with slatted blinds & rocket poster (0.22x)
    const winOff = scrollDist * 0.22;
    const winPeriod = 180;
    const wStart = Math.floor(winOff / winPeriod) - 1;
    for (let w = wStart; w <= wStart + 2; w++) {
      const wx = Math.round(w * winPeriod - winOff + 46);
      const wy = 32;
      const ww = 54;
      const wh = 64;

      // Dithered diagonal moonlight shaft
      for (let y = wy; y < BG_H; y++) {
        const shift = Math.round((y - wy) * 0.65);
        const row = BAYER4[y & 3];
        ctx.fillStyle = '#1b1b22';
        for (let x = wx + shift; x < wx + ww + shift; x += 2) {
          if (row[x & 3] < 3) ctx.fillRect(x, y, 1, 1);
        }
      }

      // Window frame & blinds
      ctx.fillStyle = '#16161d';
      ctx.fillRect(wx, wy, ww, wh);
      ctx.fillStyle = '#3c3c48';
      ctx.fillRect(wx, wy, ww, 1);
      ctx.fillRect(wx, wy + wh - 1, ww, 1);
      ctx.fillRect(wx, wy, 1, wh);
      ctx.fillRect(wx + ww - 1, wy, 1, wh);
      ctx.fillStyle = '#0c0c10';
      for (let b = 4; b < wh - 2; b += 6) {
        ctx.fillRect(wx + 2, wy + b, ww - 4, 2);
      }

      // Pinned pixel rocket poster beside window
      const px = wx + ww + 28;
      const py = 45;
      ctx.fillStyle = '#14141b';
      ctx.fillRect(px, py, 22, 30);
      ctx.fillStyle = '#383844';
      ctx.fillRect(px, py, 22, 1);
      ctx.fillRect(px, py + 29, 22, 1);
      ctx.fillRect(px, py, 1, 30);
      ctx.fillRect(px + 21, py, 1, 30);
      ctx.fillStyle = '#484856';
      ctx.fillRect(px + 10, py + 6, 2, 4);
      ctx.fillRect(px + 8, py + 10, 6, 12);
      ctx.fillRect(px + 6, py + 19, 2, 4);
      ctx.fillRect(px + 14, py + 19, 2, 4);
    }

    // Mid-ground muted bedroom mobile sprites (0.32x)
    const mobOff = scrollDist * 0.32;
    const mSpacing = 175;
    const mStart = Math.floor(mobOff / mSpacing) - 1;
    for (let m = mStart; m <= mStart + 3; m++) {
      const mx = Math.round(m * mSpacing - mobOff + 40);
      ctx.fillStyle = '#2e2e38';
      ctx.fillRect(mx + 20, 18, 1, 10);
      this._blit('bedroom_mobile', mx, 26, (m & 1) === 1);
    }

    // Pixelated Bunk Bed, Bookshelf & Desk Lamp silhouettes (0.45x)
    const offset = scrollDist * 0.45;
    const spacing = 84;
    const startIdx = Math.floor(offset / spacing) - 1;
    const endIdx = startIdx + Math.ceil(BG_W / spacing) + 2;
    for (let i = startIdx; i <= endIdx; i++) {
      const sx = Math.round(i * spacing - offset);
      const kind = Math.abs(i) % 3;
      if (kind === 0) {
        // Chunky pixel bunk bed & ladder
        ctx.fillStyle = '#16161c';
        ctx.fillRect(sx, 96, 6, BG_H - 96);
        ctx.fillRect(sx + 50, 96, 6, BG_H - 96);
        ctx.fillRect(sx, 120, 56, 8);
        ctx.fillRect(sx, 160, 56, 9);
        ctx.fillStyle = '#383844';
        ctx.fillRect(sx, 96, 6, 1);
        ctx.fillRect(sx + 50, 96, 6, 1);
        ctx.fillRect(sx, 120, 56, 1);
        ctx.fillRect(sx, 160, 56, 1);
        for (let r = 106; r < BG_H; r += 11) {
          ctx.fillRect(sx + 40, r, 10, 2);
        }
      } else if (kind === 1) {
        // Tall pixel bookshelf packed with books
        ctx.fillStyle = '#14141a';
        ctx.fillRect(sx + 4, 90, 44, BG_H - 90);
        ctx.fillStyle = '#363642';
        ctx.fillRect(sx + 4, 90, 44, 1);
        ctx.fillRect(sx + 4, 90, 1, BG_H - 90);
        ctx.fillRect(sx + 47, 90, 1, BG_H - 90);
        for (let sy = 102; sy < BG_H - 12; sy += 22) {
          ctx.fillStyle = '#0c0c10';
          ctx.fillRect(sx + 7, sy, 38, 16);
          for (let bx = sx + 9; bx < sx + 36; bx += 5) {
            ctx.fillStyle = ((bx + sy) & 1) === 0 ? '#32323d' : '#24242c';
            ctx.fillRect(bx, sy + 3, 4, 13);
          }
        }
      } else {
        // Nightstand & bedside desk lamp
        ctx.fillStyle = '#14141a';
        ctx.fillRect(sx + 14, 138, 30, BG_H - 138);
        ctx.fillStyle = '#363642';
        ctx.fillRect(sx + 14, 138, 30, 1);
        ctx.fillRect(sx + 27, 122, 4, 16);
        ctx.fillStyle = '#1b1b24';
        ctx.fillRect(sx + 21, 114, 16, 8);
        ctx.fillStyle = '#484856';
        ctx.fillRect(sx + 22, 114, 14, 1);
        ctx.fillRect(sx + 20, 122, 18, 1);
      }
    }
  }

  _renderBase(scrollDist, time) {
    const ctx = this.ctx;

    // Far orbital spine pipeline + distant towers (0.25x)
    const farOff = scrollDist * 0.25;
    ctx.fillStyle = '#16161c';
    ctx.fillRect(0, 136, BG_W, 4);
    ctx.fillStyle = '#343440';
    ctx.fillRect(0, 136, BG_W, 1);

    const bayW = 48;
    const fStart = Math.floor(farOff / bayW) - 1;
    for (let i = fStart; i < fStart + Math.ceil(BG_W / bayW) + 2; i++) {
      const h = Math.abs(Math.sin(i * 78.233 + 19.1) * 43758.5453) % 1;
      const sx = Math.round(i * bayW - farOff);
      ctx.fillStyle = '#1c1c24';
      ctx.fillRect(sx + 4, 140, 2, BG_H - 140);
      ctx.fillRect(sx + 12, 140, 2, BG_H - 140);
      if (h > 0.35) {
        const tw = 16 + Math.floor(h * 14);
        const th = 32 + Math.floor(((h * 5.7) % 1) * 40);
        const ty = 136 - th;
        ctx.fillStyle = '#14141a';
        ctx.fillRect(sx + 16, ty, tw, th);
        ctx.fillStyle = '#32323d';
        ctx.fillRect(sx + 16, ty, tw, 1);
        ctx.fillRect(sx + 16, ty, 1, th);
        if (h > 0.68) {
          const blink = Math.floor(time * 4 + i) % 2 === 0;
          ctx.fillStyle = '#3a3a46';
          ctx.fillRect(sx + 16 + Math.floor(tw * 0.5), ty - 14, 1, 14);
          ctx.fillStyle = blink ? '#585866' : '#2a2a34';
          ctx.fillRect(sx + 16 + Math.floor(tw * 0.5), ty - 15, 2, 2);
        }
      }
    }

    // Continuous dual mid-ground pipelines (0.48x)
    const midOff = scrollDist * 0.48;
    for (const pipeY of [156, 171]) {
      ctx.fillStyle = '#1c1c23';
      ctx.fillRect(0, pipeY, BG_W, 3);
      ctx.fillStyle = '#3c3c48';
      ctx.fillRect(0, pipeY, BG_W, 1);
      const flStart = Math.floor(midOff / 16) - 1;
      for (let f = flStart; f < flStart + Math.ceil(BG_W / 16) + 2; f++) {
        ctx.fillStyle = '#383844';
        ctx.fillRect(Math.round(f * 16 - midOff), pipeY - 1, 2, 5);
      }
    }

    // Midground structures + generated crane booms & Bayer-dithered reactor stacks (0.48x)
    const spacing = 42;
    const startIdx = Math.floor(midOff / spacing) - 1;
    const endIdx = startIdx + Math.ceil(BG_W / spacing) + 2;
    for (let i = startIdx; i <= endIdx; i++) {
      const h = Math.abs(Math.sin(i * 12.9898 + 4.14) * 43758.5453) % 1;
      if (h < 0.2) continue;
      const sx = Math.round(i * spacing - midOff);
      const kind = Math.floor(h * 3);
      if (kind === 0) {
        const img = this.sprites.space_crane;
        const ch = img?.naturalHeight || 72;
        this._blit('space_crane', sx - 20, BG_H - ch + 8, (i & 1) === 0);
      } else if (kind === 1) {
        // Filtration tower with pulsed pixel vents
        const w = 16 + Math.floor(h * 10);
        const th = 36 + Math.floor(((h * 7.3) % 1) * 42);
        const ty = BG_H - th;
        ctx.fillStyle = '#131319';
        ctx.fillRect(sx, ty, w, th);
        ctx.fillStyle = '#3a3a46';
        ctx.fillRect(sx, ty, w, 1);
        ctx.fillRect(sx, ty, 1, th);
        for (let vy = ty + 5; vy < BG_H - 6; vy += 5) {
          const pulse = Math.floor(time * 5 + vy) % 2 === 0;
          ctx.fillStyle = '#0b0b0e';
          ctx.fillRect(sx + 2, vy, w - 4, 3);
          ctx.fillStyle = pulse ? '#444452' : '#2c2c36';
          ctx.fillRect(sx + 3, vy + 1, w - 6, 1);
        }
      } else {
        // Bulkhead reactor tower with dithered crown & observation slits
        const w = 14 + Math.floor(h * 10);
        const th = 32 + Math.floor(((h * 6.1) % 1) * 44);
        const ty = BG_H - th;
        ctx.fillStyle = '#15151c';
        ctx.fillRect(sx, ty, w, th);
        ctx.fillStyle = '#3e3e4c';
        ctx.fillRect(sx, ty, w, 1);
        ctx.fillStyle = '#4c4c5c';
        for (let wy = ty + 5; wy < BG_H - 8; wy += 6) {
          ctx.fillRect(sx + 3, wy, Math.max(3, w - 6), 1);
        }
      }
    }
  }
}
