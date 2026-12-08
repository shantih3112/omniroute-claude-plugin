// BAHA – «BAHA følger klokka». Bygger nettsiden fra innhold/innhold.json.
//   node bygg.mjs  →  dist/             ekte nettside, samme adresser som i dag
//                     forhandsvisning/  alle sider i én fil, for godkjenning
// Ingen avhengigheter. Node 18+.

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const ROT = path.dirname(new URL(import.meta.url).pathname);
const I = JSON.parse(fs.readFileSync(path.join(ROT, 'innhold/innhold.json'), 'utf8'));
const DOMENE = 'https://bahafredrikstad.no';
const K = I.kontakt;
const AP = I.apningstider;

const e = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const idag = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const hash = (f) => crypto.createHash('sha1').update(fs.readFileSync(path.join(ROT, f))).digest('hex').slice(0, 8);
const tlf = (t) => t.replace(/\s/g, '');

const SIDER = [
  { id: 'forside', sti: '/', tittel: 'BAHA – kafé og bar i Nygaardsgata 45, Fredrikstad', beskrivelse: 'BAHA i Fredrikstad sentrum: kafé hver dag 09–19 og bar onsdag til lørdag 20–03. Se menyen, bestill bord og finn veien til Nygaardsgata 45.' },
  { id: 'meny', sti: '/meny/', navn: 'Meny', tittel: 'Meny – BAHA kafé og bar, Fredrikstad', beskrivelse: 'Kafémeny og drikkekart for BAHA i Nygaardsgata 45, Fredrikstad, med priser og allergener.' },
  { id: 'hva-skjer', sti: '/hva-skjer/', navn: 'Hva skjer', tittel: 'Hva skjer på BAHA – Fredrikstad', beskrivelse: 'Julebord, selskap, DJ og det som skjer på BAHA i Nygaardsgata 45, Fredrikstad.' },
  { id: 'bord-og-selskap', sti: '/bord-og-selskap/', navn: 'Bord og selskap', tittel: 'Bestill bord, selskap og julebord – BAHA, Fredrikstad', beskrivelse: 'Send forespørsel om bord, selskap eller julebord på BAHA i Fredrikstad. Vi bekrefter på telefon eller e-post.' },
  { id: 'besok', sti: '/besok/', navn: 'Finn oss', tittel: 'Åpningstider og veibeskrivelse – BAHA, Fredrikstad', beskrivelse: 'Åpningstider, kart og veibeskrivelse til BAHA i Nygaardsgata 45, Fredrikstad sentrum.' },
  { id: 'om', sti: '/om/', navn: 'Om BAHA', tittel: 'Om BAHA – kafé og bar i Fredrikstad', beskrivelse: 'BAHA er kafé og bar i Nygaardsgata 45, fra samme eier som Grand Bar i Halden. Egen kokk og baker lager alt fra bunnen.' },
  { id: 'kontakt', sti: '/kontakt/', navn: 'Kontakt', tittel: 'Kontakt BAHA – Fredrikstad', beskrivelse: 'Kontakt BAHA kafé og bar i Nygaardsgata 45, Fredrikstad.' },
  { id: 'personvern', sti: '/personvern/', navn: 'Personvern', tittel: 'Personvern – BAHA, Fredrikstad', beskrivelse: 'Hvordan BAHA behandler opplysningene du sender oss.' },
];

function verktøy(P) {
  const A = (f) => (P.forh ? f : '/' + f);
  const L = (href) => {
    if (!P.forh) return `href="${e(href)}"`;
    const u = new URL(href, DOMENE);
    if (u.origin !== DOMENE) return `href="${e(href)}"`;
    const type = u.searchParams.get('type');
    const s = SIDER.find((x) => x.sti === u.pathname);
    return `href="#${u.hash ? u.hash.slice(1) : s ? s.id : 'forside'}"${type ? ` data-type="${e(type)}"` : ''}`;
  };
  const bilde = (n, { sizes = '100vw', kl = '', ivrig = false, tom = false } = {}) => {
    const b = I.bilder[n];
    const stor = fs.existsSync(path.join(ROT, `public/bilder/${b.fil}-1600.webp`));
    const img = `<img class="${kl}" src="${A(`bilder/${b.fil}-1024.webp`)}" srcset="${A(`bilder/${b.fil}-1024.webp`)} 1024w${stor ? `, ${A(`bilder/${b.fil}-1600.webp`)} 1600w` : ''}" sizes="${sizes}" width="${b.b}" height="${b.h}" alt="${tom ? '' : e(b.alt)}" ${ivrig ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async">`;
    return P.forh && b.plassholder ? `<span class="ph">${img}<span class="ph__merke">Plassholder</span></span>` : img;
  };
  const mangler = (t) => (P.forh ? `<span class="mangler">${e(t)} mangler</span>` : '');
  return { A, L, bilde, mangler };
}

const pil = '<svg class="pil" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h13m-5-5 5 5-5 5" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';

