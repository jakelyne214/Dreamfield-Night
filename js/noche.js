"use strict";
const canvas=document.getElementById('sky');
const ctx=canvas.getContext('2d');
let W,H;

function resize(){
  W=canvas.width=window.innerWidth;
  H=canvas.height=window.innerHeight;
  buildStars();
}
window.addEventListener('resize',resize);

/* ═══════════════════════════════════════════════════════════════
   FASE LUNAR REAL
═══════════════════════════════════════════════════════════════ */
function lunarPhase() {
  const k = new Date('2000-01-06T18:14:00Z').getTime();
  const c = 29.53058867 * 86400000;
  return (((Date.now() - k) % c + c) % c) / c;
}

/* ── Reloj simulado ─────────────────────────────────────────── */
let simHour = null, simSpeed = 1, simLastReal = null;
function getSimHour() {
  if (simHour === null) {
    const n = new Date();
    return n.getHours() + n.getMinutes()/60 + n.getSeconds()/3600;
  }
  const now = performance.now()/3600000;
  if (simLastReal === null) simLastReal = now;
  simHour   += (now - simLastReal) * simSpeed;
  simLastReal = now;
  simHour     = ((simHour % 24) + 24) % 24;
  return simHour;
}

/* ── Puntos de control bezier ───────────────────────────────── */
let BP = {
  p0x:0.02, p0y:0.93,
  p1x:0.08, p1y:-0.26,
  p2x:0.92, p2y:-0.26,
  p3x:0.98, p3y:0.93
};

/* Hora de salida y ocaso de la luna (por defecto: 18:00 → 06:00) */
let moonTimeAuto = true, moonRiseHour = 18, moonSetHour = 6;

function getMoonPos() {
  const h = getSimHour();
  const dur = ((moonSetHour + 24 - moonRiseHour) % 24) || 24;
  const sinceRise = ((h - moonRiseHour + 24) % 24);
  if (sinceRise >= dur) return null;
  const t = sinceRise / dur;
  const u  = 1 - t;
  const x  = u*u*u*(BP.p0x*W) + 3*u*u*t*(BP.p1x*W) + 3*u*t*t*(BP.p2x*W) + t*t*t*(BP.p3x*W);
  const y  = u*u*u*(BP.p0y*H) + 3*u*u*t*(BP.p1y*H) + 3*u*t*t*(BP.p2y*H) + t*t*t*(BP.p3y*H);
  return { x, y, t };
}

/* ── Fases de luna PNG ──────────────────────────────────────── */
const MOON_PATHS = [
  'assets/moon/01_luna_nueva.png',
  'assets/moon/02_luna_creciente_fina.png',
  'assets/moon/03_cuarto_creciente.png',
  'assets/moon/04_gibosa_creciente.png',
  'assets/moon/05_gibosa_creciente_avanzada.png',
  'assets/moon/06_casi_llena.png',
  'assets/moon/07_casi_llena_1.png',
  'assets/moon/08_luna_llena_2.png',
  'assets/moon/09_luna_llena.png',
];
const MOON_GLOW = [0, 0.05, 0.12, 0.28, 0.44, 0.70, 0.85, 0.95, 1.00];
const moonImgs  = MOON_PATHS.map(src => { const i=new Image(); i.src=src; return i; });

/* ── PNG Nubes nocturnas ────────────────────────────────────── */
const PNG_CLOUD_SRCS = [
  'assets/clouds/cloud_01.png',
  'assets/clouds/cloud_02.png',
  'assets/clouds/cloud_03.png',
  'assets/clouds/cloud_04.png',
  'assets/clouds/cloud_05.png',
  'assets/clouds/cloud_06.png',
  'assets/clouds/cloud_07.png',
  'assets/clouds/cloud_08.png',
];
const pngCloudImgs = PNG_CLOUD_SRCS.map(src => {
  const img = new Image(); img.src = src; return img;
});

/* ── Override de fase para debug ────────────────────────────── */
let phaseOverride = null;
let moonVisible = true;

function getMoonImgIndex(p) {
  if (p < 0.03 || p > 0.97) return 0;
  const pw = p <= 0.5 ? p : 1 - p;
  if (pw < 0.08) return 1;
  if (pw < 0.18) return 2;
  if (pw < 0.32) return 3;
  if (pw < 0.41) return 4;
  if (pw < 0.45) return 5;
  if (pw < 0.48) return 6;
  return p < 0.505 ? 7 : 8;
}

