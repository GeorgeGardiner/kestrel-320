// Lo-fi Web Audio Synthesizer:
// - Waveforms: sine, square, sawtooth, white noise
// - Full ADSR envelope per voice (Attack, Decay, Sustain, Release) + optional vibrato
// - 4-channel lookahead music sequencer (Lead, Arp/Harmony, Bass, Percussion)
// - 32-bar (~60 second) multi-movement composition "BLACK PHOSPHOR"
// - Unlimited-channel SFX engine + continuous modulated thruster voice

const NOTE_OFFSETS = {
  C: 0, 'C#': 1, Db: 1,
  D: 2, 'D#': 3, Eb: 3,
  E: 4,
  F: 5, 'F#': 6, Gb: 6,
  G: 7, 'G#': 8, Ab: 8,
  A: 9, 'A#': 10, Bb: 10,
  B: 11,
};

function noteToMidi(token) {
  if (!token || token === '.' || token === '-') return 0;
  const m = /^([A-G][#b]?)(-?\d)$/.exec(token);
  if (!m) return 0;
  return (Number(m[2]) + 1) * 12 + NOTE_OFFSETS[m[1]];
}

function midiToFreq(midi) {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

// Harmonic vocabulary (bass root + 4-note arp palette)
const CHORDS = {
  Am: { root: 'A2', oct: 'A3', arp: ['A3', 'C4', 'E4', 'A4'] },
  F:  { root: 'F2', oct: 'F3', arp: ['F3', 'A3', 'C4', 'F4'] },
  G:  { root: 'G2', oct: 'G3', arp: ['G3', 'B3', 'D4', 'G4'] },
  E7: { root: 'E2', oct: 'E3', arp: ['E3', 'G#3', 'B3', 'D4'] },
  Dm: { root: 'D2', oct: 'D3', arp: ['D3', 'F3', 'A3', 'D4'] },
  C:  { root: 'C2', oct: 'C3', arp: ['C3', 'E3', 'G3', 'C4'] },
  Em: { root: 'E2', oct: 'E3', arp: ['E3', 'G3', 'B3', 'E4'] },
};

// 32-bar iconic arcade suite ("BLACK PHOSPHOR", 128 BPM => 60.0s exact loop)
// Each bar has 16 sixteenth-note tokens:
//   '-' = sustain previous note
//   '.' = rest
const SONG_BARS = [
  // === MOVEMENT I: IGNITION (Bars 1-8) ===
  { chord: 'Am', style: 'intro', leadWave: 'square',
    lead: 'E5 - - - . . C5 D5 E5 - - - . . . .',
    perc: 'K . H . . . H . K . H . . . H .' },
  { chord: 'F', style: 'intro', leadWave: 'square',
    lead: 'F5 - - - . . E5 D5 C5 - - - . . . .',
    perc: 'K . H . . . H . K . H . . . H O' },
  { chord: 'G', style: 'intro', leadWave: 'square',
    lead: 'D5 - - - . . C5 B4 G4 - - - . . B4 C5',
    perc: 'K . H . . . H . K . H . . . H .' },
  { chord: 'E7', style: 'intro', leadWave: 'square',
    lead: 'B4 - - - - - - - E4 - G#4 - B4 - E5 -',
    perc: 'K . H . S . H . K . H . S . T T' },

  { chord: 'Am', style: 'drive', leadWave: 'square',
    lead: 'E5 - - - . . C5 D5 E5 - A5 - G5 - E5 -',
    perc: 'C . H . S . H . K . H . S . H O' },
  { chord: 'F', style: 'drive', leadWave: 'square',
    lead: 'F5 - - - . . E5 D5 C5 - F5 - E5 - C5 -',
    perc: 'K . H . S . H . K K H . S . H .' },
  { chord: 'Dm', style: 'drive', leadWave: 'square',
    lead: 'D5 - - - A4 - D5 - F5 - - - E5 - D5 -',
    perc: 'K . H . S . H . K . H . S . H O' },
  { chord: 'E7', style: 'fill', leadWave: 'square',
    lead: 'E5 - - - - - - - . . . . . . . .',
    perc: 'K . H . S . H . K K S . T T S S' },

  // === MOVEMENT II: THE KESTREL ANTHEM (Bars 9-16) ===
  { chord: 'Am', style: 'anthem', leadWave: 'square',
    lead: 'A5 . E5 . C5 D5 E5 . A5 . E5 . D5 . C5 .',
    perc: 'C . H . S . H O K . H . S . H .' },
  { chord: 'F', style: 'anthem', leadWave: 'square',
    lead: 'F5 - . E5 D5 . C5 . A4 - - - . . C5 D5',
    perc: 'K . H . S . H . K K H . S . H O' },
  { chord: 'Dm', style: 'anthem', leadWave: 'square',
    lead: 'E5 . D5 . C5 . A4 . D5 . F5 . E5 . D5 .',
    perc: 'K . H . S . H . K . H . S . H .' },
  { chord: 'E7', style: 'anthem', leadWave: 'square',
    lead: 'E5 - - - . . B4 C5 D5 . E5 . G#5 . E5 .',
    perc: 'K . H . S . H O K . H . S . T S' },

  { chord: 'Am', style: 'anthem', leadWave: 'square',
    lead: 'A5 . E5 . C5 D5 E5 . A5 . B5 . C6 - - -',
    perc: 'C . H . S . H . K . H . S . H O' },
  { chord: 'C', style: 'anthem', leadWave: 'square',
    lead: 'G5 . E5 . C5 D5 E5 . G5 - F5 . E5 . C5 .',
    perc: 'K . H . S . H . K K H . S . H .' },
  { chord: 'G', style: 'anthem', leadWave: 'square',
    lead: 'D5 - . C5 B4 . G4 . B4 . D5 . G5 . F5 .',
    perc: 'K . H . S . H . K . H . S . H O' },
  { chord: 'E7', style: 'anthem', leadWave: 'square',
    lead: 'E5 - - - - - - - . . G#5 . E5 . B4 .',
    perc: 'K . H . S . H . K . S . T T S O' },

  // === MOVEMENT III: OBSIDIAN DRIFT (Bars 17-24, Half-Time -> Build) ===
  { chord: 'F', style: 'halftime', leadWave: 'sawtooth',
    lead: 'C5 - - - A4 - C5 - F5 - - - E5 - C5 -',
    perc: 'C . . . H . . . S . . . H . . .' },
  { chord: 'G', style: 'halftime', leadWave: 'sawtooth',
    lead: 'D5 - - - B4 - D5 - G5 - - - F5 - D5 -',
    perc: 'K . . . H . . . S . . G . . H .' },
  { chord: 'Em', style: 'halftime', leadWave: 'sawtooth',
    lead: 'E5 - - - B4 - E5 - G5 - - - F#5 - E5 -',
    perc: 'K . . . H . . . S . . . H . . O' },
  { chord: 'Am', style: 'halftime', leadWave: 'sawtooth',
    lead: 'E5 - - - - - - - C5 - B4 - A4 - G4 -',
    perc: 'K . . . H . K . S . . G S . T .' },

  { chord: 'Dm', style: 'build', leadWave: 'square',
    lead: 'F4 . A4 . D5 . F5 . E5 . D5 . A4 . D5 .',
    perc: 'K . H . S . H . K . H . S . H .' },
  { chord: 'Am', style: 'build', leadWave: 'square',
    lead: 'E4 . A4 . C5 . E5 . A5 . E5 . C5 . A4 .',
    perc: 'K . H . S . H . K K H . S . H O' },
  { chord: 'F', style: 'build', leadWave: 'square',
    lead: 'F4 . A4 . C5 . F5 . E5 . C5 . A4 . C5 .',
    perc: 'K . H . S . H . K . S . K . S .' },
  { chord: 'E7', style: 'fill', leadWave: 'square',
    lead: 'B4 - E5 - G#5 - B5 - E5 . G#5 . B5 - - -',
    perc: 'K S K S K S K S T T T T S S S S' },

  // === MOVEMENT IV: MONOLITH OVERDRIVE (Bars 25-32, Climax -> Loop) ===
  { chord: 'Am', style: 'overdrive', leadWave: 'square',
    lead: 'A5 . E5 . C5 D5 E5 . A5 . C6 . B5 . A5 .',
    perc: 'C . H . S . H O K K H . S . H .' },
  { chord: 'F', style: 'overdrive', leadWave: 'square',
    lead: 'F5 - . E5 D5 . C5 . A5 . F5 . C5 . A4 .',
    perc: 'K . H . S . H . K K H . S . H O' },
  { chord: 'G', style: 'overdrive', leadWave: 'square',
    lead: 'G5 . D5 . B4 C5 D5 . G5 . B5 . A5 . G5 .',
    perc: 'K . H . S . H . K . H . S . H .' },
  { chord: 'E7', style: 'overdrive', leadWave: 'square',
    lead: 'G#5 - - - E5 - B4 - E5 . G#5 . B5 . E6 -',
    perc: 'K . H . S . H O K K H . S . T S' },

  { chord: 'Dm', style: 'overdrive', leadWave: 'square',
    lead: 'D6 . A5 . F5 . D5 . A5 - F5 . D5 . F5 .',
    perc: 'C . H . S . H . K . H . S . H O' },
  { chord: 'Am', style: 'overdrive', leadWave: 'square',
    lead: 'E5 . C5 . A4 . C5 . E5 - A5 . E5 . C5 .',
    perc: 'K . H . S . H . K K H . S . H .' },
  { chord: 'F', style: 'overdrive', leadWave: 'square',
    lead: 'F5 - - - E5 - D5 - C5 - - - A4 - C5 -',
    perc: 'K . H . S . H . K . H . S . H O' },
  { chord: 'E7', style: 'turnaround', leadWave: 'square',
    lead: 'B4 - - - G#4 - B4 - E5 - - - . . . .',
    perc: 'K . H . S . H . K . S . T T S O' },
];

function compileSong() {
  const steps = [];
  const totalBars = SONG_BARS.length;

  for (let b = 0; b < totalBars; b++) {
    const bar = SONG_BARS[b];
    const chord = CHORDS[bar.chord];
    const leadTokens = bar.lead.trim().split(/\s+/);
    const percTokens = bar.perc.trim().split(/\s+/);

    // Precompute how many steps each lead note sustains
    const leadDurs = new Array(16).fill(0);
    for (let s = 0; s < 16; s++) {
      if (leadTokens[s] !== '.' && leadTokens[s] !== '-') {
        let dur = 1;
        while (s + dur < 16 && leadTokens[s + dur] === '-') dur++;
        // Check tie across barline into next bar if held until end
        if (s + dur === 16) {
          const nextBar = SONG_BARS[(b + 1) % totalBars];
          const nextTokens = nextBar.lead.trim().split(/\s+/);
          let k = 0;
          while (k < 16 && nextTokens[k] === '-') {
            dur++;
            k++;
          }
        }
        leadDurs[s] = dur;
      }
    }

    // Generate Channel 2 (Arp/Harmony) & Channel 3 (Bass) patterns cleanly per section style
    const r = noteToMidi(chord.root);
    const oct = noteToMidi(chord.oct);
    const a = chord.arp.map(noteToMidi);

    for (let s = 0; s < 16; s++) {
      const leadMidi = noteToMidi(leadTokens[s]);
      const leadSteps = leadDurs[s];

      // Channel 2: 16th-note shimmer arpeggio pattern
      let arpMidi = 0;
      let arpHoldSteps = 1;
      if (bar.style === 'halftime') {
        // Spacious cinematic arp (8th-note pulse)
        if (s % 2 === 0) {
          arpMidi = a[(s / 2) % 4];
          arpHoldSteps = 1.6;
        }
      } else if (bar.style === 'fill') {
        // Rising climb into drop
        const climb = [a[0], a[1], a[2], a[3], a[1] + 12, a[2] + 12, a[3] + 12, a[0] + 12];
        arpMidi = climb[Math.floor(s / 2)];
        arpHoldSteps = 1;
      } else if (bar.style === 'overdrive') {
        // High-energy 16th up-down-up-peak pattern
        const idx = [0, 1, 2, 3, 2, 1, 2, 3, 0, 2, 3, 2, 1, 2, 3, 0][s];
        arpMidi = a[idx] + (s >= 12 ? 12 : 0);
      } else {
        // Classic 16th arcade arp
        const idx = [0, 1, 2, 3, 1, 2, 3, 2, 0, 1, 2, 3, 2, 1, 2, 3][s];
        arpMidi = a[idx];
      }

      // Channel 3: Bassline
      let bassMidi = 0;
      let bassWave = 'square';
      let bassHoldSteps = 1;
      if (bar.style === 'halftime') {
        bassWave = 'sawtooth';
        if (s === 0) {
          bassMidi = r;
          bassHoldSteps = 7.5;
        } else if (s === 8) {
          bassMidi = r;
          bassHoldSteps = 5.5;
        } else if (s === 14) {
          bassMidi = oct;
          bassHoldSteps = 1.5;
        }
      } else if (bar.style === 'intro') {
        // Galloping octave pulse
        bassMidi = s % 4 === 2 ? oct : (s % 2 === 0 ? r : 0);
      } else if (bar.style === 'turnaround') {
        bassMidi = s < 8 ? (s % 2 === 0 ? r : oct) : (s === 8 ? r : s === 10 ? oct : s === 12 ? r + 7 : 0);
        if (s >= 12) bassHoldSteps = 2;
      } else {
        // Driving 16th-note octave synth bass
        const pattern = [r, r, oct, r, r, oct, r, oct, r, r, oct, r, r, oct, r, oct];
        bassMidi = pattern[s];
      }

      steps.push({
        bar: b,
        stepInBar: s,
        style: bar.style,
        leadMidi,
        leadSteps,
        leadWave: bar.leadWave,
        arpMidi,
        arpHoldSteps,
        bassMidi,
        bassWave,
        bassHoldSteps,
        perc: percTokens[s] || '.',
      });
    }
  }
  return steps;
}

const COMPILED_SONG = compileSong(); // 512 steps @ 128 BPM = 60.0s
const SONG_BPM = 128;

export class LofiSynthAudio {
  constructor() {
    this.ctx = null;
    this.noiseBuffer = null;
    this.masterGain = null;
    this.musicGain = null;
    this.musicDepthFilter = null;
    this.vastDryGain = null;
    this.vastWetGain = null;
    this.vastReverb = null;
    this.abyssDroneGain = null;
    this.sfxGain = null;
    this.lofiFilter = null;
    this.isVastFilter = false;
    this.vastMixFrom = 0;
    this.vastMixTarget = 0;
    this.vastRampStart = 0;
    this.vastRampDur = 5.0;

    this.muted = false;
    this.musicEnabled = true;

    // 4-channel sequencer state
    this.isPlayingMusic = false;
    this.sectorIndex = 0;
    this.speedMultiplier = 1.0;
    this.stepIndex = 0;
    this.nextStepTime = 0;
    this.schedulerId = null;

    // Signal Lost (Game Over) 10s funeral march scheduler
    this.funeralTimer = null;
    this.funeralBus = null;

    // Continuous thruster voice (uses SFX pool)
    this.thrusterNode = null;
    this.thrusterGain = null;
    this.thrusterFilter = null;
  }

  unlock() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return false;
      this.ctx = new AudioCtx();

      // Master lo-fi chain: warm CRT speaker lowpass + dynamics compressor -> masterGain
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.muted ? 0 : 0.72;

      this.lofiFilter = this.ctx.createBiquadFilter();
      this.lofiFilter.type = 'lowpass';
      this.lofiFilter.frequency.value = 7200;
      this.lofiFilter.Q.value = 0.7;

      const compressor = this.ctx.createDynamicsCompressor();
      compressor.threshold.value = -14;
      compressor.knee.value = 18;
      compressor.ratio.value = 6;
      compressor.attack.value = 0.004;
      compressor.release.value = 0.14;

      this.musicGain = this.ctx.createGain();
      this.musicGain.gain.value = this.musicEnabled ? 0.36 : 0;

      // Dedicated music-only low-pass filter + stereo abyssal Convolver reverb for Graveyard Drift
      this.musicDepthFilter = this.ctx.createBiquadFilter();
      this.musicDepthFilter.type = 'lowpass';
      this.musicDepthFilter.frequency.value = this.isVastFilter ? 1050 : 9600;
      this.musicDepthFilter.Q.value = this.isVastFilter ? 1.15 : 0.7;

      this.vastDryGain = this.ctx.createGain();
      this.vastDryGain.gain.value = this.isVastFilter ? 0.58 : 1.0;

      this.vastReverb = this.ctx.createConvolver();
      this.vastReverb.buffer = this._createAbyssImpulse(3.2, 2.6);

      const reverbTone = this.ctx.createBiquadFilter();
      reverbTone.type = 'lowpass';
      reverbTone.frequency.value = 2100;

      this.vastWetGain = this.ctx.createGain();
      this.vastWetGain.gain.value = this.isVastFilter ? 0.78 : 0.0;

      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.value = 0.78;

      this.musicGain.connect(this.musicDepthFilter);
      this.musicDepthFilter.connect(this.vastDryGain);
      this.vastDryGain.connect(this.lofiFilter);

      this.musicDepthFilter.connect(this.vastReverb);
      this.vastReverb.connect(reverbTone);
      reverbTone.connect(this.vastWetGain);
      this.vastWetGain.connect(this.lofiFilter);

      this.sfxGain.connect(this.lofiFilter);
      this.lofiFilter.connect(compressor);
      compressor.connect(this.masterGain);
      this.masterGain.connect(this.ctx.destination);

      this.noiseBuffer = this._createNoiseBuffer(1.5);
      this._initThruster();
      this._initAbyssDrone();
    }

    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return true;
  }

  _createNoiseBuffer(seconds) {
    const sampleRate = this.ctx.sampleRate;
    const len = Math.floor(sampleRate * seconds);
    const buffer = this.ctx.createBuffer(1, len, sampleRate);
    const data = buffer.getChannelData(0);
    // Slightly stepped lo-fi white noise (sample-and-hold every 2 samples)
    let hold = 0;
    for (let i = 0; i < len; i++) {
      if ((i & 1) === 0) hold = Math.random() * 2 - 1;
      data[i] = hold;
    }
    return buffer;
  }

  _initThruster() {
    if (!this.ctx || this.thrusterNode) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    src.loop = true;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 260;
    filter.Q.value = 1.4;

    const gain = this.ctx.createGain();
    gain.gain.value = 0;

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGain);
    src.start();

    this.thrusterNode = src;
    this.thrusterFilter = filter;
    this.thrusterGain = gain;
  }

  _createAbyssImpulse(seconds = 3.2, decayPower = 2.6) {
    const rate = this.ctx.sampleRate;
    const len = Math.floor(rate * seconds);
    const buffer = this.ctx.createBuffer(2, len, rate);
    const preDelaySamples = Math.floor(rate * 0.028);

    for (let ch = 0; ch < 2; ch++) {
      const data = buffer.getChannelData(ch);
      let lp = 0;
      for (let i = 0; i < len; i++) {
        if (i < preDelaySamples) {
          data[i] = 0;
          continue;
        }
        const envPos = (i - preDelaySamples) / Math.max(1, len - preDelaySamples);
        const attack = Math.min(1, (i - preDelaySamples) / (rate * 0.04));
        const env = attack * Math.pow(1 - envPos, decayPower);
        const white = Math.random() * 2 - 1;
        // Darken impulse gradually for cavernous deep-space diffusion
        lp = lp * 0.74 + white * 0.26;
        data[i] = lp * env;
      }
    }
    return buffer;
  }

  _initAbyssDrone() {
    if (!this.ctx || !this.musicGain || this.abyssDroneGain) return;
    const oscA = this.ctx.createOscillator();
    oscA.type = 'sine';
    oscA.frequency.value = 55.0; // A1 sub anchor

    const oscB = this.ctx.createOscillator();
    oscB.type = 'triangle';
    oscB.frequency.value = 55.28; // Slow beating detune

    const filt = this.ctx.createBiquadFilter();
    filt.type = 'lowpass';
    filt.frequency.value = 180;

    const gain = this.ctx.createGain();
    gain.gain.value = this.isVastFilter ? 0.14 : 0;

    oscA.connect(filt);
    oscB.connect(filt);
    filt.connect(gain);
    gain.connect(this.musicGain);

    oscA.start();
    oscB.start();
    this.abyssDroneGain = gain;
  }

  setMuted(muted) {
    this.muted = muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(muted ? 0 : 0.72, this.ctx.currentTime, 0.02);
    }
  }

  setMusicEnabled(enabled) {
    this.musicEnabled = enabled;
    if (this.musicGain && this.ctx) {
      this.musicGain.gain.setTargetAtTime(enabled ? 0.36 : 0, this.ctx.currentTime, 0.04);
    }
  }

  _getVastMix(time = this.ctx ? this.ctx.currentTime : 0) {
    if (this.vastRampDur <= 0) return this.vastMixTarget;
    const t = Math.max(0, Math.min(1, (time - this.vastRampStart) / this.vastRampDur));
    const eased = t * t * (3 - 2 * t);
    return this.vastMixFrom + (this.vastMixTarget - this.vastMixFrom) * eased;
  }

  _setVastState(enabled, duration = 5.0) {
    const now = this.ctx ? this.ctx.currentTime : 0;
    const currentMix = this._getVastMix(now);
    this.isVastFilter = enabled;
    this.vastMixFrom = currentMix;
    this.vastMixTarget = enabled ? 1 : 0;
    this.vastRampStart = now;
    this.vastRampDur = Math.max(0.05, duration);
    this._applyVastFilter(enabled, this.vastRampDur);
  }

  _rampParam(param, target, now, duration, exponential = false) {
    const cur = exponential
      ? Math.max(40, Math.min(20000, param.value || target))
      : Number.isFinite(param.value)
      ? param.value
      : target;
    param.cancelScheduledValues(now);
    param.setValueAtTime(cur, now);
    if (exponential) {
      param.exponentialRampToValueAtTime(target, now + duration);
    } else {
      param.linearRampToValueAtTime(target, now + duration);
    }
  }

  _applyVastFilter(enabled, duration = 5.0) {
    if (!this.ctx || !this.musicDepthFilter) return;
    const now = this.ctx.currentTime;
    const dur = Math.max(0.05, duration);

    this._rampParam(this.musicDepthFilter.frequency, enabled ? 1050 : 9600, now, dur, true);
    this._rampParam(this.musicDepthFilter.Q, enabled ? 1.15 : 0.7, now, dur, false);

    if (this.vastDryGain && this.vastWetGain) {
      this._rampParam(this.vastDryGain.gain, enabled ? 0.58 : 1.0, now, dur, false);
      this._rampParam(this.vastWetGain.gain, enabled ? 0.78 : 0.0, now, dur, false);
    }

    if (this.abyssDroneGain) {
      this._rampParam(this.abyssDroneGain.gain, enabled ? 0.14 : 0.0, now, dur, false);
    }
  }

  setMusicState({ playing, sector = 0, speedMultiplier = 1.0, biome = null, vastAbyss = undefined }) {
    this.sectorIndex = Math.max(0, sector % 4);
    this.speedMultiplier = speedMultiplier;

    if (playing && !this.isPlayingMusic) {
      this.startMusic();
    } else if (!playing && this.isPlayingMusic) {
      this.stopMusic();
    }

    const abyssActive = vastAbyss !== undefined ? Boolean(vastAbyss) : biome === 'debris';
    const wantVast = Boolean(playing && abyssActive);
    if (wantVast !== this.isVastFilter) {
      this._setVastState(wantVast, 5.0);
    }
  }

  startMusic() {
    this.stopGameOverMarch();
    if (!this.unlock() || this.isPlayingMusic) return;
    this.isPlayingMusic = true;
    this.stepIndex = 0;
    this.nextStepTime = this.ctx.currentTime + 0.04;
    this.schedulerId = window.setInterval(() => this._scheduleMusic(), 25);
  }

  stopMusic() {
    this.isPlayingMusic = false;
    if (this.isVastFilter) {
      this._setVastState(false, 1.2);
    }
    if (this.schedulerId !== null) {
      clearInterval(this.schedulerId);
      this.schedulerId = null;
    }
  }

  /**
   * Core ADSR Synth Voice: supports 'sine', 'square', 'sawtooth', and 'noise',
   * with optional LFO vibrato for expressive sustained arcade leads.
   */
  playVoice({
    wave = 'square',
    freq = 440,
    endFreq = null,
    attack = 0.005,
    decay = 0.06,
    sustain = 0.35,
    release = 0.08,
    hold = 0.04,
    volume = 0.25,
    filterType = null,
    filterFreq = 4000,
    filterEndFreq = null,
    filterQ = 1.0,
    vibratoDepth = 0,
    vibratoRate = 5.6,
    vibratoDelay = 0.08,
    startTime = null,
    bus = 'sfx',
    targetGain = null,
  }) {
    if (!this.ctx || this.muted) return;
    const now = startTime ?? this.ctx.currentTime;
    const targetBus = targetGain ?? (bus === 'music' ? this.musicGain : this.sfxGain);
    if (!targetBus) return;

    let src;
    let lfo = null;
    if (wave === 'noise') {
      src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      src.loop = true;
    } else {
      src = this.ctx.createOscillator();
      src.type = wave;
      src.frequency.setValueAtTime(Math.max(20, freq), now);
      if (endFreq !== null) {
        const pitchDur = Math.max(0.01, attack + decay + hold + release * 0.6);
        src.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + pitchDur);
      }
      if (vibratoDepth > 0) {
        lfo = this.ctx.createOscillator();
        lfo.type = 'sine';
        lfo.frequency.setValueAtTime(vibratoRate, now);
        const lfoGain = this.ctx.createGain();
        lfoGain.gain.setValueAtTime(0, now);
        lfoGain.gain.setValueAtTime(0, now + vibratoDelay);
        lfoGain.gain.linearRampToValueAtTime(vibratoDepth, now + vibratoDelay + 0.09);
        lfo.connect(lfoGain);
        lfoGain.connect(src.frequency);
      }
    }

    const env = this.ctx.createGain();
    const peak = Math.max(0.0001, volume);
    const susLevel = Math.max(0.0001, peak * sustain);

    const tA = now + Math.max(0.002, attack);
    const tD = tA + Math.max(0.004, decay);
    const tS = tD + Math.max(0.002, hold);
    const tR = tS + Math.max(0.006, release);

    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(peak, tA);
    env.gain.linearRampToValueAtTime(susLevel, tD);
    env.gain.setValueAtTime(susLevel, tS);
    env.gain.exponentialRampToValueAtTime(0.0001, tR);

    if (filterType) {
      const filt = this.ctx.createBiquadFilter();
      filt.type = filterType;
      filt.frequency.setValueAtTime(filterFreq, now);
      if (filterEndFreq !== null) {
        filt.frequency.exponentialRampToValueAtTime(Math.max(30, filterEndFreq), tR);
      }
      filt.Q.value = filterQ;
      src.connect(filt);
      filt.connect(env);
    } else {
      src.connect(env);
    }

    env.connect(targetBus);
    src.start(now);
    src.stop(tR + 0.02);
    if (lfo) {
      lfo.start(now);
      lfo.stop(tR + 0.02);
    }
  }

  _scheduleMusic() {
    if (!this.ctx || !this.isPlayingMusic) return;
    const lookahead = 0.12;
    while (this.nextStepTime < this.ctx.currentTime + lookahead) {
      // Subtle tempo lift in Sector 4 (boss) and eased weightless drift into/out of Graveyard Drift
      const vastMix = this._getVastMix(this.nextStepTime);
      const baseTempo = this.sectorIndex === 3 ? 1.035 : 1.0;
      const sectorTempo = baseTempo * (1 - 0.10 * vastMix);
      const thrustTempo = 1 + (this.speedMultiplier - 1) * 0.05;
      const stepDur = 60 / (SONG_BPM * sectorTempo * thrustTempo) / 4;

      this._triggerMusicStep(this.stepIndex, this.nextStepTime, stepDur);
      this.nextStepTime += stepDur;
      this.stepIndex = (this.stepIndex + 1) % COMPILED_SONG.length;
    }
  }

  _triggerMusicStep(stepIdx, t, stepDur) {
    if (!this.musicEnabled || this.muted) return;
    const st = COMPILED_SONG[stepIdx];

    // Subtle dynamic filter sheen per sector + afterburner thrust
    const thrustOpen = Math.max(0, this.speedMultiplier - 1) * 900;
    const sectorWarmth = this.sectorIndex === 2 ? -550 : this.sectorIndex === 3 ? 650 : 0;

    // Channel 1: Lead (Square / Sawtooth with singing vibrato on sustained notes)
    if (st.leadMidi > 0) {
      const freq = midiToFreq(st.leadMidi);
      const heldSec = Math.max(0.04, st.leadSteps * stepDur);
      const isLong = st.leadSteps >= 3;
      const isSaw = st.leadWave === 'sawtooth';

      this.playVoice({
        wave: st.leadWave,
        freq,
        attack: isSaw ? 0.018 : 0.005,
        decay: isLong ? 0.09 : 0.045,
        sustain: isLong ? 0.62 : 0.32,
        hold: Math.max(0.02, heldSec - 0.09),
        release: isLong ? 0.14 : 0.065,
        volume: isSaw ? 0.17 : 0.15,
        filterType: 'lowpass',
        filterFreq: Math.max(1200, (isSaw ? 2400 : 3400) + sectorWarmth + thrustOpen),
        filterQ: isSaw ? 1.8 : 0.8,
        vibratoDepth: isLong ? freq * 0.0065 : 0,
        vibratoRate: 5.8,
        vibratoDelay: 0.09,
        startTime: t,
        bus: 'music',
      });
    }

    // Channel 2: Harmony / Arp (Sawtooth wave with subtle lowpass sweep)
    if (st.arpMidi > 0) {
      const isHalftime = st.style === 'halftime';
      const isOverdrive = st.style === 'overdrive';
      this.playVoice({
        wave: 'sawtooth',
        freq: midiToFreq(st.arpMidi),
        attack: isHalftime ? 0.012 : 0.003,
        decay: 0.04,
        sustain: isHalftime ? 0.38 : 0.22,
        hold: stepDur * st.arpHoldSteps * 0.55,
        release: isHalftime ? 0.12 : 0.055,
        volume: isOverdrive ? 0.115 : 0.095,
        filterType: 'lowpass',
        filterFreq: Math.max(900, (isOverdrive ? 2350 : 1750) + sectorWarmth + thrustOpen),
        filterEndFreq: 850,
        startTime: t,
        bus: 'music',
      });
    }

    // Channel 3: Bassline (Punchy Square octaves or brooding Sawtooth in halftime)
    if (st.bassMidi > 0) {
      const isSawBass = st.bassWave === 'sawtooth';
      const holdSec = Math.max(0.02, st.bassHoldSteps * stepDur * 0.65);
      this.playVoice({
        wave: st.bassWave,
        freq: midiToFreq(st.bassMidi),
        attack: isSawBass ? 0.014 : 0.003,
        decay: isSawBass ? 0.16 : 0.045,
        sustain: isSawBass ? 0.52 : 0.55,
        hold: holdSec,
        release: isSawBass ? 0.22 : 0.055,
        volume: isSawBass ? 0.24 : 0.21,
        filterType: 'lowpass',
        filterFreq: isSawBass ? 620 : 820 + Math.max(0, sectorWarmth * 0.3),
        filterQ: isSawBass ? 2.2 : 1.0,
        startTime: t,
        bus: 'music',
      });
    }

    // Channel 4: Drums (Strictly 1 voice per step; smoothly softened & de-busied across 5s abyss ease)
    const hit = st.perc;
    const vastMix = this._getVastMix(t);
    const drumScale = 1 - 0.48 * vastMix;
    if (hit === 'K') {
      this.playVoice({
        wave: 'sine',
        freq: 146 - 28 * vastMix,
        endFreq: 36,
        attack: 0.002,
        decay: 0.065,
        sustain: 0.14,
        hold: 0.01,
        release: 0.065 + 0.045 * vastMix,
        volume: 0.36 * drumScale,
        startTime: t,
        bus: 'music',
      });
    } else if (hit === 'S') {
      const isHalftime = st.style === 'halftime';
      this.playVoice({
        wave: 'noise',
        attack: 0.002,
        decay: isHalftime ? 0.11 : 0.055 + 0.055 * vastMix,
        sustain: isHalftime ? 0.22 : 0.12,
        hold: isHalftime ? 0.04 : 0.01,
        release: isHalftime ? 0.18 : 0.08 + 0.10 * vastMix,
        volume: (isHalftime ? 0.26 : 0.22) * drumScale,
        filterType: 'bandpass',
        filterFreq: 1950 - 700 * vastMix,
        filterQ: 0.9,
        startTime: t,
        bus: 'music',
      });
    } else if (hit === 'G') {
      // Ghost snare hit
      this.playVoice({
        wave: 'noise',
        attack: 0.002,
        decay: 0.03,
        sustain: 0.06,
        hold: 0.004,
        release: 0.035,
        volume: 0.08 * drumScale,
        filterType: 'bandpass',
        filterFreq: 2100 - 700 * vastMix,
        filterQ: 1.1,
        startTime: t,
        bus: 'music',
      });
    } else if (hit === 'H') {
      const hatScale = Math.max(0, 1 - vastMix * 1.35);
      if (hatScale <= 0.02) return; // Fade out tight 16th hi-hats smoothly into the void
      this.playVoice({
        wave: 'noise',
        attack: 0.001,
        decay: 0.018,
        sustain: 0.05,
        hold: 0.002,
        release: 0.022,
        volume: 0.085 * hatScale,
        filterType: 'highpass',
        filterFreq: 5600,
        startTime: t,
        bus: 'music',
      });
    } else if (hit === 'O') {
      this.playVoice({
        wave: 'noise',
        attack: 0.002,
        decay: 0.05,
        sustain: 0.18,
        hold: 0.03,
        release: 0.095,
        volume: 0.12,
        filterType: 'highpass',
        filterFreq: 4600,
        startTime: t,
        bus: 'music',
      });
    } else if (hit === 'C') {
      // Crash cymbal swell on major section drops
      this.playVoice({
        wave: 'noise',
        attack: 0.004,
        decay: 0.18,
        sustain: 0.22,
        hold: 0.08,
        release: 0.42,
        volume: 0.22,
        filterType: 'bandpass',
        filterFreq: 3400,
        filterEndFreq: 1800,
        filterQ: 0.7,
        startTime: t,
        bus: 'music',
      });
    } else if (hit === 'T') {
      // Classic 80s arcade synth tom for fills
      this.playVoice({
        wave: 'sine',
        freq: 210 - (stepIdx % 4) * 26,
        endFreq: 78,
        attack: 0.002,
        decay: 0.075,
        sustain: 0.18,
        hold: 0.01,
        release: 0.07,
        volume: 0.26,
        startTime: t,
        bus: 'music',
      });
    }
  }

  // --- Unlimited-Channel Sound Effects ---

  updateThruster(climbing, thrusting, braking, alive) {
    if (!this.ctx || !this.thrusterGain || !this.thrusterFilter) return;
    const now = this.ctx.currentTime;
    if (!alive || this.muted) {
      this.thrusterGain.gain.setTargetAtTime(0, now, 0.04);
      return;
    }
    const level = (climbing ? 0.075 : 0.015) + (thrusting ? 0.09 : 0) + (braking ? 0.045 : 0);
    const freq = climbing ? (thrusting ? 540 : 380) : (thrusting ? 460 : 210);
    this.thrusterGain.gain.setTargetAtTime(level, now, 0.04);
    this.thrusterFilter.frequency.setTargetAtTime(freq, now, 0.05);
  }

  playLaser() {
    this.playVoice({
      wave: 'square',
      freq: 920 + Math.random() * 80,
      endFreq: 210,
      attack: 0.002,
      decay: 0.035,
      sustain: 0.15,
      hold: 0.01,
      release: 0.045,
      volume: 0.16,
      filterType: 'lowpass',
      filterFreq: 3800,
    });
    this.playVoice({
      wave: 'noise',
      attack: 0.001,
      decay: 0.012,
      sustain: 0.05,
      hold: 0,
      release: 0.018,
      volume: 0.08,
      filterType: 'highpass',
      filterFreq: 3200,
    });
  }

  playBombDrop() {
    this.playVoice({
      wave: 'sine',
      freq: 640,
      endFreq: 170,
      attack: 0.008,
      decay: 0.12,
      sustain: 0.4,
      hold: 0.08,
      release: 0.16,
      volume: 0.18,
    });
  }

  playExplosion(size = 1.0) {
    const durScale = Math.min(2.2, Math.max(0.6, size));
    this.playVoice({
      wave: 'sine',
      freq: 130 * (1 / Math.sqrt(durScale)),
      endFreq: 26,
      attack: 0.003,
      decay: 0.09 * durScale,
      sustain: 0.2,
      hold: 0.04 * durScale,
      release: 0.22 * durScale,
      volume: Math.min(0.55, 0.34 * size),
    });
    this.playVoice({
      wave: 'sawtooth',
      freq: 180,
      endFreq: 38,
      attack: 0.002,
      decay: 0.06 * durScale,
      sustain: 0.15,
      hold: 0.02,
      release: 0.14 * durScale,
      volume: Math.min(0.32, 0.18 * size),
      filterType: 'lowpass',
      filterFreq: 900,
    });
    this.playVoice({
      wave: 'noise',
      attack: 0.004,
      decay: 0.14 * durScale,
      sustain: 0.28,
      hold: 0.08 * durScale,
      release: 0.34 * durScale,
      volume: Math.min(0.45, 0.28 * size),
      filterType: 'lowpass',
      filterFreq: 2600,
      filterEndFreq: 220,
    });
  }

  playFuelPickup() {
    const now = this.ctx ? this.ctx.currentTime : 0;
    [523.25, 659.25, 783.99, 1046.5].forEach((f, idx) => {
      this.playVoice({
        wave: 'sine',
        freq: f,
        attack: 0.004,
        decay: 0.04,
        sustain: 0.3,
        hold: 0.02,
        release: 0.07,
        volume: 0.2,
        startTime: now + idx * 0.045,
      });
    });
  }

  playBombPickup() {
    const now = this.ctx ? this.ctx.currentTime : 0;
    [440, 660, 880].forEach((f, idx) => {
      this.playVoice({
        wave: 'square',
        freq: f,
        attack: 0.003,
        decay: 0.035,
        sustain: 0.25,
        hold: 0.015,
        release: 0.06,
        volume: 0.15,
        filterType: 'lowpass',
        filterFreq: 2800,
        startTime: now + idx * 0.05,
      });
    });
  }

  playLowFuelBeep() {
    this.playVoice({
      wave: 'square',
      freq: 740,
      endFreq: 520,
      attack: 0.003,
      decay: 0.04,
      sustain: 0.2,
      hold: 0.02,
      release: 0.04,
      volume: 0.11,
      filterType: 'lowpass',
      filterFreq: 2200,
    });
  }

  playSectorBanner() {
    const now = this.ctx ? this.ctx.currentTime : 0;
    [330, 440, 660].forEach((f, idx) => {
      this.playVoice({
        wave: 'sawtooth',
        freq: f,
        attack: 0.008,
        decay: 0.08,
        sustain: 0.4,
        hold: 0.08,
        release: 0.16,
        volume: 0.14,
        filterType: 'lowpass',
        filterFreq: 2400,
        startTime: now + idx * 0.07,
      });
    });
  }

  playPlayerDeath() {
    this.playExplosion(1.9);
    const now = this.ctx ? this.ctx.currentTime : 0;
    this.playVoice({
      wave: 'sawtooth',
      freq: 360,
      endFreq: 45,
      attack: 0.01,
      decay: 0.28,
      sustain: 0.25,
      hold: 0.1,
      release: 0.45,
      volume: 0.28,
      filterType: 'lowpass',
      filterFreq: 1400,
      filterEndFreq: 180,
      startTime: now + 0.05,
    });
  }

  playPowerup(kind = 'double') {
    const now = this.ctx ? this.ctx.currentTime : 0;
    const notes =
      kind === 'life'
        ? [523.25, 659.25, 783.99, 1046.5, 1318.5, 1567.98]
        : kind === 'laser'
        ? [523.25, 659.25, 783.99, 1046.5, 1318.5]
        : kind === 'megabomb'
        ? [392.0, 523.25, 659.25, 987.77]
        : [440, 554.37, 659.25, 880];
    notes.forEach((f, idx) => {
      this.playVoice({
        wave: kind === 'laser' ? 'sawtooth' : 'square',
        freq: f,
        attack: 0.003,
        decay: 0.04,
        sustain: 0.35,
        hold: 0.02,
        release: 0.08,
        volume: 0.18,
        filterType: 'lowpass',
        filterFreq: 3800,
        startTime: now + idx * 0.042,
      });
    });
  }

  playLaserBeamPulse() {
    this.playVoice({
      wave: 'sawtooth',
      freq: 190 + Math.random() * 55,
      endFreq: 110,
      attack: 0.002,
      decay: 0.03,
      sustain: 0.5,
      hold: 0.03,
      release: 0.04,
      volume: 0.16,
      filterType: 'bandpass',
      filterFreq: 1400 + Math.random() * 900,
      filterQ: 1.8,
    });
    this.playVoice({
      wave: 'noise',
      attack: 0.002,
      decay: 0.02,
      sustain: 0.35,
      hold: 0.025,
      release: 0.03,
      volume: 0.12,
      filterType: 'highpass',
      filterFreq: 2600,
    });
  }

  playMegaBomb() {
    this.playExplosion(2.4);
    const now = this.ctx ? this.ctx.currentTime : 0;
    this.playVoice({
      wave: 'sine',
      freq: 95,
      endFreq: 22,
      attack: 0.004,
      decay: 0.25,
      sustain: 0.35,
      hold: 0.18,
      release: 0.65,
      volume: 0.62,
      startTime: now,
    });
    this.playVoice({
      wave: 'noise',
      attack: 0.005,
      decay: 0.25,
      sustain: 0.4,
      hold: 0.25,
      release: 0.75,
      volume: 0.48,
      filterType: 'lowpass',
      filterFreq: 3800,
      filterEndFreq: 160,
      startTime: now + 0.02,
    });
  }

  playHazardClank() {
    this.playVoice({
      wave: 'triangle',
      freq: 145,
      endFreq: 42,
      attack: 0.002,
      decay: 0.06,
      sustain: 0.15,
      hold: 0.02,
      release: 0.08,
      volume: 0.18,
    });
    this.playVoice({
      wave: 'noise',
      attack: 0.002,
      decay: 0.04,
      sustain: 0.1,
      hold: 0.01,
      release: 0.05,
      volume: 0.12,
      filterType: 'bandpass',
      filterFreq: 1100,
    });
  }

  playHazardZap() {
    this.playVoice({
      wave: 'sawtooth',
      freq: 520,
      endFreq: 210,
      attack: 0.003,
      decay: 0.06,
      sustain: 0.25,
      hold: 0.04,
      release: 0.08,
      volume: 0.13,
      filterType: 'bandpass',
      filterFreq: 1800,
      filterQ: 2.0,
    });
  }

  playTypeTick() {
    this.playVoice({
      wave: 'square',
      freq: 980,
      endFreq: 720,
      attack: 0.001,
      decay: 0.014,
      sustain: 0.05,
      hold: 0.005,
      release: 0.01,
      volume: 0.045,
      filterType: 'highpass',
      filterFreq: 1400,
    });
  }

  playFireworkPop() {
    this.playVoice({
      wave: 'sine',
      freq: 340 + Math.random() * 240,
      endFreq: 140,
      attack: 0.002,
      decay: 0.05,
      sustain: 0.12,
      hold: 0.01,
      release: 0.08,
      volume: 0.09,
    });
    this.playVoice({
      wave: 'noise',
      attack: 0.002,
      decay: 0.07,
      sustain: 0.14,
      hold: 0.03,
      release: 0.14,
      volume: 0.10,
      filterType: 'bandpass',
      filterFreq: 1600 + Math.random() * 900,
      filterQ: 1.4,
    });
  }

  stopGameOverMarch() {
    if (this.funeralTimer !== null) {
      clearInterval(this.funeralTimer);
      this.funeralTimer = null;
    }
    if (this.funeralBus && this.ctx) {
      const deadBus = this.funeralBus;
      this.funeralBus = null;
      const now = this.ctx.currentTime;
      try {
        deadBus.gain.cancelScheduledValues(now);
        deadBus.gain.setValueAtTime(deadBus.gain.value, now);
        deadBus.gain.linearRampToValueAtTime(0, now + 0.04);
      } catch {}
      setTimeout(() => {
        try {
          deadBus.disconnect();
        } catch {}
      }, 80);
    }
  }

  /**
   * 10.0-second futuristic funeral march ("SIGNAL LOST // 1999 REQUIEM")
   * Scheduled cleanly via lookahead timer so retrying cancels remaining notes immediately.
   */
  playGameOverMarch() {
    this.stopGameOverMarch();
    if (!this.unlock() || !this.musicGain) return;

    const bus = this.ctx.createGain();
    bus.gain.value = 1.0;
    bus.connect(this.musicGain);
    this.funeralBus = bus;

    const events = [
      // Bar 1 (0.00s - 5.00s @ 48 BPM): Dotted funeral march over Am -> F
      { t: 0.00, bass: 'A2', bassDur: 1.15, pad: ['C4', 'E4'], padDur: 2.2, lead: 'A4', leadDur: 0.72, drum: 'K' },
      { t: 0.9375, lead: 'A4', leadDur: 0.20, drum: 'S' },
      { t: 1.25, bass: 'A2', bassDur: 1.15, lead: 'A4', leadDur: 0.72, drum: 'K' },
      { t: 2.1875, lead: 'A4', leadDur: 0.20, drum: 'S' },
      { t: 2.50, bass: 'F2', bassDur: 1.15, pad: ['A3', 'C4'], padDur: 2.2, lead: 'C5', leadDur: 0.72, drum: 'K' },
      { t: 3.4375, lead: 'B4', leadDur: 0.20, drum: 'S' },
      { t: 3.75, bass: 'F2', bassDur: 1.15, lead: 'B4', leadDur: 0.45, drum: 'K' },
      { t: 4.375, lead: 'A4', leadDur: 0.45, drum: 'G' },

      // Bar 2 (5.00s - 10.00s): Dm -> E7 -> final Am carrier fade
      { t: 5.00, bass: 'D2', bassDur: 1.15, pad: ['F3', 'D4'], padDur: 1.1, lead: 'A4', leadDur: 0.45, drum: 'K' },
      { t: 5.625, lead: 'G#4', leadDur: 0.45, drum: 'G' },
      { t: 6.25, bass: 'E2', bassDur: 1.15, pad: ['E3', 'B3', 'G#4'], padDur: 1.1, lead: 'A4', leadDur: 0.72, drum: 'K' },
      { t: 7.1875, lead: 'E4', leadDur: 0.22, drum: 'S' },
      { t: 7.50, bass: 'A1', bassDur: 2.15, pad: ['E3', 'C4', 'E4'], padDur: 2.1, lead: 'A4', leadDur: 2.05, drum: 'K' },
      { t: 8.40, drum: 'STATIC' },
    ];

    const startTime = this.ctx.currentTime + 0.05;
    let nextIdx = 0;

    const scheduleChunk = () => {
      if (!this.ctx || this.funeralBus !== bus) return;
      const horizon = this.ctx.currentTime + 0.16;

      while (nextIdx < events.length && startTime + events[nextIdx].t <= horizon) {
        const ev = events[nextIdx++];
        const when = startTime + ev.t;

        if (this.musicEnabled && !this.muted) {
          if (ev.bass) {
            this.playVoice({
              wave: 'sawtooth',
              freq: midiToFreq(noteToMidi(ev.bass)),
              attack: 0.03,
              decay: 0.18,
              sustain: 0.62,
              hold: ev.bassDur * 0.72,
              release: 0.32,
              volume: 0.26,
              filterType: 'lowpass',
              filterFreq: 420,
              filterEndFreq: 190,
              filterQ: 1.6,
              startTime: when,
              targetGain: bus,
            });
          }

          if (ev.pad) {
            ev.pad.forEach((n) => {
              this.playVoice({
                wave: 'triangle',
                freq: midiToFreq(noteToMidi(n)),
                attack: 0.08,
                decay: 0.22,
                sustain: 0.55,
                hold: Math.max(0.1, ev.padDur * 0.68),
                release: 0.35,
                volume: 0.085,
                filterType: 'lowpass',
                filterFreq: 1350,
                startTime: when,
                targetGain: bus,
              });
            });
          }

          if (ev.lead) {
            const f = midiToFreq(noteToMidi(ev.lead));
            const isLong = ev.leadDur >= 0.45;
            this.playVoice({
              wave: 'sawtooth',
              freq: f,
              attack: isLong ? 0.045 : 0.012,
              decay: 0.10,
              sustain: 0.65,
              hold: Math.max(0.04, ev.leadDur * 0.75),
              release: isLong ? 0.28 : 0.09,
              volume: 0.17,
              filterType: 'lowpass',
              filterFreq: 2100,
              filterEndFreq: 1150,
              filterQ: 1.5,
              vibratoDepth: isLong ? f * 0.0085 : 0,
              vibratoRate: 4.8,
              vibratoDelay: 0.10,
              startTime: when,
              targetGain: bus,
            });
          }

          if (ev.drum === 'K') {
            this.playVoice({
              wave: 'sine',
              freq: 98,
              endFreq: 34,
              attack: 0.004,
              decay: 0.14,
              sustain: 0.18,
              hold: 0.02,
              release: 0.18,
              volume: 0.32,
              startTime: when,
              targetGain: bus,
            });
          } else if (ev.drum === 'S' || ev.drum === 'G') {
            this.playVoice({
              wave: 'noise',
              attack: 0.006,
              decay: 0.07,
              sustain: 0.14,
              hold: 0.015,
              release: 0.11,
              volume: ev.drum === 'S' ? 0.14 : 0.07,
              filterType: 'bandpass',
              filterFreq: 950,
              filterQ: 1.2,
              startTime: when,
              targetGain: bus,
            });
          } else if (ev.drum === 'STATIC') {
            this.playVoice({
              wave: 'noise',
              attack: 0.25,
              decay: 0.35,
              sustain: 0.35,
              hold: 0.45,
              release: 0.55,
              volume: 0.06,
              filterType: 'bandpass',
              filterFreq: 1100,
              filterEndFreq: 360,
              filterQ: 1.8,
              startTime: when,
              targetGain: bus,
            });
          }
        }
      }

      if (nextIdx >= events.length && this.ctx.currentTime >= startTime + 10.2) {
        this.stopGameOverMarch();
      }
    };

    scheduleChunk();
    this.funeralTimer = window.setInterval(scheduleChunk, 50);
  }
}
