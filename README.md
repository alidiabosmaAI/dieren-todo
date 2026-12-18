# Dieren To Do

Een takenlijst met eigen lijsten, deadlines en prioriteiten (1 tot 4). Taken sorteren zichzelf en je sleept ze van de ene lijst naar de andere. Rond je taken af, dan krijg je XP, niveaus en badges, en komen er blije dieren bij. Je kiest zelf je dier: cavia of olifant.

Daarnaast zijn er rustige hulpmiddelen om je taken bij te houden: snel invoeren in één regel, "Mijn dag", een focusmodus met timer, stapjes en e-mails uit Outlook opslaan als taak.

## Waar staan je gegevens?

- Op je **eigen server** bij een Europese aanbieder. In deze handleiding is dat Hetzner, een Duits bedrijf met servers in Duitsland en Finland.
- De app laadt niets van Google of andere Amerikaanse diensten. De lettertypen en alle code staan op je eigen server.
- Iedereen logt in met een eigen e-mailadres en wachtwoord, en ziet alleen de eigen taken.
- Alleen de beheerder (jij) kan accounts aanmaken. Vreemden kunnen zich niet registreren.
- Na een paar foute inlogpogingen moet je even wachten. Dat maakt wachtwoorden raden lastig.
- De verbinding is versleuteld (https).
- Elke nacht maakt de server een back-up. De laatste 14 blijven bewaard.

Wat je moet weten:
- De schijf van de server is niet extra versleuteld. Hetzner zou in theorie bij de gegevens kunnen, net als bij elke hostingpartij.
- Sla je e-mails van je werk op? Controleer dan of je werkgever toestaat dat je werkmail in een eigen app bewaart. In de app kun je ook kiezen om alleen het onderwerp en de afzender te bewaren.

## Zo zet je de app online

Dit kost ongeveer 20 minuten. Een server kost ongeveer 4 tot 6 euro per maand. Controleer de actuele prijs bij Hetzner.

### Stap 1. Server huren

1. Ga naar <https://www.hetzner.com/cloud> en maak een account aan.
2. Maak een nieuw project en klik op **Server toevoegen**.
3. Kies deze instellingen:
   - **Locatie:** Neurenberg, Falkenstein (Duitsland) of Helsinki (Finland).
   - **Image:** Ubuntu 24.04.
   - **Type:** de kleinste gedeelde server is genoeg.
   - **Netwerk:** openbaar IPv4 aan.
   - **SSH-sleutel:** mag je overslaan. Hetzner mailt je dan een wachtwoord voor de server. Dat heb je normaal niet nodig.
   - **Back-ups:** zet dit aan. Dat kost iets extra, maar dan heb je ook een kopie buiten de server.
4. Open in deze repository het bestand [`server/setup.sh`](server/setup.sh) en kopieer de hele inhoud.
5. Plak het bij **Cloud config**. Vul bovenaan bij `ADMIN_EMAIL` en `ADMIN_PASSWORD` je e-mailadres en een lang wachtwoord in. Dit wordt je **beheerderswachtwoord**.
6. Klik op **Maken en kopen**. Wacht ongeveer 5 minuten.

### Stap 2. App openen

Je adres is het IP-adres van je server, met streepjes in plaats van punten, plus `.sslip.io`. Het IP-adres zie je bij Hetzner.

Voorbeeld: IP-adres `49.12.34.56` wordt <https://49-12-34-56.sslip.io>.

De eerste keer kan het een minuut duren, omdat de server dan een beveiligingscertificaat ophaalt.

### Stap 3. Accounts maken voor jou en je partner

1. Ga naar je adres met `/_/` erachter, bijvoorbeeld `https://49-12-34-56.sslip.io/_/`.
2. Log in met je beheerderswachtwoord.
3. Klik links op **users** en dan op **New record**.
4. Vul een e-mailadres, een wachtwoord (twee keer) en een naam in. Klik op **Create**.
5. Doe dit voor jezelf en voor je partner. Kies voor jezelf een ander wachtwoord dan je beheerderswachtwoord.

Wachtwoord vergeten? Open in het beheer de gebruiker, vul een nieuw wachtwoord in en sla op.

### Stap 4. Op je iPhone zetten

1. Open je adres in **Safari**.
2. Tik op de deelknop (vierkantje met pijl) en kies **Zet op beginscherm**.
3. De app staat nu als icoon op je beginscherm en opent zonder adresbalk.

