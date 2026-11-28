// 4th-Wall High-DPI FX Overlay:
// Renders antialiased glow sparks, shrapnel, smoke puffs, laser flares, and shockwave rings
// that break out of the 320x200 CRT screen boundaries and spill across the monitor bezel.

export class FourthWallFX {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.dpr = 1;
    this.width = 1;
    this.height = 1;

    this.particles = [];
    this.rings = [];
    this.flashes = [];
  }

  resize(width, height, dpr) {
    this.width = width;
    this.height = height;
    this.dpr = dpr;
    this.canvas.width = Math.max(1, Math.floor(width * dpr));
    this.canvas.height = Math.max(1, Math.floor(height * dpr));
  }

  clear() {
    this.particles.length = 0;
    this.rings.length = 0;
    this.flashes.length = 0;
  }

  /**
   * Convert a 320x200 pixel coordinate into viewport CSS pixel coordinates using the current CRT rect.
   */
  toScreen(px, py, rect) {
    return {
      x: rect.x + (px / 320) * rect.w,
      y: rect.y + (py / 200) * rect.h,
    };
  }

  spawnExplosion(px, py, rect, intensity = 1.0, options = {}) {
    const { breakout = true, countScale = 1.0 } = options;
    const origin = this.toScreen(px, py, rect);
    const scale = rect.w / 320;

    // Expanding crisp shockwave ring(s)
    this.rings.push({
      x: origin.x,
      y: origin.y,
      r: 3 * scale,
      maxR: (34 + 28 * intensity) * scale,
      life: 0,
      maxLife: 0.32 + 0.14 * intensity,
      lineWidth: (2.2 + intensity * 1.4) * (scale * 0.28),
      breakout,
    });

    if (intensity >= 1.3) {
      this.rings.push({
        x: origin.x,
        y: origin.y,
        r: 2 * scale,
        maxR: (58 + 38 * intensity) * scale,
        life: -0.05,
        maxLife: 0.48 + 0.15 * intensity,
        lineWidth: 1.5 * (scale * 0.28),
        breakout: true,
      });
    }

    // Bright additive core flash
    this.flashes.push({
      x: origin.x,
      y: origin.y,
      r: (18 + 20 * intensity) * scale,
      life: 0,
      maxLife: 0.14 + 0.08 * intensity,
      breakout,
    });

    // Sparks (streaking high-res lines that can fly OUTSIDE the CRT bezel!)
    const sparkCount = Math.floor((14 + 18 * intensity) * countScale);
    for (let i = 0; i < sparkCount; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = (90 + Math.random() * 280) * scale * (0.55 + 0.45 * intensity);
      this.particles.push({
        kind: 'spark',
        x: origin.x,
        y: origin.y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 15 * scale,
        gravity: 130 * scale,
        drag: 0.96,
        size: (1.2 + Math.random() * 1.8) * Math.max(1, scale * 0.25),
        alpha: 0.85 + Math.random() * 0.15,
        life: 0,
        maxLife: 0.3 + Math.random() * 0.45 * Math.min(1.8, intensity),
        breakout: breakout || Math.random() < 0.45,
      });
    }

    // Chunky tumbling monochrome shrapnel squares
    const chunkCount = Math.floor((6 + 9 * intensity) * countScale);
    for (let i = 0; i < chunkCount; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = (55 + Math.random() * 190) * scale * (0.5 + 0.5 * intensity);
      this.particles.push({
        kind: 'shard',
        x: origin.x,
        y: origin.y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 35 * scale,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 14,
        gravity: 210 * scale,
        drag: 0.985,
        size: (2.0 + Math.random() * 2.6) * Math.max(1, scale * 0.35),
        shade: Math.random() > 0.35 ? 255 : 175,
        alpha: 0.95,
        life: 0,
        maxLife: 0.45 + Math.random() * 0.55,
        breakout: breakout || intensity > 1.0,
      });
    }

    // Soft monochrome smoke puffs
    const smokeCount = Math.floor((4 + 5 * intensity) * countScale);
    for (let i = 0; i < smokeCount; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = (18 + Math.random() * 65) * scale;
      this.particles.push({
        kind: 'smoke',
        x: origin.x + (Math.random() - 0.5) * 6 * scale,
        y: origin.y + (Math.random() - 0.5) * 6 * scale,
        vx: Math.cos(ang) * spd - 20 * scale,
        vy: Math.sin(ang) * spd - 14 * scale,
        gravity: -18 * scale,
        drag: 0.94,
        size: (6 + Math.random() * 10) * Math.max(1, scale * 0.35),
        alpha: 0.24 + Math.random() * 0.14,
        life: 0,
        maxLife: 0.45 + Math.random() * 0.45,
        breakout,
      });
    }
  }

  spawnMuzzleSpark(px, py, rect, dirX = 1, dirY = 0) {
    const origin = this.toScreen(px, py, rect);
    const scale = rect.w / 320;
    const baseAng = Math.atan2(dirY, dirX);
    this.flashes.push({
      x: origin.x,
      y: origin.y,
      r: 7 * scale,
      life: 0,
      maxLife: 0.06,
      breakout: false,
    });
    for (let i = 0; i < 3; i++) {
      const ang = baseAng + (Math.random() - 0.5) * 0.8;
      const spd = (110 + Math.random() * 90) * scale;
      this.particles.push({
        kind: 'spark',
        x: origin.x,
        y: origin.y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        gravity: 0,
        drag: 0.9,
        size: Math.max(1, scale * 0.22),
        alpha: 0.85,
        life: 0,
        maxLife: 0.12 + Math.random() * 0.08,
        breakout: false,
      });
    }
  }

  spawnThrusterEmber(px, py, rect, dirX = -1, dirY = 0, power = 1.0, shipVy = 0) {
    const origin = this.toScreen(px, py, rect);
    const scale = rect.w / 320;
    const baseAng = Math.atan2(dirY, dirX);

    const sparkCount = power > 1.25 ? 2 : 1;
    for (let i = 0; i < sparkCount; i++) {
      const ang = baseAng + (Math.random() - 0.5) * 0.42;
      const spd = (105 + Math.random() * 115) * power * scale;
      this.particles.push({
        kind: 'spark',
        x: origin.x + (Math.random() - 0.5) * 1.4 * scale,
        y: origin.y + (Math.random() - 0.5) * 1.4 * scale,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd + shipVy * 0.18 * scale,
        gravity: -14 * scale,
        drag: 0.91,
        size: Math.max(1, scale * (0.22 + 0.1 * power)),
        alpha: Math.min(0.95, 0.55 + 0.25 * power),
        life: 0,
        maxLife: 0.15 + Math.random() * 0.14 * power,
        breakout: false,
      });
    }

    if (Math.random() < 0.35 * power) {
      const ang = baseAng + (Math.random() - 0.5) * 0.35;
      const spd = (45 + Math.random() * 45) * power * scale;
      this.particles.push({
        kind: 'smoke',
        x: origin.x,
        y: origin.y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd + shipVy * 0.12 * scale,
        gravity: -18 * scale,
        drag: 0.93,
        size: (2.6 + Math.random() * 2.5) * Math.max(1, scale * 0.32),
        alpha: 0.14 + 0.06 * power,
        life: 0,
        maxLife: 0.26 + Math.random() * 0.2,
        breakout: false,
      });
    }
  }

  update(dt) {
    for (let i = this.flashes.length - 1; i >= 0; i--) {
      const f = this.flashes[i];
      f.life += dt;
      if (f.life >= f.maxLife) this.flashes.splice(i, 1);
    }

    for (let i = this.rings.length - 1; i >= 0; i--) {
      const r = this.rings[i];
      r.life += dt;
      if (r.life >= r.maxLife) this.rings.splice(i, 1);
    }

    const dragPow = dt * 60;
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life += dt;
      if (p.life >= p.maxLife) {
        this.particles.splice(i, 1);
        continue;
      }
      const damp = Math.pow(p.drag, dragPow);
      p.vx *= damp;
      p.vy = p.vy * damp + p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.kind === 'shard') p.rot += p.vrot * dt;
      if (p.kind === 'smoke') p.size += 16 * dt;
    }
  }

  render(rect) {
    const ctx = this.ctx;
    ctx.save();
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    ctx.clearRect(0, 0, this.width, this.height);

    // Draw interior-clipped effects first, then unclipped 4th-wall breakout effects!
    this._drawPass(ctx, rect, false);
    this._drawPass(ctx, rect, true);

    ctx.restore();
  }

  _drawPass(ctx, rect, breakoutPass) {
    ctx.save();
    if (!breakoutPass) {
      ctx.beginPath();
      ctx.rect(rect.x, rect.y, rect.w, rect.h);
      ctx.clip();
    }

    // Additive glow flashes
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < this.flashes.length; i++) {
      const f = this.flashes[i];
      if (Boolean(f.breakout) !== breakoutPass) continue;
      const t = 1 - f.life / f.maxLife;
      const r = f.r * (0.65 + 0.5 * (1 - t));
      const grad = ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, r);
      grad.addColorStop(0, `rgba(255,255,255,${(0.75 * t).toFixed(3)})`);
      grad.addColorStop(0.45, `rgba(220,220,230,${(0.32 * t).toFixed(3)})`);
      grad.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(f.x, f.y, r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Shockwave rings
    for (let i = 0; i < this.rings.length; i++) {
      const r = this.rings[i];
      if (r.life < 0 || Boolean(r.breakout) !== breakoutPass) continue;
      const p = r.life / r.maxLife;
      const ease = 1 - Math.pow(1 - p, 2.4);
      const rad = r.r + (r.maxR - r.r) * ease;
      const alpha = (1 - p) * 0.72;
      ctx.strokeStyle = `rgba(255,255,255,${alpha.toFixed(3)})`;
      ctx.lineWidth = Math.max(0.8, r.lineWidth * (1 - p * 0.7));
      ctx.beginPath();
      ctx.arc(r.x, r.y, rad, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Smoke (normal blend)
    ctx.globalCompositeOperation = 'source-over';
    for (let i = 0; i < this.particles.length; i++) {
      const p = this.particles[i];
      if (p.kind !== 'smoke' || Boolean(p.breakout) !== breakoutPass) continue;
      const t = 1 - p.life / p.maxLife;
      const a = p.alpha * t * t;
      ctx.fillStyle = `rgba(185,185,195,${a.toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }

    // Sparks & Shards (additive bright monochrome)
    ctx.globalCompositeOperation = 'lighter';
    ctx.lineCap = 'round';
    for (let i = 0; i < this.particles.length; i++) {
      const p = this.particles[i];
      if (p.kind === 'smoke' || Boolean(p.breakout) !== breakoutPass) continue;
      const t = 1 - p.life / p.maxLife;
      const a = p.alpha * Math.min(1, t * 1.4);

      if (p.kind === 'spark') {
        const tailScale = 0.028;
        ctx.strokeStyle = `rgba(255,255,255,${a.toFixed(3)})`;
        ctx.lineWidth = p.size;
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(p.x - p.vx * tailScale, p.y - p.vy * tailScale);
        ctx.stroke();
      } else if (p.kind === 'shard') {
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = `rgba(${p.shade},${p.shade},${p.shade},${a.toFixed(3)})`;
        const s = p.size * (0.5 + 0.5 * t);
        ctx.fillRect(-s * 0.5, -s * 0.5, s, s);
        ctx.restore();
      }
    }

    ctx.restore();
  }
}
