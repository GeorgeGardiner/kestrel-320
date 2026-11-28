// Hybrid Renderer:
// 1) bgParallaxCanvas (960x600 high-res): Deep depth stars, 3D wireframe megastructures, mist,
//    plus pixel-locked 320x200 Bayer-dithered biome midground blitted crisp at 3x.
// 2) pixelCanvas (320x200 chunky VGA buffer): Crisp integer-pixel gameplay, sprites, terrain & HUD.
// 3) WebGL2 Post-Process Pipeline: Multi-pass Gaussian bloom, shockwave refraction rings,
//    CRT glass curvature, scanlines, physical monitor shake, and sleek monochrome CRT bezel.

import { BackgroundParallax } from './background.js';

const BG_W = 960;
const BG_H = 600;
const PX_W = 320;
const PX_H = 200;

const VERT_QUAD = `#version 300 es
in vec2 aPos;
out vec2 vUv;
void main() {
  vUv = aPos * 0.5 + 0.5;
  gl_Position = vec4(aPos, 0.0, 1.0);
}
`;

const FRAG_SCENE = `#version 300 es
precision highp float;
in vec2 vUv;
out vec4 fragColor;

uniform sampler2D uBgTex;
uniform sampler2D uPxTex;

void main() {
  // Flip Y because HTML canvases are top-down
  vec2 uv = vec2(vUv.x, 1.0 - vUv.y);
  vec4 bg = texture(uBgTex, uv);
  vec4 px = texture(uPxTex, uv);
  // Composite crisp 320x200 layer over high-res impossible-80s parallax
  vec3 col = mix(bg.rgb, px.rgb, px.a);
  fragColor = vec4(col, 1.0);
}
`;

const FRAG_BRIGHT = `#version 300 es
precision highp float;
in vec2 vUv;
out vec4 fragColor;

uniform sampler2D uTex;

void main() {
  vec3 c = texture(uTex, vUv).rgb;
  float luma = max(max(c.r, c.g), c.b);
  float w = smoothstep(0.56, 0.98, luma);
  fragColor = vec4(c * w, 1.0);
}
`;

const FRAG_BLUR = `#version 300 es
precision highp float;
in vec2 vUv;
out vec4 fragColor;

uniform sampler2D uTex;
uniform vec2 uDir;

void main() {
  // 9-tap separable Gaussian blur
  vec3 sum = texture(uTex, vUv).rgb * 0.227027;
  sum += texture(uTex, vUv + uDir * 1.384615).rgb * 0.316216;
  sum += texture(uTex, vUv - uDir * 1.384615).rgb * 0.316216;
  sum += texture(uTex, vUv + uDir * 3.230769).rgb * 0.070270;
  sum += texture(uTex, vUv - uDir * 3.230769).rgb * 0.070270;
  fragColor = vec4(sum, 1.0);
}
`;

