// Core Game Simulation & 320x200 Rendering Loop for KESTREL // 320

import { drawPixelText } from './font.js';
import {
  drawSprite,
  SPRITE_BOMB,
  SPRITE_LIFE_ICON,
  SPRITE_MEGA_BOMB,
  SPRITE_PWR_DOUBLE,
  SPRITE_PWR_LASER,
  SPRITE_PWR_LIFE,
  SPRITE_PWR_MEGABOMB,
  SPRITE_PWR_TRIPLE,
} from './sprites.js';
import { drawShip3D } from './ship3d.js';
import { drawBoss3D, drawEnemy3D } from './models3d.js';
import { ForegroundParallax } from './foreground.js';
import { LEVELS } from './levels.js';
import { HUD_H, TOTAL_CAMPAIGN_LENGTH, WORLD_H, WORLD_W, World } from './world.js';

const HIGHSCORE_KEY = 'kestrel320_highscore_v1';
const MAXLEVEL_KEY = 'kestrel320_maxlevel_v1';

const STORY_BRIEFING = [
  { text: 'THE YEAR IS 1999.', y: 51, color: '#ffffff' },
  { text: 'MONOLITH PRIME HAS KIDNAPPED', y: 63, color: '#dcdce6' },
  { text: 'THE EMPRESS INGRID OF EARTH REALM.', y: 71, color: '#dcdce6' },
  { text: 'ONLY BRAVE PLAYER 1 CAN INFILTRATE', y: 83, color: '#dcdce6' },
  { text: 'THE HEAVILY FORTIFIED PLANET XENOS...', y: 91, color: '#dcdce6' },
  { text: 'AND BRING HER BACK BEFORE THE POWER VACUUM', y: 103, color: '#ffffff' },
  { text: 'LEFT BY HER EMPTY THRONE CONSUMES ALL WORLDS.', y: 111, color: '#ffffff' },
];
const STORY_TOTAL_CHARS = STORY_BRIEFING.reduce((acc, row) => acc + row.text.length, 0);

const VICTORY_CREDITS = [
  { text: '-- A KESTREL INTERACTIVE ENTERTAINMENT --', color: '#ffffff' },
  { text: '-- AAAA+ MONOCHROME BLOCKBUSTER UNIT --', color: '#b4b4be' },
  { text: '', color: '#ffffff' },
  { text: 'EXECUTIVE LEADERSHIP', color: '#ffffff' },
  { text: 'EXECUTIVE PRODUCER ......... BRADFORD STERLING III', color: '#dcdce6' },
  { text: 'CO-EXECUTIVE PRODUCER ...... CHADWICK VANCE-HOLT', color: '#dcdce6' },
  { text: 'VP STRATEGIC TELEMETRY ..... VERONICA SYNERGY', color: '#dcdce6' },
  { text: 'ASSOCIATE LINE PRODUCER .... MILDRED CRUMP', color: '#dcdce6' },
  { text: '', color: '#ffffff' },
  { text: 'FINANCE & GALACTIC TREASURY', color: '#ffffff' },
  { text: 'CHIEF FINANCIAL OFFICER .... BARTHOLOMEW PENNYWISE', color: '#dcdce6' },
  { text: 'VP OF SPACE-FUEL BUDGETS ... GORDON LEDGER', color: '#dcdce6' },
  { text: 'SENIOR EXCEL ARCHITECT ..... TREVOR PIVOT', color: '#dcdce6' },
  { text: 'INTERPLANETARY TAX AUDITOR . EVELYN ABACUS', color: '#dcdce6' },
  { text: 'PETTY CASH CUSTODIAN ....... BERNIE RECEIPTS', color: '#dcdce6' },
  { text: '', color: '#ffffff' },
  { text: 'NARRATIVE & ROYAL PROTOCOL', color: '#ffffff' },
  { text: 'DIRECTOR OF 4-LINE LORE .... H. G. BROMLEY', color: '#dcdce6' },
  { text: 'EMPRESS DIALOGUE WRITER .... CASSANDRA QUILL', color: '#dcdce6' },
  { text: 'POWER VACUUM CONSULTANT .... LORD THRONEWORTH', color: '#dcdce6' },
  { text: '', color: '#ffffff' },
  { text: 'ENVIRONMENT & WORLD ART', color: '#ffffff' },
  { text: 'LEAD ENVIRONMENT ARTIST .... MARCUS MOSSWOOD', color: '#dcdce6' },
  { text: 'SENIOR ORCHID SCULPTOR ..... PETRA PETALSON', color: '#dcdce6' },
  { text: 'CANOPY FOLIAGE RIGGING ..... FERNANDO FRONDS', color: '#dcdce6' },
  { text: 'CAVERN STALACTITE CURATOR .. CRYSTAL SHARD', color: '#dcdce6' },
  { text: 'PRINCIPAL SPACE CRANE ART .. WELDON GIRDER', color: '#dcdce6' },
  { text: 'HOIST CHAIN LINK POLISHER .. RUSTY SHACKLE', color: '#dcdce6' },
  { text: 'JUNIOR BUNTING DESIGNER .... PIPPA PENNANT', color: '#dcdce6' },
  { text: 'HEAD OF LEGO BRICK LORE .... BRICKSON STUDS', color: '#dcdce6' },
  { text: '', color: '#ffffff' },
  { text: '3D GRAPHICS & SHADER DIVISION', color: '#ffffff' },
  { text: '3D WIREFRAME ARCHITECT ..... POLYGON MCEDGE', color: '#dcdce6' },
  { text: 'CEL-HALFTONE GURU .......... RASTER VON PIXEL', color: '#dcdce6' },
  { text: 'CHIEF BAYER MATRIX OFFICER . DOTTY DITHERMAN', color: '#dcdce6' },
  { text: '4TH-WALL SHARD SUPERVISOR .. GLASSY BEZELMAN', color: '#dcdce6' },
  { text: 'WEIRD SPACE FIREWORKS LEAD . BLAZE SPARKLETON', color: '#dcdce6' },
  { text: 'SUB-PIXEL CRT CURVATURE .... BENDY SCANLINE', color: '#dcdce6' },
  { text: '', color: '#ffffff' },
  { text: 'AUDIO & SYNTHESIS FOLEY', color: '#ffffff' },
  { text: 'DIRECTOR OF LO-FI AUDIO .... SYNTHIA ADSR', color: '#dcdce6' },
  { text: 'LASER PEW ARTISAN .......... ZAPPY CHIRPS', color: '#dcdce6' },
  { text: 'LOWPASS THRUSTER RUMBLE .... BASSY SUBWOOFER', color: '#dcdce6' },
  { text: 'BLAST DOOR CLANK RECORDIST . ANVIL DROPPER', color: '#dcdce6' },
  { text: '', color: '#ffffff' },
  { text: 'QA, STUNTS & MORALE', color: '#ffffff' },
  { text: 'CRASH TEST FIGHTER PILOT ... DAREDEVIL DAN', color: '#dcdce6' },
  { text: 'CRUSHING DOOR TIMING QA .... SQUISHED STEVE', color: '#dcdce6' },
  { text: 'FUEL DRAIN CALIBRATION ..... EMPTY TANKINGTON', color: '#dcdce6' },
  { text: 'EMPRESS INGRID STUNT DOUBLE. LADY PIXELIA', color: '#dcdce6' },
  { text: 'MONOLITH PRIME MOTION CAP .. CUBE MCCUBE', color: '#dcdce6' },
  { text: 'CRAFT SERVICES & ESPRESSO .. BEAN BREWSTER', color: '#dcdce6' },
  { text: 'STUDIO MORALE OFFICER (DOG). SIR BARKS-A-LOT', color: '#dcdce6' },
  { text: '', color: '#ffffff' },
  { text: 'SPECIAL THANKS TO', color: '#ffffff' },
  { text: 'BRAVE PLAYER 1 ............. YOU HEROIC LEGEND', color: '#ffffff' },
  { text: 'AND THE EMPRESS INGRID ..... EARTH REALM SECURED', color: '#dcdce6' },
  { text: '', color: '#ffffff' },
  { text: '(C) 1999 EARTH REALM INTERACTIVE', color: '#9c9cae' },
];

const CREDITS_LINE_STEP = 10;
const CREDITS_WIN_TOP = 58;
const CREDITS_WIN_H = 120;
const CREDITS_SCROLL_SPEED = 20;
const CREDITS_END_T = (VICTORY_CREDITS.length * CREDITS_LINE_STEP + CREDITS_WIN_H) / CREDITS_SCROLL_SPEED;
const EARTH_RISE_START = CREDITS_END_T - 7.5;
const SHIP_EXIT_START = CREDITS_END_T - 3.6;
const FADE_START = CREDITS_END_T + 0.2;
const FLICKER_START = FADE_START + 1.2;
const VICTORY_RETURN_T = FLICKER_START + 0.75;

export class KestrelGame {
  constructor(renderer, fx, audio, options = {}) {
    this.renderer = renderer;
    this.fx = fx;
    this.audio = audio;
    this.cheatMode = Boolean(options.cheatMode);
    this.world = new World();

    this.state = 'title'; // 'title' | 'intro' | 'playing' | 'paused' | 'gameover' | 'victory'
    this.time = 0;
    this.introTimer = 0;
    this.introLastTickChars = 0;

    // Input state
    this.keys = new Set();
    this.bombLatch = false;
    this.fireCooldown = 0;

    // Player stats & 12-level campaign progression
    this.score = 0;
    this.highScore = Number(localStorage.getItem(HIGHSCORE_KEY) || 0);
    this.maxUnlockedLevel = Math.max(1, Math.min(LEVELS.length, Number(localStorage.getItem(MAXLEVEL_KEY) || 1)));
    this.selectedLevel = 1;
    this.nextExtraLifeScore = 6000;
    this.lives = 3;
    this.bombs = 5;
    this.fuel = 100;
    this.lowFuelTimer = 0;

    // Weapon & Mega Bomb upgrades
    this.weaponTier = 'single'; // 'single' | 'double' | 'triple'
    this.laserTimer = 0;
    this.laserActive = false;
    this.laserAudioTimer = 0;
    this.laserBossDmgAcc = 0;
    this.hasMegaBomb = false;

    // Player ship kinematics (in 320x200 space)
    this.player = {
      screenX: 64,
      targetScreenX: 64,
      y: 88,
      vy: 0,
      invuln: 0,
      respawnTimer: 0,
      alive: true,
      tiltState: 'level', // 'climb' | 'level' | 'dive'
      pitch: 0,
      roll: 0.44,
      yaw: -0.14,
    };

    // Projectiles, ship exhaust & victory fireworks
    this.bullets = [];
    this.playerBombs = [];
    this.exhaustParticles = [];
    this.victoryTimer = 0;
    this.victoryFlickerTriggered = false;
    this.titleFlickerTimer = 0;
    this.fireworks = [];
    this.fireworkSparks = [];
    this.fireworkSpawnTimer = 0;

    this.earthSprite = new Image();
    this.earthSprite.src = 'assets/sprites/bg_victory_earth.png';

    // Sector banner
    this.bannerText = '';
    this.bannerSub = '';
    this.bannerTimer = 0;
    this.lastAnnouncedSector = -1;

    // Camera / speed state
    this.baseScrollSpeed = 76; // px/s in 320x200 space
    this.scrollSpeed = 76;
    this.speedFactor = 1.0;

    // Biome-themed lighter near-field foreground parallax
    this.fgParallax = new ForegroundParallax();
  }

  onKeyDown(code) {
    this.keys.add(code);

    if (code === 'KeyP') {
      if (this.state === 'playing') this.state = 'paused';
      else if (this.state === 'paused') this.state = 'playing';
      return;
    }

    if (this.state === 'title' && this.cheatMode) {
      if (code === 'ArrowLeft' || code === 'KeyA') {
        this.selectedLevel = this.selectedLevel <= 1 ? LEVELS.length : this.selectedLevel - 1;
        this.world.reset(this.selectedLevel - 1);
        this.fgParallax.reset(LEVELS[this.selectedLevel - 1].biome);
        return;
      }
      if (code === 'ArrowRight' || code === 'KeyD') {
        this.selectedLevel = this.selectedLevel >= LEVELS.length ? 1 : this.selectedLevel + 1;
        this.world.reset(this.selectedLevel - 1);
        this.fgParallax.reset(LEVELS[this.selectedLevel - 1].biome);
        return;
      }
    }

    if (this.state === 'intro') {
      if (code === 'Space' || code === 'Enter' || code === 'KeyZ' || code === 'KeyJ' || code === 'Escape') {
        this.skipIntro();
      }
      return;
    }

    if (this.state === 'title' || this.state === 'gameover' || this.state === 'victory') {
      if ((this.state === 'gameover' || this.state === 'victory') && (code === 'Escape' || code === 'KeyT')) {
        this.audio.stopGameOverMarch();
        this.state = 'title';
        return;
      }
      if (code === 'Space' || code === 'Enter' || code === 'KeyZ' || code === 'KeyJ') {
        if (this.state === 'title') {
          this.startIntroOrGame();
        } else {
          this.startNewGame();
        }
      }
    }
  }

  onKeyUp(code) {
    this.keys.delete(code);
    if (
      code === 'ArrowDown' ||
      code === 'KeyS' ||
      code === 'KeyX' ||
      code === 'KeyK' ||
      code === 'KeyB' ||
      code === 'Enter'
    ) {
      this.bombLatch = false;
    }
  }

