/* Los mismos sonidos de Hábitos en los botones de Venta Consciente y Domingos (versión de creador).
   Se apoya por afuera: solo escucha los toques, no cambia ninguna función. Si se apaga el sonido en Hábitos, también se apaga acá. */
(() => {
  let au = null, G = null; const on = () => { try { return localStorage.getItem('hc-cine-sonido') !== '0'; } catch { return true; } };
  document.addEventListener('click', e => {
    const t = e.target.closest?.('button,a,summary,label,select,[role=button],input[type=checkbox],input[type=radio]'); if (!t || t.disabled || !on() || !window.SONIDO || (t.tagName === 'INPUT' && t.closest('label') && e.detail === 0)) return;
    try { SONIDO.abre(true); if (!au) { au = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'interactive' }); G = SONIDO.crea(au, au.destination); } if (au.state !== 'running') au.resume(); G.opcion(); if (t.matches('.tab')) G.pasaje(); } catch { }
  }, true);
  document.addEventListener('visibilitychange', () => { if (!au) return; if (document.hidden) { SONIDO.abre(false); au.suspend(); return; } const v = au; au = G = null; v.close().catch(() => { }); });
})();