function drawMoon() {
  if (!moonVisible) return;
  const pos = getMoonPos();
  if (!pos) return;
  const { x: mx, y: my } = pos;

  const p   = phaseOverride !== null ? phaseOverride : lunarPhase();
  const r   = Math.min(W, H) * 0.048;
  const sz  = r * 2;
  const idx = getMoonImgIndex(p);
  const img = moonImgs[idx];
  const gi  = MOON_GLOW[idx];
  const flip = p > 0.5 && p < 0.97 && idx >= 1 && idx <= 6;

  ctx.save();

  if (gi > 0.01) {
    const hRad = r * (1.8 + gi * 3.5);
    const hg = ctx.createRadialGradient(mx, my, r * 0.80, mx, my, hRad);
    hg.addColorStop(0,    `rgba(255,254,225,${(gi*0.30).toFixed(3)})`);
    hg.addColorStop(0.15, `rgba(255,250,210,${(gi*0.18).toFixed(3)})`);
    hg.addColorStop(0.35, `rgba(240,230,255,${(gi*0.10).toFixed(3)})`);
    hg.addColorStop(0.62, `rgba(190,165,255,${(gi*0.04).toFixed(3)})`);
    hg.addColorStop(0.85, `rgba(140,105,220,${(gi*0.014).toFixed(3)})`);
    hg.addColorStop(1,    'transparent');
    ctx.fillStyle = hg;
    ctx.beginPath(); ctx.arc(mx, my, hRad, 0, Math.PI*2); ctx.fill();
  }

  if (gi > 0.40) {
    const cg = ctx.createRadialGradient(mx, my, r * 0.90, mx, my, r * 1.85);
    cg.addColorStop(0,    `rgba(255,255,240,${(gi*0.42).toFixed(3)})`);
    cg.addColorStop(0.28, `rgba(255,252,220,${(gi*0.20).toFixed(3)})`);
    cg.addColorStop(0.60, `rgba(220,200,255,${(gi*0.07).toFixed(3)})`);
    cg.addColorStop(1,    'transparent');
    ctx.fillStyle = cg;
    ctx.beginPath(); ctx.arc(mx, my, r * 1.85, 0, Math.PI*2); ctx.fill();
  }

  if (gi > 0.80) {
    const fg = ctx.createRadialGradient(mx, my, r * 0.95, mx, my, r * 3.2);
    fg.addColorStop(0,    `rgba(255,255,255,${(gi*0.22).toFixed(3)})`);
    fg.addColorStop(0.18, `rgba(255,254,235,${(gi*0.14).toFixed(3)})`);
    fg.addColorStop(0.42, `rgba(210,190,255,${(gi*0.06).toFixed(3)})`);
    fg.addColorStop(0.72, `rgba(160,130,220,${(gi*0.02).toFixed(3)})`);
    fg.addColorStop(1,    'transparent');
    ctx.fillStyle = fg;
    ctx.beginPath(); ctx.arc(mx, my, r * 3.2, 0, Math.PI*2); ctx.fill();
  }

  if (img.complete && img.naturalWidth > 0) {
    if (flip) {
      ctx.translate(mx, my); ctx.scale(-1, 1);
      ctx.drawImage(img, -sz/2, -sz/2, sz, sz);
    } else {
      ctx.drawImage(img, mx - sz/2, my - sz/2, sz, sz);
    }
  }
  ctx.restore();
}

let showPath = false;
function drawMoonPath() {
  if (!showPath) return;
  ctx.save();
  ctx.setLineDash([8,5]);
  ctx.strokeStyle = 'rgba(255,140,60,.85)';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  for (let i=0;i<=80;i++) {
    const t=i/80, u=1-t;
    const x=u*u*u*(BP.p0x*W)+3*u*u*t*(BP.p1x*W)+3*u*t*t*(BP.p2x*W)+t*t*t*(BP.p3x*W);
    const y=u*u*u*(BP.p0y*H)+3*u*u*t*(BP.p1y*H)+3*u*t*t*(BP.p2y*H)+t*t*t*(BP.p3y*H);
    i===0 ? ctx.moveTo(x,y) : ctx.lineTo(x,y);
  }
  ctx.stroke();
  [
    [BP.p0x,BP.p0y,'#6af','inicio'],
    [BP.p1x,BP.p1y,'#fa0','ctrl1'],
    [BP.p2x,BP.p2y,'#fa0','ctrl2'],
    [BP.p3x,BP.p3y,'#6af','fin'],
  ].forEach(([px,py,col,lbl])=>{
    const sx=px*W, sy=py*H;
    ctx.fillStyle=col;
    ctx.beginPath(); ctx.arc(sx,sy,8,0,Math.PI*2); ctx.fill();
    ctx.strokeStyle='rgba(255,255,255,.7)'; ctx.lineWidth=1.5; ctx.setLineDash([]);
    ctx.stroke();
    if (lbl==='ctrl1') {
      ctx.save(); ctx.setLineDash([3,4]); ctx.strokeStyle='rgba(250,160,0,.4)'; ctx.lineWidth=1;
      ctx.beginPath(); ctx.moveTo(BP.p0x*W,BP.p0y*H); ctx.lineTo(sx,sy); ctx.stroke();
      ctx.restore();
    }
    if (lbl==='ctrl2') {
      ctx.save(); ctx.setLineDash([3,4]); ctx.strokeStyle='rgba(250,160,0,.4)'; ctx.lineWidth=1;
      ctx.beginPath(); ctx.moveTo(BP.p3x*W,BP.p3y*H); ctx.lineTo(sx,sy); ctx.stroke();
      ctx.restore();
    }
    ctx.fillStyle='rgba(255,255,255,.9)';
    ctx.font='bold 11px monospace'; ctx.textAlign='center';
    ctx.fillText(lbl, sx, sy-13);
  });
  ctx.restore();
}

const _sceneImg = new Image();
_sceneImg.src = 'assets/scene.png';
function drawScene() {
  if (!_sceneImg.complete) return;
  ctx.save();
  ctx.globalCompositeOperation = 'source-over';
  ctx.drawImage(_sceneImg, 0, 0, W, H);
  ctx.restore();
}

/* ═══════════════════════════════════════════════════════════════
   ESTRELLAS
═══════════════════════════════════════════════════════════════ */
let stars = [];

function starCol() {
  const r = Math.random();
  if (r < 0.44) return [255,255,255];
  if (r < 0.62) return [255,250,225];
  if (r < 0.76) return [255,225,165];
  if (r < 0.86) return [255,195,125];
  if (r < 0.93) return [175,210,255];
  if (r < 0.97) return [140,180,255];
  return [255,255,200];
}

function buildStars() {
  stars = [];
  for (let i = 0; i < 440; i++) {
    let x, y;
    if (Math.random() < 0.42) {
      const t = Math.random();
      x = W*0.04 + t*W*0.92 + (Math.random()-0.5)*W*0.28;
      y = H*0.0  + t*H*0.65  + (Math.random()-0.5)*H*0.22;
    } else {
      x = Math.random()*W;
      y = Math.random()*H*0.87;
    }
    x = Math.max(0, Math.min(W,x));
    y = Math.max(0, Math.min(H*0.87,y));
    const u = Math.random();
    let size =
      u < 0.55 ? 0.2 + Math.random()*0.45 :
      u < 0.78 ? 0.6 + Math.random()*0.55 :
      u < 0.92 ? 1.1 + Math.random()*0.65 :
      u < 0.98 ? 1.7 + Math.random()*0.75 :
                 2.3 + Math.random()*0.9;
    const [r,g,b] = starCol();
    const ba = 0.38 + Math.random()*0.62;
    stars.push({
      x, y, size, r, g, b,
      baseAlpha: ba, alpha: ba,
      phase: Math.random()*Math.PI*2,
      speed: 0.003 + Math.random()*0.011,
      drama: Math.random() < 0.13 ? 0.55 : 0.17,
    });
  }
}

