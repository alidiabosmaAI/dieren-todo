# Dieren To Do

Een takenlijst met eigen lijsten, deadlines en prioriteiten (1 tot 4). Taken sorteren zichzelf en je sleept ze van de ene lijst naar de andere. Rond je taken af, dan krijg je XP, niveaus en badges, en komen er blije dieren bij. Je kiest zelf je dier: cavia, olifant, schildpad, panda of pinguïn.

Er zijn 15 niveaus per dier; daarna tellen ze door (bijvoorbeeld "Cavialegende 2"). Onder de XP-balk kies je of je niveau doorloopt of elke maandag opnieuw begint. Met "Opnieuw beginnen" zet je je niveau terug naar 1.

**Mijlpalen:** 12 mijlpalen: 1, 10, 50, 100, 250, 500 en 1000 taken, 7 en 30 dagen op rij, je eerste en tiende dagdoel, en niveau 10. Bij elke mijlpaal komt er een groot feest met vuurwerk en dansende dieren. Tik op een behaalde badge om het feest nog een keer te zien.

Hoeveel dieren er in de wei staan, hangt af van je dagdoel: bij de start is er 1, en als je je dagdoel haalt zijn het er 6. Met een doel van 15 komt er dus elke 3 taken een dier bij. Met "Nieuwe ronde" (onder de balk van het dagdoel) begint de wei weer met 1 dier en kun je je dagdoel nog een keer halen.

Daarnaast zijn er rustige hulpmiddelen om je taken bij te houden: snel invoeren in één regel, "Mijn dag", een focusmodus met timer, subtaken en e-mails uit Outlook opslaan als taak.

- **Herhalende taken:** kies bij een taak "Herhalen" (elke dag, werkdag, week, maand of jaar), of typ bijvoorbeeld `elke week` of `elke maandag`. Rond je de taak af, dan komt hij terug op de volgende datum.
- **Weinig energie:** geef een taak het label "weinig energie" (of typ `weinig energie`). Kies bij het sorteren "Ik heb weinig energie" om alleen die taken te zien.
- **Weekterugblik:** op zondag (of maandag, als je zondag niet keek) laten je dieren zien wat je die week hebt gedaan. Je opent hem ook onderaan met "Weekterugblik". Zet hem uit in de terugblik zelf.
- **Blijft al even liggen:** in "Alle taken" zie je taken met prioriteit 3 of 4 die al 3 weken of langer openstaan, met de vraag of je er een wilt oppakken. Kies "Op mijn dag", "Later" (2 weken niet vragen) of "Weg ermee". Onderaan kies je bij "Blijft liggen" hoe vaak je dit blok ziet: elke dag, 1 keer per week, per 2 weken, per maand, of uit. Met "Verbergen" zie je het pas de volgende keer weer.

## Gratis gebruiken met GitHub

De app staat gratis op GitHub Pages. Je taken komen in een **privé GitHub-repository** te staan, als één bestand per persoon. Er is geen server nodig.

### Goed om te weten

- De repository met taken is privé. Alleen wie de GitHub-sleutel heeft, kan erbij.
- Iedereen die de sleutel heeft, kan in de repository op GitHub ook de taken van de anderen bekijken. In de app zelf zie je alleen je eigen taken. Geef de sleutel dus alleen aan mensen die je vertrouwt.
- GitHub is van Microsoft en bewaart de bestanden in de VS.
- GitHub bewaart elke oude versie van je takenbestand. Gaat er iets mis, dan kun je altijd terug.
- Sla je e-mails van je werk op? Controleer dan of je werkgever dat toestaat. Je kunt ook alleen het onderwerp en de afzender bewaren.

### Stap 1. App online zetten (eenmalig)

1. Ga in deze repository (`dieren-todo`) naar **Settings** en dan **Pages**.
2. Kies bij **Source**: *Deploy from a branch*. Kies bij **Branch**: `main` en `/ (root)`. Klik op **Save**.
3. Na een minuut staat de app op `https://jouwnaam.github.io/dieren-todo/`.

### Stap 2. Privé repository voor de taken maken (eenmalig)

