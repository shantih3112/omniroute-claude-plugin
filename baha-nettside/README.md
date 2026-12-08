# BAHA – ny nettside (forslag, svart og gull)

Statisk nettside for BAHA kafé og bar, Nygaardsgata 45, Fredrikstad. Ikke publisert.

## Bygg

```sh
node bygg.mjs
```

- `dist/` – ferdig nettside med samme adresser som i dag: `/`, `/meny/`, `/hva-skjer/`, `/besok/`, `/om/`, `/bord-og-selskap/`, `/kontakt/`, `/personvern/`, pluss `robots.txt` og `sitemap.xml`. Last opp innholdet til webserveren.
- `forhandsvisning/` – alle sidene i én klikkbar fil med merkede eksempler og plassholdere. Bare for godkjenning.

Ingen avhengigheter, bare Node 18+.

## Oppdatere innhold

Alt som endres ofte ligger i `innhold/innhold.json`:

| Hva | Felt |
| --- | --- |
| Meny, priser, allergener | `meny.seksjoner` (sett `meny.eksempel` til `false` når ekte meny er lagt inn) |
| Åpningstider | `apningstider` (fyll `uke` og sett `bekreftet: true` for full ukeoversikt og Google-data) |
| Arrangementer | `arrangementer` (med `fra`/`til`; passerte skjules automatisk) og `kommer` (uten dato) |
| Telefon, e-post, Instagram | `kontakt` |
| Aldersgrense, julebordpris o.l. | `tekster` |
| Bilder | `bilder` – legg filen i `public/bilder/` som `navn-1024.webp` (og gjerne `navn-1600.webp`) |

Tomme felt vises ikke på den ekte nettsiden.

## Bestilling og kontakt

Skjemaene sender som i dag: JSON med `POST` til `/api/foresporsel` (type, dato, klokkeslett, antall, navn, telefon, epost, melding, nettside, tid) og `/api/kontakt` (navn, svar, melding, nettside, tid). Svaret `{ok: true}` gir takkemelding. Ingen endring i mottakssystemet trengs.

## Logo

`kilde/IMG_9487.jpeg` er originalen. `kilde/frilegg-logo.py` lager de transparente filene i `public/logo/`:

- `baha-logo.png` – original farge, for lys bakgrunn
- `baha-logo-mork.*` – for svart bakgrunn: «CAFÉ • BAR» i lys elfenben, alt annet uendret
- `baha-monogram.*`, `favicon.ico`, `favicon-32.png`, `apple-touch-icon.png` – det ovale monogrammet

## Skrifter

Cormorant Garamond (overskrifter og tall) og Mulish (tekst) ligger på egen server i `public/fonter/` (SIL Open Font License). Ingen tredjepart ser besøket.
