# BAHA – forslag 2: «BAHA følger klokka»

Ny nettside for BAHA kafé og bar, Nygaardsgata 45, Fredrikstad. **Ikke publisert.** Venter på godkjenning.

## Den kreative ideen

BAHA er to steder i ett rom: lys kafé om dagen, mørk bar om kvelden. Derfor følger nettsiden klokka.

- Siden åpner i den stemningen som gjelder nå. Mellom 03 og 19 er den lys, med kremhvit bunn, rød aksent og rette overskrifter. Ellers er den mørk, med vinrød bunn, levende lys-oransje aksent og kursive overskrifter.
- Forsiden har én minneverdig bevegelse, døgnlinja. Gjesten drar i en tidslinje fra 09 til 03, og bilde, overskrift og farger på hele siden skifter: «Kaffen er klar», «Lunsj midt i Nygaardsgata», «Vi tenner lysene», «Natta er ung».
- Menysiden bruker samme idé. Menyen som gjelder nå står først. Når du blar fra kafémenyen ned til baren, blir siden mørk.
- «Åpent nå» regnes ut fra åpningstidene, også når baren er åpen over midnatt.
- Logoen sitter alltid på et mørkt emaljeskilt øverst, så gullet og «CAFÉ • BAR» er leselig både dag og kveld.

### De tre konseptene

1. **Skiltet i Nygaardsgata.** Menytavle av papir om dagen, neon om kvelden.
2. **BAHA følger klokka (valgt).** Hele siden skifter mellom kafé og bar etter tid på døgnet, og gjesten kan dra i klokka selv.
3. **Vindu mot gata.** Redaksjonelt magasinoppsett med store bilder og tekst som i et blad.

Nummer 2 ble valgt fordi det viser det som gjør BAHA spesiell, kafé og bar i samme rom, i stedet for bare å beskrive det. Det er også nyttig: gjesten ser straks om det er åpent, og får riktig meny først.

## Slik oppdaterer du

Alt innhold ligger i `innhold/innhold.json`:

- **Meny:** varer, priser og allergener. Sett `"eksempel": false` når menyen er ekte.
- **Arrangementer:** `arrangementer` og `kommer`. Passerte arrangementer forsvinner av seg selv, og en tom liste gir en egen melding.
- **Åpningstider:** `apningstider.uke`. Brukes i tabellen, i «Åpent nå» og for Google.
- **Døgnlinja:** `dognet.faser` (klokkeslett, tekst og bilde).
- **Bilder:** legg `navn-1024.webp` (og gjerne `navn-1600.webp`) i `public/bilder/`, og pek på dem under `bilder`. `"plassholder": true` merker bilder som skal byttes.

Bygg siden med Node 18 eller nyere, uten avhengigheter:

```
node bygg.mjs
```

Det gir to mapper:

- `dist/`: nettsiden, med samme adresser som i dag (`/meny/`, `/hva-skjer/`, `/bord-og-selskap/`, `/besok/`, `/om/`, `/kontakt/`, `/personvern/`), sitemap og robots.
- `forhandsvisning/`: alle sider i én fil, for godkjenning.

Skjemaene sender til de samme adressene som i dag: `/api/foresporsel` og `/api/kontakt`. `?type=Selskap` eller `?type=Julebord` velger type på forhånd.

## Dette mangler

- Ekte meny med priser og allergener.
- E-post og Instagram.
- Aldersgrense i baren.
- Julebord: pris og kapasitet.
- Egne bilder: dagslys i kafeen, baren med lys tent, og DJ-kveld. Tre bilder er plassholdere.
- Logo som vektorfil.
