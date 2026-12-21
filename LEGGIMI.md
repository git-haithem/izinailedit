# izinailedit: mettere online il sito

Servono circa 20 minuti. I passi 1 e 2 vanno fatti con l'account izinailedit@gmail.com.

## 1. Prepara lo script Google

1. Entra con izinailedit@gmail.com e apri https://script.google.com, poi **Nuovo progetto**.
2. Cancella quello che c'è, incolla tutto il file `google/Code.gs` e salva.
3. In alto, in `CONFIG`, controlla `SITO`: deve essere l'indirizzo del sito, con la barra finale. Aggiungi anche `INDIRIZZO`, se vuoi che compaia nell'email di conferma.
4. Scegli la funzione `installa` e premi **Esegui**.
5. Google chiede il permesso. Se dice che l'app non è verificata, è normale: lo script è tuo. Premi **Avanzate**, poi **Vai al progetto**, poi **Consenti**.

Ora in Google Calendar ci sono due calendari nuovi, "Izi: orari aperti" e "Izi: appuntamenti", e via email è arrivato il link dell'agenda.

## 2. Pubblica lo script

1. **Esegui il deployment**, poi **Nuovo deployment**, tipo **App web**.
2. Esegui come: **Me**. Chi ha accesso: **Chiunque**.
3. Copia l'indirizzo che finisce con `/exec`.

## 3. Collega il sito

Apri `config.js` e incolla l'indirizzo tra gli apici di `API`. Aggiungi il numero in `WHATSAPP`, se vuoi il link nel footer.

## 4. Metti il sito su GitHub

1. Crea un repository pubblico chiamato `izinailedit`.
2. **Add file**, **Upload files**: trascina tutto il contenuto di questa cartella.
3. **Settings**, **Pages**: Branch `main`, cartella `/ (root)`, **Save**.
4. Dopo un paio di minuti il sito è su `https://TUO-UTENTE.github.io/izinailedit/`.

Se l'indirizzo non è `git-haithem.github.io/izinailedit`, cambialo in `google/Code.gs` (`SITO`) e nella riga `og:image` di `index.html`.

## 5. Prova prima di dare il link

1. Apri l'agenda dal link ricevuto via email, apri qualche orario e salva.
2. Prenota dal sito con un'altra email e una foto.
3. Controlla che arrivi l'avviso **e che il telefono suoni**. L'email parte dallo stesso Gmail che la riceve, e in questo caso la notifica può non comparire. Se succede, aggiungi un secondo indirizzo in `AVVISI`: `'izinailedit@gmail.com, altra@email.it'`.
4. Accetta dall'agenda e controlla l'email della cliente.

## Uso di tutti i giorni

- **Aprire e chiudere orari**: dall'agenda. Aprila sul telefono e aggiungila alla schermata Home.
- **Approvare**: tocca "Accetta o rifiuta" nell'email. Finché non rispondi, l'orario resta occupato.
- **Impegni personali**: se hanno un orario nel calendario principale, bloccano da soli le prenotazioni. Quelli "tutto il giorno" no.
- **Il link dell'agenda è come una password**: non inoltrarlo e non inoltrare le email di richiesta. Se lo perdi, esegui `cambiaChiave` nello script: ne arriva uno nuovo.

## Cambiare prezzi, durate o testi

Prezzi e durate stanno in due posti: `config.js` e `google/Code.gs`. Dopo una modifica allo script: **Esegui il deployment**, **Gestisci deployment**, matita, **Nuova versione**. L'indirizzo resta lo stesso.

Per cambiare una foto, sostituisci il file in `img/` tenendo lo stesso nome (verticale, 800 x 1000).
