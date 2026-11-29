class Grafica {
  constructor(canvas, op = {}) {
    this.cv = canvas; this.ctx = canvas.getContext('2d');
    this.op = Object.assign({ tipo: 'linea', colores: ['#e8742a', '#6a3fd1', '#2a9d8f'], min: null, max: null, sufijo: '', etiquetas: null, referencia: null, relleno: true }, op);
    this.series = [];
  }
  datos(series) { this.series = series; this.dibujar(); }
  dibujar() {
    const cv = this.cv, dpr = window.devicePixelRatio || 1, w = cv.clientWidth, h = cv.clientHeight;
    if (!w || !h) return;
    if (cv.width !== w * dpr) { cv.width = w * dpr; cv.height = h * dpr; }
    const c = this.ctx; c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, w, h);
    const o = this.op, pad = { l: 38, r: 10, t: 10, b: o.tipo === 'barras' ? 34 : 20 };
    const todos = this.series.flatMap(s => s.valores || []);
    if (!todos.length) { c.fillStyle = 'rgba(255,255,255,.45)'; c.font = '13px Rubik, Nunito, sans-serif'; c.textAlign = 'center'; c.fillText('Esperando datos… juega una partida', w / 2, h / 2); return; }
    let mn = o.min ?? Math.min(0, ...todos), mx = o.max ?? Math.max(...todos);
    if (o.referencia != null) mx = Math.max(mx, o.referencia);
    if (mx === mn) mx = mn + 1;
    const X0 = pad.l, X1 = w - pad.r, Y0 = h - pad.b, Y1 = pad.t;
    const Y = v => Y0 - (v - mn) / (mx - mn) * (Y0 - Y1);
    // cuadrícula
    c.strokeStyle = 'rgba(255,255,255,.08)'; c.fillStyle = 'rgba(255,255,255,.55)'; c.font = '10.5px Rubik, Nunito, sans-serif'; c.textAlign = 'right'; c.lineWidth = 1;
    for (let i = 0; i <= 4; i++) {
      const v = mn + (mx - mn) * i / 4, y = Y(v);
      c.beginPath(); c.moveTo(X0, y); c.lineTo(X1, y); c.stroke();
      c.fillText((Math.abs(v) >= 100 ? v.toFixed(0) : v.toFixed(1)) + o.sufijo, X0 - 4, y + 3);
    }
    if (mn < 0 && mx > 0) { c.strokeStyle = 'rgba(255,255,255,.3)'; c.beginPath(); c.moveTo(X0, Y(0)); c.lineTo(X1, Y(0)); c.stroke(); }
    if (o.referencia != null) { c.setLineDash([4, 4]); c.strokeStyle = 'rgba(255,229,0,.7)'; c.beginPath(); c.moveTo(X0, Y(o.referencia)); c.lineTo(X1, Y(o.referencia)); c.stroke(); c.setLineDash([]); }
    if (o.tipo === 'barras') {
      const vals = this.series[0].valores, n = vals.length, bw = (X1 - X0) / n;
      vals.forEach((v, i) => {
        const x = X0 + i * bw + bw * .15, y = Y(Math.max(v, 0)), hh = Math.abs(Y(v) - Y(0));
        c.fillStyle = (this.series[0].colores || o.colores)[i % (this.series[0].colores || o.colores).length];
        c.shadowColor = c.fillStyle; c.shadowBlur = 12; c.beginPath(); c.roundRect ? c.roundRect(x, v >= 0 ? y : Y(0), bw * .7, Math.max(hh, 1), 4) : c.rect(x, y, bw * .7, hh); c.fill(); c.shadowBlur = 0;
        if (o.etiquetas) { c.save(); c.translate(x + bw * .35, Y0 + 6); c.rotate(-.5); c.textAlign = 'right'; c.fillStyle = 'rgba(255,255,255,.7)'; c.fillText(o.etiquetas[i], 0, 4); c.restore(); }
      });
      return;
    }
    this.series.forEach((s, k) => {
      const vals = s.valores, n = vals.length; if (!n) return;
      const X = i => n === 1 ? (X0 + X1) / 2 : X0 + i / (n - 1) * (X1 - X0), col = s.color || o.colores[k];
      c.beginPath(); vals.forEach((v, i) => (i ? c.lineTo(X(i), Y(v)) : c.moveTo(X(i), Y(v))));
      c.strokeStyle = col; c.lineWidth = 2.4; c.lineJoin = 'round'; c.shadowColor = col; c.shadowBlur = 10; c.stroke(); c.shadowBlur = 0;
      if (o.relleno && k === 0) { c.lineTo(X(n - 1), Y0); c.lineTo(X(0), Y0); c.closePath(); const gr = c.createLinearGradient(0, Y1, 0, Y0); gr.addColorStop(0, col + '55'); gr.addColorStop(1, col + '00'); c.fillStyle = gr; c.fill(); }
      c.fillStyle = col; c.beginPath(); c.arc(X(n - 1), Y(vals[n - 1]), 3.5, 0, 7); c.fill();
    });
  }
}