  startIntroOrGame() {
    this.audio.unlock();
    const startIdx = this.cheatMode
      ? Math.max(0, Math.min(LEVELS.length - 1, this.selectedLevel - 1))
      : 0;
    this.world.reset(startIdx);
    this.fgParallax.reset(LEVELS[startIdx].biome);
    this.fx.clear();

    this.state = 'intro';
    this.introTimer = 0;
    this.introLastTickChars = 0;
    this.audio.playSectorBanner();
    this.audio.setMusicState({
      playing: true,
      sector: LEVELS[startIdx].musicSector,
      speedMultiplier: 0.92,
      biome: LEVELS[startIdx].biome,
    });
  }

  skipIntro() {
    if (this.state !== 'intro') return;
    this.startNewGame();
  }

  startNewGame() {
    this.audio.unlock();
    this.audio.stopGameOverMarch();
    const startIdx = this.cheatMode
      ? Math.max(0, Math.min(LEVELS.length - 1, this.selectedLevel - 1))
      : 0;
    this.world.reset(startIdx);
    this.fx.clear();

    this.state = 'playing';
    this.score = 0;
    this.nextExtraLifeScore = 6000;
    this.lives = 3;
    this.bombs = 5;
    this.fuel = 100;
    this.lowFuelTimer = 0;

    this.weaponTier = 'single';
    this.laserTimer = 0;
    this.laserActive = false;
    this.laserAudioTimer = 0;
    this.laserBossDmgAcc = 0;
    this.hasMegaBomb = false;

    this.bullets = [];
    this.playerBombs = [];
    this.exhaustParticles = [];
    this.victoryTimer = 0;
    this.victoryFlickerTriggered = false;
    this.titleFlickerTimer = 0;
    this.fireworks = [];
    this.fireworkSparks = [];
    this.fireworkSpawnTimer = 0;

    this.player.screenX = 64;
    this.player.targetScreenX = 64;
    this.player.y = 84;
    this.player.vy = 0;
    this.player.invuln = 2.0;
    this.player.respawnTimer = 0;
    this.player.alive = true;

    const lvl = LEVELS[startIdx];
    this.fgParallax.reset(lvl.biome);
    this.lastAnnouncedSector = startIdx;
    this.showBanner(
      `LVL ${String(lvl.num).padStart(2, '0')} // ${lvl.name}`,
      `${String(lvl.num).padStart(2, '0')} OF 12 // ENGAGE`
    );
    this.audio.setMusicState({
      playing: true,
      sector: lvl.musicSector,
      speedMultiplier: 1.0,
      biome: lvl.biome,
    });
  }

  showBanner(title, sub) {
    this.bannerText = title;
    this.bannerSub = sub;
    this.bannerTimer = 2.6;
    this.audio.playSectorBanner();
  }

  _isClimbing() {
    return this.keys.has('KeyW') || this.keys.has('ArrowUp');
  }

  _isAccelerating() {
    return this.keys.has('KeyD') || this.keys.has('ArrowRight');
  }

  _isBraking() {
    return this.keys.has('KeyA') || this.keys.has('ArrowLeft');
  }

  _isFiring() {
    return this.keys.has('Space') || this.keys.has('KeyZ') || this.keys.has('KeyJ');
  }

  _isBombing() {
    return (
      this.keys.has('ArrowDown') ||
      this.keys.has('KeyS') ||
      this.keys.has('KeyX') ||
      this.keys.has('KeyK') ||
      this.keys.has('KeyB') ||
      this.keys.has('Enter')
    );
  }

  addScore(pts) {
    this.score += pts;
    if (this.score > this.highScore) {
      this.highScore = this.score;
      try {
        localStorage.setItem(HIGHSCORE_KEY, String(this.highScore));
      } catch {}
    }
    if (this.score >= this.nextExtraLifeScore) {
      this.lives = Math.min(6, this.lives + 1);
      this.nextExtraLifeScore += 10000;
      this.audio.playPowerup('life');
      this.world.addPopup(this.world.scrollDist + this.player.screenX, this.player.y - 10, '+1UP');
    }
  }

  update(dt, screenRect) {
    this.time += dt;

    if (this.state === 'title') {
      // Gentle attract-mode scrolling background
      if (this.titleFlickerTimer > 0) this.titleFlickerTimer = Math.max(0, this.titleFlickerTimer - dt);
      this.world.scrollDist += 48 * dt;
      this.world.ensureColumns(this.world.scrollDist + WORLD_W + 64);
      this.fgParallax.update(dt, 48, WORLD_W, this.world.getLevelInfoAt(this.world.scrollDist).level.biome);
      this.world.pruneBehind();
      this.renderer.updateFX(dt, 0);
      this.fx.update(dt);
      this.audio.updateThruster(false, false, false, false);
      return;
    }

    if (this.state === 'intro') {
      this.introTimer += dt;
      this.world.scrollDist += 48 * dt;
      this.world.ensureColumns(this.world.scrollDist + WORLD_W + 64);
      this.fgParallax.update(dt, 48, WORLD_W, this.world.getLevelInfoAt(this.world.scrollDist).level.biome);
      this.world.pruneBehind();
      this.renderer.updateFX(dt, 0);
      this.fx.update(dt);
      this.audio.updateThruster(false, false, false, false);

      const shownChars = Math.min(STORY_TOTAL_CHARS, Math.floor(this.introTimer * 52));
      if (shownChars > this.introLastTickChars + 2 && shownChars < STORY_TOTAL_CHARS) {
        this.introLastTickChars = shownChars;
        this.audio.playTypeTick();
      }
      if (this.introTimer >= 9.0) {
        this.skipIntro();
      }
      return;
    }

    if (this.state === 'paused') {
      this.audio.updateThruster(false, false, false, false);
      return;
    }

    if (this.state === 'victory') {
      this._updateVictory(dt, screenRect);
      return;
    }

    if (this.state === 'gameover') {
      this.world.scrollDist += 18 * dt;
      this.world.ensureColumns(this.world.scrollDist + WORLD_W + 64);
      this.world.pruneBehind();
      this.renderer.updateFX(dt, 0);
      this.fx.update(dt);
      this.audio.updateThruster(false, false, false, false);
      return;
    }

    // --- ACTIVE GAMEPLAY ---
    const levelInfo = this.world.getLevelInfoAt(this.world.scrollDist);
    const lvlIdx = levelInfo.index;
    const lvl = levelInfo.level;
    this.world.loopCount = 1 + Math.floor(lvlIdx / 4);

    const hasFuel = this.fuel > 0;
    const climbing = this._isClimbing() && hasFuel;
    const accelerating = this._isAccelerating() && hasFuel;
    const braking = this._isBraking();

    // Camera lag / X-nudge + scroll speed modulation
    let targetFactor = 1.0;
    let targetX = 64;
    if (accelerating && !braking) {
      targetFactor = 1.55;
      targetX = 102;
    } else if (braking && !accelerating) {
      targetFactor = 0.58;
      targetX = 38;
    }

    // Lock scroll smoothly when Boss enters arena!
    const boss = this.world.boss;
    const bossLocked = Boolean(boss && boss.locked);
    if (bossLocked) {
      targetFactor = 0.0;
      targetX = Math.min(targetX, 94);
    }

    this.speedFactor += (targetFactor - this.speedFactor) * Math.min(1, dt * 6.5);
    const levelSpeedScale = 1 + lvlIdx * 0.034;
    this.baseScrollSpeed = 66 * levelSpeedScale;
    this.scrollSpeed = this.baseScrollSpeed * this.speedFactor;

    // Advance world scroll
    if (!bossLocked) {
      this.world.scrollDist += this.scrollSpeed * dt;
    }
    this.world.ensureColumns(this.world.scrollDist + WORLD_W + 64);

    // Check Campaign Victory (reached end of Level 12 with Monolith Prime defeated)
    if (this.world.scrollDist >= TOTAL_CAMPAIGN_LENGTH - 80 && !this.world.boss) {
      this._triggerCampaignVictory(screenRect);
      return;
    }

    // Check Level Transitions (Levels 1..12)
    const nextInfo = this.world.getLevelInfoAt(this.world.scrollDist);
    if (nextInfo.index !== this.lastAnnouncedSector && !bossLocked) {
      this.lastAnnouncedSector = nextInfo.index;
      const clearedLvl = nextInfo.level.num;
      if (clearedLvl > this.maxUnlockedLevel) {
        this.maxUnlockedLevel = clearedLvl;
        try {
          localStorage.setItem(MAXLEVEL_KEY, String(this.maxUnlockedLevel));
        } catch {}
      }
      this.fuel = Math.min(100, this.fuel + 6);
      this.addScore(500);
      this.audio.playFuelPickup();
      this.showBanner(
        `LVL ${String(nextInfo.level.num).padStart(2, '0')} // ${nextInfo.level.name}`,
        `${String(nextInfo.level.num).padStart(2, '0')} OF 12 // +500 CLEAR BONUS`
      );
    }
    if (this.bannerTimer > 0) this.bannerTimer = Math.max(0, this.bannerTimer - dt);

    // Update audio state (look ahead by viewport width so abyss ease-in begins exiting Level 4)
    const audioBiomeInfo = this.world.getLevelInfoAt(this.world.scrollDist + WORLD_W);
    this.audio.setMusicState({
      playing: true,
      sector: nextInfo.level.musicSector,
      speedMultiplier: this.speedFactor,
      biome: nextInfo.level.biome,
      vastAbyss: audioBiomeInfo.level.biome === 'debris',
    });

    // Update Player Ship
    this._updatePlayer(dt, climbing, accelerating, braking, screenRect);

    // Trigger authored spawns & update entities
    this.world.triggerAuthoredSpawns();
    this._updateEnemies(dt, screenRect);
    this._updateBoss(dt, screenRect);
    this._updateProjectiles(dt, screenRect);
    this._updateParticlesAndPopups(dt);

    // Near-field lighter biome parallax (trees/orchids, rigging/chains, bedroom bunting)
    this.fgParallax.update(dt, bossLocked ? 0 : this.scrollSpeed, WORLD_W, nextInfo.level.biome);

    this.world.pruneBehind();

    // Thrust, laser & speed shaky camera!
    const thrustShake = this.player.alive
      ? (accelerating ? 1.55 : 0) + (climbing ? 0.35 : 0) + (this.laserActive ? 0.55 : 0)
      : 0;
    this.renderer.updateFX(dt, thrustShake);
    this.fx.update(dt);
  }

