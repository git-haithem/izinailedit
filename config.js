/* Le impostazioni del sito. Cambia solo i testi tra apici. */
window.IZI = {
  // Indirizzo dello script Google (finisce con /exec). Finché è vuoto il sito resta in prova.
  API: 'https://script.google.com/macros/s/AKfycbxPpxti-Umkc_eXzsQV-BLMpbF0e7VMAez2vEF-63AQ3D4CQr6nMChKtnLCkHZ8f899/exec',

  EMAIL: 'izinailedit@gmail.com',
  INSTAGRAM: 'https://www.instagram.com/izinailedit',
  WHATSAPP: '',   // solo cifre con prefisso, per esempio 393331234567. Vuoto = non si vede

  // Se cambi servizi o durate qui, cambiali anche in google/Code.gs
  SERVIZI: [
    { id: 'dual',        nome: 'Ricostruzione dual',         prezzo: 40, minuti: 180 },
    { id: 'gelx',        nome: 'Ricostruzione Gel X',        prezzo: 35, minuti: 150 },
    { id: 'refill',      nome: 'Refill',                     prezzo: 30, minuti: 120 },
    { id: 'semi',        nome: 'Semipermanente',             prezzo: 25, minuti: 120 },
    { id: 'rinforzato',  nome: 'Semipermanente rinforzato',  prezzo: 30, minuti: 120 }
  ]
};