function drawStars() {
  const dim = CLOUD_MODES[cloudMode].starDim;
  stars.forEach(s => {
    s.phase += s.speed;
    const tw = Math.sin(s.phase)*0.62 + Math.sin(s.phase*2.4+1.1)*0.38;
    s.alpha  = Math.max(0.05, s.baseAlpha + tw*s.drama);
    const a = s.alpha * dim;
    const {r,g,b} = s;

    if (s.size > 0.5) {
      const gr = s.size * (s.size > 1.5 ? 8 : 4.5);
      const gd = ctx.createRadialGradient(s.x, s.y, 0, s.x, s.y, gr);
      gd.addColorStop(0,  `rgba(${r},${g},${b},${(a*0.32).toFixed(3)})`);
      gd.addColorStop(0.4,`rgba(${r},${g},${b},${(a*0.07).toFixed(3)})`);
      gd.addColorStop(1,   'transparent');
      ctx.fillStyle = gd;
      ctx.beginPath(); ctx.arc(s.x, s.y, gr, 0, Math.PI*2); ctx.fill();
    }
    ctx.fillStyle = `rgba(${r},${g},${b},${a.toFixed(3)})`;
    ctx.beginPath(); ctx.arc(s.x, s.y, s.size, 0, Math.PI*2); ctx.fill();

    if (s.size > 1.6) {
      const len = s.size*(s.size>2.2?6.5:4);
      const sp  = a * 0.5;
      ['horizontal','vertical'].forEach(dir => {
        const g2 = dir==='horizontal'
          ? ctx.createLinearGradient(s.x-len,s.y, s.x+len,s.y)
          : ctx.createLinearGradient(s.x,s.y-len, s.x,s.y+len);
        g2.addColorStop(0,   'transparent');
        g2.addColorStop(0.5, `rgba(${r},${g},${b},${sp.toFixed(3)})`);
        g2.addColorStop(1,   'transparent');
        ctx.strokeStyle = g2; ctx.lineWidth = 0.65;
        ctx.beginPath();
        if (dir==='horizontal') { ctx.moveTo(s.x-len,s.y); ctx.lineTo(s.x+len,s.y); }
        else                   { ctx.moveTo(s.x,s.y-len); ctx.lineTo(s.x,s.y+len); }
        ctx.stroke();
      });
    }
  });
}

/* ═══════════════════════════════════════════════════════════════
   ESTRELLAS FUGACES
═══════════════════════════════════════════════════════════════ */
let shooters = [], nextShoot = 0;
let shooterFreqMs = 5000, shooterSpeedMult = 1, maxShooters = 3, shootersVisible = true;

function spawnShooter() {
  const angle = (15 + Math.random()*35)*Math.PI/180;
  const speed = (6 + Math.random()*9) * shooterSpeedMult;
  const len   = 120 + Math.random()*260;
  shooters.push({
    x:  Math.random()*W*1.1 - W*0.05,
    y:  Math.random()*H*0.5,
    vx: Math.cos(angle)*speed,
    vy: Math.sin(angle)*speed,
    len, speed,
    alpha: 0, fadeIn: true,
    life: 0, maxLife: len/speed + 22,
    width: 0.7 + Math.random()*1.4,
    warm: Math.random() < 0.35,
  });
}

function drawShooters() {
  shooters = shooters.filter(s => s.life < s.maxLife);
  shooters.forEach(s => {
    s.life++;
    s.x += s.vx; s.y += s.vy;
    if (s.fadeIn) {
      s.alpha = Math.min(1, s.alpha + 0.11);
      if (s.alpha >= 1) s.fadeIn = false;
    } else {
      s.alpha = Math.max(0, s.alpha - 0.038);
    }
    const a  = s.alpha;
    const tx = s.x - (s.vx/s.speed)*s.len;
    const ty = s.y - (s.vy/s.speed)*s.len;
    const rc = s.warm ? 255 : 220;
    const gc2= s.warm ? 230 : 235;
    const bc = s.warm ? 160 : 255;

    const gw = ctx.createLinearGradient(tx,ty,s.x,s.y);
    gw.addColorStop(0,'transparent');
    gw.addColorStop(0.65,`rgba(${rc},${gc2},${bc},${(a*0.10).toFixed(3)})`);
    gw.addColorStop(1,  `rgba(${rc},${gc2},${bc},${(a*0.30).toFixed(3)})`);
    ctx.strokeStyle=gw; ctx.lineWidth=s.width*6; ctx.lineCap='round';
    ctx.beginPath(); ctx.moveTo(tx,ty); ctx.lineTo(s.x,s.y); ctx.stroke();

    const gm = ctx.createLinearGradient(tx,ty,s.x,s.y);
    gm.addColorStop(0,'transparent');
    gm.addColorStop(0.55,`rgba(${rc},${gc2},${bc},${(a*0.45).toFixed(3)})`);
    gm.addColorStop(1,  `rgba(${rc},${gc2},${bc},${(a*0.80).toFixed(3)})`);
    ctx.strokeStyle=gm; ctx.lineWidth=s.width*2;
    ctx.beginPath(); ctx.moveTo(tx,ty); ctx.lineTo(s.x,s.y); ctx.stroke();

    const gn = ctx.createLinearGradient(tx,ty,s.x,s.y);
    gn.addColorStop(0,'transparent');
    gn.addColorStop(0.6,`rgba(255,255,255,${(a*0.55).toFixed(3)})`);
    gn.addColorStop(1,  `rgba(255,255,255,${(a*0.95).toFixed(3)})`);
    ctx.strokeStyle=gn; ctx.lineWidth=s.width*0.85;
    ctx.beginPath(); ctx.moveTo(tx,ty); ctx.lineTo(s.x,s.y); ctx.stroke();

    const hg = ctx.createRadialGradient(s.x,s.y,0,s.x,s.y,s.width*7);
    hg.addColorStop(0,   `rgba(255,255,255,${(a*0.95).toFixed(3)})`);
    hg.addColorStop(0.35,`rgba(${rc},${gc2},${bc},${(a*0.45).toFixed(3)})`);
    hg.addColorStop(1,'transparent');
    ctx.fillStyle=hg;
    ctx.beginPath(); ctx.arc(s.x,s.y,s.width*7,0,Math.PI*2); ctx.fill();
  });
}

