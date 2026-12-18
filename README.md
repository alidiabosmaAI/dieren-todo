# Dieren To Do

Een takenlijst met eigen lijsten, deadlines en prioriteiten (1 tot 4). Taken sorteren zichzelf. Je sleept taken van de ene lijst naar de andere. Rond je taken af, dan krijg je XP, niveaus en badges, en komen er blije dieren bij. Je kiest zelf je dier: cavia of olifant.

Elke gebruiker logt in met een eigen Google-account en ziet alleen de eigen taken. De taken staan online, dus je ziet ze op je laptop en je telefoon.

## Zo zet je de app online

Je hebt twee gratis dingen nodig:
- **GitHub Pages** zet de app online.
- **Firebase** bewaart de taken en regelt het inloggen.

Zolang Firebase nog niet gekoppeld is, werkt de app ook. De taken staan dan alleen in de browser van dat apparaat.

### Stap 1. GitHub Pages aanzetten

1. Ga in deze repository naar **Settings** en dan **Pages**.
2. Kies bij **Source**: *Deploy from a branch*.
3. Kies bij **Branch**: `main` en map `/ (root)`. Klik op **Save**.
4. Na een minuut staat bovenaan het adres van je app, bijvoorbeeld `https://jouwnaam.github.io/dieren-todo/`.

GitHub Pages is alleen gratis voor een **openbare** repository. Dat is geen probleem: er staan geen wachtwoorden of taken in de code.

### Stap 2. Firebase-project maken

1. Ga naar <https://console.firebase.google.com> en log in met je Google-account.
2. Klik op **Project maken**. Geef het een naam, bijvoorbeeld `dieren-todo`.
3. Google Analytics heb je niet nodig. Zet het uit.

Het gratis Spark-abonnement is genoeg. Je hoeft geen betaalgegevens in te vullen, dus je krijgt nooit een rekening.

### Stap 3. Inloggen met Google aanzetten

1. Klik links op **Build** en dan **Authentication**. Klik op **Aan de slag**.
2. Kies bij **Sign-in method** de optie **Google**. Zet hem aan, kies je e-mailadres als ondersteuningsadres en klik op **Opslaan**.
3. Ga naar het tabblad **Settings** en dan **Authorized domains**. Klik op **Add domain** en vul in: `jouwnaam.github.io` (zonder `https://` en zonder `/dieren-todo`).

### Stap 4. Database maken

1. Klik links op **Build** en dan **Firestore Database**. Klik op **Database maken**.
2. Kies een locatie in Europa, bijvoorbeeld `eur3 (europe-west)`.
3. Kies **Starten in productiemodus**.
4. Ga naar het tabblad **Regels**. Vervang alle tekst door de inhoud van het bestand `firestore.rules` uit deze repository. Klik op **Publiceren**.

Deze regels zorgen ervoor dat iedereen alleen de eigen taken kan zien en wijzigen.

### Stap 5. App koppelen

1. Klik linksboven op het tandwiel en dan **Projectinstellingen**.
2. Klik onderaan bij **Je apps** op het icoon `</>` (web). Geef de app een naam. Firebase Hosting heb je niet nodig.
3. Je ziet nu een stukje code met `const firebaseConfig = { ... }`. Kopieer alles tussen de `{` en `}`.
4. Open in GitHub het bestand `config.js` en klik op het potlood om het te bewerken.
5. Vervang `export const firebaseConfig = null;` door:
   ```js
   export const firebaseConfig = {
     apiKey: "...",
     authDomain: "...",
     projectId: "...",
     storageBucket: "...",
     messagingSenderId: "...",
     appId: "..."
   };
   ```
   met jouw gegevens op de plek van de puntjes.
6. Klik op **Commit changes**. Na een minuut is de app bijgewerkt.

Deze gegevens zijn niet geheim. De beveiliging zit in de regels van stap 4.

## Dier kiezen

- Onderaan de app kies je je dier. Die keuze wordt per account bewaard.
- Je kunt ook een link delen met een dier erin:
  - `https://jouwnaam.github.io/dieren-todo/?dier=cavia`
  - `https://jouwnaam.github.io/dieren-todo/?dier=olifant`

Een nieuw dier toevoegen doe je in `animals.js`.

## Alleen bepaalde mensen toelaten

Met de regels hierboven kan iedereen met een Google-account een eigen takenlijst maken. Ze zien nooit de taken van anderen. Wil je alleen bepaalde mensen toelaten, vervang dan in Firestore de regel `allow read, write: ...` door:

```
allow read, write: if request.auth != null && request.auth.uid == uid
  && request.auth.token.email in ['jij@gmail.com', 'partner@gmail.com'];
```

Voor studenten voeg je later hun e-mailadressen toe, of je haalt de regel met e-mailadressen weer weg.

## Back-up

Onderaan de app staat **Back-up downloaden**. Daarmee krijg je een bestand met al je taken. Met **Back-up terugzetten** zet je ze terug, ook op een ander account.

## Bestanden

| Bestand | Wat erin staat |
|---|---|
| `index.html` | De pagina |
| `style.css` | Kleuren en opmaak |
| `app.js` | Hoe de app werkt: taken, lijsten, sorteren, XP |
| `animals.js` | De dieren: tekeningen, kleuren, niveaunamen, geluiden |
| `store.js` | Opslaan in Firebase of in de browser |
| `config.js` | Je Firebase-gegevens |
| `firestore.rules` | Beveiligingsregels voor de database |
