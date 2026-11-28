// Entry point: wires HybridRenderer, FourthWallFX, LofiSynthAudio, KestrelGame, and bezel controls.

import { LofiSynthAudio } from './audio.js';
import { FourthWallFX } from './fx.js';
import { KestrelGame } from './game.js';
import { HybridRenderer } from './renderer.js';

const glCanvas = document.getElementById('gl-canvas');
const fxCanvas = document.getElementById('fx-canvas');
const btnMusic = document.getElementById('btn-music');
const btnMute = document.getElementById('btn-mute');
const btnPause = document.getElementById('btn-pause');

const params = new URLSearchParams(window.location.search);
const cheatMode = params.get('cheat') === 'true';

const renderer = new HybridRenderer(glCanvas);
const fx = new FourthWallFX(fxCanvas);
const audio = new LofiSynthAudio();
const game = new KestrelGame(renderer, fx, audio, { cheatMode });

function handleResize() {
  const w = window.innerWidth;
  const h = window.innerHeight;
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  renderer.resize(w, h);
  fx.resize(w, h, dpr);
}
window.addEventListener('resize', handleResize);
handleResize();

function syncButtons() {
  btnMusic.textContent = audio.musicEnabled ? 'MUS: ON' : 'MUS: OFF';
  btnMusic.classList.toggle('off', !audio.musicEnabled);
  btnMute.textContent = audio.muted ? 'SFX: OFF' : 'SFX: ON';
  btnMute.classList.toggle('off', audio.muted);
  btnPause.textContent = game.state === 'paused' ? 'RESUME' : 'PAUSE';
}

function toggleMute() {
  audio.unlock();
  audio.setMuted(!audio.muted);
  syncButtons();
}

function toggleMusic() {
  audio.unlock();
  audio.setMusicEnabled(!audio.musicEnabled);
  syncButtons();
}

btnMusic.addEventListener('click', (e) => {
  e.stopPropagation();
  toggleMusic();
});

btnMute.addEventListener('click', (e) => {
  e.stopPropagation();
  toggleMute();
});

btnPause.addEventListener('click', (e) => {
  e.stopPropagation();
  if (game.state === 'playing') game.state = 'paused';
  else if (game.state === 'paused') game.state = 'playing';
  syncButtons();
});

window.addEventListener('keydown', (e) => {
  if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) {
    e.preventDefault();
  }
  audio.unlock();
  if (e.code === 'KeyM') {
    toggleMute();
    return;
  }
  if (e.code === 'KeyN') {
    toggleMusic();
    return;
  }
  game.onKeyDown(e.code);
  syncButtons();
});

window.addEventListener('keyup', (e) => {
  game.onKeyUp(e.code);
});

glCanvas.addEventListener('pointerdown', () => {
  audio.unlock();
  if (game.state === 'title') {
    game.startIntroOrGame();
    syncButtons();
  } else if (game.state === 'intro') {
    game.skipIntro();
    syncButtons();
  } else if (game.state === 'gameover' || game.state === 'victory') {
    game.startNewGame();
    syncButtons();
  }
});

// Fixed-clamped frame loop
let lastTime = performance.now();
function frame(now) {
  const dt = Math.min(0.04, Math.max(0.001, (now - lastTime) / 1000));
  lastTime = now;

  const rect = renderer.getScreenRect();
  game.update(dt, rect);

  // 1. Render impossible-80s high-res parallax background for current level biome
  const levelInfo = game.world.getLevelInfoAt(game.world.scrollDist);
  const bgBiome = game.state === 'victory' ? 'victory' : levelInfo.level.biome;
  renderer.renderParallax(game.time, game.world.scrollDist, game.speedFactor, bgBiome);

  // 2. Render chunky 320x200 VGA foreground + HUD
  game.renderPixelLayer(renderer.pxCtx);

  // 3. Composite + WebGL2 Bloom + Shockwaves + CRT Bezel
  const thrustGlow = game.state === 'playing' && game.player.alive
    ? (game._isAccelerating() ? 1.0 : game._isClimbing() ? 0.5 : 0.15)
    : 0;
  const lowFuelPulse = game.state === 'playing' && game.fuel < 22
    ? 0.5 + 0.5 * Math.sin(game.time * 12)
    : 0;
  const presentedRect = renderer.renderPresent(game.time, thrustGlow, lowFuelPulse);

  // 4. Render 4th-wall spillover sparks, shards, shockwaves & smoke outside the CRT screen!
  fx.render(presentedRect);

  requestAnimationFrame(frame);
}

syncButtons();
const victoryMode = params.get('victory');
if (victoryMode === '1' || victoryMode === 'finale') {
  game.score = 42500;
  game._triggerCampaignVictory(renderer.getScreenRect());
  if (victoryMode === 'finale') {
    game.victoryTimer = 27.5;
  }
}
requestAnimationFrame(frame);