/* ═══════════════════════════════════════════════════════════════
   MODOS DE CIELO
   maxClouds: tope de nubes simultáneas
   freqMult:  multiplicador sobre cloudFreqMs base
   starDim:   factor de opacidad de estrellas (1=plenas, 0=invisibles)
   fogAlpha:  neblina azul sobre el cielo
═══════════════════════════════════════════════════════════════ */
const CLOUD_MODES = {
  clear:  { maxClouds: 0,  freqMult: 99,   starDim: 1.00, fogAlpha: 0.00 },
  few:    { maxClouds: 2,  freqMult: 2.2,  starDim: 0.92, fogAlpha: 0.00 },
  normal: { maxClouds: 5,  freqMult: 1.0,  starDim: 0.85, fogAlpha: 0.00 },
  soft:   { maxClouds: 5,  freqMult: 1.0,  starDim: 0.78, fogAlpha: 0.05 },
  heavy:  { maxClouds: 11, freqMult: 0.28, starDim: 0.30, fogAlpha: 0.22 },
};
let cloudMode = 'normal';

function drawCloudFog() {
  if (!cloudsVisible) return;
  const fa = CLOUD_MODES[cloudMode].fogAlpha;
  if (fa < 0.005) return;
  ctx.save();
  const fg = ctx.createLinearGradient(0, 0, 0, H * 0.78);
  fg.addColorStop(0,    `rgba(8,12,35,${fa})`);
  fg.addColorStop(0.55, `rgba(6,10,28,${(fa*0.5).toFixed(3)})`);
  fg.addColorStop(1,    'rgba(0,0,0,0)');
  ctx.fillStyle = fg;
  ctx.fillRect(0, 0, W, H);
  ctx.restore();
}

/* ═══════════════════════════════════════════════════════════════
   NUBES NOCTURNAS
═══════════════════════════════════════════════════════════════ */
let clouds = [], nextCloud = 4000, cloudFreqMs = 12000, cloudSpeedMult = 1, cloudsVisible = true;

/* Pool circular aleatorio para no repetir la misma PNG dos veces seguidas */
let _pngPool = [], _pngLast = -1;
function pickRandomPNG(loaded) {
  if (_pngPool.length === 0) {
    _pngPool = loaded.map((_,i) => i);
    // Fisher-Yates shuffle
    for (let i = _pngPool.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [_pngPool[i], _pngPool[j]] = [_pngPool[j], _pngPool[i]];
    }
  }
  // Evitar repetir la última
  if (_pngPool[_pngPool.length - 1] === _pngLast && _pngPool.length > 1) {
    const swap = Math.floor(Math.random() * (_pngPool.length - 1));
    [_pngPool[_pngPool.length-1], _pngPool[swap]] = [_pngPool[swap], _pngPool[_pngPool.length-1]];
  }
  _pngLast = _pngPool.pop();
  return _pngLast;
}

function spawnCloud() {
  if (!cloudsVisible) return;
  const mode = CLOUD_MODES[cloudMode];
  if (mode.maxClouds === 0) return;
  if (clouds.filter(c => !c.done).length >= mode.maxClouds) return;

  const loadedPNGs = pngCloudImgs.filter(i => i.complete && i.naturalWidth > 0);
  if (loadedPNGs.length === 0) return;

  const idx = pickRandomPNG(loadedPNGs);
  const img = loadedPNGs[idx];
  const fromLeft = Math.random() < 0.5;
  const spd = 0.06 + Math.random() * 0.12;
  const scale = 0.10 + Math.random() * 0.22;
  const w = W * scale;
  const h = w * (img.naturalHeight / img.naturalWidth) * (0.55 + Math.random() * 0.45);
  const y = H * (0.02 + Math.random() * 0.44);
  const v = Math.random();
  const [bR,bG,bB] = v<0.38 ? [18,24,68] : v<0.68 ? [26,18,64] : [12,30,62];

  const dir = fromLeft ? 1 : -1;
  clouds.push({
    type:'png', img,
    x:        fromLeft ? -w * 1.1 : W + w * 1.1,
    y, w, h, bR, bG, bB,
    baseSpeed: spd * dir,   // velocidad base en px/frame; cloudSpeedMult se aplica al mover
    alpha:     0,
    maxAlpha:  0.70 + Math.random() * 0.24,
    life: 0,
    done: false, _oc: null,
  });
}

