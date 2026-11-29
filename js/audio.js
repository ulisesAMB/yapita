const SFX = {
  ctx: null, vol: 0.7, musicaOn: false, efectosOn: true, _musica: null,
  iniciar() {
    if (!this.ctx) { try { this.ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return false; } }
    if (this.ctx.state === 'suspended') this.ctx.resume();
    return true;
  },
  _salida(g = 1) { const n = this.ctx.createGain(); n.gain.value = this.vol * g; n.connect(this.ctx.destination); return n; },
  tono(f, dur = .12, tipo = 'sine', g = .3, cuando = 0, desliz = 0) {
    if (!this.efectosOn || !this.iniciar()) return;
    const t = this.ctx.currentTime + cuando, o = this.ctx.createOscillator(), a = this.ctx.createGain();
    o.type = tipo; o.frequency.setValueAtTime(f, t); if (desliz) o.frequency.exponentialRampToValueAtTime(Math.max(30, f + desliz), t + dur);
    a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(g, t + .01); a.gain.exponentialRampToValueAtTime(.0008, t + dur);
    o.connect(a); a.connect(this._salida()); o.start(t); o.stop(t + dur + .05);
  },
  ruido(dur = .1, g = .25, cuando = 0, filtro = 2500, q = 1) {
    if (!this.efectosOn || !this.iniciar()) return;
    const c = this.ctx, t = c.currentTime + cuando, n = Math.floor(c.sampleRate * dur), b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
    const s = c.createBufferSource(), f = c.createBiquadFilter(), a = c.createGain();
    s.buffer = b; f.type = 'bandpass'; f.frequency.value = filtro; f.Q.value = q; a.gain.value = g;
    s.connect(f); f.connect(a); a.connect(this._salida()); s.start(t);
  },

  click() { this.tono(660, .05, 'triangle', .15); },
  hover() { this.tono(880, .03, 'sine', .05); },
  carta() { this.ruido(.12, .22, 0, 3200, .7); },
  poner() { this.tono(320, .09, 'sine', .3, 0, -120); this.ruido(.05, .15, 0, 1800); },
  barajar() { for (let i = 0; i < 8; i++) this.ruido(.05, .18, i * .045, 2500 + Math.random() * 1500); },
  descartar() { this.ruido(.15, .2, 0, 1500, .6); this.tono(200, .1, 'sine', .15, .05, -80); },
  sal() { for (let i = 0; i < 6; i++) this.ruido(.06, .25, i * .09, 6500, 2); },
  golpe() { this.tono(110, .25, 'sine', .55, 0, -70); this.ruido(.08, .4, 0, 900); this.tono(1400, .3, 'triangle', .07, .08, 600); },
  beso() { this.ruido(.04, .35, 0, 1800, 3); this.tono(900, .12, 'sine', .2, .03, 500); },
  palmadita() { for (let i = 0; i < 3; i++) this.ruido(.05, .3, i * .16, 1200, 1.5); },
  risa() { [0, .14, .28, .42].forEach((d, i) => this.tono(380 - i * 20, .1, 'sawtooth', .07, d, 40)); },
  aplauso() { for (let i = 0; i < 14; i++) this.ruido(.04, .2, i * .07 + Math.random() * .03, 2200, 1); },
  moneda() { this.tono(988, .08, 'square', .1); this.tono(1319, .25, 'square', .1, .08); },
  papel() { this.ruido(.25, .15, 0, 4200, .5); },
  bolsa() { this.ruido(.2, .2, 0, 900, .5); this.ruido(.1, .15, .15, 2500); },
  yapita() { [523, 659, 784, 1047].forEach((f, i) => this.tono(f, .18, 'triangle', .18, i * .07)); },
  evento() { [0, .18, .36].forEach(d => { this.tono(880, .12, 'square', .1, d); this.tono(660, .12, 'square', .1, d + .09); }); },
  moscas() { this.tono(220, .9, 'sawtooth', .06, 0, 40); this.tono(233, .9, 'sawtooth', .05, .05, -30); },
  rata() { [0, .12, .2].forEach(d => this.tono(2200, .06, 'square', .06, d, 600)); },
  fuego() { this.ruido(1, .25, 0, 700, .3); },
  hielo() { [1568, 2093, 2637].forEach((f, i) => this.tono(f, .3, 'sine', .1, i * .06)); },
  turno() { this.tono(784, .12, 'sine', .2); this.tono(1175, .25, 'sine', .2, .1); },
  error() { this.tono(200, .18, 'square', .1, 0, -60); },
  cuchillo() { this.ruido(.3, .3, 0, 7000, 4); this.tono(2400, .4, 'sine', .08, .05, -400); },
  ganar() { [523, 659, 784, 1047, 784, 1047].forEach((f, i) => this.tono(f, .28, 'triangle', .2, i * .12)); this.aplauso(); },
  perder() { [392, 349, 330, 262].forEach((f, i) => this.tono(f, .35, 'triangle', .18, i * .22)); },
  voz(id) {   // "bla bla" con el tono de cada personaje
    const base = { justita: 330, teresa: 290, vale: 420, tono: 180, nico: 150, chalo: 130 }[id] || 250;
    for (let i = 0; i < 4; i++) this.tono(base * (0.9 + Math.random() * .35), .07, 'triangle', .07, i * .075);
  },

  musica(on) {
    this.musicaOn = on;
    if (!on) { clearInterval(this._musica); this._musica = null; return; }
    if (!this.iniciar() || this._musica) return;
    const escala = [392, 440, 494, 587, 659, 784, 880]; 
    const frase = [0, 2, 3, 4, 3, 2, 0, -1, 0, 2, 4, 5, 4, 3, 2, 0];
    let paso = 0;
    const tocar = () => {
      if (!this.musicaOn) return;
      const n = frase[paso % frase.length], t = this.ctx.currentTime;
      if (n >= 0) this._nota(escala[n], .32, t);
      if (paso % 4 === 0) this._bombo(t);
      if (paso % 4 === 2) this._bombo(t, .5);
      paso++;
    };
    this._musica = setInterval(tocar, 300);
  },
  _nota(f, dur, t) {
    const o = this.ctx.createOscillator(), a = this.ctx.createGain(), v = this.ctx.createOscillator(), vg = this.ctx.createGain();
    o.type = 'triangle'; o.frequency.value = f; v.frequency.value = 5; vg.gain.value = 4; v.connect(vg); vg.connect(o.frequency);
    a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(.06, t + .04); a.gain.exponentialRampToValueAtTime(.001, t + dur);
    o.connect(a); a.connect(this._salida()); o.start(t); v.start(t); o.stop(t + dur + .05); v.stop(t + dur + .05);
  },
  _bombo(t, g = 1) {
    const o = this.ctx.createOscillator(), a = this.ctx.createGain();
    o.frequency.setValueAtTime(110, t); o.frequency.exponentialRampToValueAtTime(45, t + .2);
    a.gain.setValueAtTime(.18 * g, t); a.gain.exponentialRampToValueAtTime(.001, t + .25);
    o.connect(a); a.connect(this._salida()); o.start(t); o.stop(t + .3);
  },
};
