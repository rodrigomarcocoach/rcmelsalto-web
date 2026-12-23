/* Pasar de una app a otra (Domingos, Venta Consciente, Hábitos): suena "Pausa", la pantalla se oscurece y entra la otra app.
   El cambio espera a que el acorde llegue arriba (1,1 s), porque al cargar la otra página el navegador corta el sonido.
   Va antes que toques.js y app.js, así en esos enlaces suena solo la pausa. Con el sonido apagado, cambia al instante. */
(() => {
  const APPS = /^\/(local|reto|habitos)\/(creador\/)?$/, on = () => { try { return localStorage.getItem('hc-cine-sonido') !== '0'; } catch { return true; } };
  const s = new Audio('/assets/viaje/audio/pausa.mp3'); s.preload = 'auto'; let va = false, v = null;
  const css = document.createElement('style'); css.textContent = '#velo{position:fixed;inset:0;z-index:99999;background:#070503;opacity:0;transition:opacity .95s ease-in}#velo.v{opacity:1}'; document.head.append(css);
  document.addEventListener('click', e => {
    const a = e.target.closest?.('a[href]'); if (!a || e.ctrlKey || e.metaKey || e.shiftKey || a.target === '_blank') return;
    const u = new URL(a.href, location.href); if (u.origin !== location.origin || !APPS.test(u.pathname) || u.pathname === location.pathname) return;
    if (va) { e.preventDefault(); e.stopImmediatePropagation(); return; } if (!on()) return;
    e.preventDefault(); e.stopImmediatePropagation(); va = true; try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch { }
    s.currentTime = 0; s.play().catch(() => { }); const f = document.createElement('link'); f.rel = 'prefetch'; f.href = u.href; document.head.append(f);
    v = document.createElement('div'); v.id = 'velo'; document.body.append(v); v.offsetWidth; v.classList.add('v'); setTimeout(() => { location.href = u.href; }, 1100);
  }, true);
  addEventListener('pageshow', e => { if (e.persisted) { va = false; v?.remove(); s.pause(); } }); // si vuelve con el botón de atrás
})();
