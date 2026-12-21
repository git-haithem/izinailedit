/* Dati finti: servono solo finché in config.js il campo API è vuoto. */
(function () {
  const giorno = i => { const d = new Date(); d.setDate(d.getDate() + i); return d; };
  const aperti = {}, impegni = [];
  for (let i = 1; i < 60; i++) {
    const d = giorno(i), g = d.getDay();
    if ([2, 4, 5].includes(g)) aperti[U_k(d)] = [[600, 780], [840, 1140]];
    if (g === 6 && i % 2) aperti[U_k(d)] = [[600, 840]];
  }
  function U_k(d) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  const ks = Object.keys(aperti);
  impegni.push({ id: 'a', giorno: ks[1], da: 840, a: 990, stato: 'attesa', nome: 'Martina Rossi', telefono: '333 000 0000', email: 'martina@esempio.it', servizio: 'Ricostruzione Gel X', note: 'Vorrei un effetto cat eye come nella foto', foto: 1 });
  impegni.push({ id: 'b', giorno: ks[2], da: 600, a: 720, stato: 'ok', nome: 'Giada Bianchi', telefono: '333 111 1111', email: 'giada@esempio.it', servizio: 'Refill', note: '', foto: 0 });
  const libere = k => impegni.filter(p => p.giorno === k).reduce((f, p) => f.flatMap(([a, b]) => p.a <= a || p.da >= b ? [[a, b]] : [[a, p.da], [p.a, b]].filter(x => x[1] > x[0])), aperti[k]);
  window.IZI_PROVA = async function (azione, d) {
    await new Promise(r => setTimeout(r, 350));
    if (azione === 'orari') return { ok: true, liberi: Object.fromEntries(ks.map(k => [k, libere(k)])) };
    if (azione === 'agenda') return { ok: true, aperti, impegni, occupati: {} };
    if (azione === 'salvaOrari') d.giorni.forEach(g => aperti[g] = d.fasce);
    if (azione === 'rispondi') { const i = impegni.findIndex(p => p.id === d.id); d.esito === 'accetta' ? impegni[i].stato = 'ok' : impegni.splice(i, 1); }
    return { ok: true };
  };
})();