  _updatePlayer(dt, climbing, accelerating, braking, screenRect) {
    const p = this.player;

    if (!p.alive) {
      this.audio.updateThruster(false, false, false, false);
      p.respawnTimer -= dt;
      if (p.respawnTimer <= 0) {
        if (this.lives > 0) {
          this._respawnPlayer();
        } else {
          this.state = 'gameover';
          this.audio.stopMusic();
          this.audio.playGameOverMarch();
        }
      }
      return;
    }

    if (p.invuln > 0) p.invuln = Math.max(0, p.invuln - dt);

    // Thrust-only fuel consumption (gliding & air-braking burn ZERO fuel!)
    const hasFuel = this.fuel > 0;
    const isThrusting = hasFuel && (climbing || accelerating);
    const burnRate = isThrusting
      ? (climbing && accelerating ? 12.6 : climbing ? 7.8 : 7.2)
      : 0;
    this.fuel = Math.max(0, this.fuel - burnRate * dt);

    if (this.fuel > 0 && this.fuel < 25) {
      this.lowFuelTimer -= dt;
      if (this.lowFuelTimer <= 0) {
        this.lowFuelTimer = 0.55;
        this.audio.playLowFuelBeep();
      }
    }

    // Horizontal camera lag spring
    let desiredX = 64;
    if (accelerating && !braking) desiredX = 102;
    else if (braking && !accelerating) desiredX = 38;
    p.screenX += (desiredX - p.screenX) * Math.min(1, dt * 4.8);

    // Vertical physics: Hold thrust button to climb, release to glide/descend (saves fuel!)
    if (climbing && this.fuel > 0) {
      // Snappy recovery when pulling out of a dive
      const lift = p.vy > 0 ? 455 : 350;
      p.vy -= lift * dt;
      if (p.vy < -86) p.vy = -86;
      p.tiltState = 'climb';
    } else {
      // Smooth gravity pull downward when coasting (or steeper drop if tank empty)
      const gravity = this.fuel > 0 ? 205 : 265;
      p.vy += gravity * dt;
      if (p.vy > 80) p.vy = 80;
      p.tiltState = p.vy > 18 ? 'dive' : 'level';
    }

    p.y += p.vy * dt;
    if (p.y < HUD_H + 6) {
      p.y = HUD_H + 6;
      p.vy = Math.max(0, p.vy);
    }

    // Smooth true-3D attitude (pitch, banking roll, slight yaw)
    const targetPitch = Math.max(-0.36, Math.min(0.34, p.vy * 0.004));
    const targetRoll = 0.58 + (climbing && hasFuel ? 0.34 : p.vy > 20 ? -0.62 : 0);
    const targetYaw = accelerating ? -0.12 : braking ? -0.28 : -0.22;
    const blend = Math.min(1, dt * 8.5);
    p.pitch += (targetPitch - p.pitch) * blend;
    p.roll += (targetRoll - p.roll) * blend;
    p.yaw += (targetYaw - p.yaw) * blend;

    // Thruster audio & pitch-aligned physics exhaust plume
    this.audio.updateThruster(climbing && this.fuel > 0, accelerating, braking, this.fuel > 0);
    const dirX = -Math.cos(p.pitch);
    const dirY = -Math.sin(p.pitch);
    const nozzleScreenX = p.screenX + dirX * 10.4;
    const nozzleY = p.y + dirY * 10.4;
    const thrustPower = !hasFuel ? 0 : accelerating ? 1.65 : climbing ? 1.25 : braking ? 0.35 : 0.55;

    // Spawn chunky pixel exhaust particles (roaring under thrust, minimal pilot puff while coasting)
    const count = !hasFuel ? 0 : accelerating ? 5 : climbing ? 4 : 1;
    const baseAng = Math.atan2(dirY, dirX);
    for (let i = 0; i < count; i++) {
      const spread = (Math.random() - 0.5) * (accelerating ? 0.36 : 0.28);
      const ang = baseAng + spread;
      const spd = (78 + Math.random() * 75) * thrustPower;
      this.exhaustParticles.push({
        wx: this.world.scrollDist + nozzleScreenX + (Math.random() - 0.5) * 1.2,
        wy: nozzleY + (Math.random() - 0.5) * 1.6,
        vx: Math.cos(ang) * spd + this.scrollSpeed * 0.18,
        vy: Math.sin(ang) * spd + p.vy * 0.22,
        life: 0,
        maxLife: (0.18 + Math.random() * 0.2) * (0.75 + 0.35 * thrustPower),
        coreSize: accelerating || (climbing && i === 0) ? 2 : 1,
      });
    }

    // Forward air-brake retro-thruster sparks when braking
    if (braking && Math.random() < 0.75) {
      const fwdAng = Math.atan2(-dirY, -dirX) + (Math.random() < 0.5 ? -0.45 : 0.45);
      const rSpd = 65 + Math.random() * 45;
      this.exhaustParticles.push({
        wx: this.world.scrollDist + p.screenX - dirX * 6,
        wy: p.y - dirY * 6 + (Math.random() < 0.5 ? -2 : 2),
        vx: Math.cos(fwdAng) * rSpd + this.scrollSpeed * 0.65,
        vy: Math.sin(fwdAng) * rSpd + p.vy * 0.25,
        life: 0,
        maxLife: 0.14 + Math.random() * 0.1,
        coreSize: 1,
      });
    }

    // High-res glowing exhaust sparks (only under active thrust!)
    if (isThrusting && Math.random() < (accelerating ? 0.95 : 0.8)) {
      this.fx.spawnThrusterEmber(
        nozzleScreenX,
        nozzleY,
        screenRect,
        dirX,
        dirY,
        thrustPower,
        p.vy
      );
    }

    // Forward weapons aligned to 3D ship pitch (Hyper Lazer or Single / Double / Triple)
    if (this.laserTimer > 0) this.laserTimer = Math.max(0, this.laserTimer - dt);
    if (this.fireCooldown > 0) this.fireCooldown -= dt;
    if (this.laserAudioTimer > 0) this.laserAudioTimer -= dt;

    this.laserActive = false;
    if (this._isFiring()) {
      if (this.laserTimer > 0) {
        this.laserActive = true;
        this._fireHyperLaser(dt, screenRect);
      } else if (this.fireCooldown <= 0) {
        this.fireCooldown = 0.095;
        const fwdX = Math.cos(p.pitch);
        const fwdY = Math.sin(p.pitch);
        const perpX = -fwdY;
        const perpY = fwdX;
        const muzzleScreenX = p.screenX + fwdX * 12.2;
        const muzzleY = p.y + fwdY * 12.2;
        const wx = this.world.scrollDist + muzzleScreenX;
        const spd = 315 + this.scrollSpeed * 0.45;

        if (this.weaponTier === 'double') {
          this.bullets.push(
            { wx: wx + perpX * -2.6, wy: muzzleY + perpY * -2.6, vx: fwdX * spd, vy: fwdY * spd, life: 1.2 },
            { wx: wx + perpX * 2.6, wy: muzzleY + perpY * 2.6, vx: fwdX * spd, vy: fwdY * spd, life: 1.2 }
          );
          this.fx.spawnMuzzleSpark(muzzleScreenX + perpX * -2.6, muzzleY + perpY * -2.6, screenRect, fwdX, fwdY);
          this.fx.spawnMuzzleSpark(muzzleScreenX + perpX * 2.6, muzzleY + perpY * 2.6, screenRect, fwdX, fwdY);
        } else if (this.weaponTier === 'triple') {
          for (const offset of [0, -0.27, 0.27]) {
            const ang = p.pitch + offset;
            this.bullets.push({
              wx,
              wy: muzzleY,
              vx: Math.cos(ang) * spd,
              vy: Math.sin(ang) * spd,
              life: 1.2,
            });
          }
          this.fx.spawnMuzzleSpark(muzzleScreenX, muzzleY, screenRect, fwdX, fwdY);
        } else {
          this.bullets.push({ wx, wy: muzzleY, vx: fwdX * spd, vy: fwdY * spd, life: 1.2 });
          this.fx.spawnMuzzleSpark(muzzleScreenX, muzzleY, screenRect, fwdX, fwdY);
        }
        this.audio.playLaser();
      }
    }

    // Drop bomb (or Mega Bomb if armed!)
    if (this._isBombing() && !this.bombLatch && this.bombs > 0) {
      this.bombLatch = true;
      this.bombs--;
      const isMega = this.hasMegaBomb;
      this.hasMegaBomb = false;
      this.playerBombs.push({
        wx: this.world.scrollDist + p.screenX + 2,
        wy: p.y + 5,
        vx: this.scrollSpeed * 0.72 + (accelerating ? 26 : braking ? -14 : 8),
        vy: Math.max(18, p.vy * 0.35 + 22),
        mega: isMega,
      });
      this.audio.playBombDrop();
    }

    // Forgiving arcade terrain collision check (bounces off terrain while invulnerable!)
    const playerWx = this.world.scrollDist + p.screenX;
    const colL = this.world.sampleTerrainAt(playerWx - 4);
    const colR = this.world.sampleTerrainAt(playerWx + 5);
    const floorHit = Math.min(colL.floorY, colR.floorY);
    const ceilHit = Math.max(colL.ceilY, colR.ceilY);

    if (floorHit >= WORLD_H) {
      // Open-space debris field: keep ship inside bottom screen edge safely
      if (p.y > WORLD_H - 8) {
        p.y = WORLD_H - 8;
        p.vy = Math.min(0, p.vy);
      }
      if (p.y - 3 <= ceilHit) {
        if (p.invuln > 0) {
          p.y = ceilHit + 3;
          p.vy = Math.max(42, Math.abs(p.vy) * 0.65);
          this.world.addPixelBurst(playerWx, ceilHit, 4, 26);
        } else {
          this._killPlayer(screenRect);
        }
      }
    } else if (p.y + 3 >= floorHit) {
      if (p.invuln > 0) {
        p.y = floorHit - 3;
        p.vy = -Math.max(48, Math.abs(p.vy) * 0.65);
        this.world.addPixelBurst(playerWx, floorHit, 5, 30);
        this.fx.spawnMuzzleSpark(p.screenX, floorHit - 1, screenRect, 0, -1);
        this.renderer.addShake(0, 45, 0);
      } else {
        this._killPlayer(screenRect);
      }
    } else if (p.y - 3 <= ceilHit) {
      if (p.invuln > 0) {
        p.y = ceilHit + 3;
        p.vy = Math.max(42, Math.abs(p.vy) * 0.65);
        this.world.addPixelBurst(playerWx, ceilHit, 5, 30);
        this.fx.spawnMuzzleSpark(p.screenX, ceilHit + 1, screenRect, 0, 1);
        this.renderer.addShake(0, -45, 0);
      } else {
        this._killPlayer(screenRect);
      }
    }
  }

  _respawnPlayer() {
    const p = this.player;
    const wx = this.world.scrollDist + 64;
    const col = this.world.sampleTerrainAt(wx);
    const safeY = Math.round((col.ceilY + col.floorY) * 0.5);

    p.alive = true;
    p.screenX = 64;
    p.y = Math.max(HUD_H + 14, Math.min(col.floorY - 16, safeY));
    p.vy = 0;
    p.invuln = 2.4;
    this.fuel = Math.max(this.fuel, 55);
    this.bombs = Math.max(this.bombs, 3);
    this.weaponTier = 'single';
    this.laserTimer = 0;
    this.laserActive = false;
    this.world.enemyBullets = [];
  }

  _fireHyperLaser(dt, screenRect) {
    const p = this.player;
    const fwdX = Math.cos(p.pitch);
    const fwdY = Math.sin(p.pitch);
    const muzzleScreenX = p.screenX + fwdX * 12.2;
    const muzzleY = p.y + fwdY * 12.2;
    const beamStartWx = this.world.scrollDist + muzzleScreenX;
    const beamMaxLen = 360;
    const beamHalfH = 6.5;

    if (this.laserAudioTimer <= 0) {
      this.laserAudioTimer = 0.055;
      this.audio.playLaserBeamPulse();
    }

    if (Math.random() < 0.7) {
      this.fx.spawnMuzzleSpark(muzzleScreenX, muzzleY, screenRect, fwdX, fwdY);
    }

    const hitsRay = (wx, wy, pad) => {
      const dx = wx - beamStartWx;
      const dy = wy - muzzleY;
      const proj = dx * fwdX + dy * fwdY;
      if (proj < -4 || proj > beamMaxLen) return false;
      const perp = Math.abs(dx * -fwdY + dy * fwdX);
      return perp <= beamHalfH + pad;
    };

    // Vaporize enemy bullets intersecting angled beam
    for (let i = this.world.enemyBullets.length - 1; i >= 0; i--) {
      const eb = this.world.enemyBullets[i];
      if (hitsRay(eb.wx, eb.wy, 2)) {
        this.world.addPixelBurst(eb.wx, eb.wy, 3, 24);
        this.world.enemyBullets.splice(i, 1);
      }
    }

    // Shred non-powerup, non-structural targets in angled beam path
    for (let j = this.world.enemies.length - 1; j >= 0; j--) {
      const e = this.world.enemies[j];
      if (e.isPowerup || e.indestructible) continue;
      if (hitsRay(e.wx, e.wy, Math.max(e.w, e.h) * 0.5)) {
        e.hp -= 28 * dt;
        e.flash = 0.08;
        if (Math.random() < 0.55) {
          this.world.addPixelBurst(e.wx, e.wy, 2, 42);
        }
        if (e.hp <= 0) {
          this._destroyEnemy(j, screenRect, true);
        }
      }
    }

    // Continuous heavy damage on Reactor Boss
    const boss = this.world.boss;
    if (boss && hitsRay(boss.wx, boss.wy, boss.h * 0.5)) {
      this.laserBossDmgAcc += 16 * dt;
      boss.flash = 0.08;
      const hitY = muzzleY + (boss.wx - beamStartWx) * Math.tan(p.pitch);
      if (Math.random() < 0.6) {
        this.world.addPixelBurst(boss.wx - boss.w * 0.4, hitY, 2, 45);
      }
      if (this.laserBossDmgAcc >= 1) {
        const dmg = Math.floor(this.laserBossDmgAcc);
        this.laserBossDmgAcc -= dmg;
        this._damageBoss(dmg, boss.wx - boss.w * 0.4, hitY, screenRect);
      }
    }
  }

  _killPlayer(screenRect) {
    const p = this.player;
    if (!p.alive) return;
    p.alive = false;
    p.respawnTimer = 1.6;
    this.lives--;

    this.audio.playPlayerDeath();
    this.renderer.addShake((Math.random() - 0.5) * 420, (Math.random() - 0.5) * 380, (Math.random() - 0.5) * 0.4);
    this.renderer.addFlash(0.65);
    this.renderer.triggerShockwave(p.screenX, p.y, 1.8);
    this.fx.spawnExplosion(p.screenX, p.y, screenRect, 1.9, { breakout: true });
    this.world.addPixelBurst(this.world.scrollDist + p.screenX, p.y, 26, 85);
  }