/* ─── Render offscreen: nube PNG tintada con color nocturno ──── */
function renderPNGCloudOffscreen(c) {
  const ow = Math.ceil(c.w) | 0;
  const oh = Math.ceil(c.h) | 0;
  if (ow < 1 || oh < 1) return;
  const oc = document.createElement('canvas');
  oc.width = ow; oc.height = oh;
  const g = oc.getContext('2d');

  // PNG original
  g.drawImage(c.img, 0, 0, ow, oh);

  // Tinte nocturno azul-índigo (source-atop = sólo pixels de la nube)
  g.globalCompositeOperation = 'source-atop';

  // Gradiente: arriba más claro (luz lunar) → abajo más oscuro
  const lg = g.createLinearGradient(ow * 0.12, 0, ow * 0.72, oh);
  lg.addColorStop(0,    `rgba(${c.bR+50},${c.bG+65},${c.bB+88}, 0.74)`);
  lg.addColorStop(0.36, `rgba(${c.bR+20},${c.bG+25},${c.bB+40}, 0.87)`);
  lg.addColorStop(1,    `rgba(${c.bR},   ${c.bG},   ${c.bB},    0.93)`);
  g.fillStyle = lg;
  g.fillRect(0, 0, ow, oh);

  // Brillo fino en borde superior (reflejo lunar difuso)
  const eg = g.createLinearGradient(ow * 0.05, 0, ow * 0.55, oh * 0.35);
  eg.addColorStop(0,    `rgba(${c.bR+100},${c.bG+125},${c.bB+155}, 0.30)`);
  eg.addColorStop(0.45, 'rgba(0,0,0,0)');
  eg.addColorStop(1,    'rgba(0,0,0,0)');
  g.fillStyle = eg;
  g.fillRect(0, 0, ow, oh);

  c._oc = oc;
}

function drawClouds() {
  clouds.forEach(c => {
    c.life++;

    // Fade out rápido si las nubes están desactivadas
    if (!cloudsVisible) {
      c.alpha = Math.max(0, c.alpha - 0.022);
      if (c.alpha <= 0) { c.done = true; return; }
      ctx.save();
      ctx.globalAlpha = c.alpha;
      if (c._oc) ctx.drawImage(c._oc, c.x, c.y);
      ctx.restore();
      return;
    }

    c.x += c.baseSpeed * cloudSpeedMult;

    // Fade in: primeros 55 frames
    if (c.life < 55) {
      c.alpha = Math.min(c.maxAlpha, c.alpha + c.maxAlpha * 0.06);
    }

    // Fade out: cuando el borde de salida se acerca al margen de pantalla
    const exitDist = c.baseSpeed > 0 ? (W + c.w * 0.5) - c.x : c.x + c.w * 1.5;
    const fadeZone = Math.max(120, c.w * 0.35);
    if (exitDist < fadeZone) {
      c.alpha = Math.max(0, c.alpha - c.maxAlpha * (fadeZone - exitDist) / (fadeZone * 18));
    }

    // Desvanece rápido en modo despejado
    if (cloudMode === 'clear') c.alpha = Math.max(0, c.alpha - 0.014);

    // Eliminar cuando está fuera de pantalla o invisible
    const offScreen = c.baseSpeed > 0 ? c.x > W + c.w * 0.6 : c.x + c.w < -c.w * 0.6;
    if (offScreen || (c.alpha <= 0 && c.life > 55)) { c.done = true; return; }

    if (!c._oc) {
      renderPNGCloudOffscreen(c);
      if (!c._oc) return;
    }

    ctx.save();
    ctx.globalAlpha = c.alpha;
    ctx.drawImage(c._oc, c.x, c.y);
    ctx.restore();
  });
  clouds = clouds.filter(c => !c.done);
}

/* ═══════════════════════════════════════════════════════════════
   CIELO + LOOP
═══════════════════════════════════════════════════════════════ */
function drawSky() {
  const g = ctx.createLinearGradient(0,0,0,H);
  g.addColorStop(0,    '#00000a');
  g.addColorStop(0.3,  '#03071a');
  g.addColorStop(0.62, '#060d22');
  g.addColorStop(0.83, '#0b1230');
  g.addColorStop(1,    '#0e1736');
  ctx.fillStyle = g; ctx.fillRect(0,0,W,H);
  [[0.58,0.27,W*0.48,'rgba(28,38,72,0.07)'],
   [0.18,0.44,W*0.33,'rgba(38,28,62,0.04)'],
   [0.82,0.16,W*0.28,'rgba(18,48,68,0.05)']].forEach(([rx,ry,rad,col]) => {
    const ng = ctx.createRadialGradient(W*rx,H*ry,0,W*rx,H*ry,rad);
    ng.addColorStop(0,col); ng.addColorStop(1,'transparent');
    ctx.fillStyle=ng; ctx.fillRect(0,0,W,H);
  });
}

resize();

// Spawn inicial: intenta ahora y, si las imágenes no cargaron aún, reintenta al primer onload
let _initSpawned = false;
function tryInitClouds() {
  if (_initSpawned) return;
  const loaded = pngCloudImgs.filter(i => i.complete && i.naturalWidth > 0);
  if (loaded.length === 0) return;
  _initSpawned = true;
  spawnCloud(); spawnCloud();
}
pngCloudImgs.forEach(img => { img.onload = tryInitClouds; });
tryInitClouds();

function loop(t) {
  ctx.clearRect(0,0,W,H);
  drawSky();
  drawMoon();
  drawMoonPath();
  drawStars();
  drawCloudFog();
  if (shootersVisible && t > nextShoot && shooters.length < maxShooters) {
    spawnShooter();
    nextShoot = t + shooterFreqMs * 0.5 + Math.random() * shooterFreqMs;
  }
  if (shootersVisible || shooters.length > 0) drawShooters();
  if (t > nextCloud) {
    spawnCloud();
    const fm = CLOUD_MODES[cloudMode].freqMult;
    const base = cloudFreqMs * fm;
    nextCloud = t + base * 0.5 + Math.random() * base;
  }
  drawClouds();
  drawScene();
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);

