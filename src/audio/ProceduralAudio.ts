// Web Audio API-гаар бүх дууг шууд нийлэгжүүлнэ — гадаад файл огт хэрэггүй.
type Surface = 'snow' | 'wood' | 'stone';

export class ProceduralAudio {
  ctx: AudioContext;
  master: GainNode;
  private white: AudioBuffer;
  private brown: AudioBuffer;
  private windGain: GainNode; private windFilter: BiquadFilterNode; private windLfo: OscillatorNode;
  private fireGain: GainNode; private fireLevel = 0; private nextCrackle = 0;
  private droneGain: GainNode; private droneFilter: BiquadFilterNode; private droneOsc: OscillatorNode[] = [];
  private radioGain: GainNode; private radioFilter: BiquadFilterNode; private radioLevel = 0; private nextRadioTone = 0;
  private heartLevel = 0; private nextBeat = 0;
  private roomLP: BiquadFilterNode;

  constructor(volume = 0.8) {
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    this.ctx = new AC();
    const c = this.ctx;
    this.master = c.createGain(); this.master.gain.value = volume;
    const comp = c.createDynamicsCompressor(); comp.threshold.value = -18; comp.ratio.value = 4;
    this.master.connect(comp).connect(c.destination);
    this.roomLP = c.createBiquadFilter(); this.roomLP.type = 'lowpass'; this.roomLP.frequency.value = 8000; this.roomLP.connect(this.master);

    this.white = this.makeNoise(false); this.brown = this.makeNoise(true);

    // Салхи — бор шуугиан + хөдөлгөөнт bandpass
    const ws = this.loopSrc(this.brown);
    this.windFilter = c.createBiquadFilter(); this.windFilter.type = 'bandpass'; this.windFilter.Q.value = 0.9; this.windFilter.frequency.value = 400;
    this.windGain = c.createGain(); this.windGain.gain.value = 0;
    this.windLfo = c.createOscillator(); this.windLfo.frequency.value = 0.07;
    const lfoAmt = c.createGain(); lfoAmt.gain.value = 260; this.windLfo.connect(lfoAmt).connect(this.windFilter.frequency);
    const ws2 = this.loopSrc(this.white); const howl = c.createBiquadFilter(); howl.type = 'bandpass'; howl.frequency.value = 900; howl.Q.value = 12;
    const howlG = c.createGain(); howlG.gain.value = 0.15; const howlLfo = c.createOscillator(); howlLfo.frequency.value = 0.11; const hAmt = c.createGain(); hAmt.gain.value = 350;
    howlLfo.connect(hAmt).connect(howl.frequency); ws2.connect(howl).connect(howlG).connect(this.windGain);
    ws.connect(this.windFilter).connect(this.windGain).connect(this.master);
    this.windLfo.start(); howlLfo.start();

    // Галын суурь шуугиан
    this.fireGain = c.createGain(); this.fireGain.gain.value = 0;
    const fs = this.loopSrc(this.brown); const fl = c.createBiquadFilter(); fl.type = 'lowpass'; fl.frequency.value = 220;
    fs.connect(fl).connect(this.fireGain).connect(this.roomLP);

    // Аймшгийн drone
    this.droneGain = c.createGain(); this.droneGain.gain.value = 0.0;
    this.droneFilter = c.createBiquadFilter(); this.droneFilter.type = 'lowpass'; this.droneFilter.frequency.value = 300;
    [55, 55.7, 82.4, 116.5].forEach((f, i) => { const o = c.createOscillator(); o.type = i % 2 ? 'sawtooth' : 'triangle'; o.frequency.value = f; const g = c.createGain(); g.gain.value = i === 3 ? 0.05 : 0.18; o.connect(g).connect(this.droneFilter); o.start(); this.droneOsc.push(o); });
    this.droneFilter.connect(this.droneGain).connect(this.master);

    // Радио шуугиан
    this.radioGain = c.createGain(); this.radioGain.gain.value = 0;
    this.radioFilter = c.createBiquadFilter(); this.radioFilter.type = 'bandpass'; this.radioFilter.frequency.value = 1800; this.radioFilter.Q.value = 0.7;
    this.loopSrc(this.white).connect(this.radioFilter).connect(this.radioGain).connect(this.roomLP);
  }

  resume() { if (this.ctx.state !== 'running') this.ctx.resume(); }
  setVolume(v: number) { this.master.gain.setTargetAtTime(v, this.ctx.currentTime, 0.1); }