1. Klik rechtsboven op GitHub op **+** en dan **New repository**.
2. Naam: `dieren-todo-data`. Kies **Private**. Vink **Add a README file** aan.
3. Klik op **Create repository**.

Kies je een andere naam? Pas dan `dataRepo` aan in `config.js`.

### Stap 3. GitHub-sleutel maken (eenmalig)

1. Ga naar <https://github.com/settings/personal-access-tokens/new> (Settings → Developer settings → Personal access tokens → Fine-grained tokens).
2. **Token name:** `dieren-todo`.
3. **Expiration:** kies de langste periode. Daarna maak je een nieuwe sleutel en vul je die opnieuw in.
4. **Repository access:** *Only select repositories* en kies `dieren-todo-data`.
5. **Permissions** → **Repository permissions** → **Contents**: *Read and write*.
6. Klik op **Generate token** en kopieer de sleutel (begint met `github_pat_`). Je ziet hem maar één keer.

Bewaar de sleutel op een veilige plek, bijvoorbeeld in je wachtwoordbeheerder. Deze sleutel geeft alleen toegang tot `dieren-todo-data`, niet tot je andere repositories.

### Stap 4. App op je iPhone zetten en inloggen

1. Open de app in **Safari** en tik op de deelknop. Kies **Zet op beginscherm**.
2. Open de app vanaf je beginscherm.
3. Vul in:
   - **Je naam**, bijvoorbeeld `ali`. Iedereen kiest een eigen naam.
   - **GitHub-sleutel:** de sleutel uit stap 3.
4. Gebruik je een naam voor het eerst, dan vraagt de app of dat klopt. Tik nog een keer op de knop om te beginnen.

Op elk apparaat log je één keer in met dezelfde naam. Daarna onthoudt het apparaat dat. Wijzigingen worden binnen ongeveer een halve minuut op je andere apparaten zichtbaar, en meteen als je de app opent.

### Meer mensen toevoegen: ieder een eigen repository en sleutel

Zo kan niemand de taken van een ander lezen, ook niet buiten de app om. Per persoon:

1. Maak een privé repository, bijvoorbeeld `dieren-todo-simon` (vink **Add a README file** aan).
2. Maak een sleutel die alleen toegang heeft tot die repository, met **Contents: Read and write** (zie stap 3).
3. Stuur een persoonlijke link en de sleutel:
   `https://alidiabosmaai.github.io/dieren-todo/?repo=dieren-todo-simon&naam=simon`
   De naam en de repository staan dan al ingevuld. Alleen de sleutel moet nog geplakt worden.

Wie de standaardrepository `dieren-todo-data` gebruikt, heeft geen `repo=` in de link nodig.

Niemand heeft een eigen GitHub-account nodig. Alle repositories en sleutels staan op jouw account, dus jij kunt alle taken zien.

### Eerst proberen zonder koppeling

Op het inlogscherm kun je kiezen voor **Eerst proberen zonder koppeling**. Je taken staan dan alleen op dat apparaat. Koppel je later met GitHub, dan gaan die taken mee naar je nieuwe account.

## Functies

### Taken en lijsten
- Maak eigen lijsten. Klik op de naam van een lijst om hem te wijzigen.
- Sleep een taak naar een andere lijst. Op je telefoon tik je op de taak en kies je een andere lijst.
- Taken sorteren zichzelf op prioriteit en daarna op deadline.
- Tik op het cijfer rechts om de prioriteit snel te veranderen.
- Tik op een taak voor een notitie, subtaken, deadline, prioriteit en tijdsduur.
- Geef een lijst een andere naam met het potlood naast de titel, en een eigen kleur met de knop Kleur (28 kleuren of een eigen kleur).
- Verander de volgorde van de lijsten door ze te slepen. Op de telefoon houd je een lijst even vast, schuif je ze en tik je op Klaar. Dat geldt ook voor de eerste lijst "Losse taken".
- Sneltoetsen bij het invoeren: `/privé` zet de taak in de lijst Privé, en `Kerstkaarten: oma; opa; buren` maakt een taak met drie subtaken.
- Afgeronde taken verwijder je met de prullenbak, of allemaal tegelijk met de knop boven de lijst "Afgerond".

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
- **Subtaken:** knip een grote taak op in kleine stappen. Ze staan onder de taak in de lijst. Rond je een subtaak af, dan krijgt je dier een snoepje: de cavia een wortel, de olifant een mango, de schildpad een aardbei, de panda bamboe en de pinguïn een visje. Het nieuwe dier in de wei krijg je pas als de hele taak af is.
- **Snelle klusjes:** kies bij sorteren "Alleen snelle klusjes" voor taken van 15 minuten of minder.
- **Uitgelopen taken** worden niet rood. Je krijgt een rustige melding met één knop om ze naar vandaag of morgen te zetten.
- **Rustdag:** één dag per week overslaan mag. Je reeks loopt dan gewoon door.
- **Rustige wei:** onderaan zet je het steeds bewegen van de dieren uit. Voeren, nieuwe dieren en feest zie je nog wel. Geluid zet je apart uit.