const FRAG_FINAL = `#version 300 es
precision highp float;
in vec2 vUv;
out vec4 fragColor;

uniform sampler2D uSceneTex;
uniform sampler2D uBloomTex;
uniform vec2 uResolution;
uniform vec4 uScreenRect; // x, y, w, h in normalized [0..1] viewport space (bottom-left origin)
uniform float uTilt;
uniform float uTime;
uniform float uFlash;
uniform float uThrustLevel;
uniform float uLowFuelPulse;
uniform vec4 uShockwaves[4]; // xy = screen UV in [0..1], z = radius, w = strength

float roundedBoxSDF(vec2 p, vec2 b, float r) {
  vec2 q = abs(p) - b + r;
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}

void main() {
  vec2 frag = vUv * uResolution;
  vec2 rectCenter = (uScreenRect.xy + uScreenRect.zw * 0.5) * uResolution;
  vec2 rectHalf = (uScreenRect.zw * 0.5) * uResolution;

  // Apply physical monitor shake tilt around screen center
  vec2 rel = frag - rectCenter;
  float ct = cos(uTilt);
  float st = sin(uTilt);
  vec2 rotRel = vec2(rel.x * ct + rel.y * st, -rel.x * st + rel.y * ct);

  // Local UV inside the CRT glass [0..1]
  vec2 crtUv = (rotRel / (rectHalf * 2.0)) + 0.5;

  // Bezel geometry in pixels
  float glassDist = roundedBoxSDF(rotRel, rectHalf, 12.0);
  float bezelPad = max(18.0, min(uResolution.x, uResolution.y) * 0.036);
  float bezelDist = roundedBoxSDF(rotRel, rectHalf + vec2(bezelPad, bezelPad), 20.0);

  // Subtle ambient void outside the monitor
  vec3 outerVoid = vec3(0.018, 0.018, 0.022);
  // Subtle glow radiating onto the outer void from the CRT screen!
  float halo = exp(-max(0.0, bezelDist) * 0.018) * 0.055;
  vec3 outCol = outerVoid + vec3(halo);

  // Monitor plastic/brushed-metal bezel
  if (bezelDist < 0.0 && glassDist >= 0.0) {
    float edgeGrad = clamp(-glassDist / bezelPad, 0.0, 1.0);
    // Top-left bevel catchlight
    float bevelLight = dot(normalize(rotRel + vec2(0.001)), normalize(vec2(-0.6, 0.8)));
    vec3 bezelBase = vec3(0.055, 0.055, 0.062) + vec3(0.022) * clamp(bevelLight, -0.5, 1.0);
    // Subtle inner lip shadow around glass
    float lip = smoothstep(0.0, 6.0, glassDist);
    bezelBase *= mix(0.45, 1.0, lip);

    // Tiny corner rivets
    vec2 cornerPos = abs(rotRel) - (rectHalf + vec2(bezelPad * 0.55));
    float rivet = length(cornerPos);
    if (rivet < 3.5) {
      bezelBase = mix(vec3(0.14), vec3(0.03), smoothstep(1.5, 3.5, rivet));
    }

    // Power / Thrust / Fuel status LEDs on bottom-right of bezel
    vec2 led1Pos = rotRel - vec2(rectHalf.x - 16.0, -rectHalf.y - bezelPad * 0.52);
    if (length(led1Pos) < 3.2) {
      float ledGlow = 0.75 + 0.25 * sin(uTime * 3.0);
      bezelBase = vec3(0.85 * ledGlow);
    }
    vec2 led2Pos = rotRel - vec2(rectHalf.x - 30.0, -rectHalf.y - bezelPad * 0.52);
    if (length(led2Pos) < 3.0) {
      float ledActive = max(uThrustLevel, uLowFuelPulse);
      bezelBase = vec3(0.12 + 0.88 * ledActive);
    }

    // Outer bezel rim highlight
    float rim = 1.0 - smoothstep(0.0, 2.5, abs(bezelDist));
    bezelBase += vec3(0.08 * rim);

    // Subtle bloom spill from CRT screen onto inner bezel
    vec2 clampedUv = clamp(crtUv, 0.0, 1.0);
    vec3 edgeBloom = texture(uBloomTex, clampedUv).rgb;
    float spill = exp(-glassDist * 0.075) * 0.42;
    outCol = bezelBase + edgeBloom * spill;
  }

  // Inside the CRT Glass
  if (glassDist < 0.0) {
    // Gentle barrel curvature
    vec2 c = crtUv * 2.0 - 1.0;
    float r2 = dot(c, c);
    vec2 curved = crtUv + c * r2 * 0.026;

    // Screen-space shockwave displacement from bombs / explosions
    vec2 waveOffset = vec2(0.0);
    for (int i = 0; i < 4; i++) {
      vec4 sw = uShockwaves[i];
      if (sw.w > 0.001) {
        vec2 d = curved - sw.xy;
        d.x *= (uScreenRect.z * uResolution.x) / max(1.0, uScreenRect.w * uResolution.y);
        float dist = length(d);
        float ring = exp(-pow((dist - sw.z) * 14.0, 2.0));
        waveOffset += normalize(d + vec2(1e-5)) * ring * sw.w * 0.022;
      }
    }

    vec2 sampleUv = curved + waveOffset;
    vec3 col = vec3(0.0);
    if (sampleUv.x >= 0.0 && sampleUv.x <= 1.0 && sampleUv.y >= 0.0 && sampleUv.y <= 1.0) {
      vec3 sceneCol = texture(uSceneTex, sampleUv).rgb;
      vec3 bloomCol = texture(uBloomTex, sampleUv).rgb;
      col = sceneCol + bloomCol * 0.72;

      // Subtle CRT scanlines aligned to 200 vertical pixel rows
      float scan = sin(sampleUv.y * 200.0 * 3.14159265 * 2.0);
      col *= 0.94 + 0.06 * scan;

      // Delicate CRT glass vignette + top-left subtle glass sheen
      float vig = 1.0 - r2 * 0.14;
      float sheen = smoothstep(0.6, -0.8, c.x + c.y) * 0.032;
      col = col * vig + vec3(sheen);

      // Explosion/death white flash
      col = mix(col, vec3(1.0), clamp(uFlash, 0.0, 0.85));
    }

    // Smooth anti-aliased inner glass mask
    float innerMask = smoothstep(0.0, -2.0, glassDist);
    outCol = mix(outCol, col, innerMask);
  }

  fragColor = vec4(outCol, 1.0);
}
`;