  _updateEnemies(dt, screenRect) {
    const pWx = this.world.scrollDist + this.player.screenX;
    const pY = this.player.y;
    const lvlIdx = this.world.getLevelInfoAt(this.world.scrollDist).index;

    for (let i = this.world.enemies.length - 1; i >= 0; i--) {
      const e = this.world.enemies[i];
      if (e.flash > 0) e.flash = Math.max(0, e.flash - dt);

      if (e.kind === 'rocket') {
        const dist = e.wx - pWx;
        if (!e.launched && e.willLaunch !== false) {
          if (!e.igniting && dist < (e.launchDist ?? 142) && dist > -8) {
            e.igniting = true;
          }
          if (e.igniting) {
            e.fuseDelay = (e.fuseDelay ?? 0) - dt;
            if (Math.random() < 0.75) {
              this.world.addPixelBurst(e.wx, e.wy + 5, 1, 16);
            }
            if (e.fuseDelay <= 0) {
              e.igniting = false;
              e.launched = true;
              e.vy = -(64 + lvlIdx * 2.4) * (e.vyScale ?? 1);
            }
          }
        }
        if (e.launched) {
          e.wy += e.vy * dt;
          if (Math.random() < 0.65) {
            this.world.addPixelBurst(e.wx, e.wy + 6, 1, 14);
          }
          const col = this.world.sampleTerrainAt(e.wx);
          if (e.wy < col.ceilY + 2) {
            this._destroyEnemy(i, screenRect, false);
            continue;
          }
        }
      } else if (e.kind === 'turret') {
        e.cooldown -= dt;
        const sx = e.wx - this.world.scrollDist;
        if (e.cooldown <= 0 && sx > 42 && sx < WORLD_W - 10) {
          if (lvlIdx >= 2 && !e.burstPending) {
            e.burstPending = true;
            e.cooldown = 0.16;
          } else {
            e.burstPending = false;
            e.cooldown = Math.max(0.75, (e.baseCooldown ?? 1.45) * 0.68 - lvlIdx * 0.03);
          }
          const dx = pWx - e.wx;
          const dy = pY - e.wy;
          const len = Math.hypot(dx, dy) || 1;
          const spd = 88 + lvlIdx * 2.6;
          this.world.enemyBullets.push({
            wx: e.wx,
            wy: e.wy + (e.ceiling ? 4 : -4),
            vx: (dx / len) * spd,
            vy: (dy / len) * spd,
          });
        }
      } else if (e.kind === 'drone') {
        e.wx += e.vx * dt;
        e.phase += dt * 3.0;
        e.wy = e.baseY + Math.sin(e.phase) * (e.amp ?? 14);
      } else if (e.kind === 'interceptor') {
        e.wx += e.vx * dt;
        e.wy += e.vy * dt;
      } else if (e.kind === 'ufo') {
        e.wx += e.vx * dt;
        e.phase += dt * 4.0;
        e.wy = e.baseY + Math.sin(e.phase) * (e.amp ?? 16);
        e.cooldown -= dt;
        const sx = e.wx - this.world.scrollDist;
        if (e.cooldown <= 0 && sx > 52 && sx < WORLD_W - 14) {
          e.cooldown = Math.max(0.9, (e.baseCooldown ?? 1.5) * 0.72);
          const dx = pWx - e.wx;
          const dy = pY - e.wy;
          const len = Math.hypot(dx, dy) || 1;
          const uSpd = 92 + lvlIdx * 2.2;
          this.world.enemyBullets.push({
            wx: e.wx - 4,
            wy: e.wy,
            vx: (dx / len) * uSpd,
            vy: (dy / len) * uSpd,
          });
        }
      } else if (e.kind === 'debris') {
        e.wx += e.vx * dt;
        e.phase += dt * 1.4;
        e.wy = e.baseY + Math.sin(e.phase) * 5;
        e.rx += e.vrx * dt;
        e.ry += e.vry * dt;
        e.rz += e.vrz * dt;
      } else if (e.kind === 'mine') {
        e.wx += e.vx * dt;
        e.phase += dt * 2.5;
        e.wy += Math.sin(e.phase) * 8 * dt;
      } else if (e.isPowerup) {
        e.wx += e.vx * dt;
        e.phase += dt * 3.6;
        e.wy = e.baseY + Math.sin(e.phase) * 7;
        const col = this.world.sampleTerrainAt(e.wx);
        e.wy = Math.max(col.ceilY + 10, Math.min(col.floorY - 12, e.wy));
      } else if (e.isHazard) {
        if (this._updateHazard(e, i, dt, pWx, pY, screenRect)) {
          continue;
        }
      } else if (e.kind === 'pod') {
        e.wx += e.vx * dt;
        e.phase += dt * 3.0;
        e.wy += e.vy * dt;
        e.wx += Math.sin(e.phase) * 12 * dt;
        const col = this.world.sampleTerrainAt(e.wx);
        if (e.wy + 6 >= col.floorY) {
          e.wy = col.floorY - 6;
          e.vy = 0;
          e.vx = 0;
        }
      }

      if (e.isHazard) continue;

      // Clamp airborne units inside caverns
      if (e.kind === 'drone' || e.kind === 'ufo') {
        const col = this.world.sampleTerrainAt(e.wx);
        e.wy = Math.max(col.ceilY + 8, Math.min(col.floorY - 8, e.wy));
      }

      // Check player collision with enemy / pickup (tighter core hitbox for enemies, generous for pickups)
      if (this.player.alive) {
        const isPickup = e.kind === 'bomb_crate' || e.kind === 'pod' || e.isPowerup;
        const padW = isPickup ? 16 : 9;
        const padH = isPickup ? 11 : 5;
        const hitW = (e.w + padW) * 0.5;
        const hitH = (e.h + padH) * 0.5;
        if (Math.abs(e.wx - pWx) < hitW && Math.abs(e.wy - pY) < hitH) {
          if (isPickup) {
            this._collectSupply(e);
            this.world.enemies.splice(i, 1);
            continue;
          } else if (this.player.invuln <= 0) {
            this._destroyEnemy(i, screenRect, false);
            this._killPlayer(screenRect);
            continue;
          }
        }
      }
    }
  }

  _pointHitsHazard(e, wx, wy, padX = 0, padY = 0) {
    if (Math.abs(wx - e.wx) > e.w * 0.5 + padX) return false;
    if (e.kind === 'gate') {
      const halfGap = e.openGap * 0.5 * (1 - e.closeFactor);
      const topLimit = e.midY - halfGap;
      const botLimit = e.midY + halfGap;
      return wy - padY <= topLimit || wy + padY >= botLimit;
    }
    if (e.kind === 'laser_barrier') {
      const hitCap = wy - padY <= e.yTop + 6 || wy + padY >= e.yBot - 6;
      const hitBeam = e.laserState === 'active' && wy + padY >= e.beamTop && wy - padY <= e.beamBot;
      return hitCap || hitBeam;
    }
    if (e.kind === 'falling_block') {
      return Math.abs(wy - e.wy) <= e.h * 0.5 + padY;
    }
    return false;
  }

  _updateHazard(e, index, dt, pWx, pY, screenRect) {
    const sx = e.wx - this.world.scrollDist;
    const onScreen = sx > -12 && sx < WORLD_W + 12;

    if (e.kind === 'gate') {
      const u = ((this.time + e.phaseOffset) % e.period + e.period) % e.period / e.period;
      if (u < 0.44) {
        e.gateState = 'open';
        e.closeFactor = 0;
      } else if (u < 0.61) {
        e.gateState = 'closing';
        const t = (u - 0.44) / 0.17;
        e.closeFactor = t * t * (3 - 2 * t);
      } else if (u < 0.87) {
        e.gateState = 'closed';
        e.closeFactor = 1;
      } else {
        e.gateState = 'opening';
        const t = (u - 0.87) / 0.13;
        e.closeFactor = 1 - t * t * (3 - 2 * t);
      }

      if (e.gateState === 'closed' && !e.wasClosed && onScreen) {
        e.wasClosed = true;
        this.audio.playHazardClank();
        this.renderer.addShake(0, 65, 0);
        this.world.addPixelBurst(e.wx, e.midY, 6, 36);
      } else if (e.gateState !== 'closed') {
        e.wasClosed = false;
      }

      if (this.player.alive && this._pointHitsHazard(e, pWx, pY, 4.5, 2.8)) {
        if (this.player.invuln > 0) {
          const pushDir = this.player.y <= e.midY ? 1 : -1;
          this.player.vy = pushDir * 44;
          this.player.y += pushDir * 2;
          this.world.addPixelBurst(pWx, this.player.y, 2, 20);
        } else {
          this._killPlayer(screenRect);
        }
      }
      return false;
    }

    if (e.kind === 'laser_barrier') {
      const u = ((this.time + e.phaseOffset) % e.period + e.period) % e.period / e.period;
      if (u < 0.38) {
        e.laserState = 'off';
        e.wasActive = false;
      } else if (u < 0.62) {
        e.laserState = 'charging';
        e.wasActive = false;
        if (onScreen && Math.random() < 0.25) {
          this.world.addPixelBurst(e.wx, e.beamTop + 1, 1, 16);
          this.world.addPixelBurst(e.wx, e.beamBot - 1, 1, 16);
        }
      } else {
        e.laserState = 'active';
        if (!e.wasActive && onScreen) {
          e.wasActive = true;
          this.audio.playHazardZap();
        }
      }

      if (this.player.alive && this._pointHitsHazard(e, pWx, pY, 3.8, 2.5)) {
        if (this.player.invuln <= 0) {
          this._killPlayer(screenRect);
        }
      }
      return false;
    }

    if (e.kind === 'falling_block') {
      if (e.fallState === 'hanging') {
        const dist = e.wx - pWx;
        if (dist < e.triggerDist && dist > -22) {
          e.fallState = 'shaking';
          e.shakeTimer = e.shakeDur;
        }
      } else if (e.fallState === 'shaking') {
        e.shakeTimer -= dt;
        if (onScreen && Math.random() < 0.4) {
          this.world.addPixelBurst(e.wx + (Math.random() - 0.5) * e.w, e.wy + e.h * 0.5, 1, 18);
        }
        if (e.shakeTimer <= 0) {
          e.fallState = 'falling';
          e.vy = 28;
          if (onScreen) this.audio.playHazardClank();
        }
      } else if (e.fallState === 'falling') {
        e.vy += 290 * dt;
        e.wy += e.vy * dt;
        const col = this.world.sampleTerrainAt(e.wx);
        if (col.floorY < WORLD_H && e.wy + e.h * 0.5 >= col.floorY) {
          this.world.enemies.splice(index, 1);
          if (onScreen) {
            this.audio.playExplosion(0.85);
            this.renderer.addShake(0, 145, 0);
            this.fx.spawnExplosion(sx, col.floorY - 2, screenRect, 0.85);
          }
          this.world.addPixelBurst(e.wx, col.floorY - 3, 14, 62);
          return true;
        }
      }

      if (this.player.alive && this._pointHitsHazard(e, pWx, pY, 4.5, 2.8)) {
        if (this.player.invuln > 0) {
          this.player.vy = 45;
          this.world.addPixelBurst(e.wx, e.wy, 4, 24);
        } else {
          this._destroyEnemy(index, screenRect, false);
          this._killPlayer(screenRect);
          return true;
        }
      }
    }

    return false;
  }

  _updateBoss(dt, screenRect) {
    const boss = this.world.boss;
    if (!boss) return;

    if (boss.flash > 0) boss.flash = Math.max(0, boss.flash - dt);

    const sx = boss.wx - this.world.scrollDist;
    if (sx <= 264) {
      boss.locked = true;
    }

    if (boss.locked) {
      boss.phase += dt * 1.9;
      boss.wy = boss.baseY + Math.sin(boss.phase) * 32;

      boss.fireTimer -= dt;
      if (boss.fireTimer <= 0) {
        boss.fireTimer = Math.max(0.55, 1.05 - this.world.loopCount * 0.1);
        const pWx = this.world.scrollDist + this.player.screenX;
        const dx = pWx - boss.wx;
        const dy = this.player.y - boss.wy;
        const baseAng = Math.atan2(dy, dx);
        for (const spread of [-0.18, 0, 0.18]) {
          const a = baseAng + spread;
          this.world.enemyBullets.push({
            wx: boss.wx - 12,
            wy: boss.wy,
            vx: Math.cos(a) * 105,
            vy: Math.sin(a) * 105,
          });
        }
      }
    }

    // Check player collision with boss hull
    if (this.player.alive && this.player.invuln <= 0) {
      const pWx = this.world.scrollDist + this.player.screenX;
      if (
        Math.abs(boss.wx - pWx) < (boss.w + 12) * 0.5 &&
        Math.abs(boss.wy - this.player.y) < (boss.h + 8) * 0.5
      ) {
        this._killPlayer(screenRect);
      }
    }
  }