### E-mail als taak opslaan (Outlook)
Tik op **E-mail plakken** en plak de e-mail. De app haalt het onderwerp en de afzender eruit.

- **Outlook op de computer:** open de e-mail en klik op **Doorsturen**. Selecteer alles (Ctrl+A) en kopieer (Ctrl+C). Plak in de app en sluit het doorstuurbericht zonder te versturen. Zo krijg je ook het onderwerp en de afzender mee.
- **Outlook op de iPhone:** open de e-mail, houd je vinger op de tekst, kies **Selecteer alles** en dan **Kopieer**. Tik in de app op **Plakken**.

Vink **Alleen onderwerp en afzender bewaren** aan als je de tekst van de e-mail niet wilt opslaan.

### Dier kiezen
Onderaan de app kies je je dier. Die keuze wordt per account bewaard. Een nieuw dier toevoegen doe je in `animals.js`.

### Back-up
Onderaan staat **Back-up downloaden**. Daarmee krijg je een bestand met al je taken. Met **Back-up terugzetten** zet je ze terug.

## Liever een eigen server in Europa? (betaald)

Wil je later dat alles in Europa staat? De app werkt ook met een eigen PocketBase-server, bijvoorbeeld bij Hetzner (ongeveer 4 tot 6 euro per maand).

1. Maak bij Hetzner een server met Ubuntu 24.04 in Duitsland of Finland.
2. Plak de inhoud van [`server/setup.sh`](server/setup.sh) bij **Cloud config** en vul bovenaan je e-mailadres en een lang beheerderswachtwoord in.
3. Na ongeveer 5 minuten staat de app op `https://<ip-adres-met-streepjes>.sslip.io`, bijvoorbeeld `https://49-12-34-56.sslip.io`.
4. Maak accounts in het beheer op hetzelfde adres met `/_/` erachter: **users** → **New record**.

De server maakt elke nacht een back-up en haalt elke nacht de nieuwste versie van deze repository op. Geef daarom alleen mensen die je vertrouwt schrijfrechten op deze repository.

## Bestanden

| Bestand | Wat erin staat |
|---|---|
| `index.html` | De pagina |
| `style.css` | Kleuren en opmaak |
| `app.js` | Hoe de app werkt: taken, lijsten, sorteren, XP, focus, e-mail plakken |
| `animals.js` | De dieren: tekeningen, kleuren, niveaunamen, geluiden |
| `store.js` | Opslaan: op GitHub, op een eigen server of alleen in de browser |
| `config.js` | Naam van de datarepository (en eventueel je eigen server) |
| `pb_migrations/` | Alleen voor een eigen server: opzet van de database |
| `server/setup.sh` | Alleen voor een eigen server: installatie |
| `server/update.sh` | Alleen voor een eigen server: elke nacht bijwerken |
| `vendor/`, `fonts/` | PocketBase-code en lettertypen, zodat niets van buiten geladen wordt |

### Een wijziging in de code online zetten

Voer eerst `./bump-version.sh` uit. Dat geeft de bestanden een nieuw versienummer, zodat iedereen meteen de nieuwe versie krijgt en niet een oude versie uit de browser.