export class HybridRenderer {
  constructor(glCanvas) {
    this.glCanvas = glCanvas;
    this.dpr = Math.min(2, window.devicePixelRatio || 1);
    this.viewW = 1280;
    this.viewH = 720;

    // 1. Chunky 320x200 pixel canvas
    this.pixelCanvas = document.createElement('canvas');
    this.pixelCanvas.width = PX_W;
    this.pixelCanvas.height = PX_H;
    this.pxCtx = this.pixelCanvas.getContext('2d');
    this.pxCtx.imageSmoothingEnabled = false;

    // 2. High-res impossible-80s parallax canvas
    this.bgCanvas = document.createElement('canvas');
    this.bgCanvas.width = BG_W;
    this.bgCanvas.height = BG_H;
    this.bgCtx = this.bgCanvas.getContext('2d');

    // Deep parallax procedural state & pixelated 320x200 biome midground
    this.stars = this._createStars(145);
    this.megas = this._createMegastructures();
    this.bgParallax = new BackgroundParallax();

    // Shockwaves & monitor spring physics
    this.shockwaves = [];
    this.shakeX = 0;
    this.shakeY = 0;
    this.shakeVelX = 0;
    this.shakeVelY = 0;
    this.tilt = 0;
    this.tiltVel = 0;
    this.flash = 0;

    // Initialize WebGL2
    this.gl = glCanvas.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance' });
    if (this.gl) {
      this._initGL();
    } else {
      // Fallback 2D context if WebGL2 unavailable
      this.fallbackCtx = glCanvas.getContext('2d');
    }
  }

  _createStars(count) {
    const list = [];
    for (let i = 0; i < count; i++) {
      list.push({
        x: Math.random() * BG_W,
        y: Math.random() * BG_H,
        z: 0.15 + Math.random() * 0.85,
        size: Math.random() < 0.2 ? 2 : 1,
        twinkle: Math.random() * Math.PI * 2,
      });
    }
    return list;
  }