/* ── Arrastre de puntos de control ─────────────────────────── */
let _dragging = null;
canvas.style.cursor = 'default';
canvas.addEventListener('pointerdown', e => {
  if (!showPath) return;
  const rect = canvas.getBoundingClientRect();
  const sx = W / rect.width, sy = H / rect.height;
  const px = (e.clientX - rect.left) * sx;
  const py = (e.clientY - rect.top)  * sy;
  const pts = [
    {k:'p0', x:BP.p0x*W, y:BP.p0y*H},
    {k:'p1', x:BP.p1x*W, y:BP.p1y*H},
    {k:'p2', x:BP.p2x*W, y:BP.p2y*H},
    {k:'p3', x:BP.p3x*W, y:BP.p3y*H},
  ];
  for (const pt of pts) {
    if (Math.hypot(px - pt.x, py - pt.y) < 22) {
      _dragging = pt.k;
      canvas.setPointerCapture(e.pointerId);
      canvas.style.cursor = 'grabbing';
      e.preventDefault();
      return;
    }
  }
});
canvas.addEventListener('pointermove', e => {
  if (!showPath) return;
  const rect = canvas.getBoundingClientRect();
  const sx = W / rect.width, sy = H / rect.height;
  const px = (e.clientX - rect.left) * sx;
  const py = (e.clientY - rect.top)  * sy;
  if (!_dragging) {
    const pts = [
      {x:BP.p0x*W,y:BP.p0y*H},{x:BP.p1x*W,y:BP.p1y*H},
      {x:BP.p2x*W,y:BP.p2y*H},{x:BP.p3x*W,y:BP.p3y*H},
    ];
    canvas.style.cursor = pts.some(p => Math.hypot(px-p.x,py-p.y)<22) ? 'grab' : 'default';
    return;
  }
  const nx = px / W, ny = py / H;
  BP[_dragging + 'x'] = nx;
  BP[_dragging + 'y'] = ny;
  const map = {
    p0:['p0x','p0xV','p0y','p0yV'], p1:['p1x','p1xV','p1y','p1yV'],
    p2:['p2x','p2xV','p2y','p2yV'], p3:['p3x','p3xV','p3y','p3yV'],
  };
  const [xi,xv,yi,yv] = map[_dragging];
  const xEl = document.getElementById(xi), yEl = document.getElementById(yi);
  if (xEl) { xEl.value = nx.toFixed(3); document.getElementById(xv).textContent = nx.toFixed(2); }
  if (yEl) { yEl.value = ny.toFixed(3); document.getElementById(yv).textContent = ny.toFixed(2); }
});
canvas.addEventListener('pointerup',   () => { _dragging = null; canvas.style.cursor = 'default'; });
canvas.addEventListener('pointerleave',() => { _dragging = null; });

const fmt = h => {
  h = ((h%24)+24)%24;
  return String(Math.floor(h)).padStart(2,'0')+':'+String(Math.floor((h%1)*60)).padStart(2,'0');
};

document.getElementById('spd').oninput = e => {
  simSpeed = +e.target.value;
  document.getElementById('spdV').textContent = '×'+simSpeed;
};
document.getElementById('hourSl').oninput = e => {
  simHour = +e.target.value % 24;
  simLastReal = null;
  document.getElementById('hourV').textContent = fmt(simHour);
};
document.getElementById('realBtn').onclick = () => {
  simHour=null; simLastReal=null; simSpeed=1;
  document.getElementById('spd').value=1;
  document.getElementById('spdV').textContent='×1';
};
setInterval(()=>{
  document.getElementById('hourV').textContent = simHour!==null ? fmt(simHour) : 'real';
}, 400);

document.getElementById('phaseSelect').onchange = e => {
  phaseOverride = e.target.value === '' ? null : +e.target.value;
};
function setMoonTimeAuto(auto) {
  moonTimeAuto = auto;
  const btn       = document.getElementById('moonTimeAutoBtn');
  const riseEl    = document.getElementById('moonRiseHr');
  const setEl     = document.getElementById('moonSetHr');
  const riseLabel = document.getElementById('moonRiseLabel');
  const setLabel  = document.getElementById('moonSetLabel');
  if (auto) {
    btn.textContent   = '🔒 auto';
    btn.style.color   = '#8cf';
    btn.style.borderColor = 'rgba(100,180,255,.45)';
    btn.style.background  = 'rgba(100,180,255,.15)';
    moonRiseHour = 18; moonSetHour = 6;
    if (riseLabel) riseLabel.style.opacity = '0.35';
    if (setLabel)  setLabel.style.opacity  = '0.35';
    if (riseEl) riseEl.disabled = true;
    if (setEl)  setEl.disabled  = true;
  } else {
    btn.textContent   = '✏ manual';
    btn.style.color   = '#fa8';
    btn.style.borderColor = 'rgba(255,180,100,.45)';
    btn.style.background  = 'rgba(255,180,100,.10)';
    if (riseLabel) riseLabel.style.opacity = '1';
    if (setLabel)  setLabel.style.opacity  = '1';
    if (riseEl) riseEl.disabled = false;
    if (setEl)  setEl.disabled  = false;
  }
}
document.getElementById('moonTimeAutoBtn').onclick = () => setMoonTimeAuto(!moonTimeAuto);
setMoonTimeAuto(true);

document.getElementById('moonRiseHr').oninput = e => {
  if (moonTimeAuto) return;
  moonRiseHour = +e.target.value;
  document.getElementById('moonRiseV').textContent = fmt(moonRiseHour);
};
document.getElementById('moonSetHr').oninput = e => {
  if (moonTimeAuto) return;
  moonSetHour = +e.target.value;
  document.getElementById('moonSetV').textContent = fmt(moonSetHour);
};

document.getElementById('showPath').onchange = e => { showPath = e.target.checked; };
[
  ['p1x','p1xV',v=>BP.p1x=v],['p1y','p1yV',v=>BP.p1y=v],
  ['p2x','p2xV',v=>BP.p2x=v],['p2y','p2yV',v=>BP.p2y=v],
  ['p0x','p0xV',v=>BP.p0x=v],['p0y','p0yV',v=>BP.p0y=v],
  ['p3x','p3xV',v=>BP.p3x=v],['p3y','p3yV',v=>BP.p3y=v],
].forEach(([id,vid,fn])=>{
  const el=document.getElementById(id);
  if (!el) return;
  el.oninput = e => {
    fn(+e.target.value);
    document.getElementById(vid).textContent = (+e.target.value).toFixed(2);
  };
  document.getElementById(vid).textContent = (+el.value).toFixed(2);
});