  _updateProjectiles(dt, screenRect) {
    // Player Bullets
    for (let i = this.bullets.length - 1; i >= 0; i--) {
      const b = this.bullets[i];
      b.wx += b.vx * dt;
      b.wy += b.vy * dt;
      b.life -= dt;

      const sx = b.wx - this.world.scrollDist;
      if (b.life <= 0 || sx > WORLD_W + 12) {
        this.bullets.splice(i, 1);
        continue;
      }

      // Terrain hit
      const col = this.world.sampleTerrainAt(b.wx);
      if (b.wy >= col.floorY || b.wy <= col.ceilY) {
        this.world.addPixelBurst(b.wx, b.wy, 4, 28);
        this.bullets.splice(i, 1);
        continue;
      }

      // Boss hit
      const boss = this.world.boss;
      if (boss && Math.abs(b.wx - boss.wx) < boss.w * 0.5 && Math.abs(b.wy - boss.wy) < boss.h * 0.5) {
        this.bullets.splice(i, 1);
        this._damageBoss(1, b.wx, b.wy, screenRect);
        continue;
      }

      // Enemy & hazard hit (bullets pass harmlessly over weapon powerup capsules!)
      let hit = false;
      for (let j = this.world.enemies.length - 1; j >= 0; j--) {
        const e = this.world.enemies[j];
        if (e.isPowerup) continue;
        if (e.isHazard) {
          if (this._pointHitsHazard(e, b.wx, b.wy, 1, 1)) {
            this.bullets.splice(i, 1);
            hit = true;
            if (!e.indestructible) {
              e.hp -= 0.5;
              e.flash = 0.06;
              if (e.hp <= 0) this._destroyEnemy(j, screenRect, true);
              else this.world.addPixelBurst(b.wx, b.wy, 3, 28);
            } else if (e.kind === 'gate' || (b.wy <= e.yTop + 7 || b.wy >= e.yBot - 7)) {
              this.world.addPixelBurst(b.wx, b.wy, 3, 24);
            }
            break;
          }
          continue;
        }
        if (Math.abs(b.wx - e.wx) <= e.w * 0.55 && Math.abs(b.wy - e.wy) <= e.h * 0.55) {
          e.hp -= 1;
          e.flash = 0.08;
          this.bullets.splice(i, 1);
          hit = true;
          if (e.hp <= 0) {
            this._destroyEnemy(j, screenRect, true);
          } else {
            this.world.addPixelBurst(b.wx, b.wy, 4, 30);
            this.audio.playExplosion(0.45);
          }
          break;
        }
      }
      if (hit) continue;
    }

    // Player Bombs (arc downward with gravity & massive splash blast!)
    for (let i = this.playerBombs.length - 1; i >= 0; i--) {
      const bm = this.playerBombs[i];
      bm.wx += bm.vx * dt;
      bm.vy += 225 * dt;
      bm.wy += bm.vy * dt;

      if (Math.random() < (bm.mega ? 0.95 : 0.65)) {
        this.world.addPixelBurst(bm.wx - 2, bm.wy - 1, bm.mega ? 2 : 1, bm.mega ? 20 : 10);
      }

      let detonate = false;
      const col = this.world.sampleTerrainAt(bm.wx);
      if (bm.wy >= col.floorY || bm.wy <= col.ceilY || bm.wy >= WORLD_H - 2) {
        detonate = true;
      }

      const boss = this.world.boss;
      if (boss && Math.abs(bm.wx - boss.wx) < boss.w * 0.6 && Math.abs(bm.wy - boss.wy) < boss.h * 0.6) {
        detonate = true;
      }

      if (!detonate) {
        for (let j = 0; j < this.world.enemies.length; j++) {
          const e = this.world.enemies[j];
          if (e.isPowerup) continue;
          if (e.isHazard) {
            if (e.kind !== 'laser_barrier' && this._pointHitsHazard(e, bm.wx, bm.wy, 2, 2)) {
              detonate = true;
              break;
            }
            continue;
          }
          if (Math.abs(bm.wx - e.wx) <= e.w * 0.6 && Math.abs(bm.wy - e.wy) <= e.h * 0.6) {
            detonate = true;
            break;
          }
        }
      }

      if (detonate) {
        this._detonateBomb(bm.wx, Math.min(bm.wy, col.floorY), screenRect, Boolean(bm.mega));
        this.playerBombs.splice(i, 1);
      }
    }

    // Enemy Bullets
    const pWx = this.world.scrollDist + this.player.screenX;
    for (let i = this.world.enemyBullets.length - 1; i >= 0; i--) {
      const eb = this.world.enemyBullets[i];
      eb.wx += eb.vx * dt;
      eb.wy += eb.vy * dt;

      const col = this.world.sampleTerrainAt(eb.wx);
      if (eb.wy >= col.floorY || eb.wy <= col.ceilY) {
        this.world.enemyBullets.splice(i, 1);
        continue;
      }

      // Enemy shots also bounce/stop against closed blast gates
      let blockedByGate = false;
      for (let g = 0; g < this.world.enemies.length; g++) {
        const hz = this.world.enemies[g];
        if (hz.kind === 'gate' && this._pointHitsHazard(hz, eb.wx, eb.wy, 1, 1)) {
          this.world.addPixelBurst(eb.wx, eb.wy, 2, 20);
          this.world.enemyBullets.splice(i, 1);
          blockedByGate = true;
          break;
        }
      }
      if (blockedByGate) continue;

      if (
        this.player.alive &&
        this.player.invuln <= 0 &&
        Math.abs(eb.wx - pWx) < 4.5 &&
        Math.abs(eb.wy - this.player.y) < 3
      ) {
        this.world.enemyBullets.splice(i, 1);
        this._killPlayer(screenRect);
      }
    }
  }

  _detonateBomb(wx, wy, screenRect, isMega = false) {
    const sx = wx - this.world.scrollDist;

    if (isMega) {
      // MEGA BOMB: Destroys EVERY enemy & projectile on the screen with massive 4th-wall blast!
      this.audio.playMegaBomb();
      this.renderer.addShake((Math.random() - 0.5) * 1050, 820, (Math.random() - 0.5) * 0.85);
      this.renderer.addFlash(0.88);
      this.renderer.triggerShockwave(sx, wy, 2.4);
      this.renderer.triggerShockwave(160, 100, 2.0);
      this.fx.spawnExplosion(sx, wy, screenRect, 2.6, { breakout: true, countScale: 1.7 });
      this.fx.spawnExplosion(160, 100, screenRect, 2.0, { breakout: true, countScale: 1.3 });
      this.world.addPixelBurst(wx, wy, 48, 120);
      this.world.addPopup(this.world.scrollDist + 160, 48, 'MEGA BLAST!');

      // Clear all enemy bullets on screen
      this.world.enemyBullets = [];

      // Heavy damage to boss if present
      if (this.world.boss) {
        this._damageBoss(10, this.world.boss.wx, this.world.boss.wy, screenRect);
      }

      // Destroy all non-powerup, non-structural enemies currently visible on screen!
      const minVis = this.world.scrollDist - 12;
      const maxVis = this.world.scrollDist + WORLD_W + 18;
      for (let j = this.world.enemies.length - 1; j >= 0; j--) {
        const e = this.world.enemies[j];
        if (e.isPowerup || e.indestructible) continue;
        if (e.wx >= minVis && e.wx <= maxVis) {
          this._destroyEnemy(j, screenRect, true);
        }
      }
      return;
    }

    const blastRadius = 32;

    this.audio.playExplosion(1.45);
    this.renderer.addShake((Math.random() - 0.5) * 620, 520, (Math.random() - 0.5) * 0.52);
    this.renderer.addFlash(0.36);
    this.renderer.triggerShockwave(sx, wy, 1.75);
    this.fx.spawnExplosion(sx, wy, screenRect, 1.45, { breakout: true });
    this.world.addPixelBurst(wx, wy, 20, 70);

    // Damage boss in splash
    const boss = this.world.boss;
    if (boss && Math.hypot(boss.wx - wx, boss.wy - wy) <= blastRadius + 16) {
      this._damageBoss(4, wx, wy, screenRect);
    }

    // Destroy all enemies inside bomb blast radius
    for (let j = this.world.enemies.length - 1; j >= 0; j--) {
      const e = this.world.enemies[j];
      if (e.isPowerup || e.indestructible) continue;
      if (Math.hypot(e.wx - wx, e.wy - wy) <= blastRadius) {
        if (e.armored) {
          e.hp -= 8;
          e.flash = 0.08;
          if (e.hp <= 0) this._destroyEnemy(j, screenRect, true);
        } else {
          this._destroyEnemy(j, screenRect, true);
        }
      }
    }
  }

  _collectSupply(e) {
    if (e.kind === 'pwr_double') {
      this.weaponTier = 'double';
      this.audio.playPowerup('double');
      this.world.addPopup(e.wx, e.wy - 6, 'DOUBLE THREAT');
      this.addScore(e.score);
    } else if (e.kind === 'pwr_triple') {
      this.weaponTier = 'triple';
      this.audio.playPowerup('triple');
      this.world.addPopup(e.wx, e.wy - 6, 'TRIPLE DANGER');
      this.addScore(e.score);
    } else if (e.kind === 'pwr_laser') {
      this.laserTimer = 4.5;
      this.audio.playPowerup('laser');
      this.world.addPopup(e.wx, e.wy - 6, 'HYPER LAZER!');
      this.addScore(e.score);
    } else if (e.kind === 'pwr_megabomb') {
      this.hasMegaBomb = true;
      if (this.bombs < 1) this.bombs = 1;
      this.audio.playPowerup('megabomb');
      this.world.addPopup(e.wx, e.wy - 6, 'MEGA BOMB ARMED');
      this.addScore(e.score);
    } else if (e.kind === 'pwr_life') {
      this.lives = Math.min(6, this.lives + 1);
      this.audio.playPowerup('life');
      this.world.addPopup(e.wx, e.wy - 6, '+1UP RESERVE!');
      this.addScore(e.score);
    } else if (e.kind === 'bomb_crate' || (e.kind === 'pod' && e.payload === 'bomb')) {
      this.bombs = Math.min(9, this.bombs + 2);
      this.audio.playBombPickup();
      this.world.addPopup(e.wx, e.wy - 6, '+2 BOMBS');
      this.addScore(e.score);
    } else {
      this.fuel = Math.min(100, this.fuel + 22);
      this.audio.playFuelPickup();
      this.world.addPopup(e.wx, e.wy - 6, '+FUEL');
      this.addScore(e.score);
    }
  }

  _destroyEnemy(index, screenRect, byPlayer) {
    const e = this.world.enemies[index];
    this.world.enemies.splice(index, 1);

    const sx = e.wx - this.world.scrollDist;
    const isSupply = e.kind === 'fuel' || e.kind === 'bomb_crate' || e.kind === 'pod';

    if (byPlayer && e.kind === 'fuel') {
      this.fuel = Math.min(100, this.fuel + 22);
      this.audio.playFuelPickup();
      this.world.addPopup(e.wx, e.wy - 6, '+FUEL');
    } else if (byPlayer && (e.kind === 'bomb_crate' || e.kind === 'pod')) {
      this._collectSupply(e);
    }

    if (byPlayer && !isSupply) {
      this.addScore(e.score);
    } else if (byPlayer && e.kind === 'fuel') {
      this.addScore(e.score);
    }

    const intensity = e.kind === 'turret' || e.kind === 'ufo' ? 1.1 : 0.85;
    this.audio.playExplosion(intensity);
    this.renderer.addShake((Math.random() - 0.5) * 90, (Math.random() - 0.5) * 90, 0);
    if (intensity >= 1.0) this.renderer.triggerShockwave(sx, e.wy, 0.75);
    this.fx.spawnExplosion(sx, e.wy, screenRect, intensity, { breakout: intensity >= 1.0 });
    this.world.addPixelBurst(e.wx, e.wy, 10, 48);
  }

  _damageBoss(dmg, hitWx, hitWy, screenRect) {
    const boss = this.world.boss;
    if (!boss) return;
    boss.hp -= dmg;
    boss.flash = 0.1;
    this.world.addPixelBurst(hitWx, hitWy, 6, 38);

    if (boss.hp <= 0) {
      const sx = boss.wx - this.world.scrollDist;
      const isFinalBoss = boss.levelNum === 12;
      this.addScore(isFinalBoss ? 5000 : 2500);
      this.bombs = Math.min(9, this.bombs + 2);
      this.fuel = Math.min(100, this.fuel + 45);
      this.world.boss = null;
      this.world.bossDefeatedCount++;

      // Colossal 4th-wall-breaking Reactor Core Detonation!
      this.audio.playExplosion(2.2);
      this.audio.playFuelPickup();
      this.renderer.addShake(480, -340, 0.45);
      this.renderer.addFlash(0.8);
      this.renderer.triggerShockwave(sx, boss.wy, 2.2);
      this.fx.spawnExplosion(sx, boss.wy, screenRect, 2.5, { breakout: true, countScale: 1.5 });
      this.world.addPixelBurst(boss.wx, boss.wy, 42, 110);
      this.world.addPopup(boss.wx, boss.wy - 12, isFinalBoss ? 'MONOLITH DESTROYED!' : 'CORE DESTROYED +2500');

      if (isFinalBoss) {
        this._triggerCampaignVictory(screenRect);
      }
    } else {
      this.audio.playExplosion(0.5);
    }
  }

  _triggerCampaignVictory(screenRect) {
    if (this.state === 'victory') return;
    this.addScore(this.lives * 1000 + this.bombs * 250);
    this.state = 'victory';
    this.victoryTimer = 0;
    this.victoryFlickerTriggered = false;
    this.fireworks = [];
    this.fireworkSparks = [];
    this.fireworkSpawnTimer = 0.15;
    this.bullets = [];
    this.playerBombs = [];
    this.world.enemyBullets = [];
    this.player.alive = true;
    this.player.invuln = 0;
    this.player.screenX = 82;
    this.player.y = 128;
    this.bannerTimer = 0;

    this.audio.setMusicState({ playing: true, sector: 0, speedMultiplier: 1.04, biome: 'victory' });
    this.audio.playPowerup('laser');
    this.fx.spawnExplosion(90, 75, screenRect, 1.8, { breakout: true });
    this.fx.spawnExplosion(230, 85, screenRect, 1.8, { breakout: true });
  }

  _returnToTitleFromVictory() {
    this.state = 'title';
    this.titleFlickerTimer = 0.42;
    this.selectedLevel = 1;
    this.world.reset(0);
    this.fgParallax.reset('flora');
    this.fireworks = [];
    this.fireworkSparks = [];
    this.exhaustParticles = [];
    this.player.screenX = 64;
    this.player.y = 84;
    this.player.vy = 0;
    this.player.pitch = 0;
    this.player.roll = 0.44;
    this.player.yaw = -0.14;
    this.audio.stopMusic();
    this.audio.updateThruster(false, false, false, false);
  }

  _spawnFireworkRocket() {
    const sx = 28 + Math.random() * (WORLD_W - 56);
    const targetY = 30 + Math.random() * 88;
    const vy = -(105 + Math.random() * 55);
    const dist = Math.max(40, WORLD_H - targetY);
    this.fireworks.push({
      sx,
      y: WORLD_H + 2,
      vx: (Math.random() - 0.5) * 28,
      vy,
      fuse: dist / Math.abs(vy),
      style: Math.floor(Math.random() * 3), // 0: chrysanthemum, 1: ring, 2: starburst
    });
  }

