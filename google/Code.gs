/**
 * izinailedit: prenotazioni con Google Calendar e Gmail.
 * Prima volta: esegui la funzione "installa", poi pubblica come app web.
 */
const CONFIG = {
  AVVISI: 'izinailedit@gmail.com',                          // chi riceve gli avvisi (più indirizzi separati da virgola)
  SITO: 'https://git-haithem.github.io/izinailedit/',       // indirizzo del sito, con la barra finale
  INDIRIZZO: '',                                            // via e città: se c'è, compare nell'email di conferma
  ORE_ANTICIPO: 12,                                         // preavviso minimo per prenotare
  GIORNI_AVANTI: 60,                                        // fino a quanti giorni in avanti si prenota
  MAX_RICHIESTE_GIORNO: 25                                  // protezione dallo spam
};
// Uguali a quelli in config.js
const SERVIZI = {
  dual:       { nome: 'Ricostruzione dual',        prezzo: 40, minuti: 180 },
  gelx:       { nome: 'Ricostruzione Gel X',       prezzo: 35, minuti: 150 },
  refill:     { nome: 'Refill',                    prezzo: 30, minuti: 120 },
  semi:       { nome: 'Semipermanente',            prezzo: 25, minuti: 120 },
  rinforzato: { nome: 'Semipermanente rinforzato', prezzo: 30, minuti: 120 }
};
const TZ = 'Europe/Rome';
const GIORNO_MS = 86400000;

function installa() {
  const p = PropertiesService.getScriptProperties();
  if (!p.getProperty('CAL_ORARI')) p.setProperty('CAL_ORARI', CalendarApp.createCalendar('Izi: orari aperti', { timeZone: TZ, color: '#8a846c' }).getId());
  if (!p.getProperty('CAL_APP')) p.setProperty('CAL_APP', CalendarApp.createCalendar('Izi: appuntamenti', { timeZone: TZ, color: '#4b4a48' }).getId());
  if (!p.getProperty('CHIAVE')) p.setProperty('CHIAVE', (Utilities.getUuid() + Utilities.getUuid()).replace(/-/g, ''));
  const link = linkAgenda_('');
  MailApp.sendEmail({ to: CONFIG.AVVISI, name: 'izinailedit', subject: 'La tua agenda è pronta',
    htmlBody: pagina_('La tua agenda è pronta', '<p>Aprila dal telefono e aggiungila alla schermata Home. Il link è personale: non inoltrarlo.</p>' + tasto_(link, 'Apri l’agenda')) });
  console.log('Fatto. Il link dell’agenda è arrivato via email a ' + CONFIG.AVVISI);
}
/** Se il link dell'agenda finisce in mani sbagliate, esegui questa: quello vecchio smette di funzionare. */
function cambiaChiave() { PropertiesService.getScriptProperties().deleteProperty('CHIAVE'); installa(); }

const AZIONI = { orari: orari_, prenota: prenota_, agenda: agenda_, salvaOrari: salvaOrari_, rispondi: rispondi_ };

function doGet() { return json_({ ok: true }); }
function doPost(e) {
  try {
    const d = JSON.parse(e.postData.contents);
    if (!Object.prototype.hasOwnProperty.call(AZIONI, d.azione)) throw errore_('Richiesta non valida.');
    return json_(Object.assign({ ok: true }, AZIONI[d.azione](d)));
  } catch (x) {
    if (!x.perUtente) console.error(x);
    return json_({ ok: false, errore: x.perUtente ? x.message : 'Qualcosa non ha funzionato. Riprova tra poco.' });
  }
}

/* ---------- pubblico ---------- */
function orari_() { const o = new Date(); return { liberi: liberi_(o, new Date(o.getTime() + CONFIG.GIORNI_AVANTI * GIORNO_MS)) }; }