// Estrellas fugaces (handlers que faltaban)
document.getElementById('shooterSpeed').oninput = e => {
  shooterSpeedMult = +e.target.value;
  document.getElementById('shooterSpeedV').textContent = '×'+shooterSpeedMult.toFixed(1);
};
document.getElementById('maxShooters').oninput = e => {
  maxShooters = +e.target.value;
  document.getElementById('maxShootersV').textContent = maxShooters;
};
document.getElementById('shooterFreq').onchange = e => {
  shooterFreqMs = +e.target.value;
};

// Nubes
document.getElementById('cloudFreq').oninput = e => {
  cloudFreqMs = +e.target.value;
  document.getElementById('cloudFreqV').textContent = (cloudFreqMs/1000).toFixed(0)+'s';
};
document.getElementById('cloudSpeed').oninput = e => {
  cloudSpeedMult = +e.target.value;
  document.getElementById('cloudSpeedV').textContent = '×'+cloudSpeedMult.toFixed(1);
};
document.getElementById('cloudNow').onclick = () => { spawnCloud(); };

// Toggle luna on/off
document.getElementById('moonToggle').onclick = () => {
  moonVisible = !moonVisible;
  const btn = document.getElementById('moonToggle');
  if (moonVisible) {
    btn.textContent = '🌙 luna';
    btn.style.color = '#fa8';
    btn.style.opacity = '1';
    btn.style.borderColor = 'rgba(255,180,100,.35)';
  } else {
    btn.textContent = '🌙 off';
    btn.style.color = '#555';
    btn.style.opacity = '0.6';
    btn.style.borderColor = 'rgba(255,255,255,.12)';
  }
};

// Toggle estrellas fugaces on/off
document.getElementById('shootersToggle').onclick = () => {
  shootersVisible = !shootersVisible;
  const btn = document.getElementById('shootersToggle');
  if (shootersVisible) {
    btn.textContent = '☄ fugaces';
    btn.style.color = '#ffd';
    btn.style.opacity = '1';
    btn.style.borderColor = 'rgba(255,255,200,.35)';
  } else {
    btn.textContent = '☄ off';
    btn.style.color = '#555';
    btn.style.opacity = '0.6';
    btn.style.borderColor = 'rgba(255,255,255,.12)';
    shooters = [];
  }
};

// Toggle nubes on/off
document.getElementById('cloudToggle').onclick = () => {
  cloudsVisible = !cloudsVisible;
  const btn = document.getElementById('cloudToggle');
  if (cloudsVisible) {
    btn.textContent = '☁ nubes';
    btn.style.color = '#acf';
    btn.style.opacity = '1';
    btn.style.borderColor = 'rgba(170,204,255,.35)';
    nextCloud = 0;
    const active = clouds.filter(c => !c.done).length;
    const needed = Math.min(CLOUD_MODES[cloudMode].maxClouds, 2);
    for (let i = active; i < needed; i++) spawnCloud();
  } else {
    btn.textContent = '☁ off';
    btn.style.color = '#555';
    btn.style.opacity = '0.6';
    btn.style.borderColor = 'rgba(255,255,255,.12)';
  }
};

// Modo cielo (manual)
document.getElementById('cloudMode').onchange = e => {
  applyCloudMode(e.target.value);
};

function applyCloudMode(mode) {
  const prev = cloudMode;
  cloudMode = mode;
  document.getElementById('cloudMode').value = mode;

  // Siempre resetear el timer para que el spawn ocurra inmediato en el próximo frame
  nextCloud = 0;

  // Spawn inmediato según el nuevo modo
  if (mode === 'heavy') {
    spawnCloud(); spawnCloud(); spawnCloud(); spawnCloud();
  } else if (mode !== 'clear') {
    // Si venimos de despejado o el array está vacío, lanzar nubes iniciales
    const active = clouds.filter(c => !c.done).length;
    const needed = CLOUD_MODES[mode].maxClouds;
    for (let i = active; i < Math.min(needed, 2); i++) spawnCloud();
  }
}

/* ═══════════════════════════════════════════════════════════════
   CLIMA REAL — Open-Meteo (gratis, sin API key) + BigDataCloud
   Modo AUTO: detecta clima y actualiza cada 30 min
   Modo MANUAL: el usuario elige con el selector
═══════════════════════════════════════════════════════════════ */
let weatherAuto = false;
let _autoInterval = null;

async function fetchWeatherMode() {
  const statusEl = document.getElementById('weatherStatus');
  statusEl.style.color = '#8cf';
  statusEl.textContent = '📡 localizando...';

  try {
    const pos = await new Promise((ok, fail) =>
      navigator.geolocation.getCurrentPosition(ok, fail, { timeout: 10000 })
    );
    const lat = pos.coords.latitude.toFixed(4);
    const lon = pos.coords.longitude.toFixed(4);

    statusEl.textContent = '⛅ consultando clima...';

    const [wRes, gRes] = await Promise.all([
      fetch(`https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=cloud_cover,weather_code&timezone=auto`),
      fetch(`https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${lat}&longitude=${lon}&localityLanguage=es`)
    ]);
    const wData = await wRes.json();
    const gData = await gRes.json();

    const cover = wData.current.cloud_cover;
    const code  = wData.current.weather_code;
    const city  = gData.city || gData.locality || gData.principalSubdivision || 'tu ciudad';

    // WMO >= 51 = lluvia/nieve/tormenta
    let mode;
    if      (code >= 51)  mode = 'heavy';
    else if (cover < 15)  mode = 'clear';
    else if (cover < 35)  mode = 'few';
    else if (cover < 65)  mode = 'normal';
    else if (cover < 85)  mode = 'soft';
    else                  mode = 'heavy';

    applyCloudMode(mode);

    const icons  = { clear:'☀', few:'⛅', normal:'🌤', soft:'🌥', heavy:'☁' };
    statusEl.textContent = `${icons[mode]} ${city} · ${cover}%`;
    statusEl.style.color = '#8cf';
    statusEl.title = `Código WMO: ${code}`;

  } catch (err) {
    statusEl.style.color = '#f88';
    if      (err.code === 1) statusEl.textContent = '⚠ ubicación denegada';
    else if (err.code === 2) statusEl.textContent = '⚠ GPS no disponible';
    else                     statusEl.textContent = '⚠ sin conexión';
    statusEl.title = '';
  }
}