  _updateVictory(dt, screenRect) {
    this.victoryTimer += dt;
    const t = this.victoryTimer;

    if (t >= VICTORY_RETURN_T) {
      this._returnToTitleFromVictory();
      return;
    }

    this.speedFactor = t < EARTH_RISE_START ? 2.15 : Math.max(0.7, 2.15 - (t - EARTH_RISE_START) * 0.25);
    this.scrollSpeed = 44 * this.speedFactor;
    this.world.scrollDist += this.scrollSpeed * dt;
    this.world.ensureColumns(this.world.scrollDist + WORLD_W + 64);
    this.world.pruneBehind();

    // Heroic victory flight -> descend smoothly toward rising Earth as final credits clear
    const p = this.player;
    p.alive = true;
    p.invuln = 0;

    if (t < SHIP_EXIT_START) {
      p.screenX = 82 + Math.sin(t * 0.85) * 34;
      p.y = 128 + Math.sin(t * 1.65) * 22;
      p.pitch = Math.cos(t * 1.65) * 0.18;
      const rollCycle = t % 5.0;
      const barrel = rollCycle < 1.15 ? (rollCycle / 1.15) * Math.PI * 2 : 0;
      p.roll = 0.54 + Math.sin(t * 0.9) * 0.22 + barrel;
      p.yaw = -0.14 + Math.cos(t * 0.85) * 0.08;
    } else {
      const s = Math.max(0, (t - SHIP_EXIT_START) / 3.8);
      p.screenX += (160 - p.screenX) * Math.min(1, dt * 1.5);
      p.pitch += (0.62 - p.pitch) * Math.min(1, dt * 2.4);
      p.roll = 0.52 + Math.sin(t * 1.2) * 0.14;
      p.yaw += (-0.12 - p.yaw) * Math.min(1, dt * 2.0);
      p.y += (24 + s * 46) * dt;
    }

    // Warp exhaust wake behind hero ship (stops once ship clears bottom frame)
    if (p.y <= WORLD_H + 16) {
      const dirX = -Math.cos(p.pitch);
      const dirY = -Math.sin(p.pitch);
      const nozzleX = p.screenX + dirX * 10.4;
      const nozzleY = p.y + dirY * 10.4;
      const baseAng = Math.atan2(dirY, dirX);
      for (let i = 0; i < 3; i++) {
        const ang = baseAng + (Math.random() - 0.5) * 0.28;
        const spd = 85 + Math.random() * 70;
        this.exhaustParticles.push({
          wx: this.world.scrollDist + nozzleX,
          wy: nozzleY + (Math.random() - 0.5) * 1.5,
          vx: Math.cos(ang) * spd + this.scrollSpeed * 0.12,
          vy: Math.sin(ang) * spd,
          life: 0,
          maxLife: 0.22 + Math.random() * 0.18,
          coreSize: i === 0 ? 2 : 1,
        });
      }
      if (t < FADE_START && Math.random() < 0.75) {
        this.fx.spawnThrusterEmber(nozzleX, nozzleY, screenRect, dirX, dirY, 1.35, 0);
      }
    }

    // Continuous weird space fireworks, tapering smoothly as Earth rises
    this.fireworkSpawnTimer -= dt;
    if (t < EARTH_RISE_START + 2.2 && this.fireworkSpawnTimer <= 0) {
      this._spawnFireworkRocket();
      if (Math.random() < 0.38) this._spawnFireworkRocket();
      this.fireworkSpawnTimer = 0.36 + Math.random() * 0.42;
    }

    for (let i = this.fireworks.length - 1; i >= 0; i--) {
      const fw = this.fireworks[i];
      fw.sx += fw.vx * dt;
      fw.y += fw.vy * dt;
      fw.vy += 22 * dt;
      fw.fuse -= dt;

      if (Math.random() < 0.75) {
        this.fireworkSparks.push({
          sx: fw.sx,
          y: fw.y + 2,
          vx: (Math.random() - 0.5) * 14,
          vy: 18 + Math.random() * 14,
          life: 0,
          maxLife: 0.18 + Math.random() * 0.12,
          size: 1,
        });
      }

      if (fw.fuse <= 0 || fw.y < HUD_H + 14) {
        const count = fw.style === 1 ? 26 : 36;
        for (let k = 0; k < count; k++) {
          const ang =
            fw.style === 1
              ? (k / count) * Math.PI * 2
              : Math.random() * Math.PI * 2;
          const spd =
            fw.style === 1
              ? 46 + (k % 2) * 12
              : fw.style === 2
              ? 24 + ((k * 13) % 52)
              : 22 + Math.random() * 58;
          this.fireworkSparks.push({
            sx: fw.sx,
            y: fw.y,
            vx: Math.cos(ang) * spd,
            vy: Math.sin(ang) * spd,
            life: 0,
            maxLife: 0.55 + Math.random() * 0.45,
            size: k % 4 === 0 ? 2 : 1,
          });
        }
        this.audio.playFireworkPop();
        this.fx.spawnExplosion(fw.sx, fw.y, screenRect, 0.92, { breakout: true, countScale: 0.95 });
        if (Math.random() < 0.35) {
          this.renderer.triggerShockwave(fw.sx, fw.y, 0.65);
        }
        this.fireworks.splice(i, 1);
      }
    }

    for (let i = this.fireworkSparks.length - 1; i >= 0; i--) {
      const sp = this.fireworkSparks[i];
      sp.life += dt;
      if (sp.life >= sp.maxLife) {
        this.fireworkSparks.splice(i, 1);
        continue;
      }
      sp.vx *= Math.pow(0.955, dt * 60);
      sp.vy = sp.vy * Math.pow(0.955, dt * 60) + 34 * dt;
      sp.sx += sp.vx * dt;
      sp.y += sp.vy * dt;
    }

    this._updateParticlesAndPopups(dt);
    this.renderer.updateFX(dt, t < FADE_START ? 0.35 : 0);
    this.fx.update(dt);
    if (t >= FLICKER_START) {
      if (!this.victoryFlickerTriggered) {
        this.victoryFlickerTriggered = true;
        this.audio.stopMusic();
        this.audio.playTypeTick();
      }
      this.audio.updateThruster(false, false, false, false);
    } else if (t >= FADE_START) {
      this.audio.updateThruster(false, false, false, false);
    } else {
      this.audio.updateThruster(false, true, false, true);
    }
  }

  _updateParticlesAndPopups(dt) {
    const dragPow = dt * 60;
    const damp = Math.pow(0.925, dragPow);
    for (let i = this.exhaustParticles.length - 1; i >= 0; i--) {
      const ep = this.exhaustParticles[i];
      ep.life += dt;
      if (ep.life >= ep.maxLife) {
        this.exhaustParticles.splice(i, 1);
        continue;
      }
      ep.vx *= damp;
      ep.vy = ep.vy * damp - 10 * dt; // Subtle thermal buoyancy curl as exhaust cools
      ep.wx += ep.vx * dt;
      ep.wy += ep.vy * dt;
    }

    for (let i = this.world.pixelParticles.length - 1; i >= 0; i--) {
      const pt = this.world.pixelParticles[i];
      pt.life += dt;
      if (pt.life >= pt.maxLife) {
        this.world.pixelParticles.splice(i, 1);
        continue;
      }
      pt.wx += pt.vx * dt;
      pt.wy += pt.vy * dt;
    }

    for (let i = this.world.popups.length - 1; i >= 0; i--) {
      const pop = this.world.popups[i];
      pop.life += dt;
      pop.wy -= 14 * dt;
      if (pop.life >= pop.maxLife) this.world.popups.splice(i, 1);
    }
  }

  // --- Render chunky 320x200 frame ---
  renderPixelLayer(ctx) {
    // Transparent sky so the high-res impossible-80s parallax shines through!
    ctx.clearRect(0, 0, WORLD_W, WORLD_H);

    // 1. Chunky VGA Industrial Space-Base Terrain & World Entities (skipped in open-space Victory celebration)
    if (this.state !== 'victory') {
      this.world.drawTerrain(ctx, this.time);
      this._drawBoss(ctx);
      this._drawEnemies(ctx);
      this._drawProjectiles(ctx);
    } else {
      this._drawVictoryEarth(ctx);
      this._drawVictoryFireworks(ctx);
    }

    // 5. Player Exhaust Wake & Kestrel 3D Fighter
    for (let i = 0; i < this.exhaustParticles.length; i++) {
      const ep = this.exhaustParticles[i];
      const t = ep.life / ep.maxLife;
      const sx = Math.round(ep.wx - this.world.scrollDist);
      const sy = Math.round(ep.wy);
      if (t < 0.22) {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(sx, sy, ep.coreSize, ep.coreSize);
      } else if (t < 0.5) {
        ctx.fillStyle = '#d2d2dc';
        ctx.fillRect(sx, sy, ep.coreSize, 1);
      } else if (t < 0.78) {
        ctx.fillStyle = '#7e7e88';
        ctx.fillRect(sx, sy, 1, 1);
      } else {
        ctx.fillStyle = '#383842';
        ctx.fillRect(sx, sy, 1, 1);
      }
    }

    this._drawPlayer(ctx);

    // 6. Chunky pixel debris & floating score/supply popups
    for (let i = 0; i < this.world.pixelParticles.length; i++) {
      const pt = this.world.pixelParticles[i];
      const sx = Math.round(pt.wx - this.world.scrollDist);
      const sy = Math.round(pt.wy);
      ctx.fillStyle = pt.shade;
      ctx.fillRect(sx, sy, pt.size, pt.size);
    }

    for (let i = 0; i < this.world.popups.length; i++) {
      const pop = this.world.popups[i];
      const sx = Math.round(pop.wx - this.world.scrollDist);
      const sy = Math.round(pop.wy);
      drawPixelText(ctx, pop.text, sx, sy, { align: 'center', color: '#ffffff' });
    }

    // 7. Lighter Biome-Themed Near-Field Foreground Parallax (trees/orchids, rigging/chains, bunting)
    if (this.state === 'playing' || this.state === 'title' || this.state === 'intro') {
      const biome = this.world.getLevelInfoAt(this.world.scrollDist).level.biome;
      this.fgParallax.render(ctx, this.time, HUD_H, WORLD_H, biome);
    }

    // 8. Sector Banner
    if (this.state === 'playing' && this.bannerTimer > 0) {
      const blink = Math.floor(this.bannerTimer * 10) % 2 === 0 || this.bannerTimer < 2.0;
      if (blink) {
        ctx.fillStyle = 'rgba(0,0,0,0.68)';
        ctx.fillRect(54, 44, 212, 26);
        ctx.strokeStyle = '#ffffff';
        ctx.strokeRect(54.5, 44.5, 211, 25);
        drawPixelText(ctx, this.bannerText, 160, 49, { align: 'center', color: '#ffffff' });
        drawPixelText(ctx, this.bannerSub, 160, 59, { align: 'center', color: '#a8a8b2' });
      }
    }

    // 9. Top Monochrome Arcade HUD
    this._drawHUD(ctx);

    // 10. Title / Intro / Pause / Game Over / Victory overlays
    if (this.state === 'title') {
      this._drawTitleOverlay(ctx);
      if (this.titleFlickerTimer > 0) {
        this._drawTitlePowerOnFlicker(ctx);
      }
    } else if (this.state === 'intro') this._drawIntroOverlay(ctx);
    else if (this.state === 'paused') this._drawPausedOverlay(ctx);
    else if (this.state === 'gameover') this._drawGameOverOverlay(ctx);
    else if (this.state === 'victory') this._drawVictoryOverlay(ctx);
  }

  _drawTitlePowerOnFlicker(ctx) {
    // Brief retro CRT power-on horizontal slit expand flicker after Victory return
    const p = 1 - Math.max(0, Math.min(1, this.titleFlickerTimer / 0.42));
    const openHalf = Math.max(2, Math.round(p * p * (WORLD_H * 0.55)));
    const topBand = Math.max(0, 100 - openHalf);
    const botBand = Math.min(WORLD_H, 100 + openHalf);
    ctx.fillStyle = '#030305';
    if (topBand > 0) ctx.fillRect(0, 0, WORLD_W, topBand);
    if (botBand < WORLD_H) ctx.fillRect(0, botBand, WORLD_W, WORLD_H - botBand);
    ctx.fillStyle = Math.floor(this.time * 40) % 2 === 0 ? '#ffffff' : '#9c9cae';
    ctx.fillRect(0, topBand, WORLD_W, 1);
    ctx.fillRect(0, Math.max(0, botBand - 1), WORLD_W, 1);
  }