function prenota_(d) {
  if (d.sito) return {}; // campo nascosto: lo riempiono solo i bot
  const s = Object.prototype.hasOwnProperty.call(SERVIZI, d.servizio) ? SERVIZI[d.servizio] : null;
  const nome = riga_(d.nome, 80), tel = riga_(d.telefono, 25), email = riga_(d.email, 120).toLowerCase(), note = String(d.note || '').trim().slice(0, 600);
  if (!s) throw errore_('Scegli un servizio.');
  if (nome.length < 2) throw errore_('Scrivi il tuo nome.');
  if (!/^[+\d][\d\s().\/-]{7,24}$/.test(tel)) throw errore_('Controlla il numero di telefono.');
  if (!/^[^\s@,;<>"]+@[^\s@,;<>"]+\.[^\s@,;<>"]+$/.test(email)) throw errore_('Controlla l’indirizzo email.');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(d.giorno) || !Number.isInteger(d.ora) || d.ora < 0 || d.ora >= 1440 || d.ora % 30) throw errore_('Scegli il giorno e l’orario.');
  const foto = foto_(d.foto);

  const lock = LockService.getScriptLock();
  if (!lock.tryLock(20000)) throw errore_('C’è un po’ di traffico. Riprova tra un attimo.');
  let ev;
  try {
    const inizio = data_(d.giorno, d.ora), fine = new Date(inizio.getTime() + s.minuti * 60000), o = new Date();
    const limite = new Date(o.getTime() + CONFIG.GIORNI_AVANTI * GIORNO_MS);
    const g = liberi_(o, limite)[d.giorno] || [];
    if (!g.some(f => f[0] <= d.ora && f[1] >= d.ora + s.minuti)) throw errore_('Questo orario è appena stato preso. Scegline un altro.');
    const cal = cal_('CAL_APP');
    const attese = cal.getEvents(o, new Date(limite.getTime() + GIORNO_MS)).filter(x => x.getTag('stato') === 'attesa' && x.getTag('email') === email);
    if (attese.length >= 2) throw errore_('Hai già due richieste in attesa. Aspetta la conferma via email.');
    conta_();
    ev = cal.createEvent('DA APPROVARE: ' + nome + ', ' + s.nome, inizio, fine, { description: descrizione_(nome, tel, email, s, note, foto.length) });
    const tag = { stato: 'attesa', nome: nome, telefono: tel, email: email, servizio: d.servizio, note: note, foto: String(foto.length) };
    Object.keys(tag).forEach(k => { if (tag[k]) ev.setTag(k, tag[k]); });
  } finally { lock.releaseLock(); }

  const quando = quando_(ev.getStartTime());
  // L'appuntamento è già in calendario: un problema con le email non deve far credere che sia fallito.
  prova_(() => MailApp.sendEmail({ to: CONFIG.AVVISI, replyTo: email, name: 'izinailedit', subject: 'Nuova richiesta: ' + nome + ', ' + quando,
    htmlBody: pagina_('Nuova richiesta', tabella_([['Cliente', '<b>' + esc_(nome) + '</b><br>' + esc_(tel) + '<br>' + esc_(email)], ['Quando', '<b>' + quando + '</b>'], ['Servizio', esc_(s.nome) + ', ' + s.prezzo + ' €'], ['Note', esc_(note || 'Nessuna').replace(/\n/g, '<br>')]])
      + foto.map((f, i) => '<p><img src="cid:foto' + i + '" style="max-width:100%;border-radius:16px"></p>').join('')
      + tasto_(linkAgenda_(ev.getId()), 'Accetta o rifiuta') + '<p><a href="https://wa.me/' + wa_(tel) + '" style="color:#262523">Scrivi su WhatsApp</a></p>'),
    inlineImages: foto.reduce((a, f, i) => { a['foto' + i] = f; return a; }, {}) }));
  prova_(() => cliente_(email, 'Richiesta ricevuta', 'Richiesta ricevuta!', '<p>Ciao ' + esc_(nome.split(' ')[0]) + ', la tua richiesta è arrivata. Ti scrivo appena la confermo.</p>', quando, s));
  return {};
}

/* ---------- agenda, serve la chiave ---------- */
function agenda_(d) {
  controlla_(d);
  const da = data_(giorno_(new Date()), 0), a = new Date(da.getTime() + 125 * GIORNO_MS);
  const impegni = cal_('CAL_APP').getEvents(da, a).filter(e => e.getTag('stato')).map(e => {
    const g = giorno_(e.getStartTime()), s = SERVIZI[e.getTag('servizio')], stesso = giorno_(e.getEndTime()) === g;
    return { id: e.getId(), giorno: g, da: minuti_(e.getStartTime()), a: stesso ? minuti_(e.getEndTime()) : 1440, stato: e.getTag('stato'), nome: e.getTag('nome') || '', telefono: e.getTag('telefono') || '', email: e.getTag('email') || '', servizio: s ? s.nome : '', note: e.getTag('note') || '', foto: Number(e.getTag('foto') || 0) };
  });
  return { aperti: perGiorno_(cal_('CAL_ORARI').getEvents(da, a)), impegni: impegni, occupati: perGiorno_(personali_(da, a)) };
}

function salvaOrari_(d) {
  controlla_(d);
  const ok = Array.isArray(d.giorni) && d.giorni.length <= 130 && d.giorni.every(g => /^\d{4}-\d{2}-\d{2}$/.test(g))
    && Array.isArray(d.fasce) && d.fasce.length <= 48 && d.fasce.every(f => Array.isArray(f) && f.length === 2 && f.every(Number.isInteger) && f[0] >= 0 && f[1] <= 1440 && f[0] < f[1]);
  if (!ok) throw errore_('Orari non validi.');
  const lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    const cal = cal_('CAL_ORARI');
    d.giorni.forEach(g => {
      cal.getEvents(data_(g, 0), data_(g, 1440)).forEach(e => { if (giorno_(e.getStartTime()) === g) e.deleteEvent(); });
      d.fasce.forEach(f => cal.createEvent('Aperto', data_(g, f[0]), data_(g, f[1])));
    });
  } finally { lock.releaseLock(); }
  return {};
}

function rispondi_(d) {
  controlla_(d);
  const lock = LockService.getScriptLock(); lock.waitLock(20000);
  let nome, email, s, inizio, fine, attesa;
  try {
    const e = cal_('CAL_APP').getEventById(String(d.id));
    if (!e || !e.getTag('stato')) throw errore_('Questo appuntamento non c’è più. Aggiorna la pagina.');
    nome = e.getTag('nome'); email = e.getTag('email'); s = SERVIZI[e.getTag('servizio')]; inizio = e.getStartTime(); fine = e.getEndTime(); attesa = e.getTag('stato') === 'attesa';
    if (d.esito === 'accetta') {
      if (!attesa) return {};
      e.setTag('stato', 'ok'); e.setTitle(nome + ', ' + s.nome);
    } else if (d.esito === 'rifiuta') e.deleteEvent();
    else throw errore_('Risposta non valida.');
  } finally { lock.releaseLock(); }
  const quando = quando_(inizio), ciao = '<p>Ciao ' + esc_(nome.split(' ')[0]) + ', ';
  const inviata = prova_(() => {
    if (d.esito === 'accetta') cliente_(email, 'Appuntamento confermato: ' + quando, 'Ci vediamo ' + quando.split(' ')[0] + '!', ciao + 'il tuo appuntamento è confermato.</p>', quando, s,
      tasto_(linkGoogle_(s, inizio, fine), 'Aggiungi al calendario') + '<p>Se hai un imprevisto, rispondi a questa email.</p>', true);
    else {
      const m = riga_(d.messaggio, 400);
      cliente_(email, attesa ? 'La tua richiesta su izinailedit' : 'Appuntamento annullato', attesa ? 'Questa volta non riesco' : 'Appuntamento annullato', ciao + (attesa ? 'mi dispiace, non riesco a darti questo appuntamento.' : 'mi dispiace, devo annullare il tuo appuntamento.') + '</p>' + (m ? '<p>' + esc_(m) + '</p>' : ''), quando, s, tasto_(CONFIG.SITO + 'prenota.html', 'Scegli un altro orario'));
    }
  });
  return inviata ? {} : { avviso: 'Fatto, ma l’email alla cliente non è partita. Avvisala tu.' };
}

/* ---------- calcolo degli orari ---------- */
function liberi_(da, a) {
  const min = new Date(da.getTime() + CONFIG.ORE_ANTICIPO * 3600000);
  const inizio = data_(giorno_(da), 0);
  const aperti = perGiorno_(cal_('CAL_ORARI').getEvents(inizio, a));
  const presi = perGiorno_(cal_('CAL_APP').getEvents(inizio, a).concat(personali_(inizio, a)));
  const gMin = giorno_(min), mMin = minuti_(min), out = {};
  Object.keys(aperti).forEach(g => {
    if (g < gMin) return;
    let f = unisci_(aperti[g]);
    if (g === gMin) f = togli_(f, [0, mMin]);
    (presi[g] || []).forEach(p => { f = togli_(f, p); });
    if (f.length) out[g] = f;
  });
  return out;
}
/** Gli impegni con un orario nel calendario principale bloccano le prenotazioni. Quelli "tutto il giorno" no. */
function personali_(da, a) { return CalendarApp.getDefaultCalendar().getEvents(da, a).filter(e => !e.isAllDayEvent()); }
function perGiorno_(eventi) {
  const out = {};
  eventi.forEach(e => {
    if (e.isAllDayEvent()) return;
    const fine = e.getEndTime(), gf = giorno_(fine); let g = giorno_(e.getStartTime()), m = minuti_(e.getStartTime());
    for (let i = 0; i < 130 && g <= gf; i++) {
      const u = g === gf ? minuti_(fine) : 1440;
      if (u > m) (out[g] = out[g] || []).push([m, u]);
      g = giorno_(new Date(data_(g, 720).getTime() + GIORNO_MS)); m = 0;
    }
  });
  return out;
}
function unisci_(f) {
  const o = [];
  f.slice().sort((x, y) => x[0] - y[0]).forEach(x => { const u = o[o.length - 1]; if (u && x[0] <= u[1]) u[1] = Math.max(u[1], x[1]); else o.push(x.slice()); });
  return o;
}
function togli_(f, p) { const o = []; f.forEach(x => { if (p[1] <= x[0] || p[0] >= x[1]) return o.push(x); if (p[0] > x[0]) o.push([x[0], p[0]]); if (p[1] < x[1]) o.push([p[1], x[1]]); }); return o; }

/* ---------- strumenti ---------- */
function cal_(n) { const id = PropertiesService.getScriptProperties().getProperty(n), c = id && CalendarApp.getCalendarById(id); if (!c) throw new Error('Calendario mancante: esegui installa'); return c; }
function giorno_(d) { return Utilities.formatDate(d, TZ, 'yyyy-MM-dd'); }
function minuti_(d) { const x = Utilities.formatDate(d, TZ, 'HH:mm').split(':'); return Number(x[0]) * 60 + Number(x[1]); }
function data_(g, m) {
  if (m >= 1440) { const x = Utilities.parseDate(g + ' 12:00', TZ, 'yyyy-MM-dd HH:mm'); return data_(giorno_(new Date(x.getTime() + GIORNO_MS)), m - 1440); }
  return Utilities.parseDate(g + ' ' + ('0' + Math.floor(m / 60)).slice(-2) + ':' + ('0' + m % 60).slice(-2), TZ, 'yyyy-MM-dd HH:mm');
}
function quando_(d) {
  const G = ['lunedì', 'martedì', 'mercoledì', 'giovedì', 'venerdì', 'sabato', 'domenica'], M = ['gennaio', 'febbraio', 'marzo', 'aprile', 'maggio', 'giugno', 'luglio', 'agosto', 'settembre', 'ottobre', 'novembre', 'dicembre'];
  return G[Number(Utilities.formatDate(d, TZ, 'u')) - 1] + ' ' + Number(Utilities.formatDate(d, TZ, 'd')) + ' ' + M[Number(Utilities.formatDate(d, TZ, 'M')) - 1] + ' alle ' + Utilities.formatDate(d, TZ, 'HH:mm');
}
function controlla_(d) { const k = PropertiesService.getScriptProperties().getProperty('CHIAVE'); if (!k || d.chiave !== k) throw errore_('Link dell’agenda non valido. Usa quello ricevuto via email.'); }
function conta_() {
  const p = PropertiesService.getScriptProperties(), oggi = giorno_(new Date()), x = (p.getProperty('CONTA') || '').split('|'), n = x[0] === oggi ? Number(x[1]) : 0;
  if (n >= CONFIG.MAX_RICHIESTE_GIORNO) throw errore_('Per oggi le richieste online sono finite. Riprova domani o scrivi su Instagram.');
  p.setProperty('CONTA', oggi + '|' + (n + 1));
}
function foto_(l) {
  if (!l) return [];
  if (!Array.isArray(l) || l.length > 3) throw errore_('Puoi allegare al massimo 3 foto.');
  return l.map((b, i) => {
    if (typeof b !== 'string' || b.length > 2800000) throw errore_('Una foto è troppo pesante.');
    let y; try { y = Utilities.base64Decode(b); } catch (e) { throw errore_('Una foto non è valida.'); }
    if ((y[0] & 255) !== 0xFF || (y[1] & 255) !== 0xD8) throw errore_('Una foto non è valida.');
    return Utilities.newBlob(y, 'image/jpeg', 'ispirazione-' + (i + 1) + '.jpg');
  });
}
function descrizione_(nome, tel, email, s, note, n) { return [nome, tel, email, s.nome + ', ' + s.prezzo + ' €', note && 'Note: ' + note.replace(/</g, '‹'), n && 'Foto: nell’email della richiesta'].filter(String).filter(Boolean).join('\n'); }
function riga_(x, n) { return String(x || '').replace(/[\r\n\t<>]+/g, ' ').trim().slice(0, n); }
function esc_(x) { return String(x).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
function wa_(t) { let n = t.replace(/\D/g, '').replace(/^00/, ''); if (/^3\d{8,9}$/.test(n)) n = '39' + n; return n; }
function errore_(m) { const e = new Error(m); e.perUtente = true; return e; }
function prova_(f) { try { f(); return true; } catch (e) { console.error(e); return false; } }
function json_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
function linkAgenda_(id) { return CONFIG.SITO + 'agenda.html#k=' + PropertiesService.getScriptProperties().getProperty('CHIAVE') + (id ? '&p=' + encodeURIComponent(id) : ''); }
function linkGoogle_(s, i, f) { const x = d => Utilities.formatDate(d, 'UTC', "yyyyMMdd'T'HHmmss'Z'"); return 'https://calendar.google.com/calendar/render?action=TEMPLATE&text=' + encodeURIComponent('izinailedit: ' + s.nome) + '&dates=' + x(i) + '/' + x(f) + (CONFIG.INDIRIZZO ? '&location=' + encodeURIComponent(CONFIG.INDIRIZZO) : ''); }

/* ---------- email ---------- */
function cliente_(a, oggetto, titolo, testo, quando, s, extra, dove) {
  const r = [['Quando', '<b>' + quando + '</b>'], ['Servizio', esc_(s.nome) + ', ' + s.prezzo + ' €']];
  if (dove && CONFIG.INDIRIZZO) r.push(['Dove', esc_(CONFIG.INDIRIZZO)]);
  MailApp.sendEmail({ to: a, replyTo: CONFIG.AVVISI.split(',')[0], name: 'izinailedit', subject: oggetto, htmlBody: pagina_(titolo, testo + tabella_(r) + (extra || '')) });
}
function tabella_(r) { return '<table style="width:100%;border-collapse:collapse;margin:18px 0">' + r.map(x => '<tr><td style="padding:10px 12px 10px 0;border-top:1px solid #dcd8d2;color:#57544f;vertical-align:top;width:90px">' + x[0] + '</td><td style="padding:10px 0;border-top:1px solid #dcd8d2;vertical-align:top">' + x[1] + '</td></tr>').join('') + '</table>'; }
function tasto_(u, t) { return '<p style="margin:22px 0"><a href="' + esc_(u) + '" style="display:inline-block;background:#242424;color:#fff;text-decoration:none;font-weight:bold;padding:15px 28px;border-radius:28px">' + t + '</a></p>'; }
function pagina_(t, c) { return '<div style="background:#e6e3df;padding:24px 12px;font-family:Helvetica,Arial,sans-serif;font-size:16px;line-height:1.5;color:#262523"><div style="max-width:520px;margin:auto;background:#fff;border-radius:24px;padding:28px"><p style="margin:0 0 18px;font-weight:bold;color:#73706b">izinailedit</p><h1 style="font-size:26px;line-height:1.15;margin:0 0 14px">' + t + '</h1>' + c + '</div></div>'; }
