(() => {
  'use strict';

  function debounce(fn, ms) {
    let timer;
    return (...args) => {
      clearTimeout(timer);
      timer = setTimeout(() => fn(...args), ms);
    };
  }

  // =========================================================
  // STUDIO 01: Effect Size & Statistical Power Simulator
  // =========================================================
  function erf(x) {
    const s = x >= 0 ? 1 : -1;
    const ax = Math.abs(x);
    const t = 1 / (1 + 0.3275911 * ax);
    const y = 1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-ax * ax);
    return s * y;
  }
  const normCdf = z => 0.5 * (1 + erf(z / Math.SQRT2));
  const normPdf = x => Math.exp(-0.5 * x * x) / Math.sqrt(2 * Math.PI);

  const zCritMap = { '0.01': 2.5758, '0.05': 1.96, '0.10': 1.6449 };

  const pCanvas = document.getElementById('power-canvas');
  if (pCanvas) {
    const pCtx = pCanvas.getContext('2d');
    const dInput = document.getElementById('pwr-d');
    const nInput = document.getElementById('pwr-n');
    const aInput = document.getElementById('pwr-a');

    const updatePwrInsight = debounce(msg => { const el = document.getElementById('pwr-insight'); if (el) el.textContent = msg; }, 600);

    function drawPower() {
      const d = Number(dInput.value);
      const n = Number(nInput.value);
      const alpha = aInput.value;
      const zc = zCritMap[alpha] || 1.96;
      const ncp = d * Math.sqrt(n / 2);
      const power = Math.max(0, Math.min(1, 1 - normCdf(zc - ncp) + normCdf(-zc - ncp)));
      const beta = 1 - power;
      const overlap = 2 * normCdf(-d / 2);

      document.getElementById('pwr-d-val').textContent = d.toFixed(2);
      document.getElementById('pwr-n-val').textContent = String(n);
      document.getElementById('pwr-a-val').textContent = alpha;
      document.getElementById('pwr-pct').textContent = `${Math.round(power * 100)}%`;
      document.getElementById('pwr-beta').textContent = `${Math.round(beta * 100)}%`;
      document.getElementById('pwr-overlap').textContent = `${Math.round(overlap * 100)}%`;

      const pwrMsg = power >= 0.8
        ? `Well-powered (${Math.round(power * 100)}%): If an effect of d = ${d.toFixed(2)} is real, a study with n = ${n}/group detects it roughly ${Math.round(power * 10)} out of 10 times.`
        : `Underpowered (${Math.round(power * 100)}%): A study this size would miss a real effect of d = ${d.toFixed(2)} about ${Math.round(beta * 100)}% of the time. Try increasing n or inspecting larger effects.`;
      updatePwrInsight(pwrMsg);

      const w = pCanvas.width, h = pCanvas.height;
      const padL = 28, padR = 20, padT = 20, padB = 34;
      const minX = -3.6, maxX = Math.max(5.5, ncp + 3.6);
      const xToPx = x => padL + ((x - minX) / (maxX - minX)) * (w - padL - padR);
      const yToPx = y => h - padB - (y / 0.44) * (h - padT - padB);

      pCtx.clearRect(0, 0, w, h);
      pCtx.fillStyle = '#FFFFFF';
      pCtx.fillRect(0, 0, w, h);

      // Axis
      pCtx.strokeStyle = 'rgba(20,33,46,0.22)';
      pCtx.lineWidth = 1;
      pCtx.beginPath();
      pCtx.moveTo(padL, h - padB);
      pCtx.lineTo(w - padR, h - padB);
      pCtx.stroke();

      // Power region under H1 (x >= zc)
      pCtx.fillStyle = 'rgba(37, 78, 122, 0.18)';
      pCtx.beginPath();
      pCtx.moveTo(xToPx(zc), h - padB);
      for (let x = zc; x <= maxX; x += 0.05) pCtx.lineTo(xToPx(x), yToPx(normPdf(x - ncp)));
      pCtx.lineTo(xToPx(maxX), h - padB);
      pCtx.closePath();
      pCtx.fill();

      // H0 curve
      pCtx.strokeStyle = '#4B5866';
      pCtx.lineWidth = 2.2;
      pCtx.beginPath();
      for (let x = minX; x <= maxX; x += 0.04) {
        const px = xToPx(x), py = yToPx(normPdf(x));
        if (x === minX) pCtx.moveTo(px, py); else pCtx.lineTo(px, py);
      }
      pCtx.stroke();

      // H1 curve
      pCtx.strokeStyle = '#254E7A';
      pCtx.lineWidth = 2.4;
      pCtx.beginPath();
      for (let x = minX; x <= maxX; x += 0.04) {
        const px = xToPx(x), py = yToPx(normPdf(x - ncp));
        if (x === minX) pCtx.moveTo(px, py); else pCtx.lineTo(px, py);
      }
      pCtx.stroke();

      // Critical line
      pCtx.strokeStyle = '#B84327';
      pCtx.lineWidth = 1.8;
      pCtx.setLineDash([5, 4]);
      pCtx.beginPath();
      pCtx.moveTo(xToPx(zc), padT);
      pCtx.lineTo(xToPx(zc), h - padB);
      pCtx.stroke();
      pCtx.setLineDash([]);

      // Labels
      pCtx.fillStyle = '#4B5866';
      pCtx.font = '11px "IBM Plex Mono", monospace';
      pCtx.fillText('H₀ (0)', xToPx(0) - 18, h - 12);
      pCtx.fillStyle = '#254E7A';
      pCtx.fillText(`H₁ (δ=${ncp.toFixed(1)})`, Math.min(w - 92, xToPx(ncp) - 24), h - 12);
      pCtx.fillStyle = '#B84327';
      pCtx.fillText(`α=${alpha}`, xToPx(zc) + 5, padT + 14);
    }

    dInput.addEventListener('input', drawPower);
    nInput.addEventListener('input', drawPower);
    aInput.addEventListener('change', drawPower);
    drawPower();
  }

  // =========================================================
  // STUDIO 02: Correlation & Outlier Explorer
  // =========================================================
  const cCanvas = document.getElementById('corr-canvas');
  if (cCanvas) {
    const cCtx = cCanvas.getContext('2d');
    const presets = {
      signal: {
        note: 'Moderate positive relationship (r ≈ 0.45): as X rises, Y tends to rise, with substantial scatter around the line.',
        pts: [[1.1,2.0],[1.8,6.2],[2.4,3.1],[3.0,7.5],[3.7,2.4],[4.3,5.8],[4.9,8.1],[5.4,3.3],[6.0,6.7],[6.7,4.0],[7.2,8.4],[7.9,5.1],[8.5,6.9]]
      },
      confound: {
        note: 'Strong positive r — yet ice cream does not cause sunburn. A third variable (season / temperature) drives both. Toggle season colouring to see the hidden clustering.',
        pts: [[1.0,1.4,0],[1.8,2.1,0],[2.7,2.9,0],[3.5,3.4,0],[4.2,4.6,1],[5.1,5.0,1],[5.9,6.2,1],[6.8,6.7,2],[7.5,7.9,2],[8.2,8.1,2],[9.0,8.9,2]]
      },
      null: {
        note: 'Near-zero linear correlation: knowing X tells you very little about Y. Add a point near (9.5, 9.5) to see how one outlier invents a trend.',
        pts: [[1.2,7.1],[2.0,2.5],[2.9,6.2],[3.4,4.1],[4.1,7.8],[4.8,2.2],[5.5,5.3],[6.1,3.0],[6.8,6.9],[7.4,2.8],[8.2,5.9],[8.7,3.7]]
      },
      outlier: {
        note: 'Nearly flat cluster except for one extreme point at (9.2, 9.2). Click "Remove last" to watch the correlation collapse.',
        pts: [[1.2,2.4],[1.9,2.8],[2.3,2.0],[2.8,2.6],[3.2,2.3],[3.6,2.9],[4.0,2.2],[4.4,2.5],[4.8,2.7],[9.2,9.2]]
      }
    };
    const seasonColors = ['#254E7A', '#A36A15', '#B84327'];
    let activePreset = 'signal';
    let colorByConfound = false;
    let points = presets.signal.pts.map(p => [...p]);
    const confoundBtn = document.getElementById('corr-confound-toggle');
    const updateCorrInsight = debounce(msg => { const el = document.getElementById('corr-insight'); if (el) el.textContent = msg; }, 600);

    function stats(pts) {
      const n = pts.length;
      const mx = pts.reduce((s, p) => s + p[0], 0) / n;
      const my = pts.reduce((s, p) => s + p[1], 0) / n;
      let num = 0, dx2 = 0, dy2 = 0;
      for (const [x, y] of pts) {
        const dx = x - mx, dy = y - my;
        num += dx * dy; dx2 += dx * dx; dy2 += dy * dy;
      }
      const r = dx2 && dy2 ? num / Math.sqrt(dx2 * dy2) : 0;
      const slope = dx2 ? num / dx2 : 0;
      const intercept = my - slope * mx;
      return { r, r2: r * r, slope, intercept };
    }

    function drawCorr() {
      const w = cCanvas.width, h = cCanvas.height;
      const pad = 34;
      const xToPx = x => pad + (x / 10) * (w - pad * 2);
      const yToPx = y => h - pad - (y / 10) * (h - pad * 2);

      cCtx.clearRect(0, 0, w, h);
      cCtx.fillStyle = '#FFFFFF';
      cCtx.fillRect(0, 0, w, h);

      // Grid
      cCtx.strokeStyle = 'rgba(20,33,46,0.08)';
      cCtx.lineWidth = 1;
      for (let g = 0; g <= 10; g += 2) {
        cCtx.beginPath(); cCtx.moveTo(xToPx(g), pad); cCtx.lineTo(xToPx(g), h - pad); cCtx.stroke();
        cCtx.beginPath(); cCtx.moveTo(pad, yToPx(g)); cCtx.lineTo(w - pad, yToPx(g)); cCtx.stroke();
      }

      const { r, r2, slope, intercept } = stats(points);
      document.getElementById('corr-r').textContent = r.toFixed(2);
      document.getElementById('corr-r2').textContent = `${Math.round(r2 * 100)}%`;
      document.getElementById('corr-count').textContent = String(points.length);
      document.getElementById('corr-slope').textContent = slope.toFixed(2);
      updateCorrInsight(presets[activePreset].note);
      if (confoundBtn) confoundBtn.hidden = activePreset !== 'confound';
      const sr = document.getElementById('corr-sr-summary');
      if (sr) sr.textContent = `${points.length} observations, Pearson r equals ${r.toFixed(2)}, shared variance ${Math.round(r2 * 100)} percent.`;

      // Best-fit line
      cCtx.strokeStyle = '#B84327';
      cCtx.lineWidth = 2.2;
      cCtx.beginPath();
      cCtx.moveTo(xToPx(0), yToPx(intercept));
      cCtx.lineTo(xToPx(10), yToPx(slope * 10 + intercept));
      cCtx.stroke();

      // Points
      for (const pt of points) {
        const [x, y, grp] = pt;
        cCtx.fillStyle = (activePreset === 'confound' && colorByConfound && typeof grp === 'number')
          ? seasonColors[grp % seasonColors.length]
          : '#1E5C52';
        cCtx.beginPath();
        cCtx.arc(xToPx(x), yToPx(y), 6, 0, Math.PI * 2);
        cCtx.fill();
        cCtx.strokeStyle = '#FFFFFF';
        cCtx.lineWidth = 1.5;
        cCtx.stroke();
      }
    }

    cCanvas.addEventListener('click', e => {
      const rect = cCanvas.getBoundingClientRect();
      const pad = 34;
      const sx = ((e.clientX - rect.left) / rect.width) * cCanvas.width;
      const sy = ((e.clientY - rect.top) / rect.height) * cCanvas.height;
      const x = Math.max(0.2, Math.min(9.8, ((sx - pad) / (cCanvas.width - pad * 2)) * 10));
      const y = Math.max(0.2, Math.min(9.8, ((cCanvas.height - pad - sy) / (cCanvas.height - pad * 2)) * 10));
      points.push([x, y]);
      drawCorr();
    });

    document.querySelectorAll('[data-corr-preset]').forEach(btn => btn.addEventListener('click', () => {
      activePreset = btn.dataset.corrPreset;
      points = presets[activePreset].pts.map(p => [...p]);
      document.querySelectorAll('[data-corr-preset]').forEach(b => b.setAttribute('aria-pressed', String(b === btn)));
      drawCorr();
    }));
    document.getElementById('corr-reset')?.addEventListener('click', () => {
      points = presets[activePreset].pts.map(p => [...p]);
      drawCorr();
    });
    confoundBtn?.addEventListener('click', () => {
      colorByConfound = !colorByConfound;
      confoundBtn.setAttribute('aria-pressed', String(colorByConfound));
      drawCorr();
    });
    document.getElementById('corr-add-pt')?.addEventListener('click', () => {
      const xEl = document.getElementById('corr-x');
      const yEl = document.getElementById('corr-y');
      const x = Math.max(0.2, Math.min(9.8, Number(xEl?.value ?? 5)));
      const y = Math.max(0.2, Math.min(9.8, Number(yEl?.value ?? 5)));
      if (!Number.isFinite(x) || !Number.isFinite(y)) return;
      points.push([x, y]);
      drawCorr();
    });
    document.getElementById('corr-remove-pt')?.addEventListener('click', () => {
      if (points.length > 2) {
        points.pop();
        drawCorr();
      }
    });

    drawCorr();
  }

  // =========================================================
  // STUDIO 03: Stroop Interference Mini-Demo (8 Trials)
  // =========================================================
  const sIntro = document.getElementById('stroop-intro');
  const sRun = document.getElementById('stroop-run');
  const sDone = document.getElementById('stroop-done');
  const sWord = document.getElementById('stroop-word');
  const sIdx = document.getElementById('stroop-idx');

  if (sIntro && sRun && sDone && sWord) {
    const colors = [
      { key: 'red', label: 'RED', hex: '#B83227' },
      { key: 'blue', label: 'BLUE', hex: '#254E7A' },
      { key: 'green', label: 'GREEN', hex: '#1E5C52' },
      { key: 'amber', label: 'AMBER', hex: '#A36A15' }
    ];
    let trials = [];
    let current = 0;
    let t0 = 0;
    let running = false;

    function buildTrials() {
      const list = [];
      for (let i = 0; i < 4; i++) {
        const c = colors[i % 4];
        list.push({ word: c.label, ink: c.key, hex: c.hex, congruent: true, rt: 0, ok: false });
      }
      for (let i = 0; i < 4; i++) {
        const w = colors[i % 4];
        const ink = colors[(i + 1 + (i % 2)) % 4];
        list.push({ word: w.label, ink: ink.key, hex: ink.hex, congruent: false, rt: 0, ok: false });
      }
      for (let i = list.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [list[i], list[j]] = [list[j], list[i]];
      }
      return list;
    }

    function showTrial() {
      if (current >= trials.length) {
        running = false;
        sRun.hidden = true;
        sDone.hidden = false;
        const cong = trials.filter(t => t.congruent && t.ok);
        const inc = trials.filter(t => !t.congruent && t.ok);
        const avg = arr => arr.length ? Math.round(arr.reduce((s, t) => s + t.rt, 0) / arr.length) : 0;
        const cMs = avg(cong), iMs = avg(inc);
        const max = Math.max(cMs, iMs, 1);
        document.getElementById('stroop-c-ms').textContent = cMs ? `${cMs} ms` : '—';
        document.getElementById('stroop-i-ms').textContent = iMs ? `${iMs} ms` : '—';
        document.getElementById('sbar-c').style.width = `${(cMs / max) * 100}%`;
        document.getElementById('sbar-i').style.width = `${(iMs / max) * 100}%`;
        const delta = iMs - cMs;
        document.getElementById('stroop-summary').textContent = (cMs && iMs)
          ? `Illustrative 4-trial-per-condition difference: ${delta > 0 ? `+${delta}` : delta} ms (${trials.filter(t => t.ok).length}/8 accurate). With only 4 trials per condition, timing noise is large — this is for demonstration, not a reliable personal score. Incongruent trials typically slow down because automatic reading competes with naming the ink colour.`
          : 'Complete all trials accurately to compare congruent vs. incongruent timing.';
        return;
      }
      const tr = trials[current];
      sIdx.textContent = String(current + 1);
      sWord.textContent = tr.word;
      sWord.style.color = tr.hex;
      const srSt = document.getElementById('stroop-sr-status');
      if (srSt) srSt.textContent = `Trial ${current + 1} of ${trials.length} ready.`;
      t0 = performance.now();
    }

    function answer(colorKey) {
      if (!running || current >= trials.length) return;
      const tr = trials[current];
      tr.rt = performance.now() - t0;
      tr.ok = colorKey === tr.ink;
      current++;
      showTrial();
    }

    function start() {
      trials = buildTrials();
      current = 0;
      running = true;
      sIntro.hidden = true;
      sDone.hidden = true;
      sRun.hidden = false;
      showTrial();
    }

    document.getElementById('stroop-start')?.addEventListener('click', start);
    document.getElementById('stroop-restart')?.addEventListener('click', start);
    document.querySelectorAll('.stroop-btn').forEach(btn => btn.addEventListener('click', () => answer(btn.dataset.color)));
    document.addEventListener('keydown', e => {
      if (!running) return;
      const map = { '1': 'red', '2': 'blue', '3': 'green', '4': 'amber' };
      if (map[e.key]) answer(map[e.key]);
    });
  }
})();
