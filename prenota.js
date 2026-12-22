(function () {
  const $ = id => document.getElementById(id), S = IZI.SERVIZI, f = $('form');
  const st = { servizio: null, giorno: null, ora: null, foto: [] };
  let liberi = null, caricaErr = false;

  $('servizi').insertAdjacentHTML('beforeend', S.map(s => `<label class="serv"><input type="radio" name="servizio" value="${s.id}"><i aria-hidden="true"></i><span><b>${s.nome.replace("Gel X", "Gel&nbsp;X")}</b><small>${U.durata(s.minuti)}</small></span><strong>${s.prezzo} €</strong></label>`).join(''));

  const inizi = k => st.servizio && liberi ? U.inizi(liberi[k], st.servizio.minuti) : [];
  const cal = U.calendario($('cal'), {
    mesi: 2,
    stato: k => { const ok = inizi(k).length > 0; return { attivo: ok, classe: k === st.giorno ? 'libero scelto' : ok ? 'libero' : '', nota: ok ? 'libero' : 'non disponibile' }; },
    scegli: k => { st.giorno = k; st.ora = null; aggiorna(); if (innerWidth < 761) setTimeout(() => $('ore').scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' }), 60); }
  });

  function aggiorna() {
    const s = st.servizio, o = $('ore');
    if (!s) o.innerHTML = '<p>Scegli prima il servizio, così vedi i giorni liberi.</p>';
    else if (caricaErr) o.innerHTML = '<p>Il calendario non si è caricato.</p><button type="button" class="btn piccolo" id="riprova">Riprova</button>';
    else if (!liberi) o.innerHTML = '<p class="attendi">Cerco gli orari liberi…</p>';
    else if (st.giorno) o.innerHTML = `<p>${U.maiusc(U.giornoLungo(st.giorno))}, a che ora?</p><div>${inizi(st.giorno).map(m => `<button type="button" class="ora ${m === st.ora ? 'scelto' : ''}" data-o="${m}" aria-pressed="${m === st.ora}">${U.ora(m)}</button>`).join('')}</div>`;
    else o.innerHTML = Object.keys(liberi).some(k => inizi(k).length) ? '<p>Tocca un giorno libero per vedere gli orari.</p>' : `<p>Per ora non ci sono orari liberi per questo servizio. <a href="${IZI.INSTAGRAM}">Scrivi su Instagram</a>.</p>`;
    const quando = st.giorno && st.ora !== null ? `${U.maiusc(U.giornoLungo(st.giorno))}, ${U.ora(st.ora)}` : '';
    $('scelta').innerHTML = s ? `<b>${quando || 'Scegli giorno e ora'}</b><br>${s.nome}, ${U.durata(s.minuti)}` : 'Scegli un servizio, poi giorno e ora.';
    $('prezzo').textContent = s ? s.prezzo + ' €' : '';
    const p = document.body.dataset.passo;
    $('barra').innerHTML = s ? (p === '2' && quando ? `${quando}<b>${s.prezzo} €</b>` : `${s.nome}<b>${s.prezzo} €</b>`) : 'Scegli un servizio';
    $('avanti').textContent = p === '2' ? 'Continua' : 'Scegli l’orario';
    $('avanti').disabled = p === '2' ? !quando : !s;
  }
  function passo(n, storia) {
    document.body.dataset.passo = n; aggiorna(); scrollTo(0, 0);
    if (storia !== false) { history.pushState({ n }, ''); $('titolo').focus({ preventScroll: true }); }
  }
  addEventListener('popstate', e => { if ($('fatto').hidden) passo((e.state && e.state.n) || 1, false); });
  $('avanti').onclick = () => passo(+document.body.dataset.passo + 1);
  $('indietro').onclick = () => history.back();

  function scegliServizio(id) {
    st.servizio = S.find(s => s.id === id) || null;
    if (st.giorno && !inizi(st.giorno).includes(st.ora)) { st.ora = null; if (!inizi(st.giorno).length) st.giorno = null; }
    const primo = !st.giorno && liberi && Object.keys(liberi).sort().find(k => inizi(k).length);
    primo ? cal.vai(primo) : cal.disegna(); aggiorna();
  }
  $('servizi').addEventListener('change', e => scegliServizio(e.target.value));
  $('ore').addEventListener('click', e => {
    if (e.target.id === 'riprova') return carica();
    const b = e.target.closest('[data-o]'); if (!b) return;
    st.ora = +b.dataset.o; aggiorna(); $('ore').querySelector('.scelto').focus({ preventScroll: true });
  });

  async function carica() {
    caricaErr = false; liberi = null; aggiorna();
    try { liberi = (await U.chiama('orari')).liberi; } catch (e) { caricaErr = true; }
    scegliServizio(st.servizio && st.servizio.id);
  }

  /* Le foto vengono rimpicciolite nel telefono prima dell'invio */
  function riduci(file) {
    return new Promise((ok, no) => {
      const u = URL.createObjectURL(file), i = new Image();
      i.onload = () => { const r = Math.min(1, 1400 / Math.max(i.width, i.height)), c = document.createElement('canvas'); c.width = i.width * r; c.height = i.height * r; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(i, 0, 0, c.width, c.height); URL.revokeObjectURL(u); ok(c.toDataURL('image/jpeg', .82)); };
      i.onerror = () => { URL.revokeObjectURL(u); no(); }; i.src = u;
    });
  }
  function mini() { $('mini').innerHTML = st.foto.map((d, i) => `<div><img src="${d}" alt="Foto ${i + 1}"><button type="button" data-x="${i}" aria-label="Togli la foto ${i + 1}">×</button></div>`).join(''); }
  $('file').onchange = async e => {
    errore('');
    for (const x of [...e.target.files]) {
      if (st.foto.length >= 3) { errore('Puoi allegare al massimo 3 foto.'); break; }
      try { st.foto.push(await riduci(x)); } catch (_) { errore('Questa foto non si apre. Prova con uno screenshot.'); }
    }
    e.target.value = ''; mini();
  };
  $('mini').onclick = e => { const b = e.target.closest('[data-x]'); if (b) { st.foto.splice(+b.dataset.x, 1); mini(); } };

  function errore(t) { $('errore').textContent = t; $('errore').hidden = !t; }

  f.onsubmit = async e => {
    e.preventDefault(); errore('');
    const v = n => f.elements[n].value.trim();
    const no = (t, n) => { errore(t); if (n) f.elements[n].focus(); };
    if (!st.servizio) return no('Scegli prima un servizio.');
    if (st.ora === null) return no('Scegli il giorno e l’ora.');
    if (v('nome').length < 2) return no('Scrivi il tuo nome.', 'nome');
    if (v('telefono').replace(/\D/g, '').length < 8) return no('Controlla il numero di telefono.', 'telefono');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v('email'))) return no('Controlla l’indirizzo email.', 'email');
    const b = $('invia'); b.disabled = true; b.textContent = 'Invio in corso…';
    try {
      await U.chiama('prenota', { servizio: st.servizio.id, giorno: st.giorno, ora: st.ora, nome: v('nome'), telefono: v('telefono'), email: v('email'), note: v('note'), sito: v('sito'), foto: st.foto.map(x => x.split(',')[1]) });
      $('fattoTesto').textContent = `${U.maiusc(U.giornoLungo(st.giorno))} alle ${U.ora(st.ora)}, ${st.servizio.nome}, ${st.servizio.prezzo} €.`;
      $('modulo').hidden = true; $('fatto').hidden = false; scrollTo(0, 0); $('fattoTitolo').focus();
    } catch (x) {
      errore(x.perUtente ? x.message : 'La connessione si è interrotta. Se non ti arriva un’email entro qualche minuto, riprova.');
      if (/orario/i.test(x.message)) { st.ora = null; carica(); }
    }
    b.disabled = false; b.textContent = 'Invia la richiesta';
  };

  history.replaceState({ n: 1 }, '');
  const pre = new URLSearchParams(location.search).get('s'), r = pre && f.querySelector(`input[value="${CSS.escape(pre)}"]`);
  if (r) { r.checked = true; st.servizio = S.find(s => s.id === pre); }
  cal.disegna(); aggiorna(); carica();
})();