  private makeNoise(brown: boolean) {
    const len = this.ctx.sampleRate * 3; const b = this.ctx.createBuffer(1, len, this.ctx.sampleRate); const d = b.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) { const w = Math.random() * 2 - 1; if (brown) { last = (last + 0.02 * w) / 1.02; d[i] = last * 3.5; } else d[i] = w; }
    return b;
  }
  private loopSrc(buf: AudioBuffer) { const s = this.ctx.createBufferSource(); s.buffer = buf; s.loop = true; s.start(0, Math.random() * 2); return s; }
  private shot(buf: AudioBuffer, dur: number, filterType: BiquadFilterType, freq: number, q: number, peak: number, attack = 0.002, when = 0, out: AudioNode = this.roomLP) {
    const c = this.ctx, t = c.currentTime + when;
    const s = c.createBufferSource(); s.buffer = buf; const f = c.createBiquadFilter(); f.type = filterType; f.frequency.value = freq; f.Q.value = q;
    const g = c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + attack); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f).connect(g).connect(out); s.start(t, Math.random() * 2, dur + 0.05);
    return f;
  }
  private tone(freq: number, dur: number, type: OscillatorType, peak: number, when = 0, slideTo?: number, out: AudioNode = this.master) {
    const c = this.ctx, t = c.currentTime + when;
    const o = c.createOscillator(); o.type = type; o.frequency.setValueAtTime(freq, t); if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    const g = c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(out); o.start(t); o.stop(t + dur + 0.05);
  }

  /** wind 0..1, indoor муудуулна */
  setEnv(wind: number, indoor: boolean) {
    const t = this.ctx.currentTime;
    this.windGain.gain.setTargetAtTime(wind * (indoor ? 0.22 : 0.9), t, 0.6);
    this.windFilter.frequency.setTargetAtTime(indoor ? 260 : 520, t, 0.6);
    this.roomLP.frequency.setTargetAtTime(indoor ? 5200 : 9000, t, 0.5);
  }
  setFire(level: number) { this.fireLevel = level; this.fireGain.gain.setTargetAtTime(level * 0.5, this.ctx.currentTime, 0.3); }
  setDread(level: number) {
    const t = this.ctx.currentTime; this.droneGain.gain.setTargetAtTime(0.02 + level * 0.22, t, 1.2);
    this.droneFilter.frequency.setTargetAtTime(160 + level * 900, t, 1.2);
    this.droneOsc[1].frequency.setTargetAtTime(55.7 + level * 3.3, t, 2);
  }
  setRadio(level: number) { this.radioLevel = level; this.radioGain.gain.setTargetAtTime(level * 0.25, this.ctx.currentTime, 0.1); }
  setHeart(level: number) { this.heartLevel = level; }

  update() {
    const now = this.ctx.currentTime;
    if (this.fireLevel > 0.02 && now > this.nextCrackle) {
      this.nextCrackle = now + 0.03 + Math.random() * 0.25 / (0.3 + this.fireLevel);
      this.shot(this.white, 0.02 + Math.random() * 0.05, 'highpass', 1500 + Math.random() * 3000, 1, 0.08 + Math.random() * 0.35 * this.fireLevel);
    }
    if (this.radioLevel > 0.05 && now > this.nextRadioTone) {
      this.nextRadioTone = now + 0.4 + Math.random() * 1.6;
      if (Math.random() < 0.5) this.tone(400 + Math.random() * 1200, 0.2 + Math.random() * 0.5, 'sine', 0.04 * this.radioLevel, 0, undefined, this.roomLP);
      else this.voice(0.6, 0.08 * this.radioLevel, 1.4);
    }
    if (this.heartLevel > 0.05 && now > this.nextBeat) {
      const bpm = 60 + this.heartLevel * 80; this.nextBeat = now + 60 / bpm;
      this.tone(58, 0.12, 'sine', 0.35 * this.heartLevel); this.tone(52, 0.14, 'sine', 0.25 * this.heartLevel, 0.16);
    }
  }

  step(surface: Surface, run = false) {
    const v = run ? 1.3 : 1;
    if (surface === 'snow') { this.shot(this.white, 0.14, 'bandpass', 2600 + Math.random() * 1200, 0.8, 0.16 * v); this.shot(this.brown, 0.1, 'lowpass', 500, 1, 0.25 * v, 0.003, 0.02); }
    else if (surface === 'wood') { this.tone(90 + Math.random() * 30, 0.09, 'sine', 0.22 * v); this.shot(this.white, 0.05, 'bandpass', 900, 2, 0.07 * v); if (Math.random() < 0.12) this.creak(); }
    else { this.shot(this.white, 0.06, 'bandpass', 1800, 3, 0.1 * v); this.tone(140, 0.05, 'square', 0.03 * v); }
  }
  creak() { const c = this.ctx, t = c.currentTime; const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.setValueAtTime(180 + Math.random() * 120, t); o.frequency.linearRampToValueAtTime(140 + Math.random() * 200, t + 0.5);
    const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 700; f.Q.value = 8; const g = c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.05, t + 0.15); g.gain.linearRampToValueAtTime(0.0001, t + 0.55);
    o.connect(f).connect(g).connect(this.roomLP); o.start(t); o.stop(t + 0.6); }
  knock(n = 3, gap = 0.55, vol = 1) {
    for (let i = 0; i < n; i++) { this.tone(95, 0.22, 'sine', 0.7 * vol, i * gap, 55); this.shot(this.white, 0.08, 'lowpass', 1200, 1, 0.4 * vol, 0.001, i * gap); }
  }
  door(open = true) { this.creak(); this.shot(this.brown, 0.4, 'lowpass', 300, 1, 0.5, 0.01, open ? 0 : 0.2); if (!open) this.tone(70, 0.3, 'sine', 0.5, 0.2, 40); }
  stinger(v = 1) {
    [233, 247, 311, 466, 493].forEach((f, i) => this.tone(f, 2.4, i % 2 ? 'sawtooth' : 'triangle', 0.06 * v, i * 0.02, f * 1.06));
    this.shot(this.white, 1.2, 'highpass', 3000, 0.5, 0.15 * v, 0.01);
  }
  whoosh() { const f = this.shot(this.white, 0.9, 'bandpass', 300, 2, 0.3, 0.3); f.frequency.exponentialRampToValueAtTime(2400, this.ctx.currentTime + 0.8); }
  /** formant синтез — хүний шивнээ/дуу дуурайлт */
  voice(dur = 1.6, vol = 0.12, pitch = 1) {
    const c = this.ctx, t = c.currentTime;
    const src = c.createBufferSource(); src.buffer = this.white; src.loop = true;
    const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = 160 * pitch; const og = c.createGain(); og.gain.value = 0.25;
    const mix = c.createGain(); src.connect(mix); o.connect(og).connect(mix);
    const g = c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + 0.2); g.gain.setValueAtTime(vol, t + dur - 0.3); g.gain.linearRampToValueAtTime(0.0001, t + dur);
    [[700, 1100], [1200, 2300], [2600, 3000]].forEach(([a, b]) => {
      const f = c.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 9;
      for (let k = 0; k < dur / 0.18; k++) f.frequency.setValueAtTime((a + Math.random() * (b - a)) * pitch, t + k * 0.18);
      mix.connect(f).connect(g);
    });
    o.frequency.linearRampToValueAtTime(130 * pitch, t + dur);
    g.connect(this.roomLP); src.start(t); o.start(t); src.stop(t + dur + 0.1); o.stop(t + dur + 0.1);
  }
  pickup() { this.tone(660, 0.08, 'square', 0.06); this.tone(990, 0.12, 'square', 0.05, 0.07); }
  journal() { this.tone(440, 0.15, 'triangle', 0.1); this.tone(554, 0.15, 'triangle', 0.08, 0.1); this.tone(659, 0.3, 'triangle', 0.07, 0.2); }
  insight() { [330, 392, 466, 622].forEach((f, i) => this.tone(f, 0.9, 'sine', 0.08, i * 0.12)); this.tone(70, 1.4, 'sine', 0.25); }
  blip(f = 520) { this.tone(f, 0.06, 'square', 0.04); }
  fail() { this.tone(160, 0.25, 'square', 0.07, 0, 90); }
  fireWhoomp() { this.shot(this.brown, 0.6, 'lowpass', 400, 1, 0.6, 0.02); }
  eat() { for (let i = 0; i < 3; i++) this.shot(this.white, 0.06, 'bandpass', 1400, 2, 0.12, 0.002, i * 0.18); }
  flashClick() { this.tone(2200, 0.02, 'square', 0.05); }
  powerDown() { this.tone(120, 1.4, 'sawtooth', 0.12, 0, 30); }
  ice() { this.tone(1800, 0.6, 'sine', 0.05, 0, 600); this.shot(this.white, 0.4, 'highpass', 4000, 1, 0.1); }
  childCry() { for (let i = 0; i < 3; i++) this.tone(520 + i * 30, 0.5, 'triangle', 0.05, i * 0.6, 380); }
  alarm() { this.tone(880, 0.12, 'square', 0.05); this.tone(660, 0.18, 'square', 0.05, 0.14); }
  taskDone() { this.tone(523, 0.1, 'triangle', 0.09); this.tone(784, 0.22, 'triangle', 0.08, 0.09); }
  note(freq: number, dur = 0.45) { this.tone(freq, dur, 'triangle', 0.14); this.tone(freq * 2, dur * 0.6, 'sine', 0.03); }
  thunk() { this.tone(110, 0.16, 'square', 0.12, 0, 60); this.shot(this.brown, 0.15, 'lowpass', 600, 1, 0.6); }
  crack() { this.shot(this.white, 0.07, 'highpass', 2500 + Math.random() * 2000, 1, 0.35); this.tone(1600 + Math.random() * 800, 0.08, 'sine', 0.04); }
  spark() { this.shot(this.white, 0.05, 'bandpass', 4200, 2, 0.25); }
  glass() { for (let i = 0; i < 6; i++) { this.tone(2000 + Math.random() * 3000, 0.25, 'sine', 0.05, i * 0.03); this.shot(this.white, 0.1, 'highpass', 5000, 1, 0.2, 0.001, i * 0.04); } }
  powerUp() { this.tone(60, 1.0, 'sawtooth', 0.08, 0, 120); this.tone(2400, 0.05, 'square', 0.03, 0.5); }
  rummage() { for (let i = 0; i < 4; i++) this.shot(this.white, 0.06, 'bandpass', 700 + Math.random() * 900, 1.5, 0.12, 0.003, i * 0.12 + Math.random() * 0.05); }
  breathe(inhale: boolean) { this.shot(this.white, 0.5, 'bandpass', inhale ? 900 : 600, 0.8, 0.05, 0.15); }
}
