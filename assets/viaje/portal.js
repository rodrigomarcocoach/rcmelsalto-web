/* Portal: el viaje 3D adentro de las apps de Método RCM. Un solo archivo para todas.
   Al entrar: puerta, vuelo de cámara hasta el lugar de hoy y una frase. Después, la escena queda viva atrás de la app.
   Portal.entrar({ app, meta, rotulo, titulo, alSonar }) · Portal.escena(p, brillo) · meta = escena (0 a 10)
   Si el equipo no puede con el 3D, quedan las imágenes y la app funciona igual. */
(() => {
  const BASE = window.VIAJE_BASE = '/assets/viaje/', calm = matchMedia('(prefers-reduced-motion:reduce)').matches, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), $ = q => document.querySelector(q);
  const ESC = ['ADN', 'Célula', 'Capilar', 'Red', 'Neuronas', 'Cerebro', 'La persona', 'Naturaleza', 'Santa Rosa', 'Planeta', 'Infinito'], POSE = [.32, .34, .34, .34, .34, .36, .4, .46, .34, .4, .42];
  const FR = ['Todo lo grande empieza así de chico. Esto es tu ADN.', 'Una célula hace su parte, hoy. Eso es el 1%.', 'Dentro de un capilar, la vida pasa casi en fila. ¿Qué siento ahora?', 'Lo que se mueve en un punto, llega lejos.', 'Acá, una neurona le habla a otra. ¿Qué estoy pensando?', 'Lo que repetís se hace camino.', 'Todo esto sos vos. Cuando lo integrás, empezás a crear.', 'Abrí los ojos. ¿Qué decisión consciente tomo?', 'Santa Rosa. Primero una luz. Después, otra más.', 'Tu cambio no termina en vos.', 'Somos parte de lo mismo.'];
  const css = document.createElement('style'); css.textContent = `
  #pt3{position:fixed;inset:0;height:100lvh;overflow:hidden;z-index:-1;pointer-events:none;background:#0b0a08}#pt3 canvas{position:absolute;inset:0;width:100%;height:100%;opacity:0;transition:opacity 1.1s}
  #pt3::after{content:"";position:absolute;inset:0;background:linear-gradient(#0b0a0866,#0b0a0833 30%,#0b0a08b0)}#fondo #pt3{z-index:0}#fondo #pt3::after{display:none}#fondo.v3 i{opacity:0!important}
  #pt{position:fixed;inset:0;height:100dvh;z-index:200;color:#f6ecd8;background:#000 center/cover;display:flex;flex-direction:column;justify-content:flex-end;padding:0 24px max(9vh,40px);transition:opacity .9s;font-family:Lexend,Verdana,sans-serif;text-align:center;align-items:center;gap:14px;user-select:none;-webkit-user-select:none}
  #pt::before{content:"";position:absolute;inset:0;background:linear-gradient(#0000 40%,#070503d0 80%,#070503f5)}#pt>*{position:relative}#pt.vuela{background:none}#pt.sale{opacity:0;pointer-events:none}
  #pt b{font:600 20px/1.2 "Barlow Condensed","Arial Narrow",sans-serif;color:#f1cf79}#pt h2{margin:0;font:700 clamp(38px,10vw,64px)/1.02 "Barlow Condensed","Arial Narrow",sans-serif;text-transform:none;text-wrap:balance;text-shadow:0 2px 24px #000}#pt p{margin:0;font-size:19px;line-height:1.5;max-width:24em;text-shadow:0 1px 10px #000}
  #pt .en{width:164px;height:164px;border-radius:50%;border:0;cursor:pointer;margin:14px 0 2px;color:#f6ecd8;font:600 26px/1 "Barlow Condensed","Arial Narrow",sans-serif;background:radial-gradient(circle,#f1b54a66,#a8620f4d 42%,#1a12084d 70%);box-shadow:inset 0 0 0 1.5px #f1cf79,0 0 44px #f1a93a40;animation:ptl 4s ease-in-out infinite}@keyframes ptl{50%{box-shadow:inset 0 0 0 1.5px #f1cf79,0 0 70px #f1a93a80}}
  #pt .en:active{transform:scale(.95)}#pt .sn,#pt .sl{border:0;background:none;color:#d8c9aa;font:400 16px/1 Lexend,Verdana,sans-serif;min-height:46px;padding:0 14px;text-decoration:underline;text-underline-offset:5px;cursor:pointer}
  #pt .sl{position:absolute;right:12px;top:max(12px,env(safe-area-inset-top));text-shadow:0 1px 8px #000}#pt.vuela .q{animation:ptq 1.1s both}@keyframes ptq{from{opacity:0;transform:translateY(14px);filter:blur(6px)}}#pt button:focus-visible{outline:3px solid #ffe7ab;outline-offset:4px}
  @media(max-height:640px){#pt .en{width:128px;height:128px}}@media(prefers-reduced-motion:reduce){#pt *{animation:none!important}}`; document.head.append(css);

  // ---------- fondo 3D ----------
  let ok = false, box, cv, p = 0, meta = 0, brillo = .5, vuelo = null, t0 = 0, last = 0, acc = 0, ms = 20, cnt = 0, salto = 0, listo;
  const carga = u => new Promise((si, no) => { const s = document.createElement('script'); s.src = u; s.onload = si; s.onerror = no; document.head.append(s); });
  const q = v => { if (Math.abs(Viaje.quality - v) > .04) Viaje.quality = v; }, pose = i => i + POSE[clamp(Math.round(i), 0, 10)];
  function monta() {
    if (listo) return listo; box = document.createElement('div'); box.id = 'pt3'; box.setAttribute('aria-hidden', 'true'); cv = document.createElement('canvas'); box.append(cv); const f = $('#fondo'); f ? f.append(box) : document.body.prepend(box);
    return listo = (async () => { try { if (!window.THREE) await carga('https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.min.js'); await carga(BASE + 'viaje.js?v=1'); Viaje.still = calm; Viaje.init(cv); Viaje.quality = .7; Viaje.render(p, 3); ok = true; f?.classList.add('v3'); cv.style.opacity = brillo; new ResizeObserver(() => { try { Viaje.size(); } catch { } }).observe(box); cv.addEventListener('webglcontextlost', e => { e.preventDefault(); ok = false; cv.style.opacity = 0; f?.classList.remove('v3'); }); requestAnimationFrame(cuadro); } catch (e) { console.warn('3D', e); } })();
  }
  const escribe = () => /^(TEXTAREA|INPUT)$/.test(document.activeElement?.tagName || '');
  function cuadro(n) {
    if (!ok) return; requestAnimationFrame(cuadro); const dt = Math.min(.1, (n - last) / 1000 || 0); last = n; if (document.hidden || pausa) return; acc += dt; if (!vuelo && (acc < 1 / 25 || escribe())) return; const d = acc; acc = 0; t0 += d;
    if (vuelo) vuelo(d); else if (!calm) { const k = meta - p; p += Math.abs(k) < .001 ? k : k * (1 - Math.exp(-d * 1.7)); }
    try { Viaje.render(p, calm ? 4 : t0 + 3); } catch (e) { console.warn(e); ok = false; cv.style.opacity = 0; $('#fondo')?.classList.remove('v3'); return; }
    ms += (d * 1000 - ms) * .08; if (++cnt > 30 && vuelo && ms > 42 && Viaje.quality > .42) { q(Math.max(.4, Viaje.quality * .82)); cnt = 0; ms = 20; }
  }
  let pausa = false; // con un video andando, el 3D descansa
  for (const [e, v] of [['play', true], ['pause', false], ['ended', false]]) document.addEventListener(e, x => { if (x.target.tagName === 'VIDEO') pausa = v; }, true);
  // cerca: la cámara viaja. Lejos: un parpadeo y ya está ahí, para no cargar todo el camino
  let brillaEn = null; // lo que la app pidió mostrar mientras se volaba
  function escena(i, b = .5) {
    if (vuelo) { brillaEn = i; if (document.getElementById('pt')) return; }
    brillo = b; const m = pose(clamp(i, 0, 10)); if (!ok) { p = meta = m; if (cv) cv.style.opacity = 0; return; } if (vuelo) { meta = m; return; } if (m === meta) { cv.style.opacity = b; return; }
    meta = m; const yo = ++salto; if (calm) p = m; if (Math.abs(m - p) <= 1.5) { cv.style.opacity = b; return; } cv.style.opacity = 0; setTimeout(() => { if (yo !== salto || vuelo) return; p = m - .3; cv.style.opacity = brillo; }, 700);
  }

  // ---------- sonido del vuelo ----------
  let au = null, G = null, vz = null;
  function suena(musica) {
    try {
      au = au || new (window.AudioContext || window.webkitAudioContext)(); au.resume(); if (G) return; const M = au.createGain(), c = au.createDynamicsCompressor(), rv = au.createConvolver(), L = au.sampleRate * 3 | 0, ir = au.createBuffer(2, L, au.sampleRate), n = au.createBuffer(1, au.sampleRate * 3, au.sampleRate), z = n.getChannelData(0), rg = au.createGain(); for (let k = 0; k < 2; k++) { const x = ir.getChannelData(k); for (let i = 0; i < L; i++) x[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / L, 2.6); } for (let i = 0; i < z.length; i++) z[i] = Math.random() * 2 - 1;
      rv.buffer = ir; rg.gain.value = .5; rv.connect(rg).connect(M); M.gain.value = .62; M.connect(c).connect(au.destination); G = { M, rv, n }; if (musica) { const e = new Audio(BASE + 'musica.mp3'); e.volume = .55; e.play().catch(() => { }); G.e = e; }
    } catch { au = null; }
  }
  const soplo = (f0, f1, v, a, t) => { const n = au.currentTime, s = au.createBufferSource(), f = au.createBiquadFilter(), g = au.createGain(); s.buffer = G.n; s.loop = true; f.type = 'bandpass'; f.Q.value = 1; f.frequency.setValueAtTime(f0, n); f.frequency.exponentialRampToValueAtTime(f1, n + t); g.gain.setValueAtTime(0, n); g.gain.linearRampToValueAtTime(v, n + a); g.gain.exponentialRampToValueAtTime(.001, n + t); s.connect(f).connect(g); g.connect(G.M); g.connect(G.rv); s.start(n); s.stop(n + t + .1); };
  function golpe() { if (!au || !G) return; const n = au.currentTime; for (const [w, a, b, v, t] of [['sine', 92, 30, .6, 2.2], ['triangle', 190, 62, .2, 1.3]]) { const o = au.createOscillator(), g = au.createGain(); o.type = w; o.frequency.setValueAtTime(a, n); o.frequency.exponentialRampToValueAtTime(b, n + 1); g.gain.setValueAtTime(0, n); g.gain.linearRampToValueAtTime(v, n + .03); g.gain.exponentialRampToValueAtTime(.001, n + t); o.connect(g); g.connect(G.M); g.connect(G.rv); o.start(n); o.stop(n + t + .1); } soplo(2600, 160, .22, .35, 2); }
  function calla() { if (vz) { vz.pause(); vz = null; } const e = G?.e; if (e) { const b = setInterval(() => { e.volume = Math.max(0, e.volume - .04); if (!e.volume) { clearInterval(b); e.pause(); } }, 80); G.e = null; } if (au) setTimeout(() => { if (!vuelo) au.suspend(); }, 3200); G = G && { ...G, e: null }; }

  // ---------- la puerta y el vuelo ----------
  const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  function entrar(o) {
    const k = clamp(Math.round(o.meta), 0, 10), K = 'portal-' + 'visto'; meta = pose(k); let hace = 1e9; try { hace = Date.now() - (+sessionStorage.getItem(K) || 0); sessionStorage.setItem(K, Date.now()); } catch { }
    if (o.directo || calm || hace < 12e5) { p = Math.max(0, meta - .3); brillo = o.brillo ?? .5; monta(); return Promise.resolve('directo'); } // directo: la app abre sin puerta y el 3D queda de fondo. También si recién venís de otra app
    return new Promise(fin => {
      const d = document.createElement('div'), ini = Math.max(0, k - 2), a = document.activeElement; d.id = 'pt'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-modal', 'true'); d.setAttribute('aria-label', 'Entrada'); d.style.backgroundImage = `url(${BASE}img/e${ini}.jpg)`; p = ini + .02; brillo = 1; vuelo = dt => { p = Math.min(ini + .12, p + dt * .006); }; monta();
      d.innerHTML = `<b>${esc(o.rotulo)}</b><h2>${esc(o.titulo)}</h2><button class="en">Entrar</button><button class="sn">Entrar sin sonido</button>`; document.body.append(d); document.documentElement.style.overflow = 'hidden'; d.querySelector('.en').focus({ preventScroll: true });
      const sale = () => { if (d.dataset.f) return; d.dataset.f = 1; vuelo = null; calla(); brillo = o.brillo ?? .5; if (ok) { cv.style.opacity = brillo; q(.55); } if (box) box.style.zIndex = ''; d.classList.add('sale'); document.documentElement.style.overflow = ''; fin('viaje'); escena(brillaEn ?? k, brillo); setTimeout(() => d.remove(), 1000); };
      const arranca = async son => {
        if (son) { suena(!o.alSonar); o.alSonar?.(); if (au) soplo(180, 1500, .1, 1, 1.5); } d.innerHTML = `<button class="sl">Saltar</button><b class="q">${ESC[ini]}</b>`; d.querySelector('.sl').onclick = sale;
        await Promise.race([listo, new Promise(f => setTimeout(f, 6000))]); if (d.dataset.f) return; if (!ok) { d.style.backgroundImage = `url(${BASE}img/e${k}.jpg)`; d.innerHTML = `<button class="sl">Saltar</button><b class="q">${ESC[k]}</b><p class="q">${FR[k]}</p>`; d.querySelector('.sl').onclick = sale; setTimeout(sale, 4500); return; }
        // antes de salir, deja listas las escenas del camino: así el vuelo no se traba
        for (let i = ini; i <= k; i++) { try { Viaje.compile(i); } catch { } await new Promise(f => setTimeout(f, 30)); } if (d.dataset.f) return;
        d.classList.add('vuela'); d.style.backgroundImage = 'none'; cv.style.opacity = 1; const f = $('#fondo'); let e = ini, v = 0, lle = 0, ult = 0; (f || box).style.zIndex = 199; const vuelve = fin; fin = x => { (f || box).style.zIndex = ''; vuelve(x); };
        vuelo = dt => {
          const falta = meta - p; v += (Math.min(.62, falta * .9 + .02) - v) * Math.min(1, dt * 2); p = Math.min(meta, p + v * dt); const x = Math.min(k, Math.floor(p + .3)); if (x !== e) { e = x; golpe(); const b = d.querySelector('b'); if (b) { b.textContent = ESC[e]; b.style.animation = 'none'; b.offsetWidth; b.style.animation = ''; } }
          if (!lle && falta < .12) { lle = 1; const g = document.createElement('p'); g.className = 'q'; g.textContent = FR[k]; d.append(g); let dur = 4200; if (son) { vz = new Audio(`${BASE}voz/${k}.mp3`); vz.onloadedmetadata = () => { dur = vz ? vz.duration * 1000 + 900 : dur; clearTimeout(ult); ult = setTimeout(sale, dur); }; if (G?.e) G.e.volume = .3; vz.play().catch(() => { }); } ult = setTimeout(sale, dur); }
        };
      };
      d.querySelector('.en').onclick = () => arranca(true); d.querySelector('.sn').onclick = () => arranca(false); d.addEventListener('keydown', e => { if (e.key === 'Escape') sale(); });
    });
  }
  /* cuánto avanzó en el viaje: del paso n de 21, entre dos escenas */
  const lugar = (n, de, a) => Math.round(de + (a - de) * clamp((n - 1) / 20));
  window.Portal = { entrar, escena, lugar, pausar: x => { pausa = x; }, get ok() { return ok; }, get p() { return p; }, get q() { return window.Viaje?.quality; } };
})();
