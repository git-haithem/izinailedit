/* Funzioni usate da tutte le pagine */
(function () {
  const C = window.IZI;
  const MESI = ['gennaio','febbraio','marzo','aprile','maggio','giugno','luglio','agosto','settembre','ottobre','novembre','dicembre'];
  const GIORNI = ['domenica','lunedì','martedì','mercoledì','giovedì','venerdì','sabato'];
  const due = n => String(n).padStart(2, '0');
  const chiaveGiorno = d => d.getFullYear() + '-' + due(d.getMonth() + 1) + '-' + due(d.getDate());
  const daChiave = k => { const [a, m, g] = k.split('-').map(Number); return new Date(a, m - 1, g); };
  const ora = m => due(Math.floor(m / 60)) + ':' + due(m % 60);
  const maiusc = s => s[0].toUpperCase() + s.slice(1);
  const durata = m => (m >= 60 ? Math.floor(m / 60) + ' h' : '') + (m % 60 ? ' ' + m % 60 + ' min' : '');
  const giornoLungo = k => { const d = daChiave(k); return GIORNI[d.getDay()] + ' ' + d.getDate() + ' ' + MESI[d.getMonth()]; };

  async function chiama(azione, dati) {
    if (!C.API) return window.IZI_PROVA(azione, dati || {});
    const r = await fetch(C.API, { method: 'POST', body: JSON.stringify(Object.assign({ azione }, dati)) });
    const j = await r.json();
    if (!j.ok) { const e = new Error(j.errore); e.perUtente = true; throw e; }
    return j;
  }

  /* Orari d'inizio possibili: ogni mezz'ora, se il servizio ci sta per intero */
  function inizi(fasce, minuti) {
    const out = [];
    (fasce || []).forEach(([da, a]) => { for (let m = Math.ceil(da / 30) * 30; m + minuti <= a; m += 30) out.push(m); });
    return out;
  }

  /* Calendario mensile. stato(chiave) restituisce { classe, attivo, nota } */
  function calendario(el, op) {
    const oggi = new Date(); let anno = oggi.getFullYear(), mese = oggi.getMonth();
    function disegna() {
      const primo = (new Date(anno, mese, 1).getDay() + 6) % 7, n = new Date(anno, mese + 1, 0).getDate();
      const min = anno === oggi.getFullYear() && mese === oggi.getMonth();
      const lim = op.mesi || 3, diff = (anno - oggi.getFullYear()) * 12 + mese - oggi.getMonth();
      let h = `<div class="mese"><h3 aria-live="polite">${maiusc(MESI[mese])} ${anno}</h3><span>
        <button type="button" class="tondo" data-v="-1" aria-label="Mese precedente" ${min ? 'disabled' : ''}>‹</button>
        <button type="button" class="tondo" data-v="1" aria-label="Mese successivo" ${diff >= lim ? 'disabled' : ''}>›</button></span></div><div class="griglia">`;
      h += ['Lun','Mar','Mer','Gio','Ven','Sab','Dom'].map(g => `<em>${g}</em>`).join('') + '<i></i>'.repeat(primo);
      for (let g = 1; g <= n; g++) {
        const k = anno + '-' + due(mese + 1) + '-' + due(g), s = op.stato(k);
        h += `<button type="button" class="giorno ${s.classe || ''}" data-g="${k}" ${s.attivo ? '' : 'disabled'} aria-pressed="${/scelto/.test(s.classe || '')}" aria-label="${giornoLungo(k)}${s.nota ? ', ' + s.nota : ''}">${g}</button>`;
      }
      el.innerHTML = h + '</div>';
    }
    el.addEventListener('click', e => {
      const v = e.target.closest('[data-v]'), g = e.target.closest('[data-g]');
      if (v) { mese += +v.dataset.v; if (mese > 11) { mese = 0; anno++; } if (mese < 0) { mese = 11; anno--; } disegna(); const b = el.querySelector(`[data-v="${v.dataset.v}"]`); if (!b.disabled) b.focus(); }
      if (g) { const k = g.dataset.g; op.scegli(k); disegna(); el.querySelector(`[data-g="${k}"]`).focus({ preventScroll: true }); }
    });
    return { disegna, vai(k) { const d = daChiave(k); anno = d.getFullYear(); mese = d.getMonth(); disegna(); } };
  }

  window.U = { chiama, inizi, calendario, ora, durata, maiusc, giornoLungo, chiaveGiorno, daChiave };

  document.querySelectorAll('[data-instagram]').forEach(a => a.href = C.INSTAGRAM);
  document.querySelectorAll('[data-whatsapp]').forEach(a => C.WHATSAPP ? a.href = 'https://wa.me/' + C.WHATSAPP : a.remove());
  if (!C.API) document.querySelectorAll('[data-prova]').forEach(p => p.hidden = false);
})();
