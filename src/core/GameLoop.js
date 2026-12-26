export class GameLoop {
  constructor(onTick, getRenderInfo = null) {
    this.onTick = onTick;
    this.getRenderInfo = getRenderInfo;
    this.running = false;
    this.lastTime = 0;
    this._rafId = null;
    this._boundStep = this._step.bind(this);
    this._fpsEl = null;
    this._fpsFrames = 0;
    this._fpsAccum = 0;
    this._frameDeltas = [];
    if (typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('fps') === '1') {
      const el = document.createElement('div');
      el.id = 'fps-debug-badge';
      el.style.cssText = 'position:fixed;bottom:6px;left:6px;z-index:9999;background:rgba(15,23,42,0.85);color:#4ade80;font:700 12px monospace;padding:3px 7px;border-radius:6px;pointer-events:none;';
      el.textContent = 'FPS: --';
      document.body.appendChild(el);
      this._fpsEl = el;
    }
  }

  start() {
    if (this.running) return;
    this.running = true;
    this.lastTime = performance.now();
    this._rafId = requestAnimationFrame(this._boundStep);
  }

  stop() {
    this.running = false;
    if (this._rafId) cancelAnimationFrame(this._rafId);
    this._rafId = null;
  }

  _step(now) {
    if (!this.running) return;
    this._rafId = requestAnimationFrame(this._boundStep);
    const rawDelta = now - this.lastTime;
    const dt = Math.min(rawDelta / 1000, 0.05);
    this.lastTime = now;
    if (this._fpsEl && rawDelta > 0) {
      this._fpsFrames++;
      this._fpsAccum += rawDelta;
      this._frameDeltas.push(rawDelta);
      if (this._fpsAccum >= 500) {
        const fps = Math.round((this._fpsFrames * 1000) / this._fpsAccum);
        const avgMs = (this._fpsAccum / this._fpsFrames).toFixed(1);
        const sorted = this._frameDeltas.slice().sort((a, b) => a - b);
        const p95Idx = Math.min(sorted.length - 1, Math.floor(sorted.length * 0.95));
        const p95Ms = sorted[p95Idx].toFixed(1);
        const info = this.getRenderInfo ? this.getRenderInfo() : null;
        this._fpsEl.textContent = info
          ? `FPS: ${fps} | avg ${avgMs}ms p95 ${p95Ms}ms | ${info.calls} draws | ${info.triangles} tris`
          : `FPS: ${fps} | avg ${avgMs}ms p95 ${p95Ms}ms`;
        this._fpsFrames = 0;
        this._fpsAccum = 0;
        this._frameDeltas.length = 0;
      }
    }
    this.onTick(dt);
  }
}