  _createMegastructures() {
    // Rotating 3D wireframe monoliths & orbital rings drifting in deep space
    const octaVerts = [
      [0, -1.25, 0], [1, 0, 0], [0, 0, 1], [-1, 0, 0], [0, 0, -1], [0, 1.25, 0],
    ];
    const octaEdges = [
      [0, 1], [0, 2], [0, 3], [0, 4],
      [5, 1], [5, 2], [5, 3], [5, 4],
      [1, 2], [2, 3], [3, 4], [4, 1],
    ];

    const ringVerts = [];
    const ringEdges = [];
    const segs = 14;
    for (let i = 0; i < segs; i++) {
      const a = (i / segs) * Math.PI * 2;
      ringVerts.push([Math.cos(a) * 1.35, Math.sin(a) * 1.35, 0]);
      ringEdges.push([i, (i + 1) % segs]);
    }
    for (let i = 0; i < segs; i++) {
      const a = (i / segs) * Math.PI * 2;
      ringVerts.push([Math.cos(a) * 0.9, Math.sin(a) * 0.9, 0.18]);
      ringEdges.push([segs + i, segs + ((i + 1) % segs)]);
      if (i % 2 === 0) ringEdges.push([i, segs + i]);
    }

    return [
      {
        x: 240, y: 180, scale: 95, speed: 0.055,
        rx: 0.4, ry: 0.2, rz: 0.15,
        vrx: 0.14, vry: 0.22, vrz: 0.07,
        alpha: 0.11,
        verts: ringVerts, edges: ringEdges,
      },
      {
        x: 680, y: 155, scale: 58, speed: 0.08,
        rx: 0.2, ry: 0.6, rz: 0.3,
        vrx: -0.18, vry: 0.28, vrz: 0.12,
        alpha: 0.12,
        verts: octaVerts, edges: octaEdges,
      },
      {
        x: 920, y: 260, scale: 42, speed: 0.11,
        rx: 0.7, ry: 0.1, rz: 0.5,
        vrx: 0.25, vry: -0.15, vrz: 0.19,
        alpha: 0.09,
        verts: octaVerts, edges: octaEdges,
      },
    ];
  }

