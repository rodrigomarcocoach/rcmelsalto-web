/* Sonidos de la app, hechos en vivo con código: sin archivos y sin música de fondo.
   Cada toque es la nota siguiente de una melodía: al tocar seguido vas armando un tema, y cada ocho toques se abre un destello.
   SONIDO.crea(ctx, salida) devuelve los gestos. Sirve igual en vivo o para escucharlo en un archivo de prueba. */
window.SONIDO = (() => {
  const nota = m => 440 * Math.pow(2, (m - 69) / 12), azar = (a, b) => a + Math.random() * (b - a);
  // cuatro acordes abiertos (re, si menor, sol, la) que vuelven siempre a casa
  const ACORDES = [[62, 69, 74, 78, 81, 85, 86, 90], [59, 66, 74, 78, 81, 85, 86, 90], [55, 67, 74, 78, 81, 83, 86, 90], [57, 69, 76, 78, 81, 85, 88, 90]], ARPEGIO = [2, 4, 3, 5, 4, 6, 5, 7];
  function crea(c, salida) {
    const sr = c.sampleRate, M = c.createGain(), lim = c.createDynamicsCompressor(), seco = c.createGain(), rv = c.createConvolver(), rg = c.createGain(), dl = c.createDelay(1), dr = c.createDelay(1), dg = c.createGain(), df = c.createBiquadFilter(), un = c.createChannelMerger(2), eco = c.createGain();
    // sala: brillante al principio y cada vez más honda
    const L = sr * 2.4 | 0, ir = c.createBuffer(2, L, sr); for (let k = 0; k < 2; k++) { const x = ir.getChannelData(k); let y = 0; for (let i = 0; i < L; i++) { const t = i / L, a = .92 - .8 * t; y += a * ((Math.random() * 2 - 1) - y); x[i] = y * Math.pow(1 - t, 2.6) * Math.min(1, i / (sr * .012)); } } rv.buffer = ir;
    const ru = c.createBuffer(1, sr * 2, sr), z = ru.getChannelData(0); for (let i = 0; i < z.length; i++) z[i] = Math.random() * 2 - 1;
    lim.threshold.value = -10; lim.knee.value = 8; lim.ratio.value = 8; lim.attack.value = .002; lim.release.value = .16; M.gain.value = 1.9; rg.gain.value = .55; dl.delayTime.value = .17; dr.delayTime.value = .255; dg.gain.value = .36; df.type = 'lowpass'; df.frequency.value = 3400;
    seco.connect(M); rv.connect(rg).connect(M); eco.connect(dl); dl.connect(dr); dr.connect(df).connect(dg).connect(dl); dl.connect(un, 0, 0); dr.connect(un, 0, 1); un.connect(M); un.connect(rv); M.connect(lim).connect(salida);
    const ya = d => c.currentTime + .004 + (d || 0);
    const manda = (g, p, r = .5, e = .35) => { const pan = c.createStereoPanner ? c.createStereoPanner() : c.createGain(); if (pan.pan) pan.pan.value = p; g.connect(pan); pan.connect(seco); if (r) { const x = c.createGain(); x.gain.value = r; pan.connect(x).connect(rv); } if (e) { const x = c.createGain(); x.gain.value = e; pan.connect(x).connect(eco); } };
    const curva = (g, v, a, t, n) => { g.gain.setValueAtTime(0, n); g.gain.linearRampToValueAtTime(v, n + a); g.gain.exponentialRampToValueAtTime(.0003, n + t); };
    // cristal: una onda que mueve a otra. Arranca brillante y se vuelve pura
    function cristal(f, v, t, { r = 3.5, i = 2.2, d = 0, p = 0, a = .002, re = .5, ec = .35, baja = 1 } = {}) {
      const n = ya(d), o = c.createOscillator(), m = c.createOscillator(), mg = c.createGain(), g = c.createGain(); o.frequency.setValueAtTime(f * baja, n); if (baja !== 1) o.frequency.exponentialRampToValueAtTime(f, n + .05); m.frequency.value = f * r; mg.gain.setValueAtTime(f * i, n); mg.gain.exponentialRampToValueAtTime(f * .01, n + t * .45); m.connect(mg).connect(o.frequency); curva(g, v, a, t, n); o.connect(g); manda(g, p, re, ec); o.start(n); m.start(n); o.stop(n + t + .05); m.stop(n + t + .05);
    }
    // cuerpo: el golpe que se siente. Lleva una octava arriba para que el parlante del celular también lo dé
    function cuerpo(f0, f1, v, t, d = 0) { const n = ya(d); for (const [k, q] of [[1, 1], [2, .42], [4, .12]]) { const o = c.createOscillator(), g = c.createGain(); o.frequency.setValueAtTime(f0 * k, n); o.frequency.exponentialRampToValueAtTime(f1 * k, n + t * .55); curva(g, v * q, .003, t / Math.sqrt(k), n); o.connect(g); manda(g, 0, .06, 0); o.start(n); o.stop(n + t + .05); } }
    // aire: viento que cruza de un oído al otro
    function aire(f0, f1, v, t, { d = 0, q = 1.6, a = .3, p0 = -.7, p1 = .7, re = .5 } = {}) { const n = ya(d), s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(), pan = c.createStereoPanner ? c.createStereoPanner() : null; s.buffer = ru; s.loop = true; f.type = 'bandpass'; f.Q.value = q; f.frequency.setValueAtTime(f0, n); f.frequency.exponentialRampToValueAtTime(f1, n + t); curva(g, v, t * a, t, n); s.connect(f).connect(g); if (pan) { pan.pan.setValueAtTime(p0, n); pan.pan.linearRampToValueAtTime(p1, n + t); g.connect(pan); manda(pan, 0, re, .1); } else manda(g, 0, re, .1); s.start(n, Math.random()); s.stop(n + t + .05); }
    // tecla: el clic mínimo que hace que el botón se sienta de verdad
    const tecla = (v = .11, f = 5200, d = 0) => { const n = ya(d), s = c.createBufferSource(), h = c.createBiquadFilter(), g = c.createGain(); s.buffer = ru; h.type = 'bandpass'; h.frequency.value = f; h.Q.value = .9; g.gain.setValueAtTime(v, n); g.gain.exponentialRampToValueAtTime(.0003, n + .022); s.connect(h).connect(g); manda(g, 0, .15, .05); s.start(n, Math.random()); s.stop(n + .04); };
    // láser suave: un tono que se desliza
    const laser = (f0, f1, v, t, { d = 0, p = 0, w = 'triangle' } = {}) => { const n = ya(d), o = c.createOscillator(), f = c.createBiquadFilter(), g = c.createGain(); o.type = w; o.frequency.setValueAtTime(f0, n); o.frequency.exponentialRampToValueAtTime(f1, n + t * .8); f.type = 'lowpass'; f.frequency.value = 5200; f.Q.value = 3; curva(g, v, .006, t, n); o.connect(f).connect(g); manda(g, p, .4, .4); o.start(n); o.stop(n + t + .05); };
    // coro: tres sierras apenas corridas, con un filtro que se abre
    const coro = (l, v, a, t, { d = 0, f0 = 260, f1 = 3200 } = {}) => l.forEach((x, i) => { const n = ya(d), f = c.createBiquadFilter(), g = c.createGain(); f.type = 'lowpass'; f.Q.value = 2.5; f.frequency.setValueAtTime(f0, n); f.frequency.exponentialRampToValueAtTime(f1, n + a * 1.2); f.frequency.exponentialRampToValueAtTime(f0, n + t); curva(g, v, a, t, n); for (const de of [-9, 0, 8]) { const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = nota(x); o.detune.value = de; o.connect(f); o.start(n); o.stop(n + t + .05); } f.connect(g); manda(g, (i / Math.max(1, l.length - 1) - .5) * .9, .5, .15); });
    const polvo = (k, v, d0 = 0, t = .6, de = 0) => { const l = [86, 88, 90, 93, 95, 97, 98]; for (let i = 0; i < k; i++) cristal(nota(l[(i * 3 + de) % 7]), v * azar(.5, 1), azar(.25, .6), { r: 2, i: .6, d: d0 + i / k * t + azar(0, .03), p: azar(-.9, .9), re: .8, ec: .5 }); };

    // ---- la melodía de los toques
    let n = 0, ult = -9, racha = 0; const paso = () => { const t = c.currentTime; racha = t - ult < 1.1 ? Math.min(8, racha + 1) : t - ult > 6 ? (n = 0) : 0; ult = t; const a = ACORDES[(n >> 2) % 4], m = a[ARPEGIO[n % 8]]; n++; return [m, a, racha / 8, n % 8 === 0]; };
    const lado = () => (n % 2 ? -1 : 1) * .28;
    const premio = (si, a) => { if (si) { polvo(7, .045, .07, .42, n >> 3); cristal(nota(a[0] + 12), .06, 1.5, { r: 1, i: .7, d: .05 }); } };
    let carga = null, ultP = -9;
    const R = {
      // elegir una opción. q: 0 a 1 mueve la altura, para que una escala suba y un tamaño pese
      opcion(q) { const [m0, a, e, si] = paso(), m = q === undefined ? m0 : a[2 + Math.round(q * 5)]; tecla(.1 + e * .04); cristal(nota(m), .15, .75 + e * .3, { r: 3.5, i: 1.5 + e * 1.8, p: lado(), baja: .94 }); cristal(nota(m + 12), .035, .4, { r: 2, i: .8, d: .055, p: -lado(), re: .7 }); cuerpo(230, 120, .12, .14); premio(si, a); },
      // el botón principal: golpe, acorde y un destello que sale hacia adelante
      boton() { const [m, a, e, si] = paso(); tecla(.15, 4200); cuerpo(190, 58, .42, .34); laser(nota(m - 12), nota(m), .07, .16, { p: -.2 }); cristal(nota(m), .15, 1, { r: 2, i: 2.6 + e, d: .035, p: -.25 }); cristal(nota(m + 7), .1, 1, { r: 3.5, i: 1.6, d: .08, p: .25 }); cristal(nota(m + 12), .06, 1.2, { r: 2, i: 1, d: .125, re: .8 }); premio(si, a); },
      suave() { const [m, a, , si] = paso(); tecla(.1); cuerpo(200, 95, .18, .2); cristal(nota(m), .12, .85, { r: 2, i: 1.6, p: .2 }); cristal(nota(m + 7), .05, .7, { r: 3.5, i: 1, d: .06, p: -.2 }); premio(si, a); },
      enlace() { const [m, a, , si] = paso(); tecla(.07, 6400); cristal(nota(m), .08, .4, { r: 5, i: .9, p: lado() }); cristal(nota(m + 5), .06, .5, { r: 5, i: .7, d: .07, p: -lado() }); premio(si, a); },
      seccion(k = 0) { const [, a] = paso(), m = a[2] + [0, 4, 7][k % 3]; tecla(.1, 3600); cuerpo(170, 80, .22, .22); laser(nota(m - 12), nota(m), .08, .2, { p: (k - 1) * .6 }); cristal(nota(m), .11, .8, { r: 1.5, i: 2, d: .05, p: (k - 1) * .6 }); },
      volver() { const [m] = paso(); tecla(.09, 3400); laser(nota(m), nota(m - 12), .08, .2, { p: -.3 }); cristal(nota(m - 5), .09, .6, { r: 2, i: 1.2, d: .05, p: -.4 }); cuerpo(150, 85, .16, .18); },
      // cambio de pantalla: atravesás algo. Es la que eligió Rodrigo para la app
      pasaje() { aire(300, 5200, .11, .62, { a: .55 }); aire(5200, 420, .045, .9, { d: .3, a: .12, p0: .6, p1: -.5, re: .9 }); laser(110, 330, .045, .5, { w: 'sine' }); cuerpo(120, 48, .2, .6, .3); },
      // para videos y otros proyectos: la transición de cine de "El viaje del 1%", con sus mismas medidas.
      // El aire se junta y sube; cae un golpe grave; una ráfaga se aleja. grande: completa. Si no, la misma, corta y más baja, para que no canse
      cine(grande) {
        const k = grande ? .36 : .2, d = grande ? .34 : .26, u = grande ? 1 : .5, n = ya(d), corta1 = c.currentTime; if (corta1 - ultP < .5) return; ultP = corta1;
        aire(180, 1500, .1 * k, d + .1, { a: .85, q: 2.2, p0: -.4, p1: .1, re: .9 });
        for (const [w, a, b, v, t] of [['sine', 92, 30, .6, 2.2], ['triangle', 190, 62, .2, 1.3]]) { const o = c.createOscillator(), g = c.createGain(), T = t * u; o.type = w; o.frequency.setValueAtTime(a, n); o.frequency.exponentialRampToValueAtTime(b, n + T * .5); curva(g, v * k, .02, T, n); o.connect(g); manda(g, 0, .8, 0); o.start(n); o.stop(n + T + .1); }
        aire(2600, 160, .22 * k, 2 * u, { d, a: .175, q: 1, p0: -.2, p1: .5, re: 1 });
      },
      // campana del viaje: suena cuando termina el tiempo de la práctica
      campana() { for (const [f, v] of [[528, .22], [792, .12], [1056, .06]]) { const n = ya(), o = c.createOscillator(), g = c.createGain(); o.frequency.value = f; curva(g, v * .5, .004, 2.4, n); o.connect(g); manda(g, 0, .6, 0); o.start(n); o.stop(n + 2.5); } },
      reloj() { cuerpo(150, 52, .34, .7); coro([50, 57, 62, 66], .028, .5, 2.8, { f1: 1800 }); [62, 69, 74, 81].forEach((m, i) => cristal(nota(m), .07, 1.6, { r: 2, i: 1.4, d: i * .1, p: (i - 1.5) * .35 })); },
      // logro: cae el golpe, se abre el acorde y sube una escalera de luz
      logro() { cuerpo(210, 40, .5, 1.1); aire(900, 7800, .06, .9, { a: .7 }); coro([50, 57, 62, 66, 69], .034, .16, 2.6, { f1: 4200 }); [62, 66, 69, 74, 78, 81, 86, 90].forEach((m, i) => cristal(nota(m), .13 - i * .009, 1.5, { r: i % 2 ? 3.5 : 2, i: 2, d: .05 + i * .062, p: i % 2 ? .45 : -.45, re: .7 })); polvo(14, .05, .55, 1.1); },
      // sostener el umbral: la energía sube en pulsos cada vez más rápidos
      carga() {
        R.corta(); const n0 = ya(), g = c.createGain(), f = c.createBiquadFilter(), o = []; f.type = 'lowpass'; f.Q.value = 9; f.frequency.setValueAtTime(180, n0); f.frequency.exponentialRampToValueAtTime(4200, n0 + .9); g.gain.setValueAtTime(0, n0); g.gain.linearRampToValueAtTime(.05, n0 + .25); g.gain.linearRampToValueAtTime(.085, n0 + .85); for (const [w, a, b] of [['sawtooth', 73.4, 293.7], ['sawtooth', 74, 295.5], ['sine', 146.8, 1174.7]]) { const x = c.createOscillator(); x.type = w; x.frequency.setValueAtTime(a, n0); x.frequency.exponentialRampToValueAtTime(b, n0 + .9); x.connect(f); x.start(n0); x.stop(n0 + 6); o.push(x); }
        const pu = c.createGain(), lf = c.createOscillator(), lg = c.createGain(); lf.type = 'triangle'; lf.frequency.setValueAtTime(7, n0); lf.frequency.exponentialRampToValueAtTime(30, n0 + .9); lg.gain.value = .45; pu.gain.value = .6; lf.connect(lg).connect(pu.gain); lf.start(n0); lf.stop(n0 + 6); f.connect(pu).connect(g); manda(g, 0, .35, .2); carga = [g, [...o, lf], n0]; tecla(.12, 3800); cuerpo(110, 90, .2, .25);
      },
      corta(listo) { if (!carga) return; const [g, o] = carga, t = c.currentTime; carga = null; g.gain.cancelScheduledValues(t); g.gain.setTargetAtTime(0, t, listo ? .015 : .05); o.forEach(x => { try { x.stop(t + .4); } catch { } }); if (listo) { cuerpo(240, 38, .55, .8); tecla(.16, 3000); aire(7000, 300, .1, .8, { a: .02 }); [74, 81, 86, 90].forEach((m, i) => cristal(nota(m), .1, 1.4, { r: 3.5, i: 2.4, d: i * .028, p: (i - 1.5) * .5, re: .8 })); } else laser(520, 130, .05, .28, { w: 'sine' }); }
    };
    return Object.assign(R, { base: { nota, cristal, cuerpo, aire, tecla, laser, coro, polvo, premio } });
  }
  return { crea };
})();