## Functies

### Taken en lijsten
- Maak eigen lijsten. Klik op de naam van een lijst om hem te wijzigen.
- Sleep een taak naar een andere lijst. Op je telefoon tik je op de taak en kies je een andere lijst.
- Taken sorteren zichzelf op prioriteit en daarna op deadline.
- Tik op het cijfer rechts om de prioriteit snel te veranderen.
- Tik op een taak voor een notitie, stapjes, deadline, prioriteit en tijdsduur.

### Snel invoeren
Typ alles in één regel. De app haalt de deadline, prioriteit en tijd eruit:

| Je typt | Betekent |
|---|---|
| `vandaag`, `morgen`, `overmorgen` | deadline |
| `vrijdag`, `ma`, `volgende week` | deadline |
| `24-12` | deadline op 24 december |
| `!1` tot `!4` | prioriteit |
| `15m`, `1u` | hoe lang het duurt |

Voorbeeld: `mail Jan over rooster morgen !1 15m`

### Rustige hulp om bij te blijven
- **Mijn dag:** tik op het sterretje bij een taak. Kies er liefst niet meer dan 3.
- **Focus:** je ziet één taak tegelijk. Met **Start 10 minuten** begin je gewoon even. Alleen al beginnen geeft XP.
- **Stapjes:** knip een grote taak op in kleine stappen. Elk afgerond stapje geeft XP.
- **Snelle klusjes:** kies bij sorteren "Alleen snelle klusjes" voor taken van 15 minuten of minder.
- **Uitgelopen taken** worden niet rood. Je krijgt een rustige melding met één knop om ze naar vandaag of morgen te zetten.
- **Rustdag:** één dag per week overslaan mag. Je reeks loopt dan gewoon door.
- **Rustige weergave:** onderaan zet je bewegingen en geluid uit.

### E-mail als taak opslaan (Outlook)
Tik op **E-mail plakken** en plak de e-mail. De app haalt het onderwerp en de afzender eruit.

- **Outlook op de computer:** open de e-mail en klik op **Doorsturen**. Selecteer alles (Ctrl+A) en kopieer (Ctrl+C). Plak in de app en sluit het doorstuurbericht zonder te versturen. Zo krijg je ook het onderwerp en de afzender mee.
- **Outlook op de iPhone:** open de e-mail, houd je vinger op de tekst, kies **Selecteer alles** en dan **Kopieer**. Tik in de app op **Plakken**.

Vink **Alleen onderwerp en afzender bewaren** aan als je de tekst van de e-mail niet wilt opslaan.

### Dier kiezen
Onderaan de app kies je je dier. Die keuze wordt per account bewaard. Een nieuw dier toevoegen doe je in `animals.js`.

### Back-up
Onderaan staat **Back-up downloaden**. Daarmee krijg je een bestand met al je taken. Met **Back-up terugzetten** zet je ze terug.

## Updates

De server haalt elke nacht de nieuwste versie van deze repository (branch `main`) op. Alles wat in `main` staat, komt dus op je server. Geef daarom alleen mensen die je vertrouwt schrijfrechten op deze repository.

## Eigen domeinnaam (optioneel)

Wil je een adres als `taken.jouwnaam.nl`? Koop een domeinnaam bij een Nederlandse registrar en maak een A-record naar het IP-adres van je server. Vul de naam in bij `DOMAIN` in `server/setup.sh` voordat je de server maakt.

## Zonder server proberen

Zolang `config.js` op `null` staat, bewaart de app je taken alleen in de browser. Zo kun je de app ook via GitHub Pages bekijken.

## Bestanden

| Bestand | Wat erin staat |
|---|---|
| `index.html` | De pagina |
| `style.css` | Kleuren en opmaak |
| `app.js` | Hoe de app werkt: taken, lijsten, sorteren, XP, focus, e-mail plakken |
| `animals.js` | De dieren: tekeningen, kleuren, niveaunamen, geluiden |
| `store.js` | Opslaan op je server of in de browser |
| `config.js` | Waar de taken bewaard worden |
| `pb_migrations/` | Opzet van de database en de beveiligingsregels |
| `server/setup.sh` | Installatie van de server |
| `server/update.sh` | Elke nacht de app bijwerken |
| `vendor/`, `fonts/` | PocketBase-code en lettertypen, zodat niets van buiten geladen wordt |