function sider(P) {
  const { A, L, bilde, mangler } = verktøy(P);
  const s = {};
  const adresse = `${e(K.gate)}, ${e(K.postnr)} ${e(K.sted)}`;

  const tidstabell = () => `
    <table class="tider" data-tider>
      <thead><tr><th scope="col"><span class="skjult">Dag</span></th><th scope="col">Kafé</th><th scope="col">Bar</th></tr></thead>
      <tbody>${AP.uke.map((d, i) => `<tr data-dag="${i}"><th scope="row">${e(d.dag)}</th><td>${d.kafe ? e(d.kafe) : 'Stengt'}</td><td>${d.bar ? e(d.bar) : '–'}</td></tr>`).join('')}</tbody>
    </table>`;
  const status = (kl = '') => `<p class="status ${kl}" data-status><span class="status__prikk" aria-hidden="true"></span><span data-status-tekst>Kafé ${e(AP.kort.kafe.toLowerCase())}</span></p>`;
  const kontaktliste = () => `<dl class="liste">
      <div><dt>Adresse</dt><dd>${adresse}</dd></div>
      ${K.kontaktperson ? `<div><dt>Kontakt</dt><dd>${e(K.kontaktperson)}</dd></div>` : ''}
      <div><dt>Telefon</dt><dd>${K.telefon ? `<a href="tel:${e(tlf(K.telefon))}">${e(K.telefon)}</a>` : mangler('Telefon')}</dd></div>
      ${K.epost || P.forh ? `<div><dt>E-post</dt><dd>${K.epost ? `<a href="mailto:${e(K.epost)}">${e(K.epost)}</a>` : mangler('E-post')}</dd></div>` : ''}
      ${K.instagram || P.forh ? `<div><dt>Instagram</dt><dd>${K.instagram ? `<a href="https://www.instagram.com/${e(K.instagram.replace('@', ''))}/">@${e(K.instagram.replace('@', ''))}</a>` : mangler('Instagram')}</dd></div>` : ''}
    </dl>`;
  const veiknapper = () => `<div class="knapper"><a class="knapp knapp--fylt" href="${e(K.kart_google)}">Google Maps</a><a class="knapp" href="${e(K.kart_apple)}">Apple Kart</a></div>`;

  const program = () => {
    const d = idag();
    const aktive = I.arrangementer.filter((a) => !a.til || a.til >= d);
    return `<ol class="program" data-program>
      ${aktive.map((a) => `<li data-til="${e(a.til || '')}"><p class="program__dato"><span>${e(a.dag)}</span>${e(a.dato_tekst)}</p><div><h3>${e(a.tittel)}</h3><p>${e(a.tekst)}</p>${a.lenke ? `<a class="lenke" ${L(a.lenke)}>${e(a.lenketekst)} ${pil}</a>` : ''}</div></li>`).join('')}
      ${I.kommer.map((a) => `<li class="program--kommer"><p class="program__dato"><span>Snart</span>Etter hvert</p><div><h3>${e(a.tittel)}</h3><p>${e(a.tekst)}</p></div></li>`).join('')}
    </ol>
    <div class="tomt" data-tomt ${aktive.length + I.kommer.length ? 'hidden' : ''}><h3>Ingen arrangementer akkurat nå</h3><p>Baren er åpen ${e(AP.kort.bar.toLowerCase())}. Vil du feire noe? Vi tar imot selskaper hele året.</p><a class="lenke" ${L('/bord-og-selskap/?type=Selskap#skjema')}>Send forespørsel om selskap ${pil}</a></div>`;
  };

  const sidetopp = (tittel, ingress, ekstra = '') => `<header class="sidetopp band"><div class="ramme"><h1>${tittel}</h1>${ingress ? `<p class="ingress">${ingress}</p>` : ''}${ekstra}</div></header>`;

  // ---------------- FORSIDE ----------------
  const F = I.dognet.faser;
  const brukte = [...new Set(F.map((f) => f.bilde))];
  s.forside = `
  <section class="scene" aria-labelledby="scene-t" data-scene>
    <div class="scene__bilder" aria-hidden="true">
      ${brukte.map((n, i) => `<div class="scene__bilde" data-bilde="${n}"${i ? '' : ' data-vis'}>${bilde(n, { ivrig: i === 0, tom: true, sizes: '(min-width: 900px) 60vw, 100vw' })}</div>`).join('')}
    </div>
    <div class="scene__tekst">
      ${status()}
      <h1 id="scene-t" class="skjult">BAHA – kafé og bar i Nygaardsgata 45, Fredrikstad</h1>
      <p class="scene__klokke" data-klokke aria-hidden="true">kl. 09</p>
      <p class="scene__tittel" data-fasetittel>${e(F[0].tittel)}</p>
      <p class="scene__ingress" data-fasetekst>${e(F[0].tekst)}</p>
      <div class="knapper">
        <a class="knapp knapp--fylt" ${L('/bord-og-selskap/#skjema')}>Bestill bord</a>
        <a class="knapp" ${L('/meny/')} data-menylenke>Se menyen</a>
      </div>
    </div>
    <div class="dognet">
      <label class="dognet__etikett" for="dognet">Dra i klokka og se BAHA skifte fra kafé til bar</label>
      <div class="dognet__spor">
        <input id="dognet" type="range" min="0" max="72" step="1" value="0" data-dognet aria-valuetext="kl. 09:00, kafé">
        <ol class="dognet__merker" aria-hidden="true"><li style="--p:0">09</li><li style="--p:.1667">12</li><li style="--p:.3333">15</li><li style="--p:.5556">19</li><li style="--p:.6111">20</li><li style="--p:.8333">24</li><li style="--p:1">03</li></ol>
      </div>
      <p class="dognet__forklaring"><span>Kafé ${e(AP.kort.kafe.toLowerCase())}</span><span>Bar ${e(AP.kort.bar.toLowerCase())}</span></p>
    </div>
  </section>
  <script type="application/json" id="faser">${JSON.stringify(F.map((f) => ({ fra: f.fra, modus: f.modus, navn: f.navn, tittel: f.tittel, tekst: f.tekst, bilde: f.bilde })))}</script>

  <section class="band" aria-labelledby="to-t">
    <div class="ramme">
      <h2 id="to-t" class="midt">Ett rom. To tider på døgnet.</h2>
      <div class="to">
        <article class="kort kort--dag">
          <figure>${bilde('servering', { sizes: '(min-width: 800px) 45vw, 100vw' })}</figure>
          <p class="kort__tid">09–19<span>hver dag</span></p>
          <h3>Kafé</h3>
          <p>Kaffe, bakst og lunsj fra eget kjøkken. Fløyelsstoler, marmorbord og vinduer mot Nygaardsgata.</p>
          <a class="lenke" ${L('/meny/#kafe')}>Kafémenyen ${pil}</a>
        </article>
        <article class="kort kort--kveld">
          <figure>${bilde('kveld', { sizes: '(min-width: 800px) 45vw, 100vw' })}</figure>
          <p class="kort__tid">20–03<span>onsdag til lørdag</span></p>
          <h3>Bar</h3>
          <p>Lysene dempes, musikken skrus opp. Cocktails, vin og øl, og etter hvert DJ i helgene.</p>
          <a class="lenke" ${L('/meny/#bar')}>Drikkekartet ${pil}</a>
        </article>
      </div>
    </div>
  </section>

  <section class="band band--flate" aria-labelledby="prog-t">
    <div class="ramme to-kol">
      <div><h2 id="prog-t">Hva skjer</h2><p class="ingress">Julebord, selskaper og kvelder verdt å få med seg.</p><a class="lenke" ${L('/hva-skjer/')}>Hele programmet ${pil}</a></div>
      <div>${program()}</div>
    </div>
  </section>

  <section class="band" aria-labelledby="bord-t">
    <div class="ramme bordband">
      <figure class="bordband__bilde">${bilde('bord', { sizes: '(min-width: 900px) 50vw, 100vw' })}</figure>
      <div>
        <h2 id="bord-t">Hold av et bord</h2>
        <p class="ingress">Bord, bursdag, firmafest eller julebord. Send en forespørsel, så bekrefter vi på telefon eller e-post.</p>
        <div class="knapper"><a class="knapp knapp--fylt" ${L('/bord-og-selskap/#skjema')}>Bestill bord</a><a class="knapp" ${L('/bord-og-selskap/?type=Selskap#skjema')}>Selskap og julebord</a></div>
        ${K.telefon ? `<p class="liten">Eller ring <a href="tel:${e(tlf(K.telefon))}">${e(K.telefon)}</a></p>` : ''}
      </div>
    </div>
  </section>

  <section class="band band--flate" aria-labelledby="finn-t">
    <div class="ramme finn">
      <div>
        <h2 id="finn-t">Finn oss</h2>
        <p class="adresse">${e(K.gate)}<br>${e(K.postnr)} ${e(K.sted)}</p>
        <p>${e(K.veibeskrivelse)}</p>
        ${veiknapper()}
      </div>
      <div><h3 class="etikett">Åpningstider</h3>${tidstabell()}</div>
    </div>
  </section>`;

  // ---------------- MENY ----------------
  const M = I.meny;
  const vare = (v) => `<li class="vare" data-allergener="${e((v.allergener || []).join(' '))}">
      <div class="vare__topp"><h4>${e(v.navn)}</h4><span class="vare__pris">${e(v.pris)}</span></div>
      ${v.beskrivelse ? `<p class="vare__besk">${e(v.beskrivelse)}</p>` : ''}
      ${v.allergener?.length ? `<p class="vare__allergener">Inneholder ${v.allergener.map(e).join(', ')}</p>` : ''}
    </li>`;
  const visMeny = !M.eksempel || P.forh;
  s.meny = `
  <header class="sidetopp band"><div class="ramme">
    <h1>Meny</h1>
    <p class="ingress">Kafé ${e(AP.kort.kafe.toLowerCase())}. Bar ${e(AP.kort.bar.toLowerCase())}. Priser i kroner.</p>
  </div></header>
  ${visMeny ? `
  <div class="menyvalg" role="tablist" aria-label="Velg meny">
    <div class="ramme menyvalg__indre">
      ${M.seksjoner.map((x, i) => `<a role="tab" id="fane-${x.id}" aria-controls="${x.id}" aria-selected="${i ? 'false' : 'true'}" data-fane="${x.id}" data-modus="${x.modus}" ${L(`/meny/#${x.id}`)}><strong>${e(x.tittel)}</strong><span>${e(x.tid)}</span></a>`).join('')}
    </div>
  </div>
  <div class="ramme menyfilter">
    <fieldset><legend>Vis bare retter uten</legend>
      ${M.filter.map((a) => `<label><input type="checkbox" value="${e(a)}" data-filter><span>${e(a)}</span></label>`).join('')}
    </fieldset>
    <p class="liten" data-filterinfo aria-live="polite"></p>
  </div>
  ${M.eksempel ? `<div class="ramme"><p class="eksempel">Eksempel på oppsett. Varer og priser må byttes med BAHAs egne før publisering.</p></div>` : ''}
  ${M.seksjoner.map((x, i) => `
  <section class="menydel" id="${x.id}" role="tabpanel" aria-labelledby="fane-${x.id}" data-menydel="${x.id}" data-modus="${x.modus}">
    <div class="ramme">
      <div class="menydel__topp"><h2>${e(x.tittel)}</h2><p class="menydel__tid">${e(x.tid)}</p></div>
      <p class="ingress">${e(x.ingress)}</p>
      <div class="grupper">
        ${x.grupper.map((g) => `<div class="gruppe"><h3>${e(g.tittel)}</h3><ul>${g.varer.map(vare).join('')}</ul></div>`).join('')}
      </div>
    </div>
  </section>`).join('')}` : `<section class="band"><div class="ramme"><p class="eksempel">Menyen kommer snart. Spør oss gjerne i kassa.</p></div></section>`}
  <section class="band band--flate"><div class="ramme smal"><h2 class="h3">Allergier?</h2><p>Si fra når du bestiller, så hjelper vi deg. Spørsmål om menyen kan du også sende på <a ${L('/kontakt/')}>kontaktsiden</a>.</p></div></section>`;

  // ---------------- HVA SKJER ----------------
  s['hva-skjer'] = `
  ${sidetopp('Hva skjer', 'Julebord, selskaper og kvelder verdt å få med seg.')}
  <section class="band"><div class="ramme smal">${program()}</div></section>
  <section class="band band--flate"><div class="ramme bordband">
    <figure class="bordband__bilde">${bilde('servering', { sizes: '(min-width: 900px) 50vw, 100vw' })}</figure>
    <div><h2>Julebord på BAHA</h2><p class="ingress">Send dato og antall gjester. Du får svar med pris og hvor mange vi har plass til.</p>
      <dl class="liste">
        <div><dt>Pris</dt><dd>${I.tekster.julebord_pris ? e(I.tekster.julebord_pris) : mangler('Pris') || 'Etter avtale'}</dd></div>
        <div><dt>Plass til</dt><dd>${I.tekster.julebord_kapasitet ? e(I.tekster.julebord_kapasitet) : mangler('Kapasitet') || 'Spør oss'}</dd></div>
      </dl>
      <div class="knapper"><a class="knapp knapp--fylt" ${L('/bord-og-selskap/?type=Julebord#skjema')}>Bestill julebord</a></div></div>
  </div></section>`;

  // ---------------- BORD OG SELSKAP ----------------
  s['bord-og-selskap'] = `
  ${sidetopp('Bord og selskap', 'Bord en vanlig onsdag, bursdag med gjengen eller julebord med jobben. Send en forespørsel, så tar vi kontakt.')}
  <section class="band band--tett" id="skjema" aria-labelledby="skjema-t"><div class="ramme skjemaramme">
    <aside class="skjemaside">
      <h2 id="skjema-t" class="h3">Slik bestiller du</h2>
      <ol class="steg">
        <li><strong>Send forespørselen</strong>Dato, tid, antall gjester og ønsker.</li>
        <li><strong>Vi tar kontakt</strong>Vi svarer på telefon eller e-post.</li>
        <li><strong>Bordet er ditt</strong>Bestillingen gjelder når vi har bekreftet den.</li>
      </ol>
      ${K.telefon ? `<p class="ring">Haster det?<a href="tel:${e(tlf(K.telefon))}">${e(K.telefon)}</a></p>` : ''}
      ${I.tekster.aldersgrense ? `<p class="liten">Aldersgrense i baren: ${e(I.tekster.aldersgrense)}.</p>` : ''}
    </aside>
    <form class="skjema" data-skjema="foresporsel" action="/api/foresporsel" method="post" novalidate>
      <fieldset class="valg"><legend>Hva gjelder det?</legend>
        ${['Bord', 'Selskap', 'Julebord'].map((v, i) => `<label><input type="radio" name="type" value="${v}" id="type-${v.toLowerCase()}"${i ? '' : ' checked'}><span>${v}</span></label>`).join('')}
      </fieldset>
      <div class="rad3">
        <div class="felt"><label for="f-dato">Dato</label><input id="f-dato" type="date" name="dato" required></div>
        <div class="felt"><label for="f-tid">Klokkeslett</label><input id="f-tid" type="time" name="klokkeslett" step="900"></div>
        <div class="felt"><label for="f-antall">Antall gjester</label><input id="f-antall" type="number" name="antall" min="1" max="300" inputmode="numeric" required></div>
      </div>
      <div class="felt"><label for="f-navn">Navn</label><input id="f-navn" type="text" name="navn" autocomplete="name" maxlength="100" required></div>
      <div class="rad2">
        <div class="felt"><label for="f-tlf">Telefon</label><input id="f-tlf" type="tel" name="telefon" autocomplete="tel" maxlength="30" required></div>
        <div class="felt"><label for="f-epost">E-post <span class="valgfri">valgfritt</span></label><input id="f-epost" type="email" name="epost" autocomplete="email" maxlength="200"></div>
      </div>
      <div class="felt"><label for="f-melding">Ønsker eller allergier <span class="valgfri">valgfritt</span></label><textarea id="f-melding" name="melding" rows="4" maxlength="1500"></textarea></div>
      <div class="honning" aria-hidden="true"><label for="f-nettside">Nettside</label><input id="f-nettside" type="text" name="nettside" tabindex="-1" autocomplete="off"></div>
      <p class="merknad">Dette er en forespørsel. Bordet er ikke reservert før vi har bekreftet det.</p>
      <p class="skjema__feil" role="alert" hidden></p>
      <button class="knapp knapp--fylt knapp--bred" type="submit">Send forespørsel</button>
      <div class="skjema__svar" role="status" hidden></div>
    </form>
  </div></section>`;

  // ---------------- BESØK ----------------
  const t = I.tekster;
  s.besok = `
  ${sidetopp('Finn oss', `${e(K.gate)}, midt i Fredrikstad sentrum.`, status('status--stor'))}
  <section class="band band--tett"><div class="ramme finn">
    <div>
      <h2 class="h3">Åpningstider</h2>${tidstabell()}
      <p class="liten">Baren stenger kl. 03, altså natt til torsdag, fredag, lørdag og søndag.</p>
    </div>
    <div>
      <figure class="kart">${bilde('kart', { sizes: '(min-width: 900px) 45vw, 100vw' })}<figcaption>© OpenStreetMap</figcaption></figure>
      <p class="adresse">${adresse}</p>
      <p>${e(K.veibeskrivelse)}</p>
      ${veiknapper()}
    </div>
  </div></section>
  <section class="band band--flate"><div class="ramme to-kol">
    <div><h2 class="h3">Kontakt</h2>${kontaktliste()}</div>
    <div><h2 class="h3">Greit å vite</h2>
      <ul class="punkter">
        <li>Ta med gyldig legitimasjon. Vi ber om den i baren.${t.aldersgrense ? ` Aldersgrense: ${e(t.aldersgrense)}.` : P.forh ? ' ' + mangler('Aldersgrense') : ''}</li>
        <li>Vi følger alkoholloven og serverer ikke alkohol til den som er under aldersgrensen eller tydelig beruset.</li>
        ${t.inngang ? `<li>${e(t.inngang)}</li>` : ''}${t.garderobe ? `<li>${e(t.garderobe)}</li>` : ''}
        <li>Trenger du hjelp, eller ser du noe som ikke er greit, si fra til en av de ansatte.</li>
      </ul>
    </div>
  </div></section>`;

  // ---------------- OM ----------------
  s.om = `
  ${sidetopp('Om BAHA', 'Kafé og bar i hovedgata i Fredrikstad.')}
  <section class="band band--tett"><div class="ramme om">
    <div class="om__tekst">
      <p class="ingress">BAHA er kafé hver dag fra 09 til 19, og bar onsdag til lørdag fra 20 til 03. Samme rom, to helt ulike stemninger.</p>
      <p>Egen kokk og baker lager all mat og alle desserter fra bunnen. Etter hvert blir det også DJ og dansegulv i helgene.</p>
      <p>BAHA drives av Bahareh Letnes, som også driver Grand Bar i Halden. God service, trygghet og ansvarlig servering kommer først.</p>
      <div class="knapper"><a class="knapp knapp--fylt" ${L('/bord-og-selskap/#skjema')}>Bestill bord</a><a class="knapp" ${L('/meny/')}>Se menyen</a></div>
    </div>
    <div class="om__bilder">
      <figure>${bilde('lunsj', { sizes: '(min-width: 900px) 25vw, 50vw' })}</figure>
      <figure>${bilde('detalj', { sizes: '(min-width: 900px) 25vw, 50vw' })}</figure>
      <figure>${bilde('kveld', { sizes: '(min-width: 900px) 25vw, 50vw' })}</figure>
    </div>
  </div></section>
  <section class="band band--flate"><div class="ramme smal"><p class="etikett">Søsterstedet</p><h2>Grand Bar i Halden</h2><p>Bar og diskotek på Jernbanetorget 1 i Halden.</p></div></section>`;

  // ---------------- KONTAKT ----------------
  s.kontakt = `
  ${sidetopp('Kontakt', 'Send oss en melding, så svarer vi så raskt vi kan.')}
  <section class="band band--tett"><div class="ramme skjemaramme">
    <aside class="skjemaside">${kontaktliste()}<p>Bord, selskap og julebord: <a ${L('/bord-og-selskap/#skjema')}>send forespørsel her</a>.</p></aside>
    <form class="skjema" data-skjema="kontakt" action="/api/kontakt" method="post" novalidate>
      <div class="felt"><label for="k-navn">Navn</label><input id="k-navn" type="text" name="navn" autocomplete="name" maxlength="100" required></div>
      <div class="felt"><label for="k-svar">Telefon eller e-post</label><input id="k-svar" type="text" name="svar" autocomplete="email" minlength="3" maxlength="200" required></div>
      <div class="felt"><label for="k-melding">Melding</label><textarea id="k-melding" name="melding" rows="6" maxlength="3000" required></textarea></div>
      <div class="honning" aria-hidden="true"><label for="k-nettside">Nettside</label><input id="k-nettside" type="text" name="nettside" tabindex="-1" autocomplete="off"></div>
      <p class="skjema__feil" role="alert" hidden></p>
      <button class="knapp knapp--fylt knapp--bred" type="submit">Send melding</button>
      <div class="skjema__svar" role="status" hidden></div>
    </form>
  </div></section>`;

  // ---------------- PERSONVERN ----------------
  s.personvern = `
  ${sidetopp('Personvern', 'Hva vi samler inn, og hva vi gjør med det.')}
  <section class="band band--tett"><div class="ramme smal brod">
    <h2 class="h3">Skjemaene</h2><p>Når du bestiller bord, selskap eller julebord, eller sender en melding, sender du oss navn, telefon, eventuelt e-post, dato, antall gjester og det du skriver. Vi bruker det bare til å svare deg og bekrefte bestillingen.</p>
    <h2 class="h3">Hvor det havner</h2><p>Henvendelsen går til BAHAs eget system for bestillinger og leses av de ansatte. Den deles ikke med andre. Henvendelser slettes automatisk etter 12 måneder.</p>
    <h2 class="h3">Informasjonskapsler og sporing</h2><p>Nettsiden bruker ingen informasjonskapsler for sporing og ingen analyseverktøy. Skriftene ligger på vår egen server, og kartet er et bilde, så ingen kart- eller skriftleverandør ser besøket ditt. Valget ditt av kafé eller bar på forsiden huskes bare i nettleseren mens fanen er åpen.</p>
    <h2 class="h3">Kontakt</h2><p>Behandlingsansvarlig er ${e(K.firma)} (org.nr. ${e(K.orgnr)}). Spørsmål om personvern, innsyn eller sletting: send oss en melding på <a ${L('/kontakt/')}>kontaktsiden</a>.</p>
  </div></section>`;

  // ---------------- AVKLARINGER (bare forhåndsvisning) ----------------
  s.avklaringer = `
  ${sidetopp('Dette trenger vi', 'Før nettsiden publiseres. Alt legges inn i én fil, innhold/innhold.json.')}
  <section class="band band--tett"><div class="ramme smal brod"><ol class="sjekk">
    <li><strong>Menyen:</strong> varer, priser og allergener. Varene i forhåndsvisningen er eksempler.</li>
    <li><strong>E-post og Instagram.</strong></li>
    <li><strong>Aldersgrense i baren</strong>, og eventuelt inngang og garderobe.</li>
    <li><strong>Julebord:</strong> pris per person, kapasitet og siste dato i år.</li>
    <li><strong>Bilder:</strong> dagslysbilder fra kafeen (morgen og lunsj), et bilde av baren med lys tent, og fra en DJ-kveld. Tre bilder er merket «Plassholder».</li>
    <li><strong>Tekstene i klokka på forsiden:</strong> stemmer de med hvordan dagen faktisk er på BAHA (frokost, lunsj, kake)?</li>
    <li><strong>Logo som vektorfil</strong> (SVG, PDF eller AI) gir skarpere logo.</li>
    <li><strong>Bestillingssystemet:</strong> at mottaket bak /api/foresporsel og /api/kontakt er i drift.</li>
  </ol></div></section>`;
  return s;
}

function ramme(P, innhold, side) {
  const { A, L } = verktøy(P);
  const v = { css: hash('src/stil.css'), js: hash('src/side.js') };
  const nav = ['meny', 'hva-skjer', 'bord-og-selskap', 'besok'].map((id) => SIDER.find((x) => x.id === id));
  const aktiv = (id) => (!P.forh && side?.id === id ? ' aria-current="page"' : '');
  const ld = {
    '@context': 'https://schema.org', '@type': 'BarOrPub', '@id': `${DOMENE}/#sted`, name: 'BAHA', description: 'Kafé hver dag 09–19 og bar onsdag til lørdag 20–03 i Nygaardsgata 45, Fredrikstad.',
    url: `${DOMENE}/`, image: `${DOMENE}/logo/og-image.jpg`, logo: `${DOMENE}/logo/baha-logo.png`, acceptsReservations: true, hasMenu: `${DOMENE}/meny/`,
    ...(K.telefon ? { telephone: K.telefon } : {}),
    address: { '@type': 'PostalAddress', streetAddress: K.gate, postalCode: K.postnr, addressLocality: K.sted, addressCountry: 'NO' },
    geo: { '@type': 'GeoCoordinates', latitude: K.breddegrad, longitude: K.lengdegrad },
    openingHoursSpecification: AP.uke.flatMap((d, i) => ['kafe', 'bar'].filter((k) => d[k]).map((k) => { const [f, t] = d[k].split('–').map((x) => `${x.padStart(2, '0')}:00`); return { '@type': 'OpeningHoursSpecification', dayOfWeek: `https://schema.org/${['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'][i]}`, opens: f, closes: t }; })),
  };
  const tittel = P.forh ? 'BAHA – forslag 2' : side.tittel;
  return `<!doctype html>
<html lang="nb" data-modus="dag">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${e(tittel)}</title>
${P.forh ? '<meta name="claude:search" content="Klikkbart forslag til nettside for en kafé og bar der hele siden skifter fra lys kafé til mørk bar etter klokka. På forsiden drar man i en tidslinje fra morgen til natt, og bilde, farger og tekst skifter. Har meny med allergenfilter, bordbestilling, program og åpningstider med åpent nå.">\n<meta name="robots" content="noindex">' : `<meta name="description" content="${e(side.beskrivelse)}">
<link rel="canonical" href="${DOMENE}${side.sti}">
<meta property="og:type" content="website"><meta property="og:locale" content="nb_NO"><meta property="og:site_name" content="BAHA">
<meta property="og:title" content="${e(side.tittel)}"><meta property="og:description" content="${e(side.beskrivelse)}"><meta property="og:url" content="${DOMENE}${side.sti}">
<meta property="og:image" content="${DOMENE}/logo/og-image.jpg"><meta name="twitter:card" content="summary_large_image">`}
<meta name="theme-color" content="#f3ede3" data-temafarge>
<link rel="icon" href="${A('favicon.ico')}" sizes="48x48">
<link rel="icon" href="${A('favicon-32.png')}" type="image/png" sizes="32x32">
<link rel="apple-touch-icon" href="${A('logo/apple-touch-icon.png')}">
<link rel="preload" href="${A('fonter/fraunces.woff2')}" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="${A('fonter/figtree.woff2')}" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="${A('stil.css')}?v=${v.css}">
<script>(function(){try{var m=sessionStorage.getItem('baha-modus');if(!m){var h=+new Intl.DateTimeFormat('nb-NO',{timeZone:'Europe/Oslo',hour:'numeric',hourCycle:'h23'}).format(new Date());m=h>=3&&h<19?'dag':'kveld'}document.documentElement.dataset.modus=m}catch(e){}})();</script>
${!P.forh && (side.id === 'forside' || side.id === 'besok') ? `<script type="application/ld+json">${JSON.stringify(ld)}</script>` : ''}
</head>
<body${P.forh ? ' data-forh' : ''}>
<a class="hopp" href="#innhold">Hopp til innholdet</a>
${P.forh ? `<p class="forhbanner">Forslag 2 til ny nettside for BAHA. Ikke publisert. <a href="#avklaringer">Dette trenger vi fra dere</a></p>` : ''}
<header class="topp">
  <div class="topp__indre">
    <a class="skilt" ${L('/')} aria-label="BAHA, til forsiden">
      <img class="skilt__hel" src="${A('logo/baha-logo-mork-480.webp')}" srcset="${A('logo/baha-logo-mork-480.webp')} 480w, ${A('logo/baha-logo-mork.webp')} 821w" sizes="200px" width="821" height="291" alt="">
      <img class="skilt__mono" src="${A('logo/baha-monogram.webp')}" width="211" height="290" alt="">
    </a>
    <nav class="hovednav" aria-label="Hovedmeny"><ul>${nav.map((x) => `<li><a ${L(x.sti)} data-nav="${x.id}"${aktiv(x.id)}>${e(x.navn)}</a></li>`).join('')}</ul></nav>
    <a class="topp__meny" ${L('/meny/')}>Meny</a>
    <a class="knapp knapp--fylt knapp--liten topp__bestill" ${L('/bord-og-selskap/#skjema')}>Bestill bord</a>
    <button class="menyknapp" type="button" aria-expanded="false" aria-controls="skuff" aria-label="Åpne navigasjonen"><span></span><span></span></button>
  </div>
</header>
<div class="skuff" id="skuff" hidden>
  <nav aria-label="Navigasjon"><ul>
    ${[{ id: 'forside', sti: '/', navn: 'Forsiden' }, ...nav, SIDER.find((x) => x.id === 'om'), SIDER.find((x) => x.id === 'kontakt')].map((x) => `<li><a ${L(x.sti)} data-nav="${x.id}"${aktiv(x.id)}>${e(x.navn)}</a></li>`).join('')}
  </ul></nav>
  <div class="skuff__fot">
    <p class="status" data-status><span class="status__prikk" aria-hidden="true"></span><span data-status-tekst></span></p>
    <p>${e(K.gate)}, ${e(K.sted)}${K.telefon ? `<br><a href="tel:${e(tlf(K.telefon))}">${e(K.telefon)}</a>` : ''}</p>
  </div>
</div>
<main id="innhold" tabindex="-1">
${innhold}
</main>
<footer class="bunn">
  <div class="ramme bunn__rutenett">
    <div class="bunn__logo"><img src="${A('logo/baha-logo-mork.webp')}" width="821" height="291" alt="BAHA kafé og bar" loading="lazy"></div>
    <div><h2 class="etikett">Besøk</h2><p>${e(K.gate)}<br>${e(K.postnr)} ${e(K.sted)}<br><a href="${e(K.kart_google)}">Veibeskrivelse</a></p>${K.telefon ? `<p><a href="tel:${e(tlf(K.telefon))}">${e(K.telefon)}</a></p>` : ''}</div>
    <div><h2 class="etikett">Åpent</h2><p>Kafé ${e(AP.kort.kafe.toLowerCase())}<br>Bar ${e(AP.kort.bar.toLowerCase())}</p></div>
    <nav aria-label="Bunnmeny"><h2 class="etikett">Sider</h2><ul>${['meny', 'hva-skjer', 'bord-og-selskap', 'besok', 'om', 'kontakt'].map((id) => { const x = SIDER.find((y) => y.id === id); return `<li><a ${L(x.sti)}>${e(x.navn)}</a></li>`; }).join('')}</ul></nav>
  </div>
  <div class="ramme bunn__linje"><p>© ${new Date().getFullYear()} Baha Fredrikstad AS · Org.nr. ${e(K.orgnr)} · Søsterstedet Grand Bar, Halden</p><p><a ${L('/personvern/')}>Personvern</a></p></div>
</footer>
<a class="flytende" ${L('/bord-og-selskap/#skjema')}>Bestill bord</a>
<script type="application/json" id="apningstider">${JSON.stringify(AP.uke.map((d) => ({ kafe: d.kafe, bar: d.bar })))}</script>
<script src="${A('side.js')}?v=${v.js}" defer></script>
</body>
</html>
`;
}

const kopier = (fra, til) => fs.cpSync(path.join(ROT, fra), til, { recursive: true });
function grunn(ut) {
  fs.rmSync(ut, { recursive: true, force: true });
  fs.mkdirSync(ut, { recursive: true });
  kopier('public', ut);
  for (const f of ['stil.css', 'side.js']) fs.copyFileSync(path.join(ROT, 'src', f), path.join(ut, f));
}
{
  const ut = path.join(ROT, 'dist'); grunn(ut);
  const s = sider({ forh: false });
  for (const x of SIDER) { fs.mkdirSync(path.join(ut, x.sti), { recursive: true }); fs.writeFileSync(path.join(ut, x.sti, 'index.html'), ramme({ forh: false }, s[x.id], x)); }
  fs.writeFileSync(path.join(ut, 'robots.txt'), `User-agent: *\nAllow: /\nSitemap: ${DOMENE}/sitemap.xml\n`);
  fs.writeFileSync(path.join(ut, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${SIDER.map((x) => `  <url><loc>${DOMENE}${x.sti}</loc></url>`).join('\n')}\n</urlset>\n`);
  console.log('dist/ ferdig');
}
{
  const ut = path.join(ROT, 'forhandsvisning'); grunn(ut);
  const s = sider({ forh: true });
  const alle = [...SIDER, { id: 'avklaringer', tittel: 'Dette trenger vi – BAHA' }];
  fs.writeFileSync(path.join(ut, 'index.html'), ramme({ forh: true }, alle.map((x) => `<div class="side" id="${x.id}" data-tittel="${e(x.tittel)}"${x.id === 'forside' ? '' : ' hidden'}>${s[x.id]}</div>`).join('\n'), null));
  console.log('forhandsvisning/ ferdig');
}