  _compile(type, src) {
    const gl = this.gl;
    const sh = gl.createShader(type);
    gl.shaderSource(sh, src);
    gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
      throw new Error(gl.getShaderInfoLog(sh));
    }
    return sh;
  }

  _program(vsSrc, fsSrc) {
    const gl = this.gl;
    const p = gl.createProgram();
    gl.attachShader(p, this._compile(gl.VERTEX_SHADER, vsSrc));
    gl.attachShader(p, this._compile(gl.FRAGMENT_SHADER, fsSrc));
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
      throw new Error(gl.getProgramInfoLog(p));
    }
    return p;
  }

  _makeTexture(w, h, filter) {
    const gl = this.gl;
    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    return tex;
  }

  _makeFBO(w, h, filter) {
    const gl = this.gl;
    const tex = this._makeTexture(w, h, filter);
    const fbo = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
    return { fbo, tex, w, h };
  }

  _initGL() {
    const gl = this.gl;
    this.progScene = this._program(VERT_QUAD, FRAG_SCENE);
    this.progBright = this._program(VERT_QUAD, FRAG_BRIGHT);
    this.progBlur = this._program(VERT_QUAD, FRAG_BLUR);
    this.progFinal = this._program(VERT_QUAD, FRAG_FINAL);

    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);

    this.vao = gl.createVertexArray();
    gl.bindVertexArray(this.vao);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

    // Canvas textures: bg is LINEAR (smooth high-res parallax), px is NEAREST (chunky 320x200!)
    this.bgTex = this._makeTexture(BG_W, BG_H, gl.LINEAR);
    this.pxTex = this._makeTexture(PX_W, PX_H, gl.NEAREST);

    // Offscreen FBOs at 960x600 scene + 480x300 bloom
    this.sceneFBO = this._makeFBO(BG_W, BG_H, gl.LINEAR);
    this.bloomA = this._makeFBO(BG_W / 2, BG_H / 2, gl.LINEAR);
    this.bloomB = this._makeFBO(BG_W / 2, BG_H / 2, gl.LINEAR);
  }

  resize(viewW, viewH) {
    this.viewW = Math.max(1, viewW);
    this.viewH = Math.max(1, viewH);
    this.dpr = Math.min(2, window.devicePixelRatio || 1);
    this.glCanvas.width = Math.max(1, Math.floor(this.viewW * this.dpr));
    this.glCanvas.height = Math.max(1, Math.floor(this.viewH * this.dpr));
  }

  addShake(impulseX, impulseY, tiltImpulse = 0) {
    this.shakeVelX += impulseX;
    this.shakeVelY += impulseY;
    this.tiltVel += tiltImpulse;
  }

  addFlash(amount) {
    this.flash = Math.min(0.85, Math.max(this.flash, amount));
  }

  triggerShockwave(px, py, strength = 1.0) {
    if (this.shockwaves.length >= 4) this.shockwaves.shift();
    this.shockwaves.push({
      u: px / PX_W,
      v: 1.0 - py / PX_H,
      r: 0.02,
      life: 0,
      maxLife: 0.42,
      strength,
    });
  }

  updateFX(dt, thrustShake = 0) {
    // Damped spring physics for the physical CRT monitor shake!
    const stiffness = 240;
    const damping = 16;
    const fx = -stiffness * this.shakeX - damping * this.shakeVelX;
    const fy = -stiffness * this.shakeY - damping * this.shakeVelY;
    this.shakeVelX += fx * dt;
    this.shakeVelY += fy * dt;
    this.shakeX += this.shakeVelX * dt;
    this.shakeY += this.shakeVelY * dt;

    // Continuous high-frequency thrust vibration + micro-tilt shudder
    if (thrustShake > 0) {
      this.shakeX += (Math.random() - 0.5) * thrustShake * 3.6;
      this.shakeY += (Math.random() - 0.5) * thrustShake * 3.0;
      this.tilt += (Math.random() - 0.5) * thrustShake * 0.0022;
    }

    const ft = -260 * this.tilt - 18 * this.tiltVel;
    this.tiltVel += ft * dt;
    this.tilt += this.tiltVel * dt;

    this.flash = Math.max(0, this.flash - dt * 3.8);

    for (let i = this.shockwaves.length - 1; i >= 0; i--) {
      const s = this.shockwaves[i];
      s.life += dt;
      s.r += dt * 1.35;
      if (s.life >= s.maxLife) this.shockwaves.splice(i, 1);
    }
  }

  /**
   * Current CRT glass rectangle in CSS viewport pixels (including monitor shake!).
   */
  getScreenRect() {
    const padX = Math.max(28, this.viewW * 0.055);
    const padTop = Math.max(24, this.viewH * 0.05);
    const padBottom = Math.max(48, this.viewH * 0.095);
    const availW = Math.max(200, this.viewW - padX * 2);
    const availH = Math.max(140, this.viewH - padTop - padBottom);

    const aspect = 16 / 10; // Authentic 320x200 chunky pixel aspect (1.6)
    let w = availW;
    let h = w / aspect;
    if (h > availH) {
      h = availH;
      w = h * aspect;
    }

    const x = (this.viewW - w) * 0.5 + this.shakeX;
    const y = padTop + (availH - h) * 0.5 + this.shakeY;
    return { x, y, w, h, tilt: this.tilt };
  }

  /**
   * Render the impossible-in-the-80s multi-layer high-res parallax into bgCanvas.
   * Supports 5 distinct biomes: 'flora', 'cavern', 'debris', 'base', 'bedroom'.
   */
  renderParallax(time, scrollDist, speedFactor, biome = 'base') {
    const ctx = this.bgCtx;

    // 1. Sky / Room Backdrop Gradient
    const bgGrad = ctx.createLinearGradient(0, 0, 0, BG_H);
    if (biome === 'bedroom') {
      bgGrad.addColorStop(0, '#070709');
      bgGrad.addColorStop(0.55, '#0e0e12');
      bgGrad.addColorStop(1, '#16161b');
    } else if (biome === 'flora') {
      bgGrad.addColorStop(0, '#030305');
      bgGrad.addColorStop(0.6, '#0a0a0e');
      bgGrad.addColorStop(1, '#141418');
    } else {
      bgGrad.addColorStop(0, '#020203');
      bgGrad.addColorStop(0.65, '#070709');
      bgGrad.addColorStop(1, '#0d0d10');
    }
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, BG_W, BG_H);

    // 2. Depth Stars (or glowing glow-in-the-dark ceiling stickers in bedroom)
    const stretch = Math.max(0, speedFactor - 1.0) * 14;
    if (biome !== 'bedroom') {
      for (let i = 0; i < this.stars.length; i++) {
        const s = this.stars[i];
        const sx = ((s.x - scrollDist * s.z * (biome === 'debris' ? 0.65 : 0.48)) % BG_W + BG_W) % BG_W;
        const tw = 0.55 + 0.45 * Math.sin(time * (1.5 + s.z * 2) + s.twinkle);
        const bright = Math.floor((80 + 165 * s.z) * tw);
        ctx.fillStyle = `rgb(${bright},${bright},${bright})`;
        const len = s.size + stretch * s.z;
        ctx.fillRect(sx, s.y, len, s.size);
      }
    }

    // 3. Biome-specific sky 3D wireframes
    if (biome !== 'flora' && biome !== 'bedroom') {
      // 3D Wireframe Megastructures / Asteroids
      ctx.save();
      ctx.lineWidth = biome === 'debris' ? 1.5 : 1.25;
      for (let i = 0; i < this.megas.length; i++) {
        const m = this.megas[i];
        const mx = (((m.x - scrollDist * m.speed * 3) % (BG_W + 300)) + BG_W + 300) % (BG_W + 300) - 150;
        const rx = m.rx + time * m.vrx;
        const ry = m.ry + time * m.vry;
        const rz = m.rz + time * m.vrz;

        const proj = m.verts.map(([vx, vy, vz]) => {
          let y1 = vy * Math.cos(rx) - vz * Math.sin(rx);
          let z1 = vy * Math.sin(rx) + vz * Math.cos(rx);
          let x2 = vx * Math.cos(ry) + z1 * Math.sin(ry);
          let z2 = -vx * Math.sin(ry) + z1 * Math.cos(ry);
          let x3 = x2 * Math.cos(rz) - y1 * Math.sin(rz);
          let y3 = x2 * Math.sin(rz) + y1 * Math.cos(rz);
          const persp = 3.2 / (3.2 + z2);
          return [mx + x3 * m.scale * persp, m.y + y3 * m.scale * persp];
        });

        ctx.strokeStyle = `rgba(220,220,232,${biome === 'debris' ? m.alpha * 1.6 : m.alpha})`;
        ctx.beginPath();
        for (let e = 0; e < m.edges.length; e++) {
          const [a, b] = m.edges[e];
          ctx.moveTo(proj[a][0], proj[a][1]);
          ctx.lineTo(proj[b][0], proj[b][1]);
        }
        ctx.stroke();
      }
      ctx.restore();
    }

    // 4. Drifting volumetric haze bands
    ctx.save();
    for (let b = 0; b < 3; b++) {
      const bx = (((b * 420 - scrollDist * (0.14 + b * 0.05) * 3) % (BG_W + 500)) + BG_W + 500) % (BG_W + 500) - 250;
      const by = 140 + b * 110 + Math.sin(time * 0.4 + b) * 18;
      const grad = ctx.createRadialGradient(bx, by, 10, bx, by, 210);
      grad.addColorStop(0, biome === 'bedroom' ? 'rgba(255,255,255,0.035)' : 'rgba(255,255,255,0.055)');
      grad.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.ellipse(bx, by, 260, 75, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // 5. Crisp Pixel-Locked 320x200 Bayer-Dithered Biome Midground blitted at 3x (960x600)
    if (biome !== 'victory') {
      const midCanvas = this.bgParallax.render(scrollDist, time, biome);
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(midCanvas, 0, 0, BG_W, BG_H);
      ctx.restore();
    }
  }


  renderPresent(time, thrustLevel = 0, lowFuelPulse = 0) {
    const rect = this.getScreenRect();

    if (!this.gl) {
      const ctx = this.fallbackCtx;
      ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
      ctx.fillStyle = '#050506';
      ctx.fillRect(0, 0, this.viewW, this.viewH);
      ctx.drawImage(this.bgCanvas, rect.x, rect.y, rect.w, rect.h);
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(this.pixelCanvas, rect.x, rect.y, rect.w, rect.h);
      return rect;
    }

    const gl = this.gl;
    gl.bindVertexArray(this.vao);

    // Upload canvas frames
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.bgTex);
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, gl.RGBA, gl.UNSIGNED_BYTE, this.bgCanvas);

    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, this.pxTex);
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, gl.RGBA, gl.UNSIGNED_BYTE, this.pixelCanvas);

    // Pass 1: Composite bg + 320x200 into sceneFBO
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.sceneFBO.fbo);
    gl.viewport(0, 0, this.sceneFBO.w, this.sceneFBO.h);
    gl.useProgram(this.progScene);
    gl.uniform1i(gl.getUniformLocation(this.progScene, 'uBgTex'), 0);
    gl.uniform1i(gl.getUniformLocation(this.progScene, 'uPxTex'), 1);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

    // Pass 2: Extract bright pixels -> bloomA
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.bloomA.fbo);
    gl.viewport(0, 0, this.bloomA.w, this.bloomA.h);
    gl.useProgram(this.progBright);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.sceneFBO.tex);
    gl.uniform1i(gl.getUniformLocation(this.progBright, 'uTex'), 0);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

    // Pass 3: Separable Gaussian Blur (2 iterations for lush bloom)
    gl.useProgram(this.progBlur);
    const uBlurTex = gl.getUniformLocation(this.progBlur, 'uTex');
    const uBlurDir = gl.getUniformLocation(this.progBlur, 'uDir');
    gl.uniform1i(uBlurTex, 0);

    for (let iter = 0; iter < 2; iter++) {
      const spread = iter === 0 ? 1.15 : 2.1;
      gl.bindFramebuffer(gl.FRAMEBUFFER, this.bloomB.fbo);
      gl.bindTexture(gl.TEXTURE_2D, this.bloomA.tex);
      gl.uniform2f(uBlurDir, spread / this.bloomA.w, 0);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

      gl.bindFramebuffer(gl.FRAMEBUFFER, this.bloomA.fbo);
      gl.bindTexture(gl.TEXTURE_2D, this.bloomB.tex);
      gl.uniform2f(uBlurDir, 0, spread / this.bloomA.h);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }

    // Pass 4: Final CRT + Monitor Bezel + Shockwaves to default framebuffer
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, this.glCanvas.width, this.glCanvas.height);
    gl.useProgram(this.progFinal);

    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.sceneFBO.tex);
    gl.uniform1i(gl.getUniformLocation(this.progFinal, 'uSceneTex'), 0);

    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, this.bloomA.tex);
    gl.uniform1i(gl.getUniformLocation(this.progFinal, 'uBloomTex'), 1);

    gl.uniform2f(gl.getUniformLocation(this.progFinal, 'uResolution'), this.glCanvas.width, this.glCanvas.height);

    // Convert CSS rect (top-left origin) to normalized GL coordinates (bottom-left origin)
    const rx = rect.x / this.viewW;
    const rw = rect.w / this.viewW;
    const rh = rect.h / this.viewH;
    const ry = 1.0 - (rect.y + rect.h) / this.viewH;
    gl.uniform4f(gl.getUniformLocation(this.progFinal, 'uScreenRect'), rx, ry, rw, rh);

    gl.uniform1f(gl.getUniformLocation(this.progFinal, 'uTilt'), this.tilt);
    gl.uniform1f(gl.getUniformLocation(this.progFinal, 'uTime'), time);
    gl.uniform1f(gl.getUniformLocation(this.progFinal, 'uFlash'), this.flash);
    gl.uniform1f(gl.getUniformLocation(this.progFinal, 'uThrustLevel'), thrustLevel);
    gl.uniform1f(gl.getUniformLocation(this.progFinal, 'uLowFuelPulse'), lowFuelPulse);

    const swFlat = new Float32Array(16);
    for (let i = 0; i < 4; i++) {
      const s = this.shockwaves[i];
      if (s) {
        const fade = 1.0 - s.life / s.maxLife;
        swFlat[i * 4 + 0] = s.u;
        swFlat[i * 4 + 1] = s.v;
        swFlat[i * 4 + 2] = s.r;
        swFlat[i * 4 + 3] = s.strength * fade;
      }
    }
    gl.uniform4fv(gl.getUniformLocation(this.progFinal, 'uShockwaves'), swFlat);

    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    return rect;
  }
}
