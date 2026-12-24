/* Página: cámara atada al scroll, sonido y práctica diaria. Versión usuario consciente. */
{
  const $ = i => document.getElementById(i), clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;

  // ---------- contenido ----------
  const ESC = ['ADN', 'Célula', 'Capilar', 'Red', 'Neuronas', 'Cerebro', 'La persona', 'Naturaleza', 'Santa Rosa', 'Planeta', 'Infinito', '1%'], FIN = ESC.length - 1;
  const VOZ = [
    'Todo lo grande empieza así de chico. Esto es tu ADN: dos hebras que guardan tu historia.',
    'Una célula no carga con todo el cuerpo. Hace su parte, hoy. Eso es el uno por ciento.',
    'Dentro de un capilar, la vida pasa casi en fila. Frená un momento. ¿Qué siento ahora? Eso es reconocer.',
    'Lo que se mueve en un punto, llega lejos. Una acción chica despierta la siguiente.',
    'Acá, una neurona le habla a otra. ¿Qué estoy pensando? Eso es comunicar. Y empieza por dentro.',
    'Lo que repetís se hace camino. Entrenás la pausa, y elegís otra respuesta.',
    'Y todo esto sos vos. Lo que sentís, lo que pensás y lo que hacés, en un mismo cuerpo. Cuando lo integrás, empezás a crear.',
    'Abrí los ojos. ¿Qué decisión consciente tomo? Un paso. Eso es moverte.',
    'Santa Rosa, La Pampa. Primero, una luz. Después, otra más. Cuarenta y dos personas ya empezaron.',
    'Tu cambio no termina en vos. Lo nota tu casa, tu trabajo, tu comunidad. Y un día, cruza la frontera.',
    'Mirá dónde estamos. Te conectás con vos, y también con algo más grande. Somos parte de lo mismo.',
    'Hoy, un uno por ciento más conscientes.'];
  const CUERPO = ['Garganta', 'Pecho', 'Panza', 'Espalda', 'Cabeza', 'Todo el cuerpo'];
  const PASOS = ['Mandar el mensaje que vengo postergando', 'Decir: «Dejame ver y te confirmo»', 'Tomar agua antes de responder', 'Decir gracias en lugar de perdón', 'Pararme y mover el cuerpo', 'Quedarme en silencio y respirar'];

  // ---------- guardado: en este equipo y, si se puede, en tu cuenta ----------
  const KEY = 'viaje1';
  let st = { dias: {}, draft: {} };
  try { const j = JSON.parse(localStorage.getItem(KEY)); if (j) st = { ...st, ...j }; } catch { }
  const local = () => { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch { } };
  let col = null, db = null, uid = null, pend = {}, busy = {};
  async function push(id, val) { // una escritura por vez para cada documento
    if (!col) return; if (busy[id]) { pend[id] = [val]; return; } busy[id] = true;
    try { const d = db.doc('data/users/' + uid + '/' + id); val ? await d.set(val) : await d.delete(); } catch { }
    busy[id] = false; if (pend[id]) { const [v] = pend[id]; delete pend[id]; push(id, v); }
  }
  (async () => {
    try {
      const [d, u] = await Promise.all([window.claude?.use('db'), window.claude?.use('user')]); if (!d || !u) return; const id = await u.id(); if (!id) return;
      db = d; uid = id; col = d.collection('data/users/' + id); let first = true;
      col.onSnapshot(s => {
        const got = {}; s.docs.forEach(x => { const v = x.data(); if (/^d-/.test(x.id)) { got[x.id.slice(2)] = 1; st.dias[x.id.slice(2)] = { r: v.r, c: v.c, m: v.m }; } });
        if (first && !s.metadata?.fromCache) { first = false; Object.keys(st.dias).forEach(k => got[k] || push('d-' + k, st.dias[k])); }
        local(); cielo();
      }, () => { });
    } catch { }
  })();

  // ---------- práctica de hoy ----------
  const hoy = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
  const radio = (box, name, list) => box.innerHTML = list.map((x, i) => `<label><input type="radio" name="${name}" id="${name}${i}" value="${esc(x)}"><span>${esc(x)}</span></label>`).join('');
  radio($('r'), 'rr', CUERPO); radio($('m'), 'mm', PASOS);
  const val = n => document.querySelector(`input[name=${n}]:checked`)?.value || '';
  const setR = (n, v) => document.querySelectorAll(`input[name=${n}]`).forEach(e => e.checked = e.value === v);
  { const d = st.draft; if (d.f === hoy()) { setR('rr', d.r); setR('mm', d.m); $('c').value = d.c || ''; $('mo').value = d.o || ''; } }
  $('f').addEventListener('input', e => { if (e.target.id === 'mo' && e.target.value) setR('mm', ''); if (e.target.name === 'mm') $('mo').value = ''; st.draft = { f: hoy(), r: val('rr'), c: $('c').value, m: val('mm'), o: $('mo').value }; $('msg').textContent = ''; local(); });
  $('f').addEventListener('submit', e => e.preventDefault());
  let fin = 0, tick = 0, listo = false;
  const aro = f => $('arco').style.strokeDashoffset = 100 * (1 - f);
  const paso = () => $('mo').value.trim() || val('mm');
  $('go').type = 'button';
  $('go').onclick = () => {
    if (listo) return guardar();
    if (fin) { parar(); return; }
    if (!val('rr')) { $('msg').textContent = 'Primero la R: elegí dónde lo sentís.'; return; }
    if (!paso()) { $('msg').textContent = 'Ahora la M: elegí tu paso.'; return; }
    fin = Date.now() + 30000; $('go').textContent = 'Frenar'; $('txt').textContent = paso(); tick = setInterval(() => {
      const q = (fin - Date.now()) / 1000; $('seg').textContent = Math.max(0, Math.ceil(q)); aro(clamp(q / 30));
      if (q <= 0) { clearInterval(tick); fin = 0; listo = true; aro(1); campana(); $('seg').textContent = '1%'; $('txt').textContent = '¿Diste tu paso?'; $('go').textContent = 'Sí, lo hice'; }
    }, 100);
  };
  function parar() { clearInterval(tick); fin = 0; listo = false; $('seg').textContent = 30; $('txt').textContent = 'segundos para tu paso'; $('go').textContent = 'Empezar mis 30 segundos'; aro(1); }
  function guardar() { const k = hoy(), v = { r: val('rr'), c: $('c').value.trim(), m: paso() }; st.dias[k] = v; st.draft = {}; local(); push('d-' + k, v); parar(); $('f').reset(); $('msg').textContent = 'Hecho. Se encendió tu estrella de hoy.'; campana(); cielo(k); }
  $('des').onclick = () => { const k = hoy(); delete st.dias[k]; local(); push('d-' + k, null); $('msg').textContent = 'Listo, se borró el de hoy.'; cielo(); };

  // cien estrellas en espiral
  const ch = innerWidth < 820, P100 = [...Array(100)].map((_, i) => { const a = i * 2.39996, r = Math.sqrt((i + .6) / 100); return ch ? [200 + Math.cos(a) * r * 180, 180 + Math.sin(a) * r * 160] : [590 + Math.cos(a) * r * 560, 150 + Math.sin(a) * r * 132]; });
  if (ch) $('cielo').setAttribute('viewBox', '0 0 400 360');
  function cielo(nuevo) {
    const ks = Object.keys(st.dias).sort(), n = ks.length, on = n ? (n - 1) % 100 + 1 : 0, ps = P100.slice(0, on);
    $('cielo').innerHTML = (on > 1 ? `<path d="M${ps.map(p => p.map(x => x.toFixed(1)).join(' ')).join('L')}" fill="none" stroke="#e3b04b" stroke-opacity=".28" stroke-width="1.4"/>` : '') + P100.map(([x, y], i) => i < on ? `<circle cx="${x}" cy="${y}" r="15" fill="#f0a030" opacity=".18"/><circle cx="${x}" cy="${y}" r="6" fill="#ffe3a0"/>` : `<circle cx="${x}" cy="${y}" r="3" fill="#6b5531"/>`).join('');
    $('cuenta').textContent = n ? (n === 1 ? '1 estrella encendida' : n + ' estrellas encendidas') : 'Tu cielo está listo para la primera estrella';
    $('des').hidden = !st.dias[hoy()]; $('dia').hidden = !n;
    $('lista').innerHTML = ks.reverse().map(k => { const d = st.dias[k], [y, m, q] = k.split('-').map(Number); return `<li><b>${new Date(y, m - 1, q).toLocaleDateString('es-AR', { weekday: 'long', day: 'numeric', month: 'long' })}</b><br>${esc(d.r || '')}${d.c ? ' · «' + esc(d.c) + '»' : ''} · ${esc(d.m || '')}</li>`; }).join('');
  }

  cielo();

  // ---------- sonido ambiente hecho con código ----------
  let au = null, G = {}, voces = [], esc0 = -1, habla = false;
  // un acorde por escena (notas MIDI): arranca íntimo y se abre hacia el infinito
  const AC = [[45, 52, 60, 64], [41, 53, 57, 64], [38, 50, 57, 65], [45, 52, 60, 67], [40, 52, 59, 67], [41, 53, 60, 69], [48, 55, 64, 72], [43, 55, 62, 71], [45, 57, 64, 72], [41, 53, 65, 72], [48, 60, 67, 76], [48, 60, 67, 79]];
  let pant = 0, cap = false, foco = null, voz = [], suena = null;
  const sala = a => { const c = a.createConvolver(), L = a.sampleRate * 1.6 | 0, b = a.createBuffer(2, L, a.sampleRate); for (let k = 0; k < 2; k++) { const d = b.getChannelData(k); let y = 0; for (let i = 0; i < L; i++) { y += ((Math.random() * 2 - 1) * Math.pow(1 - i / L, 3) - y) * .35; d[i] = y; } } c.buffer = b; return c; };
  const hz = m => 440 * Math.pow(2, (m - 69) / 12);
  // iPhone calla el sonido hecho con código si la palanca lateral está en silencio, y si alguien lo comparte nadie se entera de por qué.
  // Un audio común y mudo, puesto en marcha en el mismo toque, le abre el paso a la música, la voz y los efectos.
  let mudo = null; const manzana = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  function abre(on) {
    try { if (navigator.audioSession) navigator.audioSession.type = on ? 'playback' : 'auto'; } catch { }
    if (!manzana) return; if (!on) { mudo?.pause(); return; }
    if (!mudo) { mudo = document.createElement('audio'); mudo.setAttribute('x-webkit-airplay', 'deny'); mudo.disableRemotePlayback = true; mudo.loop = true; mudo.src = 'audio/mudo.mp3'; } if (mudo.paused) mudo.play().catch(() => { });
  }
  function sonido(on) {
    $('son').setAttribute('aria-pressed', on); $('oir').hidden = true; abre(on);
    if (on && !au) try {
      au = new (window.AudioContext || window.webkitAudioContext)(); const M = G.m = au.createGain(), cmp = au.createDynamicsCompressor(); M.gain.value = 0; M.connect(cmp).connect(au.destination); const X = G.x = au.createGain(), cx = au.createDynamicsCompressor(); X.gain.value = 0; X.connect(cx).connect(au.destination);
      const rv = G.rv = au.createConvolver(), L = au.sampleRate * 4, ir = au.createBuffer(2, L, au.sampleRate); for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < L; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / L, 2.6); } rv.buffer = ir; const rg = au.createGain(); rg.gain.value = .55; rv.connect(rg).connect(M);
      const ch = (k, wet = 1) => { const g = G[k] = au.createGain(); g.gain.value = 0; g.connect(M); if (wet) g.connect(rv); return g; };
      const lp = G.lp = au.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 500; lp.Q.value = .4; lp.connect(ch('pad'));
      voces = AC[0].map((m, i) => [-5, 5].map(dt => { const o = au.createOscillator(), g = au.createGain(); o.type = 'sawtooth'; o.frequency.value = hz(m); o.detune.value = dt + i; g.gain.value = [.11, .07, .06, .05][i]; o.connect(g).connect(lp); o.start(); return o; }));
      const n = G.n = au.createBuffer(1, au.sampleRate * 4, au.sampleRate), d = n.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; const s = au.createBufferSource(); s.buffer = n; s.loop = true; const bp = au.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 480; bp.Q.value = .5; s.connect(bp).connect(ch('vie', 0)); s.start(); const lf = au.createOscillator(), lg = au.createGain(); lf.frequency.value = .13; lg.gain.value = 230; lf.connect(lg).connect(bp.frequency); lf.start();
      ch('cor'); ch('not'); let paso = 0;
      // base meditativa del viaje; la pieza del capítulo 2 y la voz se cargan aparte
      const pieza = (k, f, dur) => { ch(k, 0); fetch(f).then(r => r.ok ? r.arrayBuffer() : Promise.reject(r.status)).then(b => new Promise((si, no) => au.decodeAudioData(b, si, no))).then(b => { const s = au.createBufferSource(); s.buffer = b; s.loop = true; s.loopStart = .12; s.loopEnd = .12 + dur; s.connect(G[k]); s.start(0, .12); G[k + 'L'] = 1; }).catch(e => console.warn('audio', k, e)); };
      pieza('zen', 'audio/zen.mp3', 120);
      const trae = f => fetch(f).then(r => r.ok ? r.arrayBuffer() : Promise.reject(r.status)).then(b => new Promise((si, no) => au.decodeAudioData(b, si, no)));
      trae('audio/capitulo2.mp3').then(b => { G.c2 = b; if (cap) capitulo(true); }).catch(e => console.warn('audio capitulo2', e));
      const vz = G.vz = au.createGain(), ve = au.createGain(); ve.gain.value = .13; vz.connect(au.destination); vz.connect(ve).connect(sala(au)).connect(au.destination);
      // la frase de Santa Rosa con «cuarenta y dos personas» se sirve por ahora desde Higgsfield; si no llega, queda la del sitio
      const FUERA = { 8: 'https://d2ol7oe51mr4n9.cloudfront.net/user_3LhmrcpcmTykFJSvcwqgoRpG9er/aa911ef8-4a55-4865-a640-3fefc6a290c6.mp3' };
      VOZ.reduce((q, _, i) => q.then(() => FUERA[i] ? trae(FUERA[i]).catch(() => trae(`voz/${i}.mp3`)) : trae(`voz/${i}.mp3`)).then(b => { voz[i] = b; }).catch(e => console.warn('audio voz', i, e)), Promise.resolve());
      const lat = () => { const t = au.currentTime; if (au.state === 'running') { if (G.cor.gain.value > .01) for (const [dt, v] of [[0, 1], [.24, .6]]) { const o = au.createOscillator(), g = au.createGain(); o.frequency.setValueAtTime(74, t + dt); o.frequency.exponentialRampToValueAtTime(38, t + dt + .16); g.gain.setValueAtTime(0, t + dt); g.gain.linearRampToValueAtTime(v, t + dt + .015); g.gain.exponentialRampToValueAtTime(.001, t + dt + .3); o.connect(g).connect(G.cor); o.start(t + dt); o.stop(t + dt + .32); } } setTimeout(lat, 1000); }; lat();
      // notas sueltas tipo piano: cada vez más vivas
      const nota = () => { const e = Math.max(0, esc0), viva = Math.min(1, e / 9); if (au.state === 'running' && G.not.gain.value > .01 && (paso++ % 2 === 0 || Math.random() < viva)) { const A = AC[Math.min(FIN, e)], m = A[1 + paso * 5 % 3] + 12 + (Math.random() < viva * .5 ? 12 : 0), t = au.currentTime; for (const [k, v] of [[1, .13], [2, .035], [3, .012]]) { const o = au.createOscillator(), g = au.createGain(); o.frequency.value = hz(m) * k; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .012); g.gain.exponentialRampToValueAtTime(.0004, t + 3.2 / k); o.connect(g).connect(G.not); o.start(t); o.stop(t + 3.3 / k); } } setTimeout(nota, 880 - viva * 330); }; nota();
    } catch (e) { au = null; $('son').setAttribute('aria-pressed', false); return; }
    if (au) { au.resume(); G.on = on; vol(); }
    if (!on) callar();
  }
  const vol = () => { if (au) G.m.gain.setTargetAtTime(G.on ? (habla ? .3 : .55) : 0, au.currentTime, .45); G.x.gain.setTargetAtTime(G.on ? .62 : 0, au.currentTime, .1); };
  let eligio = false; $('son').onclick = $('oir').onclick = () => { eligio = true; sonido($('son').getAttribute('aria-pressed') !== 'true'); };
  // el navegador no deja sonar solo: el primer toque en cualquier lado lo prende, salvo que la persona lo haya apagado
  document.addEventListener('click', e => { if (e.target.closest('#son,#oir')) return; if (!eligio && !G.on) { eligio = true; sonido(true); } else if (G.on && au) { abre(true); if (au.state !== 'running') au.resume(); } }, true);
  document.addEventListener('visibilitychange', () => { if (!au || !G.on) return; if (document.hidden) { mudo?.pause(); au.suspend(); } else { abre(true); au.resume(); } }); // al volver de otra app sigue sonando
  // Transición de cine, en cada salto de escala: aire que sube, golpe grave que baja y ráfaga que se aleja.
  // Va por su propio canal (G.x) para que la voz y la música no la tapen.
  function golpe() {
    if (!au || !G.on || au.currentTime - (G.ug ?? -9) < 1.1) return;
    const t = G.ug = au.currentTime;
    const o = au.createOscillator(), g = au.createGain(); o.frequency.setValueAtTime(92, t); o.frequency.exponentialRampToValueAtTime(30, t + 1.1);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.62, t + .03); g.gain.exponentialRampToValueAtTime(.001, t + 2.2);
    o.connect(g); g.connect(G.x); g.connect(G.rv); o.start(t); o.stop(t + 2.3);
    // el mismo golpe una octava arriba, para que también se sienta en el parlante de un celular
    const o2 = au.createOscillator(), g2 = au.createGain(); o2.type = 'triangle'; o2.frequency.setValueAtTime(190, t); o2.frequency.exponentialRampToValueAtTime(62, t + .9);
    g2.gain.setValueAtTime(0, t); g2.gain.linearRampToValueAtTime(.2, t + .02); g2.gain.exponentialRampToValueAtTime(.001, t + 1.3); o2.connect(g2).connect(G.x); o2.start(t); o2.stop(t + 1.4);
    const s = au.createBufferSource(), f = au.createBiquadFilter(), h = au.createGain(); s.buffer = G.n; f.type = 'bandpass'; f.Q.value = .9; f.frequency.setValueAtTime(2600, t); f.frequency.exponentialRampToValueAtTime(160, t + 1.8);
    h.gain.setValueAtTime(0, t); h.gain.linearRampToValueAtTime(.22, t + .35); h.gain.exponentialRampToValueAtTime(.001, t + 2); s.connect(f).connect(h); h.connect(G.x); h.connect(G.rv); s.start(t); s.stop(t + 2.1);
  }
  // el viaje sigue solo si la persona lo elige
  $('sigue').onclick = () => { $('resto').hidden = false; $('sigue').setAttribute('aria-expanded', 'true'); golpe(); requestAnimationFrame(() => { $('domi').scrollIntoView({ behavior: calm ? 'auto' : 'smooth' }); setTimeout(() => $('sigue').textContent = 'Volver a verlo', 900); }); };
  // cada ficha que cae: un golpe más grave y más grande que el anterior
  addEventListener('ficha', e => { if (!au || !G.on) return; const i = e.detail, t = au.currentTime, o = au.createOscillator(), g = au.createGain(), f = 420 * Math.pow(.83, i), v = .1 + i * .035; o.type = 'triangle'; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * .45, t + .3 + i * .05); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .006); g.gain.exponentialRampToValueAtTime(.001, t + .35 + i * .13); o.connect(g); g.connect(G.x); g.connect(G.rv); o.start(t); o.stop(t + .5 + i * .14); });
  // la antesala: el aire se junta mientras la cámara entra en la escena siguiente
  function subida() {
    if (!au || !G.on || au.currentTime - (G.us ?? -9) < 2.5) return; const t = G.us = au.currentTime, s = au.createBufferSource(), f = au.createBiquadFilter(), h = au.createGain();
    s.buffer = G.n; s.loop = true; f.type = 'bandpass'; f.Q.value = 2.2; f.frequency.setValueAtTime(180, t); f.frequency.exponentialRampToValueAtTime(1500, t + 1.1); h.gain.setValueAtTime(0, t); h.gain.linearRampToValueAtTime(.075, t + 1); h.gain.linearRampToValueAtTime(0, t + 1.5); s.connect(f).connect(h); h.connect(G.x); h.connect(G.rv); s.start(t); s.stop(t + 1.6);
  }
  // cambio de capítulo: la meditación se va, el aire se abre y entra un chelo solo; después, el pulso
  function capitulo(on) {
    cap = on; const t = au.currentTime;
    if (!on) { if (foco) { const f = foco; foco = null; f.g.gain.setTargetAtTime(0, t, 1); f.s.stop(t + 7); } return; }
    if (!G.c2 || foco) return; const s = au.createBufferSource(), g = au.createGain(); s.buffer = G.c2; s.loop = true; s.loopStart = .05 + 23.0667; s.loopEnd = .05 + 125.4667; g.gain.value = .9; s.connect(g).connect(G.m); s.start(t + 2.2, .05); foco = { s, g };
    const n = au.createBufferSource(), f = au.createBiquadFilter(), h = au.createGain(); n.buffer = G.n; n.loop = true; f.type = 'bandpass'; f.Q.value = 1.4; f.frequency.setValueAtTime(70, t); f.frequency.exponentialRampToValueAtTime(320, t + 2.6); h.gain.setValueAtTime(0, t); h.gain.linearRampToValueAtTime(.2, t + 1.9); h.gain.linearRampToValueAtTime(0, t + 3.9); n.connect(f).connect(h); h.connect(G.m); h.connect(G.rv); n.start(t); n.stop(t + 4);
  }
  const mezcla = (p, via) => {
    if (!au) return; const b = (a, c, w) => clamp(1 - Math.abs(p - a) / w) * c, s = (k, v, q = .5) => G[k].gain.setTargetAtTime(v, au.currentTime, q), e = Math.min(FIN, Math.floor(p + .3));
    { const q = p + .3 - Math.floor(p + .3); if (via && p > pant && q > .8 && q < .97 && e < FIN) subida(); pant = p; }
    if (e !== esc0) { if (via && esc0 >= 0) golpe(); esc0 = e; AC[e].forEach((m, i) => voces[i].forEach(o => o.frequency.setTargetAtTime(hz(m), au.currentTime, .7))); }
    G.lp.frequency.setTargetAtTime(420 + Math.pow(p / FIN, 1.5) * 2300 + 160 * Math.sin(au.currentTime * .4), au.currentTime, .6);
    const c2 = !via || p > (cap ? 10.95 : 11.15); if (c2 !== cap) capitulo(c2);
    const v = c2 ? 0 : 1, z = G.zenL ? .3 : 1;
    s('zen', 1.55 * v, c2 ? 1.7 : 1.2); s('pad', (.55 + p / FIN * .5) * v * z); s('not', (.7 + p / FIN * .5) * v * (G.zenL ? .32 : 1)); s('cor', Math.max(b(2.2, .9, 1), b(3.2, .6, 1), b(6.2, .5, .8)) * v); s('vie', b(7.35, .55, .75) * v);
  };
  function campana() { if (!au || !G.on) return; for (const [f, v] of [[528, .22], [792, .12], [1056, .06]]) { const o = au.createOscillator(), g = au.createGain(), t = au.currentTime; o.frequency.value = f; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0005, t + 2.4); o.connect(g).connect(G.m); o.start(); o.stop(t + 2.5); } }
  // narración rioplatense, grabada en voz/0..11.mp3
  let turno = 0;
  function decir(i) { // termina cuando se dijo la frase; sin sonido, da tiempo a leer
    const mio = ++turno, leer = 1700 + VOZ[i].split(' ').length * 330, espera = ms => new Promise(f => setTimeout(f, ms));
    try { suena?.stop(); } catch { }
    if (!au || !G.on) return espera(leer);
    const llega = async () => { for (let k = 0; k < 60 && !voz[i] && mio === turno; k++) await espera(100); }; // la primera frase puede estar bajando
    return espera(i ? 800 : 500).then(llega).then(() => { if (mio !== turno) return; if (!voz[i]) return espera(leer); habla = true; vol(); const s = suena = au.createBufferSource(); s.buffer = voz[i]; s.connect(G.vz); return Promise.race([new Promise(f => { s.onended = f; s.start(); }), espera(voz[i].duration * 1000 + 1500)]); }).then(() => { if (mio === turno) { habla = false; vol(); return espera(600); } });
  }
  function callar() { turno++; habla = false; vol(); try { suena?.stop(); } catch { } suena = null; }

  // ---------- el viaje ----------
  const via = $('via'), secs = ESC.length, S9 = [...$('pasos').children], root = document.documentElement, unit = () => via.offsetHeight / secs, pos = () => clamp((scrollY - via.offsetTop) / unit(), 0, secs - .001);
  $('rail').innerHTML = ESC.map(x => `<button type="button" aria-label="Ir a ${x}"><span>${x}</span><i></i></button>`).join('');
  const dots = [...$('rail').children]; dots.forEach((b, i) => b.onclick = () => { stop(); scrollTo({ top: via.offsetTop + unit() * (i + .12), behavior: calm ? 'auto' : 'smooth' }); });
  let auto = null, last = 0, sm = pos(), t0 = 0, ok = false, ms = 16, cnt = 0, dirty = true, cur = -1, nl = -1;
  // si la persona toca la pantalla, la cámara queda en sus manos pero la frase que está sonando termina
  const stop = () => { if (auto) { auto = null; root.classList.remove('cine'); $('play').textContent = 'Seguir el viaje'; } };
  for (const e of ['wheel', 'touchstart', 'keydown', 'pointerdown']) addEventListener(e, ev => { if (ev.target !== $('play')) stop(); }, { passive: true });
  $('play').onclick = () => {
    const p0 = pos(); auto = { p: p0 > secs - 1 ? 0 : p0, v: 0, i: -1, dicho: false }; if (!auto.p) scrollTo(0, via.offsetTop); sm = auto.p; sonido(true); root.classList.add('cine');
    if (!document.fullscreenElement && root.requestFullscreen) root.requestFullscreen().catch(() => { });
  };
  // la cámara espera a la voz: avanza lento mientras habla y salta de escala cuando termina
  function director(dt) {
    const A = auto, i = Math.min(FIN, Math.floor(A.p + .06)); if (i !== A.i) { A.i = i; A.t = 0; A.dicho = false; ultima = i; const yo = A; decir(i).then(() => { if (auto === yo && yo.i === i) yo.dicho = true; }); }
    A.t += dt; const f = A.p - i; let v; if (i === FIN) v = f < .5 ? .09 : 0; else if (f < .5) v = A.dicho && A.t > 5 ? .16 : f < .4 ? .062 : .012; else v = A.dicho || f > .52 ? .23 : .01;
    A.v += (v - A.v) * Math.min(1, dt * 1.6); A.p = Math.min(FIN + .5, A.p + A.v * dt); scrollTo(0, via.offsetTop + unit() * A.p);
    if (i === FIN && A.dicho && A.t > 7) { auto = null; root.classList.remove('cine'); $('play').textContent = 'Repetir el viaje'; }
  }
  function hud(p) {
    const i = Math.min(FIN, Math.round(p - .12)); if (i !== cur) { cur = i; dots.forEach((d, j) => d.classList.toggle('y', j === i)); S9.forEach((d, j) => d.classList.toggle('v', j === i)); } $('top').classList.toggle('s', scrollY > via.offsetHeight - 120);
    if (!window.Viaje) return; const H = $('stage').clientHeight, z = Viaje.logoSize(), l = $('lg'); l.style.width = z + 'px'; l.style.top = H * .4 - z * .4864 + 'px'; l.style.opacity = ok ? clamp((p - 11.12) / .24) : (p > 10.8 ? 1 : 0);
    const n = !ok || p < 7.4 || p > 9 ? 42 : Viaje.luces(p); if (n !== nl) { nl = n; $('luz').textContent = n; }
    if (!ok) $('stage').style.backgroundImage = `url(img/e${Math.min(FIN, Math.floor(p + .3))}.jpg)`;
  }
  // la voz también acompaña a quien baja con el dedo: cuando se queda en una escena, se dice su frase
  let ultima = -1, quieto = 0;
  function narra(dt, seen) {
    if (auto || !au || !G.on || !seen || cur < 0) { quieto = 0; return; }
    if (cur === ultima || Math.abs(pos() - sm) > .03) { quieto = 0; return; }
    if ((quieto += dt) > .7) { quieto = 0; ultima = cur; decir(cur); }
  }
  const piso = Math.max(.5, .85 / Math.min(devicePixelRatio || 1, 2)); // nunca bajar tanto como para que se vea pixelado
  function frame(now) {
    requestAnimationFrame(frame); const dt = Math.min(.1, (now - last) / 1000 || 0); last = now; if (auto) director(dt);
    const tg = auto ? auto.p : pos(), seen = scrollY < via.offsetTop + via.offsetHeight, was = sm; sm += (tg - sm) * (calm ? 1 : 1 - Math.exp(-dt * 7)); if (Math.abs(tg - sm) < 1e-4) sm = tg;
    hud(sm); mezcla(sm, seen); narra(dt, seen); if (!ok || !seen || document.hidden) return; if (calm && !auto && was === sm && !dirty) return; dirty = false;
    t0 += dt; try { Viaje.render(sm, calm && !auto ? 4 : t0 + 3); } catch (e) { console.error(e); ok = false; $('cv').classList.remove('y'); return; }
    ms += (dt * 1000 - ms) * .06; if (++cnt > 50 && ms > 34 && Viaje.quality > piso + .01) { Viaje.quality = Math.max(piso, Viaje.quality * .85); cnt = 0; ms = 20; }
  }
  function boot() {
    try { Viaje.still = calm; Viaje.init($('cv')); Viaje.render(sm, 3); ok = true; $('cv').classList.add('y'); new ResizeObserver(() => { Viaje.size(); dirty = true; }).observe($('stage')); let i = 0; const nx = () => { if (i > 10) { cnt = 0; ms = 16; return; } try { Viaje.compile(i++); } catch { } cnt = 0; setTimeout(nx, 90); }; setTimeout(nx, 300); addEventListener('cuerpo', () => { dirty = true; }); if (calm) setInterval(() => dirty = true, 1500); }
    catch (e) { console.error(e); ok = false; }
  }
  $('cv').addEventListener('webglcontextlost', e => { e.preventDefault(); ok = false; $('cv').classList.remove('y'); });
  requestAnimationFrame(frame); if (window.Viaje) setTimeout(boot, 60);
}