  _drawEnemies(ctx) {
    const scroll = this.world.scrollDist;
    const blink = Math.floor(this.time * 8) % 2 === 0;
    const px = this.player.screenX;
    const py = this.player.y;

    for (let i = 0; i < this.world.enemies.length; i++) {
      const e = this.world.enemies[i];
      const sx = e.wx - scroll;
      const sy = e.wy;
      if (sx < -24 || sx > WORLD_W + 24) continue;

      const flash = e.flash > 0;
      if (e.kind === 'debris') {
        this._drawDebrisObstacle(ctx, e, Math.round(sx), Math.round(sy), flash);
      } else if (e.isPowerup) {
        const pSprites = {
          pwr_double: ['pwr_double', SPRITE_PWR_DOUBLE, 'DBL'],
          pwr_triple: ['pwr_triple', SPRITE_PWR_TRIPLE, 'TRI'],
          pwr_laser: ['pwr_laser', SPRITE_PWR_LASER, 'LZR'],
          pwr_megabomb: ['pwr_megabomb', SPRITE_PWR_MEGABOMB, 'MGA'],
          pwr_life: ['pwr_life', SPRITE_PWR_LIFE, '1UP'],
        };
        const [key, mat, tag] = pSprites[e.kind];
        const rx = Math.round(sx);
        const ry = Math.round(sy);
        drawSprite(ctx, key, mat, rx, ry);
        if (blink) {
          ctx.strokeStyle = '#ffffff';
          ctx.strokeRect(rx - 7.5, ry - 7.5, 15, 15);
        }
        drawPixelText(ctx, tag, rx, ry - 13, { align: 'center', color: blink ? '#ffffff' : '#a8a8b2' });
      } else {
        drawEnemy3D(ctx, e, sx, sy, this.time, px, py);
      }
    }
  }

  _drawDebrisObstacle(ctx, e, sx, sy, flash) {
    const mesh = e.mesh;
    if (!mesh) return;

    const cx = Math.cos(e.rx), sxR = Math.sin(e.rx);
    const cy = Math.cos(e.ry), syR = Math.sin(e.ry);
    const cz = Math.cos(e.rz), szR = Math.sin(e.rz);

    // Transform all 3D vertices to view space + perspective-projected 320x200 pixels
    const rotVerts = new Array(mesh.verts.length);
    const proj = new Array(mesh.verts.length);
    for (let i = 0; i < mesh.verts.length; i++) {
      const [vx, vy, vz] = mesh.verts[i];
      // Rotate X
      const y1 = vy * cx - vz * sxR;
      const z1 = vy * sxR + vz * cx;
      // Rotate Y
      const x2 = vx * cy + z1 * syR;
      const z2 = -vx * syR + z1 * cy;
      // Rotate Z
      const x3 = x2 * cz - y1 * szR;
      const y3 = x2 * szR + y1 * cz;

      rotVerts[i] = [x3, y3, z2];
      const persp = 64 / (64 + z2);
      proj[i] = [Math.round(sx + x3 * persp), Math.round(sy + y3 * persp)];
    }

    // Build visible faces sorted far-to-near (Painter's algorithm) with outward normals
    const drawFaces = [];
    for (let f = 0; f < mesh.faces.length; f++) {
      const face = mesh.faces[f];
      const v0 = rotVerts[face[0]];
      const v1 = rotVerts[face[1]];
      const v2 = rotVerts[face[2]];

      // Face centroid (also outward direction for convex shapes centered at origin)
      let centX = 0, centY = 0, centZ = 0;
      for (let k = 0; k < face.length; k++) {
        centX += rotVerts[face[k]][0];
        centY += rotVerts[face[k]][1];
        centZ += rotVerts[face[k]][2];
      }
      centX /= face.length;
      centY /= face.length;
      centZ /= face.length;

      // Cross product normal
      const ax = v1[0] - v0[0], ay = v1[1] - v0[1], az = v1[2] - v0[2];
      const bx = v2[0] - v0[0], by = v2[1] - v0[1], bz = v2[2] - v0[2];
      let nx = ay * bz - az * by;
      let ny = az * bx - ax * bz;
      let nz = ax * by - ay * bx;

      // Ensure normal points outward from object center
      if (nx * centX + ny * centY + nz * centZ < 0) {
        nx = -nx;
        ny = -ny;
        nz = -nz;
      }

      // Back-face cull for closed solids (girder keeps back faces for open truss look)
      if (e.variant !== 'girder' && nz >= 0) continue;

      const len = Math.hypot(nx, ny, nz) || 1;
      nx /= len; ny /= len; nz /= len;

      // Directional monochrome lighting from top-left-front (-0.52, -0.62, -0.58)
      const diff = Math.max(0.1, -nx * 0.52 - ny * 0.62 - nz * 0.58);
      drawFaces.push({ face, z: centZ, diff });
    }

    drawFaces.sort((a, b) => b.z - a.z);

    if (e.variant === 'girder') {
      // Dark semi-opaque core + crisp glowing 3D wireframe X-truss edges
      ctx.fillStyle = flash ? 'rgba(255,255,255,0.65)' : 'rgba(12,12,15,0.62)';
      for (let i = 0; i < drawFaces.length; i++) {
        const face = drawFaces[i].face;
        ctx.beginPath();
        ctx.moveTo(proj[face[0]][0], proj[face[0]][1]);
        for (let k = 1; k < face.length; k++) ctx.lineTo(proj[face[k]][0], proj[face[k]][1]);
        ctx.closePath();
        ctx.fill();
      }
      ctx.strokeStyle = flash ? '#ffffff' : '#e2e2ee';
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let i = 0; i < mesh.edges.length; i++) {
        const [a, b] = mesh.edges[i];
        ctx.moveTo(proj[a][0] + 0.5, proj[a][1] + 0.5);
        ctx.lineTo(proj[b][0] + 0.5, proj[b][1] + 0.5);
      }
      ctx.stroke();
      return;
    }

