(function () {
  const $ = id => document.getElementById(id), INIZIO = 480, FINE = 1260; // dalle 8:00 alle 21:00
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const h = new URLSearchParams(location.hash.slice(1)); let chiave = h.get('k'), evid = h.get('p');
  try { if (chiave) localStorage.setItem('izi-k', chiave); else chiave = localStorage.getItem('izi-k'); } catch (e) {}
  let dati = null, sel = null, aperte = new Set(), sporco = false, copia = null;

  const oggi = U.chiaveGiorno(new Date());
  const inFasce = (f, m) => (f || []).some(([a, b]) => a <= m && b >= m + 30);
  const cal = U.calendario($('cal'), {
    mesi: 3,
    stato: k => {
      const c = [], passato = k < oggi;
      if ((dati.aperti[k] || []).length) c.push('libero');
      if (dati.impegni.some(p => p.giorno === k)) c.push('preso');
      if (copia ? copia.has(k) : k === sel) c.push('scelto');
      return { attivo: !passato && !(copia && k === sel), classe: c.join(' '), nota: c.includes('libero') ? 'aperto' : 'chiuso' };
    },
    scegli: k => {
      if (copia) { copia.has(k) ? copia.delete(k) : copia.add(k); return giorno(); }
      if (sporco && !confirm('Hai cambiato gli orari senza salvare. Vuoi lasciar perdere le modifiche?')) return;
      apri(k);
    }
  });

  function apri(k) { sel = k; sporco = false; copia = null; aperte = new Set(); for (let m = INIZIO; m < FINE; m += 30) if (inFasce(dati.aperti[k], m)) aperte.add(m); giorno(); }

  function giorno() {
    let u = '';
    for (let m = INIZIO; m < FINE; m += 30) {
      const p = dati.impegni.find(x => x.giorno === sel && x.da < m + 30 && x.a > m), o = !p && (dati.occupati[sel] || []).some(([a, b]) => a < m + 30 && b > m), a = aperte.has(m);
      u += `<button type="button" class="fascia ${p ? 'presa' : a ? 'aperta' : ''}" data-m="${m}" ${p || copia ? 'disabled' : ''} aria-pressed="${a}">${U.ora(m)}<small>${p ? esc(p.nome.split(' ')[0]) : o ? 'impegno' : a ? 'aperto' : 'chiuso'}</small></button>`;
    }
    $('giorno').innerHTML = `<h3 tabindex="-1">${U.maiusc(U.giornoLungo(sel))}</h3><p style="margin-top:8px">${copia ? 'Tocca nel calendario i giorni che devono avere questi stessi orari.' : 'Tocca un orario per aprirlo o chiuderlo, poi salva.'}</p><div class="unghie">${u}</div><div class="salva">${copia
      ? `<button class="btn" type="button" id="applica" ${copia.size ? '' : 'disabled'}>${copia.size === 1 ? 'Copia su 1 giorno' : `Copia su ${copia.size} giorni`}</button><button class="link" type="button" id="annulla">Annulla</button>`
      : `<button class="btn" type="button" id="salva" ${sporco ? '' : 'disabled'}>Salva</button><button class="link" type="button" id="copia">Copia su altri giorni</button>`}</div>`;
  }
  function fasce() { const f = []; [...aperte].sort((a, b) => a - b).forEach(m => { const u = f[f.length - 1]; u && u[1] === m ? u[1] = m + 30 : f.push([m, m + 30]); }); return f; }

  async function salva(giorni, b) {
    b.disabled = true; b.textContent = 'Salvo…'; errore('');
    try { const f = fasce(); await U.chiama('salvaOrari', { chiave, giorni, fasce: f }); giorni.forEach(g => dati.aperti[g] = f); sporco = false; copia = null; giorno(); cal.disegna(); $('salva').textContent = 'Salvato'; }
    catch (e) { giorno(); errore(testo(e)); }
  }
  $('giorno').onclick = e => {
    const m = e.target.closest('[data-m]'), id = e.target.id;
    if (m) { const n = +m.dataset.m; aperte.has(n) ? aperte.delete(n) : aperte.add(n); sporco = true; giorno(); $('giorno').querySelector(`[data-m="${n}"]`).focus({ preventScroll: true }); }
    if (id === 'salva') salva([sel], e.target);
    if (id === 'copia') { copia = new Set(); giorno(); cal.disegna(); if (innerWidth < 901) $('cal').scrollIntoView({ block: 'center' }); }
    if (id === 'annulla') { copia = null; giorno(); cal.disegna(); }
    if (id === 'applica') salva([sel, ...copia], e.target);
  };

  const wa = t => { let n = String(t).replace(/\D/g, '').replace(/^00/, ''); if (/^3\d{8,9}$/.test(n)) n = '39' + n; return n; };
  function scheda(p) {
    const att = p.stato === 'attesa';
    return `<article class="richiesta ${p.id === evid ? 'evid' : ''}" data-id="${esc(p.id)}"><h3>${esc(p.nome)}</h3><b>${U.maiusc(U.giornoLungo(p.giorno))}, ${U.ora(p.da)}-${U.ora(p.a)}</b><br>${esc(p.servizio)}<br><a href="tel:${esc(p.telefono)}">${esc(p.telefono)}</a>, <a href="mailto:${esc(p.email)}">${esc(p.email)}</a>${p.note ? `<p style="margin-top:10px">“${esc(p.note)}”</p>` : ''}${p.foto ? '<p style="margin-top:10px">Ha allegato una foto: la trovi nell’email della richiesta.</p>' : ''}
      <div class="azioni">${att ? '<button class="btn piccolo" data-e="accetta">Accetta</button>' : ''}<a class="btn piccolo vuoto" target="_blank" rel="noopener" href="https://wa.me/${wa(p.telefono)}">WhatsApp</a><button class="link" data-e="rifiuta">${att ? 'Rifiuta' : 'Annulla appuntamento'}</button></div></article>`;
  }
  function liste() {
    const o = dati.impegni.slice().sort((a, b) => (a.giorno + U.ora(a.da)).localeCompare(b.giorno + U.ora(b.da)));
    const m = (id, l, v) => $(id).innerHTML = l.length ? `<div class="richieste">${l.map(scheda).join('')}</div>` : `<p class="vuoto-msg">${v}</p>`;
    m('attesa', o.filter(p => p.stato === 'attesa'), 'Nessuna richiesta in attesa.'); m('ok', o.filter(p => p.stato !== 'attesa'), 'Ancora nessun appuntamento confermato.');
  }
  $('tutto').addEventListener('click', async e => {
    const b = e.target.closest('[data-e]'); if (!b) return;
    const art = b.closest('[data-id]'), p = dati.impegni.find(x => x.id === art.dataset.id), si = b.dataset.e === 'accetta'; let messaggio = '';
    if (!si) { messaggio = prompt(`${p.stato === 'attesa' ? 'Rifiuti la richiesta' : 'Annulli l’appuntamento'} di ${p.nome}. Vuoi aggiungere un messaggio per l’email?`, ''); if (messaggio === null) return; }
    art.querySelectorAll('button').forEach(x => x.disabled = true); b.textContent = 'Un attimo…'; errore('');
    try { const r = await U.chiama('rispondi', { chiave, id: p.id, esito: b.dataset.e, messaggio }); if (r.avviso) errore(r.avviso); if (si) p.stato = 'ok'; else dati.impegni = dati.impegni.filter(x => x !== p); }
    catch (x) { errore(testo(x)); }
    liste(); cal.disegna(); giorno();
  });

  const testo = e => e.perUtente ? e.message : 'Connessione interrotta. Riprova.';
  function errore(t) { $('errore').textContent = t; $('errore').hidden = !t; if (t) $('errore').scrollIntoView({ block: 'center' }); }
  async function carica() {
    errore(''); $('attendi').hidden = false;
    if (IZI.API && !chiave) { $('attendi').hidden = true; return errore('Apri l’agenda dal link che hai ricevuto via email.'); }
    try { const r = await U.chiama('agenda', { chiave }); dati = r; const p = dati.impegni.find(x => x.id === evid); apri(sel || (p ? p.giorno : oggi)); cal.vai(sel); liste(); $('tutto').hidden = false; const ev = document.querySelector('.evid'); if (ev) ev.scrollIntoView({ block: 'center' }); }
    catch (e) { errore(testo(e)); }
    $('attendi').hidden = true;
  }
  $('ricarica').onclick = () => { if (!sporco || confirm('Hai cambiato gli orari senza salvare. Vuoi lasciar perdere le modifiche?')) carica(); };
  carica();
})();