function setWeatherAuto(auto) {
  weatherAuto = auto;
  const toggleBtn   = document.getElementById('autoToggleBtn');
  const modeSelect  = document.getElementById('cloudMode');
  const statusEl    = document.getElementById('weatherStatus');

  if (auto) {
    toggleBtn.textContent = '🌍 auto';
    toggleBtn.style.color = '#8cf';
    toggleBtn.style.borderColor = 'rgba(100,180,255,.45)';
    toggleBtn.style.background  = 'rgba(100,180,255,.15)';
    modeSelect.disabled = true;
    modeSelect.style.opacity = '0.45';
    fetchWeatherMode();
    clearInterval(_autoInterval);
    _autoInterval = setInterval(fetchWeatherMode, 30 * 60 * 1000);
  } else {
    toggleBtn.textContent = '🔒 manual';
    toggleBtn.style.color = '#ccc';
    toggleBtn.style.borderColor = 'rgba(255,255,255,.2)';
    toggleBtn.style.background  = 'rgba(255,255,255,.08)';
    modeSelect.disabled = false;
    modeSelect.style.opacity = '1';
    clearInterval(_autoInterval);
    _autoInterval = null;
    statusEl.textContent = '';
    statusEl.title = '';
  }
}

document.getElementById('autoToggleBtn').onclick = () => setWeatherAuto(!weatherAuto);

/* ═══════════════════════════════════════════════════════════════
   WALLPAPER ENGINE — propiedades de usuario
═══════════════════════════════════════════════════════════════ */
window.wallpaperPropertyListener = {
  applyUserProperties(props) {

    // Tiempo
    if (props.sim_speed  !== undefined) { simSpeed = props.sim_speed.value; }
    if (props.sim_hour   !== undefined) { simHour = props.sim_hour.value; simLastReal = null; }

    // Luna
    if (props.moon_phase !== undefined) {
      const v = props.moon_phase.value;
      phaseOverride = (v === 'real') ? null : parseFloat(v);
    }
    if (props.moon_visible   !== undefined) { moonVisible  = props.moon_visible.value; }
    if (props.moon_time_auto !== undefined) {
      moonTimeAuto = props.moon_time_auto.value;
      if (moonTimeAuto) { moonRiseHour = 18; moonSetHour = 6; }
      const autoBtn = document.getElementById('moonTimeAutoBtn');
      if (autoBtn) setMoonTimeAuto(moonTimeAuto);
    }
    if (props.moon_rise !== undefined && !moonTimeAuto) { moonRiseHour = props.moon_rise.value; }
    if (props.moon_set  !== undefined && !moonTimeAuto) { moonSetHour  = props.moon_set.value; }

    // Estrellas fugaces
    if (props.shooter_max   !== undefined) { maxShooters     = Math.round(props.shooter_max.value); }
    if (props.shooter_freq  !== undefined) { shooterFreqMs   = parseInt(props.shooter_freq.value, 10); }
    if (props.shooter_speed !== undefined) { shooterSpeedMult = props.shooter_speed.value; }
    if (props.shooters_visible !== undefined) {
      shootersVisible = props.shooters_visible.value;
      if (!shootersVisible) shooters = [];
    }

    // Ruta Bezier (luna) — sliders usan offset +0.2 o +1.2 para evitar min negativo en WE
    if (props.show_path !== undefined) { showPath = props.show_path.value; }
    if (props.bp_p0x   !== undefined) { BP.p0x = props.bp_p0x.value - 0.2; }
    if (props.bp_p0y   !== undefined) { BP.p0y = props.bp_p0y.value - 0.2; }
    if (props.bp_p1x   !== undefined) { BP.p1x = props.bp_p1x.value - 0.2; }
    if (props.bp_p1y   !== undefined) { BP.p1y = props.bp_p1y.value - 1.2; }
    if (props.bp_p2x   !== undefined) { BP.p2x = props.bp_p2x.value - 0.2; }
    if (props.bp_p2y   !== undefined) { BP.p2y = props.bp_p2y.value - 1.2; }
    if (props.bp_p3x   !== undefined) { BP.p3x = props.bp_p3x.value - 0.2; }
    if (props.bp_p3y   !== undefined) { BP.p3y = props.bp_p3y.value - 0.2; }

    // Cielo / nubes
    if (props.weather_auto  !== undefined) { setWeatherAuto(props.weather_auto.value); }
    if (props.sky_mode      !== undefined && !weatherAuto) { applyCloudMode(props.sky_mode.value); }
    if (props.cloud_speed   !== undefined) { cloudSpeedMult = props.cloud_speed.value; }
    if (props.cloud_freq    !== undefined) { cloudFreqMs    = props.cloud_freq.value * 1000; }
    if (props.clouds_visible !== undefined) {
      const v = props.clouds_visible.value;
      if (v !== cloudsVisible) {
        cloudsVisible = v;
        if (cloudsVisible) {
          nextCloud = 0;
          const active = clouds.filter(c => !c.done).length;
          for (let i = active; i < 2; i++) spawnCloud();
        }
      }
    }
  }
};

/* ── Tecla D: mostrar/ocultar panel de debug (herramienta dev) ── */
document.addEventListener('keydown', e => {
  if (e.key === 'd' || e.key === 'D') {
    const dbg = document.getElementById('dbg');
    dbg.style.display = dbg.style.display === 'none' ? 'flex' : 'none';
  }
});