    // Flat-shaded 3D solid faces + crisp edge highlights ('asteroid' & 'plate')
    ctx.lineWidth = 1;
    for (let i = 0; i < drawFaces.length; i++) {
      const { face, diff } = drawFaces[i];
      const shade = flash ? 255 : Math.round(28 + diff * 198);
      ctx.fillStyle = `rgb(${shade},${shade},${Math.min(255, shade + 6)})`;
      ctx.beginPath();
      ctx.moveTo(proj[face[0]][0], proj[face[0]][1]);
      for (let k = 1; k < face.length; k++) ctx.lineTo(proj[face[k]][0], proj[face[k]][1]);
      ctx.closePath();
      ctx.fill();

      const rim = flash ? 255 : Math.min(255, Math.round(90 + diff * 165));
      ctx.strokeStyle = `rgb(${rim},${rim},${Math.min(255, rim + 6)})`;
      ctx.stroke();
    }
  }

  _drawBoss(ctx) {
    const boss = this.world.boss;
    if (!boss) return;
    const sx = Math.round(boss.wx - this.world.scrollDist);
    const sy = Math.round(boss.wy);
    if (sx > WORLD_W + 30) return;

    drawBoss3D(ctx, boss, sx, sy, this.time);
  }

  _drawProjectiles(ctx) {
    const scroll = this.world.scrollDist;

    // Pitch-aligned CRAZY HYPER LAZER beam!
    if (this.player.alive && this.laserActive) {
      const p = this.player;
      const fwdX = Math.cos(p.pitch);
      const fwdY = Math.sin(p.pitch);
      const startX = p.screenX + fwdX * 12.2;
      const startY = p.y + fwdY * 12.2;
      const pulse = Math.floor(this.time * 40) % 3;
      const halfH = pulse === 0 ? 4 : pulse === 1 ? 3 : 5;
      const beamLen = 360;

      ctx.save();
      ctx.translate(startX, startY);
      ctx.rotate(p.pitch);

      // Outer glow halo & crackling core
      ctx.fillStyle = 'rgba(255,255,255,0.28)';
      ctx.fillRect(0, -halfH - 2, beamLen, (halfH + 2) * 2 + 1);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, -halfH + 1, beamLen, (halfH - 1) * 2 + 1);

      // Jagged crackling lightning wave + traveling pulse rings
      ctx.fillStyle = '#ffffff';
      for (let x = 0; x < beamLen; x += 6) {
        const jag = Math.round(Math.sin(x * 0.28 + this.time * 55) * (halfH + 1));
        ctx.fillRect(x, jag, 4, 1);
      }
      const ringOffset = Math.floor(this.time * 480) % 28;
      for (let x = ringOffset; x < beamLen; x += 28) {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(x, -halfH - 2, 2, (halfH + 2) * 2 + 1);
      }
      ctx.restore();
    }

    // Pitch-aligned player laser bolts
    for (let i = 0; i < this.bullets.length; i++) {
      const b = this.bullets[i];
      const sx = b.wx - scroll;
      const sy = b.wy;
      const spd = Math.hypot(b.vx, b.vy) || 1;
      const dx = b.vx / spd;
      const dy = b.vy / spd;

      ctx.strokeStyle = '#9e9ea8';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(sx - dx * 6, sy - dy * 6);
      ctx.lineTo(sx - dx * 2, sy - dy * 2);
      ctx.stroke();

      ctx.strokeStyle = '#ffffff';
      ctx.beginPath();
      ctx.moveTo(sx - dx * 2, sy - dy * 2);
      ctx.lineTo(sx + dx * 4, sy + dy * 4);
      ctx.stroke();
    }

    // Player bombs
    const megaBlink = Math.floor(this.time * 18) % 2 === 0;
    for (let i = 0; i < this.playerBombs.length; i++) {
      const bm = this.playerBombs[i];
      const sx = Math.round(bm.wx - scroll);
      const sy = Math.round(bm.wy);
      if (bm.mega) {
        drawSprite(ctx, 'mega_bomb', SPRITE_MEGA_BOMB, sx, sy, { flash: megaBlink });
      } else {
        drawSprite(ctx, 'bomb', SPRITE_BOMB, sx, sy);
      }
    }

    // Enemy plasma bolts
    const blink = Math.floor(this.time * 16) % 2 === 0;
    for (let i = 0; i < this.world.enemyBullets.length; i++) {
      const eb = this.world.enemyBullets[i];
      const sx = Math.round(eb.wx - scroll);
      const sy = Math.round(eb.wy);
      ctx.fillStyle = '#050506';
      ctx.fillRect(sx - 2, sy - 2, 4, 4);
      ctx.fillStyle = blink ? '#ffffff' : '#bcbcc6';
      ctx.fillRect(sx - 1, sy - 1, 2, 2);
    }
  }

  _drawPlayer(ctx) {
    const p = this.player;
    if (!p.alive) return;
    if (p.invuln > 0 && Math.floor(this.time * 18) % 2 === 0) return;

    const sx = p.screenX;
    const sy = p.y;

    // Pitch-aligned plasma exhaust core cone at rotated 3D engine tail
    const accel = this._isAccelerating() && this.fuel > 0;
    const climb = this._isClimbing() && this.fuel > 0;
    const brake = this._isBraking();
    const flicker = Math.floor(this.time * 30) % 2;

    const dirX = -Math.cos(p.pitch);
    const dirY = -Math.sin(p.pitch);
    const tailX = sx + dirX * 10.2;
    const tailY = sy + dirY * 10.2;
    const flameSteps =
      this.fuel <= 0
        ? 0
        : (accel ? 8 : climb ? 6 : brake ? 1 : 2) + (accel || climb ? flicker * 2 : 0);

    for (let s = 0; s < flameSteps; s++) {
      const fx = Math.round(tailX + dirX * s * 1.4);
      const fy = Math.round(tailY + dirY * s * 1.4);
      const w = s < 2 ? 2 : 1;
      ctx.fillStyle = s < flameSteps * 0.55 ? '#ffffff' : '#9c9ca8';
      ctx.fillRect(fx - (w > 1 ? 1 : 0), fy, w, w);
    }

    if (climb) {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(Math.round(sx) - 3, Math.round(sy) + 4, 2, 2 + flicker);
    }

    drawShip3D(ctx, sx, sy, p.pitch, p.roll, p.yaw);
  }

  _drawHUD(ctx) {
    ctx.fillStyle = '#050506';
    ctx.fillRect(0, 0, WORLD_W, HUD_H);
    ctx.fillStyle = '#8e8e96';
    ctx.fillRect(0, HUD_H - 1, WORLD_W, 1);

    // Score & High Score (Left)
    const scoreStr = String(this.score).padStart(6, '0');
    const hiStr = String(this.highScore).padStart(6, '0');
    drawPixelText(ctx, `SCR ${scoreStr}`, 4, 3, { color: '#ffffff' });
    drawPixelText(ctx, `HI  ${hiStr}`, 4, 10, { color: '#8e8e96' });

    // Fuel Gauge (Top) + Active Weapon Tag (Bottom)
    const lowFuel = this.fuel < 22;
    const blinkFuel = lowFuel && Math.floor(this.time * 8) % 2 === 0;
    drawPixelText(ctx, 'FUEL', 56, 3, { color: blinkFuel ? '#ffffff' : '#b8b8c0' });
    ctx.strokeStyle = blinkFuel ? '#ffffff' : '#6e6e78';
    ctx.strokeRect(75.5, 2.5, 52, 6);
    const fillW = Math.round((this.fuel / 100) * 50);
    if (fillW > 0) {
      ctx.fillStyle = lowFuel ? (blinkFuel ? '#ffffff' : '#64646c') : '#ffffff';
      ctx.fillRect(76, 3, fillW, 5);
    }

    const blinkFast = Math.floor(this.time * 10) % 2 === 0;
    if (this.laserTimer > 0) {
      drawPixelText(ctx, `LZR ${this.laserTimer.toFixed(1)}`, 56, 10, {
        color: blinkFast ? '#ffffff' : '#b4b4be',
      });
    } else {
      const wLabel =
        this.weaponTier === 'triple' ? 'WPN:3X' : this.weaponTier === 'double' ? 'WPN:2X' : 'WPN:1X';
      drawPixelText(ctx, wLabel, 56, 10, {
        color: this.weaponTier === 'single' ? '#8e8e96' : '#ffffff',
      });
    }

    // Bombs (Top) + MEGA Armed Indicator (Bottom)
    drawPixelText(ctx, 'BOMB', 138, 3, { color: this.bombs === 0 ? '#686870' : '#b8b8c0' });
    const showIcons = Math.min(5, this.bombs);
    for (let b = 0; b < showIcons; b++) {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(158 + b * 5, 3, 3, 5);
      ctx.fillStyle = '#050506';
      ctx.fillRect(159 + b * 5, 5, 1, 1);
    }
    if (this.bombs > 5) {
      drawPixelText(ctx, `+${this.bombs - 5}`, 184, 3, { color: '#ffffff' });
    } else if (this.bombs === 0) {
      drawPixelText(ctx, 'EMPTY', 158, 3, { color: '#686870' });
    }

    if (this.hasMegaBomb) {
      drawPixelText(ctx, 'MEGA ARMED', 138, 10, { color: blinkFast ? '#ffffff' : '#9c9ca6' });
    }

    // Level & Lives (Right)
    const lvlInfo = this.world.getLevelInfoAt(this.world.scrollDist);
    drawPixelText(ctx, `L${String(lvlInfo.level.num).padStart(2, '0')}`, 220, 3, { color: '#ffffff' });
    drawPixelText(ctx, '/12', 234, 3, { color: '#7c7c86' });
    const shownLives = Math.min(5, Math.max(0, this.lives));
    for (let l = 0; l < shownLives; l++) {
      drawSprite(ctx, 'life', SPRITE_LIFE_ICON, 256 + l * 13, 8);
    }

    // Crisp 1px level progress bar along bottom edge of HUD (y=17)
    const progW = Math.round(Math.max(0, Math.min(1, lvlInfo.progress)) * WORLD_W);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, HUD_H - 1, progW, 1);
  }

  _drawTitleOverlay(ctx) {
    ctx.fillStyle = 'rgba(0,0,0,0.62)';
    ctx.fillRect(24, 28, 272, 144);
    ctx.strokeStyle = '#ffffff';
    ctx.strokeRect(24.5, 28.5, 271, 143);
    ctx.strokeStyle = '#52525a';
    ctx.strokeRect(27.5, 31.5, 265, 137);

    drawPixelText(ctx, 'KESTREL // 320', 160, 39, { scale: 2, align: 'center', color: '#ffffff' });
    drawPixelText(ctx, 'SAVE EMPRESS INGRID', 160, 54, { align: 'center', color: '#a8a8b2' });

    drawPixelText(ctx, 'UP / W         THRUST UP', 40, 68, { color: '#e4e4e8' });
    drawPixelText(ctx, 'LEFT / RIGHT   AIR BRAKES / ACCELERATE', 40, 77, { color: '#e4e4e8' });
    drawPixelText(ctx, 'DOWN / X       DROP BOMB', 40, 86, { color: '#e4e4e8' });
    drawPixelText(ctx, 'SPACE / Z      FORWARD CANNONS', 40, 95, { color: '#e4e4e8' });

    // Level Selector (only available when ?cheat=true is present in URL)
    if (this.cheatMode) {
      const selLvl = LEVELS[this.selectedLevel - 1] || LEVELS[0];
      const biomeLabel = {
        flora: 'BIOME: ALIEN FLORA',
        cavern: 'BIOME: ROCK CAVERNS',
        debris: 'BIOME: SPACE DEBRIS',
        base: 'BIOME: SPACE BASE',
        bedroom: 'BIOME: KIDS BEDROOM',
      }[selLvl.biome];
      drawPixelText(
        ctx,
        `< ${String(selLvl.num).padStart(2, '0')} - ${selLvl.name} >`,
        160,
        113,
        { align: 'center', color: '#ffffff' }
      );
      drawPixelText(ctx, `${biomeLabel}  (BEST ${String(this.maxUnlockedLevel).padStart(2, '0')}/12)`, 160, 123, {
        align: 'center',
        color: '#8e8e98',
      });
    } else {
      drawPixelText(
        ctx,
        `HIGH SCORE ${String(this.highScore).padStart(6, '0')}   BEST ${String(this.maxUnlockedLevel).padStart(2, '0')}/12`,
        160,
        118,
        { align: 'center', color: '#8e8e98' }
      );
    }

    if (Math.floor(this.time * 3) % 2 === 0) {
      drawPixelText(ctx, 'PRESS SPACE OR CLICK TO LAUNCH', 160, 146, { align: 'center', color: '#ffffff' });
    }
  }

  _drawIntroOverlay(ctx) {
    ctx.fillStyle = 'rgba(0,0,0,0.74)';
    ctx.fillRect(22, 26, 276, 150);
    ctx.strokeStyle = '#ffffff';
    ctx.strokeRect(22.5, 26.5, 275, 149);
    ctx.strokeStyle = '#52525a';
    ctx.strokeRect(25.5, 29.5, 269, 143);

    drawPixelText(ctx, 'INCOMING TRANSMISSION // 1999', 160, 35, { align: 'center', color: '#ffffff' });
    ctx.fillStyle = '#52525a';
    ctx.fillRect(36, 43, 248, 1);

    let remaining = Math.floor(this.introTimer * 52);
    for (let i = 0; i < STORY_BRIEFING.length; i++) {
      const row = STORY_BRIEFING[i];
      if (remaining <= 0) break;
      const slice = row.text.slice(0, remaining);
      const typing = remaining < row.text.length && Math.floor(this.time * 12) % 2 === 0;
      drawPixelText(ctx, typing ? `${slice}_` : slice, 160, row.y, {
        align: 'center',
        color: row.color,
      });
      remaining -= row.text.length;
    }

    // Heroic 3D Kestrel silhouette flying beneath the briefing
    drawShip3D(
      ctx,
      160,
      138 + Math.sin(this.time * 2.6) * 2.5,
      Math.sin(this.time * 1.9) * 0.08,
      0.56 + Math.sin(this.time * 1.3) * 0.16,
      -0.18
    );

    if (Math.floor(this.time * 3) % 2 === 0) {
      drawPixelText(ctx, 'PRESS SPACE OR CLICK TO ENGAGE', 160, 162, { align: 'center', color: '#ffffff' });
    }
  }

  _drawPausedOverlay(ctx) {
    ctx.fillStyle = 'rgba(0,0,0,0.68)';
    ctx.fillRect(92, 74, 136, 46);
    ctx.strokeStyle = '#ffffff';
    ctx.strokeRect(92.5, 74.5, 135, 45);
    drawPixelText(ctx, 'PAUSED', 160, 86, { scale: 2, align: 'center', color: '#ffffff' });
    drawPixelText(ctx, 'PRESS P TO RESUME', 160, 106, { align: 'center', color: '#b4b4be' });
  }

  _drawGameOverOverlay(ctx) {
    ctx.fillStyle = 'rgba(0,0,0,0.72)';
    ctx.fillRect(58, 52, 204, 92);
    ctx.strokeStyle = '#ffffff';
    ctx.strokeRect(58.5, 52.5, 203, 91);

    drawPixelText(ctx, 'SIGNAL LOST', 160, 64, { scale: 2, align: 'center', color: '#ffffff' });
    drawPixelText(ctx, `FINAL SCORE  ${String(this.score).padStart(6, '0')}`, 160, 88, {
      align: 'center',
      color: '#e0e0e6',
    });
    drawPixelText(ctx, `HIGH SCORE   ${String(this.highScore).padStart(6, '0')}`, 160, 99, {
      align: 'center',
      color: '#9e9ea8',
    });

    if (Math.floor(this.time * 3) % 2 === 0) {
      drawPixelText(ctx, 'PRESS SPACE TO RETRY', 160, 118, { align: 'center', color: '#ffffff' });
    }
    drawPixelText(
      ctx,
      this.cheatMode ? 'ESC / T FOR STAGE SELECT' : 'ESC / T FOR TITLE',
      160,
      129,
      { align: 'center', color: '#8e8e98' }
    );
  }

  _drawVictoryEarth(ctx) {
    const t = this.victoryTimer;
    if (t < EARTH_RISE_START) return;
    const ep = Math.max(0, Math.min(1, (t - EARTH_RISE_START) / 6.2));
    const ease = 1 - Math.pow(1 - ep, 2.4);
    const img = this.earthSprite;
    const w = img?.naturalWidth || 240;
    const h = img?.naturalHeight || 82;
    const earthX = Math.round((WORLD_W - w) * 0.5);
    const earthY = Math.round(WORLD_H + 4 - ease * 68);

    if (img && img.complete && img.naturalWidth > 0) {
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(img, earthX, earthY);
      ctx.restore();
    }
    if (earthY + h < WORLD_H) {
      ctx.fillStyle = '#050506';
      ctx.fillRect(earthX, earthY + h, w, WORLD_H - (earthY + h));
    }
  }

  _drawVictoryFireworks(ctx) {
    const blink = Math.floor(this.time * 24) % 2 === 0;
    for (let i = 0; i < this.fireworks.length; i++) {
      const fw = this.fireworks[i];
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(Math.round(fw.sx) - 1, Math.round(fw.y) - 2, 2, 4);
    }
    for (let i = 0; i < this.fireworkSparks.length; i++) {
      const sp = this.fireworkSparks[i];
      const t = sp.life / sp.maxLife;
      if (t > 0.72 && !blink && (i & 1) === 0) continue; // Sparkling fade flicker!
      ctx.fillStyle = t < 0.35 ? '#ffffff' : t < 0.7 ? '#d2d2dc' : '#828290';
      ctx.fillRect(Math.round(sp.sx), Math.round(sp.y), sp.size, sp.size);
    }
  }

  _drawVictoryOverlay(ctx) {
    // Crisp top blockbuster victory banner
    ctx.fillStyle = 'rgba(0,0,0,0.62)';
    ctx.fillRect(26, 21, 268, 34);
    ctx.strokeStyle = '#ffffff';
    ctx.strokeRect(26.5, 21.5, 267, 33);

    drawPixelText(ctx, 'MISSION COMPLETE', 160, 25, { scale: 2, align: 'center', color: '#ffffff' });
    drawPixelText(ctx, 'EMPRESS INGRID SAVED // EARTH REALM SAFE', 160, 38, { align: 'center', color: '#dcdce6' });
    drawPixelText(
      ctx,
      `SCORE ${String(this.score).padStart(6, '0')}   HI ${String(this.highScore).padStart(6, '0')}`,
      160,
      46,
      { align: 'center', color: '#9c9cae' }
    );

    // AAAA+ Blockbuster Credits Crawl over Player 1's firework flight & Earthrise!
    const t = this.victoryTimer;
    const offset = Math.min(CREDITS_END_T, t) * CREDITS_SCROLL_SPEED;

    ctx.save();
    ctx.beginPath();
    ctx.rect(14, CREDITS_WIN_TOP, WORLD_W - 28, CREDITS_WIN_H);
    ctx.clip();

    for (let i = 0; i < VICTORY_CREDITS.length; i++) {
      const entry = VICTORY_CREDITS[i];
      if (!entry.text) continue;
      const ly = Math.round(CREDITS_WIN_TOP + CREDITS_WIN_H - offset + i * CREDITS_LINE_STEP);
      if (ly < CREDITS_WIN_TOP - 8 || ly > CREDITS_WIN_TOP + CREDITS_WIN_H + 4) continue;
      ctx.fillStyle = 'rgba(4,4,7,0.68)';
      ctx.fillRect(36, ly - 1, WORLD_W - 72, 7);
      drawPixelText(ctx, entry.text, 160, ly, { align: 'center', color: entry.color });
    }
    ctx.restore();

    ctx.fillStyle = 'rgba(0,0,0,0.72)';
    ctx.fillRect(50, 181, 220, 16);
    ctx.strokeStyle = '#52525a';
    ctx.strokeRect(50.5, 181.5, 219, 15);
    if (Math.floor(this.time * 3) % 2 === 0) {
      drawPixelText(
        ctx,
        this.cheatMode ? 'SPACE / CLICK TO PLAY AGAIN  (ESC: STAGES)' : 'SPACE / CLICK TO PLAY AGAIN',
        160,
        186,
        {
          align: 'center',
          color: '#ffffff',
        }
      );
    }

    // Fade to black + classic CRT flicker collapse at end of finale!
    if (t >= FADE_START && t < FLICKER_START) {
      const alpha = Math.max(0, Math.min(1, (t - FADE_START) / (FLICKER_START - FADE_START)));
      ctx.fillStyle = `rgba(3, 3, 5, ${alpha.toFixed(3)})`;
      ctx.fillRect(0, 0, WORLD_W, WORLD_H);
    } else if (t >= FLICKER_START) {
      const fp = Math.max(0, Math.min(1, (t - FLICKER_START) / (VICTORY_RETURN_T - FLICKER_START)));
      ctx.fillStyle = '#030305';
      ctx.fillRect(0, 0, WORLD_W, WORLD_H);
      if (fp < 0.6) {
        const shrink = 1 - fp / 0.6;
        const barH = Math.max(1, Math.round(24 * shrink));
        const flashOn = Math.floor(t * 48) % 3 !== 0;
        if (flashOn) {
          ctx.fillStyle = '#787886';
          ctx.fillRect(0, 100 - Math.floor(barH / 2), WORLD_W, barH);
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(Math.round(shrink * 20), 100, WORLD_W - Math.round(shrink * 40), 1);
        }
      } else if (fp < 0.88) {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(159, 99, 3, 2);
      }
    }
  }
}
