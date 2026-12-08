// BAHA – bygger nettsiden fra innhold/innhold.json.
//   node bygg.mjs   →  dist/               (ekte nettside, samme adresser som i dag)
//                      forhandsvisning/    (én klikkbar fil med alle sidene, for godkjenning)
// Ingen avhengigheter; krever Node 18+.

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const ROT = path.dirname(new URL(import.meta.url).pathname);
const I = JSON.parse(fs.readFileSync(path.join(ROT, 'innhold/innhold.json'), 'utf8'));
const DOMENE = 'https://bahafredrikstad.no';
const K = I.kontakt;

const e = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const idag = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const hash = (f) => crypto.createHash('sha1').update(fs.readFileSync(path.join(ROT, f))).digest('hex').slice(0, 8);

// Sidene og adressene deres (samme som dagens nettside)
const SIDER = [
  { id: 'forside', sti: '/', tittel: 'BAHA – kafé og bar i Nygaardsgata, Fredrikstad', beskrivelse: 'BAHA i Nygaardsgata 45 i Fredrikstad sentrum: kafé på dagen, bar onsdag til lørdag fra kl. 20 og etter hvert DJ og dansegulv i helgene. Se menyen eller bestill bord.' },
  { id: 'meny', sti: '/meny/', navn: 'Meny', tittel: 'Meny – BAHA kafé og bar, Fredrikstad', beskrivelse: 'Kafémeny og drikkekart for BAHA i Nygaardsgata 45, Fredrikstad. Kaffe, mat og desserter fra eget kjøkken, og cocktails, vin og øl om kvelden.' },
  { id: 'hva-skjer', sti: '/hva-skjer/', navn: 'Hva skjer', tittel: 'Hva skjer på BAHA – Fredrikstad', beskrivelse: 'Julebord, selskap, DJ og det som skjer på BAHA i Nygaardsgata 45, Fredrikstad.' },
  { id: 'besok', sti: '/besok/', navn: 'Besøk oss', tittel: 'Besøk BAHA – Nygaardsgata 45, Fredrikstad', beskrivelse: 'Adresse, kart, veibeskrivelse og åpningstider for BAHA kafé og bar i Nygaardsgata 45, Fredrikstad sentrum.' },
  { id: 'om', sti: '/om/', navn: 'Om BAHA', tittel: 'Om BAHA – kafé og bar i Fredrikstad', beskrivelse: 'BAHA er kafé og bar i Nygaardsgata 45 i Fredrikstad, fra samme eier som Grand Bar i Halden. Egen kokk og baker lager alt fra bunnen.' },
  { id: 'bord-og-selskap', sti: '/bord-og-selskap/', navn: 'Bord og selskap', tittel: 'Bestill bord, selskap og julebord – BAHA, Fredrikstad', beskrivelse: 'Send forespørsel om bord, selskap eller julebord på BAHA i Nygaardsgata 45, Fredrikstad. Vi bekrefter på telefon eller e-post.' },
  { id: 'kontakt', sti: '/kontakt/', navn: 'Kontakt', tittel: 'Kontakt BAHA – Fredrikstad', beskrivelse: 'Kontakt BAHA kafé og bar i Nygaardsgata 45, Fredrikstad.' },
  { id: 'personvern', sti: '/personvern/', navn: 'Personvern', tittel: 'Personvern – BAHA, Fredrikstad', beskrivelse: 'Hvordan BAHA behandler opplysningene du sender oss.' },
];
const ANKER = { kafe: 'meny', bar: 'meny', skjema: 'bord-og-selskap' };

function lagSider(P) {
  // P: { forh: bool }  – forhåndsvisning bruker #lenker og relative filstier
  const A = (f) => (P.forh ? f : '/' + f);
  const L = (href) => {
    if (!P.forh) return `href="${e(href)}"`;
    const u = new URL(href, DOMENE);
    if (u.origin !== DOMENE) return `href="${e(href)}"`;
    const type = u.searchParams.get('type');
    const side = SIDER.find((s) => s.sti === u.pathname);
    const mål = u.hash ? u.hash.slice(1) : side ? side.id : 'forside';
    return `href="#${mål}"${type ? ` data-type="${e(type)}"` : ''}`;
  };
  const mangler = (t) => (P.forh ? `<span class="mangler" title="Må bekreftes før publisering">${e(t)} må bekreftes</span>` : '');
  const ex = (s) => (s ? `<span class="eksempelmerke">Eksempel</span>` : '');

  const bilde = (nøkkel, { sizes = '100vw', kl = '', ivrig = false } = {}) => {
    const b = I.bilder[nøkkel];
    const har1600 = fs.existsSync(path.join(ROT, `public/bilder/${b.fil}-1600.webp`));
    const srcset = `${A(`bilder/${b.fil}-1024.webp`)} 1024w${har1600 ? `, ${A(`bilder/${b.fil}-1600.webp`)} 1600w` : ''}`;
    const img = `<img class="${kl}" src="${A(`bilder/${b.fil}-1024.webp`)}" srcset="${srcset}" sizes="${sizes}" width="${b.b}" height="${b.h}" alt="${e(b.alt)}" ${ivrig ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async">`;
    return P.forh && b.plassholder ? `<span class="ph-ramme">${img}<span class="ph">Plassholderbilde, bytt med eget foto</span></span>` : img;
  };

  const pil = '<svg class="pil" viewBox="0 0 20 20" aria-hidden="true"><path d="M4 10h11m-4-4 4 4-4 4" fill="none" stroke="currentColor" stroke-width="1.4"/></svg>';
  const adresse = `${e(K.gate)}, ${e(K.postnr)} ${e(K.sted)}`;

  const tider = (stor = false) => {
    const ap = I.apningstider;
    if (ap.bekreftet) {
      return `<table class="tider tider--uke${stor ? ' tider--stor' : ''}"><thead><tr><th scope="col">Dag</th><th scope="col">Kafé</th><th scope="col">Bar</th></tr></thead><tbody>${ap.uke.map((d) => `<tr><th scope="row">${e(d.dag)}</th><td>${d.kafe ? e(d.kafe) : 'Stengt'}</td><td>${d.bar ? e(d.bar) : '–'}</td></tr>`).join('')}</tbody></table>
      ${ap.merknad ? `<p class="liten">${e(ap.merknad)}</p>` : ''}`;
    }
    return `<dl class="tider${stor ? ' tider--stor' : ''}">${ap.kort.map((t) => `<div><dt>${e(t.navn)}</dt><dd>${e(t.tid)}</dd></div>`).join('')}</dl>
      <p class="liten">${e(ap.merknad)}${P.forh ? ' ' + mangler('Ukeoversikten') : ''}</p>`;
  };

  const kontaktlinjer = () => `
    <ul class="kontaktliste">
      <li><span class="kl">Adresse</span><span>${adresse}</span></li>
      ${K.kontaktperson ? `<li><span class="kl">Kontakt</span><span>${e(K.kontaktperson)}</span></li>` : ''}
      <li><span class="kl">Telefon</span>${K.telefon ? `<a href="tel:${e(K.telefon.replace(/\s/g, ''))}">${e(K.telefon)}</a>` : mangler('Telefon')}</li>
      <li><span class="kl">E-post</span>${K.epost ? `<a href="mailto:${e(K.epost)}">${e(K.epost)}</a>` : mangler('E-post')}</li>
      <li><span class="kl">Instagram</span>${K.instagram ? `<a href="https://www.instagram.com/${e(K.instagram.replace('@', ''))}/">@${e(K.instagram.replace('@', ''))}</a>` : mangler('Instagram')}</li>
    </ul>`.replace(/<li><span class="kl">[^<]+<\/span><\/li>/g, '');

  // Arrangementer: datofestede skjules av side.js når de er passert, og av byggingen.
  const arr = () => {
    const d = idag();
    const aktive = I.arrangementer.filter((a) => !a.til || a.til >= d);
    const kort = aktive.map((a) => `
      <li class="arr" data-til="${e(a.til || '')}">
        <p class="arr__dato">${e(a.dato_tekst)}</p>
        <div><h3>${e(a.tittel)}</h3><p>${e(a.tekst)}</p>${a.lenke ? `<a class="lenke" ${L(a.lenke)}>${e(a.lenketekst || 'Les mer')} ${pil}</a>` : ''}</div>
      </li>`).join('');
    const kommer = I.kommer.map((a) => `
      <li class="arr arr--kommer">
        <p class="arr__dato">Etter hvert</p>
        <div><h3>${e(a.tittel)}</h3><p>${e(a.tekst)}</p></div>
      </li>`).join('');
    return `<ul class="arrliste" data-arrangementer>${kort}${kommer}</ul>
      <div class="tomt" ${aktive.length + I.kommer.length ? 'hidden' : ''} data-tomt>
        <h3>Ingen arrangementer lagt ut akkurat nå</h3>
        <p>Baren er åpen ${e(I.apningstider.kort[1]?.tid || '')}. Vil du feire noe? Vi tar imot selskaper hele året.</p>
        <a class="lenke" ${L('/bord-og-selskap/?type=Selskap#skjema')}>Send forespørsel om selskap ${pil}</a>
      </div>`;
  };

  const sidehode = (tittel, ingress, bildeNøkkel) => `
    <header class="sidehode${bildeNøkkel ? ' sidehode--bilde' : ''}">
      ${bildeNøkkel ? `<div class="sidehode__bilde">${bilde(bildeNøkkel, { sizes: '100vw', ivrig: true })}</div>` : ''}
      <div class="ramme sidehode__tekst"><h1>${tittel}</h1>${ingress ? `<p class="ingress">${ingress}</p>` : ''}</div>
    </header>`;

  const ALLERGENER = { gluten: 'gluten', melk: 'melk', egg: 'egg', skalldyr: 'skalldyr', bløtdyr: 'bløtdyr', fisk: 'fisk', peanøtter: 'peanøtter', nøtter: 'nøtter', soya: 'soya', selleri: 'selleri', sennep: 'sennep', sesam: 'sesam', sulfitt: 'sulfitt', lupin: 'lupin' };

  const s = {};

  // ---------- FORSIDE ----------
  s.forside = `
  <section class="helt" aria-labelledby="helt-tittel">
    <picture class="helt__bilde">
      <source media="(min-width: 760px)" srcset="${A(`bilder/${I.bilder.forside_bred.fil}-1024.webp`)} 1024w, ${A(`bilder/${I.bilder.forside_bred.fil}-1600.webp`)} 1600w" sizes="100vw" width="${I.bilder.forside_bred.b}" height="${I.bilder.forside_bred.h}">
      ${bilde('forside_mobil', { ivrig: true })}
    </picture>
    <div class="helt__innhold ramme">
      <img class="helt__logo" src="${A('logo/baha-logo-mork.webp')}" width="821" height="291" alt="">
      <h1 id="helt-tittel">Fra første kopp til siste dans</h1>
      <p class="helt__ingress">Kafé på dagen og bar om kvelden, midt i Nygaardsgata i Fredrikstad.</p>
      <div class="knapper">
        <a class="knapp knapp--gull" ${L('/bord-og-selskap/#skjema')}>Bestill bord</a>
        <a class="knapp knapp--linje" ${L('/meny/')}>Se menyen</a>
      </div>
      <dl class="helt__tider">${I.apningstider.kort.map((t) => `<div><dt>${e(t.navn)}</dt><dd>${e(t.tid)}</dd></div>`).join('')}</dl>
    </div>
  </section>

  <section class="stemning stemning--dag" aria-labelledby="dag-t">
    <div class="ramme stemning__rutenett">
      <figure class="stemning__bilde gullramme">${bilde('dag', { sizes: '(min-width: 900px) 55vw, 100vw' })}</figure>
      <div class="stemning__tekst">
        <p class="klokke">09<span>til</span>19</p>
        <h2 id="dag-t">Kafé</h2>
        <p>Hver dag fra 09 til 19. Kaffe, te og bakst, med mat og desserter fra eget kjøkken. Egen kokk og baker lager alt fra bunnen. Sett deg i en fløyelsstol ved vinduet og bli så lenge du vil.</p>
        <a class="lenke" ${L('/meny/#kafe')}>Se kafémenyen ${pil}</a>
      </div>
    </div>
  </section>

  <section class="stemning stemning--kveld" aria-labelledby="kveld-t">
    <div class="ramme stemning__rutenett stemning__rutenett--snu">
      <figure class="stemning__bilde gullramme">${bilde('kveld', { sizes: '(min-width: 900px) 45vw, 100vw' })}</figure>
      <div class="stemning__tekst">
        <p class="klokke">20<span>til</span>03</p>
        <h2 id="kveld-t">Bar</h2>
        <p>Onsdag til lørdag fra kl. 20 tenner vi lysene og blir bar, helt til kl. 03. Cocktails, vin og øl, og et ordentlig alkoholfritt utvalg.</p>
        <a class="lenke" ${L('/meny/#bar')}>Se drikkekartet ${pil}</a>
      </div>
    </div>
  </section>

  <section class="stemning stemning--natt" aria-labelledby="natt-t">
    <figure class="natt__bilde">${bilde('natt', { sizes: '100vw' })}</figure>
    <div class="ramme natt__tekst">
      <p class="klokke"><span>sent</span></p>
      <h2 id="natt-t">DJ og dansegulv</h2>
      <p>Senere på kvelden i helgene skrur vi opp musikken. Vi sier fra under Hva skjer når det starter.</p>
      <a class="lenke" ${L('/hva-skjer/')}>Hva skjer ${pil}</a>
    </div>
  </section>

  <section class="band band--koks" aria-labelledby="skjer-t">
    <div class="ramme to-kol">
      <div><h2 id="skjer-t">Hva skjer</h2><p class="ingress">Julebord, selskap og det som skjer på BAHA.</p><a class="lenke" ${L('/hva-skjer/')}>Hele programmet ${pil}</a></div>
      <div>${arr()}</div>
    </div>
  </section>

  <section class="band" aria-labelledby="bord-t">
    <div class="ramme">
      <div class="bordinngang">
        <div class="bordinngang__tekst">
          <h2 id="bord-t">Bord, selskap og julebord</h2>
          <p class="ingress">Send oss en forespørsel med dato og antall gjester. Bestillingen gjelder når vi har bekreftet den på telefon eller e-post.</p>
          <div class="knapper"><a class="knapp knapp--gull" ${L('/bord-og-selskap/#skjema')}>Bestill bord</a><a class="knapp knapp--linje" ${L('/bord-og-selskap/?type=Julebord#skjema')}>Bestill julebord</a></div>
        </div>
        <figure class="bordinngang__bilde gullramme">${bilde('detalj', { sizes: '(min-width: 900px) 30vw, 60vw' })}</figure>
      </div>
    </div>
  </section>

  <section class="band band--koks" aria-labelledby="besok-t">
    <div class="ramme besok">
      <figure class="kart gullramme">${bilde('kart', { sizes: '(min-width: 900px) 55vw, 100vw' })}<figcaption>© OpenStreetMap</figcaption></figure>
      <div>
        <h2 id="besok-t">Finn oss</h2>
        <p class="stor">${e(K.gate)}, ${e(K.sted)}</p>
        <p>${e(K.veibeskrivelse)}</p>
        <div class="knapper"><a class="knapp knapp--gull" href="${e(K.kartlenke)}">Veibeskrivelse</a><a class="knapp knapp--linje" ${L('/besok/')}>Åpningstider</a></div>
        <h3 class="smal">Åpningstider</h3><dl class="tider">${I.apningstider.kort.map((t) => `<div><dt>${e(t.navn)}</dt><dd>${e(t.tid)}</dd></div>`).join('')}</dl>
      </div>
    </div>
  </section>`;

  // ---------- MENY ----------
  const vare = (v) => `
    <li class="vare">
      <div class="vare__linje"><h4>${e(v.navn)}</h4><span class="vare__prikker" aria-hidden="true"></span><span class="vare__pris">${e(v.pris)}</span></div>
      ${v.beskrivelse ? `<p class="vare__besk">${e(v.beskrivelse)}</p>` : ''}
      ${v.allergener?.length ? `<p class="vare__allergener"><span class="skjult">Allergener: </span>${v.allergener.map((a) => e(ALLERGENER[a] || a)).join(', ')}</p>` : ''}
    </li>`;
  const M = I.meny;
  s.meny = `
  ${sidehode('Meny', 'Kafé hver dag 09–19. Bar onsdag til lørdag 20–03. Priser i kroner.')}
  ${(!M.eksempel || P.forh) ? `<nav class="faner" aria-label="Velg meny"><div class="ramme faner__indre">${M.seksjoner.map((x) => `<a ${L(`/meny/#${x.id}`)} data-fane="${x.id}">${e(x.tittel)}<span>${e(x.tid)}</span></a>`).join('')}</div></nav>` : ''}
  ${M.eksempel && P.forh ? `<div class="ramme"><p class="eksempelinfo">Varene og prisene under viser bare hvordan menyen blir seende ut. Dagens nettside har ingen bekreftet meny ennå, så de må byttes med BAHAs egne.</p></div>` : ''}
  ${M.eksempel && !P.forh ? `<div class="ramme"><p class="eksempelinfo">Menyen kommer snart.</p></div>` : ''}
  ${(!M.eksempel || P.forh) ? M.seksjoner.map((x, i) => `
  <section class="menyseksjon${i % 2 ? ' band--koks' : ''}" id="${x.id}" aria-labelledby="${x.id}-t">
    <div class="ramme menyseksjon__rutenett">
      <div class="menyseksjon__hode">
        <p class="klokke klokke--liten">${e(x.tid)}</p>
        <h2 id="${x.id}-t">${e(x.tittel)}</h2>
        <p class="ingress">${e(x.ingress)}</p>
        <figure class="menyseksjon__bilde gullramme">${bilde(i ? 'bar' : 'kaffe', { sizes: '(min-width: 900px) 30vw, 1px' })}</figure>
      </div>
      <div class="menyseksjon__grupper">
        ${x.grupper.map((g) => `<div class="gruppe"><h3>${e(g.tittel)} ${ex(M.eksempel)}</h3><ul class="varer">${g.varer.map(vare).join('')}</ul></div>`).join('')}
        ${x.id === 'bar' ? `<p class="liten">${e(M.bar_merknad)}</p>` : ''}
      </div>
    </div>
  </section>`).join('') : ''}
  <section class="band"><div class="ramme smalt"><h2 class="h3">Allergener</h2><p>${e(M.allergener_info)} Spørsmål om menyen kan du også sende oss på <a ${L('/kontakt/')}>kontaktsiden</a>.</p></div></section>`;

  // ---------- HVA SKJER ----------
  s['hva-skjer'] = `
  ${sidehode('Hva skjer', 'Julebord, selskap og det som skjer på BAHA.')}
  <section class="band"><div class="ramme smalt">${arr()}</div></section>
  <section class="band band--koks" aria-labelledby="jul-t">
    <div class="ramme bordinngang">
      <div class="bordinngang__tekst">
        <h2 id="jul-t">Julebord på BAHA</h2>
        <p class="ingress">Send dato og antall gjester. Du får svar med pris og hvor mange vi har plass til.</p>
        <dl class="fakta">
          <div><dt>Pris</dt><dd>${I.tekster.julebord_pris ? e(I.tekster.julebord_pris) : mangler('Pris') || 'Etter avtale'}</dd></div>
          <div><dt>Plass til</dt><dd>${I.tekster.julebord_kapasitet ? e(I.tekster.julebord_kapasitet) : mangler('Kapasitet') || 'Spør oss'}</dd></div>
        </dl>
        <div class="knapper"><a class="knapp knapp--gull" ${L('/bord-og-selskap/?type=Julebord#skjema')}>Bestill julebord</a></div>
      </div>
      <figure class="bordinngang__bilde gullramme">${bilde('servering', { sizes: '(min-width: 900px) 30vw, 60vw' })}</figure>
    </div>
  </section>`;

  // ---------- BESØK ----------
  const t = I.tekster;
  s.besok = `
  ${sidehode('Besøk oss', `${e(K.gate)}, midt i Fredrikstad sentrum.`)}
  <section class="band"><div class="ramme besok">
    <figure class="kart gullramme">${bilde('kart', { sizes: '(min-width: 900px) 55vw, 100vw' })}<figcaption>© OpenStreetMap</figcaption></figure>
    <div>
      <h2>Adresse</h2>
      <p class="stor">${adresse}</p>
      <p>${e(K.veibeskrivelse)}</p>
      <div class="knapper"><a class="knapp knapp--gull" href="${e(K.kartlenke)}">Veibeskrivelse</a><a class="knapp knapp--linje" ${L('/bord-og-selskap/#skjema')}>Bestill bord</a></div>
    </div>
  </div></section>
  <section class="band band--koks"><div class="ramme tre-kol">
    <div><h2 class="h3">Åpningstider</h2>${tider(true)}</div>
    <div><h2 class="h3">Kontakt</h2>${kontaktlinjer()}</div>
    <div><h2 class="h3">Før du kommer</h2>
      <ul class="info">
        <li><strong>Legitimasjon.</strong> Ta med gyldig legitimasjon. Vi ber om den i baren.${t.aldersgrense ? ` Aldersgrense: ${e(t.aldersgrense)}.` : ' ' + mangler('Aldersgrensen')}</li>
        <li><strong>Ansvarlig servering.</strong> Vi følger alkoholloven og serverer ikke alkohol til den som er under aldersgrensen eller tydelig beruset.</li>
        ${t.inngang ? `<li><strong>Inngang.</strong> ${e(t.inngang)}</li>` : P.forh ? `<li><strong>Inngang.</strong> ${mangler('Informasjon om inngang')}</li>` : ''}
        ${t.garderobe ? `<li><strong>Garderobe.</strong> ${e(t.garderobe)}</li>` : P.forh ? `<li><strong>Garderobe.</strong> ${mangler('Informasjon om garderobe')}</li>` : ''}
        <li><strong>Trygghet.</strong> Trenger du hjelp, eller ser du noe som ikke er greit, si fra til en av de ansatte.</li>
      </ul>
    </div>
  </div></section>`;

  // ---------- OM ----------
  s.om = `
  ${sidehode('Om BAHA', 'Kafé og bar i Nygaardsgata 45 i Fredrikstad.', 'servering')}
  <section class="band"><div class="ramme to-kol">
    <div class="brodtekst">
      <p class="ingress">BAHA er kafé og bar i hovedgata i Fredrikstad sentrum. Kafé hver dag fra 09 til 19, og bar onsdag til lørdag fra 20 til 03.</p>
      <p>Egen kokk og baker lager all mat og alle desserter fra bunnen. Etter hvert blir det også DJ og dansegulv i helgene.</p>
      <p>BAHA drives av Bahareh Letnes, som også driver Grand Bar i Halden. God service, trygghet og ansvarlig servering kommer først.</p>
      <div class="knapper"><a class="knapp knapp--gull" ${L('/bord-og-selskap/#skjema')}>Bestill bord</a><a class="knapp knapp--linje" ${L('/meny/')}>Se menyen</a></div>
    </div>
    <div class="galleri">
      <figure class="gullramme">${bilde('forside_mobil', { sizes: '(min-width: 900px) 25vw, 50vw' })}</figure>
      <figure class="gullramme">${bilde('kveld', { sizes: '(min-width: 900px) 25vw, 50vw' })}</figure>
    </div>
  </div></section>
  <section class="band band--koks"><div class="ramme smalt søster">
    <p class="klokke klokke--liten">Søsterstedet</p>
    <h2>Grand Bar i Halden</h2>
    <p>Bar og diskotek på Jernbanetorget 1 i Halden.</p>
  </div></section>`;

  // ---------- BORD OG SELSKAP ----------
  s['bord-og-selskap'] = `
  ${sidehode('Bord og selskap', 'Bestill bord, selskap eller julebord. Du sender en forespørsel, og vi bekrefter på telefon eller e-post.')}
  <section class="band band--tett"><div class="ramme tre-kort">
    <a class="kort" ${L('/bord-og-selskap/?type=Bord#skjema')}><h2 class="h3">Bord</h2><p>Bord i kafeen eller baren.</p><span class="lenke">Bestill bord ${pil}</span></a>
    <a class="kort" ${L('/bord-og-selskap/?type=Selskap#skjema')}><h2 class="h3">Selskap</h2><p>Bursdag, jubileum eller firmafest. Vi setter opp et forslag ut fra antall gjester.</p><span class="lenke">Bestill selskap ${pil}</span></a>
    <a class="kort" ${L('/bord-og-selskap/?type=Julebord#skjema')}><h2 class="h3">Julebord</h2><p>Julebord i desember, med jobben eller vennegjengen.${I.tekster.julebord_pris ? ` Pris: ${e(I.tekster.julebord_pris)}.` : ''}${I.tekster.julebord_kapasitet ? ` Plass til ${e(I.tekster.julebord_kapasitet)}.` : ''}</p><span class="lenke">Bestill julebord ${pil}</span></a>
  </div></section>
  <section class="band band--koks" id="skjema" aria-labelledby="skjema-t"><div class="ramme skjemarutenett">
    <div class="skjemainfo">
      <h2 id="skjema-t">Send forespørsel</h2>
      <ol class="steg">
        <li><strong>Du sender forespørselen</strong>Dato, klokkeslett, antall gjester og eventuelle ønsker.</li>
        <li><strong>Vi bekrefter</strong>Bestillingen gjelder først når vi har bekreftet den på telefon eller e-post.</li>
      </ol>
      ${K.telefon ? `<p>Haster det? Ring oss på <a href="tel:${e(K.telefon.replace(/\s/g, ''))}">${e(K.telefon)}</a>.</p>` : ''}
      ${I.tekster.aldersgrense ? `<p class="liten">Aldersgrense: ${e(I.tekster.aldersgrense)}.</p>` : ''}
    </div>
    <form class="skjema" data-skjema="foresporsel" action="/api/foresporsel" method="post" novalidate>
      <fieldset class="valg"><legend>Hva gjelder det?</legend>
        ${['Bord', 'Selskap', 'Julebord'].map((v, i) => `<label><input type="radio" name="type" value="${v}" id="type-${v.toLowerCase()}"${i ? '' : ' checked'}><span>${v}</span></label>`).join('')}
      </fieldset>
      <div class="felt-rad">
        <div class="felt"><label for="f-dato">Dato</label><input id="f-dato" type="date" name="dato" required></div>
        <div class="felt"><label for="f-tid">Klokkeslett</label><input id="f-tid" type="time" name="klokkeslett" step="900"></div>
        <div class="felt"><label for="f-antall">Antall gjester</label><input id="f-antall" type="number" name="antall" min="1" max="300" step="1" inputmode="numeric" required></div>
      </div>
      <div class="felt"><label for="f-navn">Navn</label><input id="f-navn" type="text" name="navn" autocomplete="name" maxlength="100" required></div>
      <div class="felt-rad felt-rad--to">
        <div class="felt"><label for="f-tlf">Telefon</label><input id="f-tlf" type="tel" name="telefon" autocomplete="tel" maxlength="30" required></div>
        <div class="felt"><label for="f-epost">E-post <span class="valgfri">(valgfritt)</span></label><input id="f-epost" type="email" name="epost" autocomplete="email" maxlength="200"></div>
      </div>
      <div class="felt"><label for="f-melding">Melding <span class="valgfri">(valgfritt)</span></label><textarea id="f-melding" name="melding" rows="4" maxlength="1500" placeholder="Allergier, anledning, ønsker"></textarea></div>
      <div class="honning" aria-hidden="true"><label for="f-nettside">Nettside</label><input id="f-nettside" type="text" name="nettside" tabindex="-1" autocomplete="off"></div>
      <p class="merknad">Dette er en forespørsel. Den er ikke bekreftet før du hører fra oss.</p>
      <p class="skjema__feil" role="alert" hidden></p>
      <button class="knapp knapp--gull knapp--bred" type="submit">Send forespørsel</button>
      <div class="skjema__svar" role="status" hidden></div>
    </form>
  </div></section>`;

  // ---------- KONTAKT ----------
  s.kontakt = `
  ${sidehode('Kontakt', 'Send oss en melding, så svarer vi så raskt vi kan.')}
  <section class="band band--koks"><div class="ramme skjemarutenett">
    <div class="skjemainfo"><h2 class="h3">BAHA</h2>${kontaktlinjer()}<p>Bord, selskap og julebord: <a ${L('/bord-og-selskap/#skjema')}>send forespørsel her</a>.</p></div>
    <form class="skjema" data-skjema="kontakt" action="/api/kontakt" method="post" novalidate>
      <div class="felt"><label for="k-navn">Navn</label><input id="k-navn" type="text" name="navn" autocomplete="name" maxlength="100" required></div>
      <div class="felt"><label for="k-svar">Telefon eller e-post</label><input id="k-svar" type="text" name="svar" autocomplete="email" minlength="3" maxlength="200" required></div>
      <div class="felt"><label for="k-melding">Melding</label><textarea id="k-melding" name="melding" rows="6" maxlength="3000" required></textarea></div>
      <div class="honning" aria-hidden="true"><label for="k-nettside">Nettside</label><input id="k-nettside" type="text" name="nettside" tabindex="-1" autocomplete="off"></div>
      <p class="skjema__feil" role="alert" hidden></p>
      <button class="knapp knapp--gull knapp--bred" type="submit">Send melding</button>
      <div class="skjema__svar" role="status" hidden></div>
    </form>
  </div></section>`;

  // ---------- PERSONVERN ----------
  s.personvern = `
  ${sidehode('Personvern', 'Hva vi samler inn, og hva vi gjør med det.')}
  <section class="band"><div class="ramme smalt brodtekst">
    <h2 class="h3">Skjemaene</h2>
    <p>Når du bestiller bord, selskap eller julebord, eller sender en melding, sender du oss navn, telefon, eventuelt e-post, dato, antall gjester og det du skriver. Vi bruker det bare til å svare deg og bekrefte bestillingen.</p>
    <h2 class="h3">Hvor det havner</h2>
    <p>Henvendelsen går til BAHAs eget system for bestillinger og leses av de ansatte. Den deles ikke med andre. Henvendelser slettes automatisk etter 12 måneder.</p>
    <h2 class="h3">Informasjonskapsler og sporing</h2>
    <p>Nettsiden bruker ingen informasjonskapsler for sporing og ingen analyseverktøy. Skriftene ligger på vår egen server, og kartet er et bilde, så ingen kart- eller skriftleverandør ser besøket ditt.</p>
    <h2 class="h3">Kontakt</h2>
    <p>Behandlingsansvarlig er ${e(K.firma)} (org.nr. ${e(K.orgnr)}). Spørsmål om personvern, innsyn eller sletting: send oss en melding på <a ${L('/kontakt/')}>kontaktsiden</a>.</p>
  </div></section>`;

  // ---------- AVKLARINGER (bare i forhåndsvisningen) ----------
  s.avklaringer = `
  ${sidehode('Dette må avklares', 'Før nettsiden publiseres, trenger vi disse opplysningene fra BAHA. Alt legges inn i én fil (innhold/innhold.json).')}
  <section class="band"><div class="ramme smalt brodtekst">
    <ol class="sjekk">
      <li><strong>Menyen.</strong> Varer, priser og allergener. Varene i forhåndsvisningen er eksempler.</li>
      <li><strong>E-post og Instagram.</strong> Feltene er tomme på dagens side. Telefon er lagt inn.</li>
      <li><strong>Aldersgrense i baren,</strong> og eventuelt informasjon om inngang og garderobe.</li>
      <li><strong>Julebord:</strong> pris per person, hvor mange dere har plass til, og siste dato i år.</li>
      <li><strong>Bilder.</strong> Fire stemningsbilder (kaffekopp, stearinlys, diskokule, plate) er merket som plassholdere. Egne bilder fra baren om kvelden og fra en DJ-kveld vil løfte siden mest. Flere av dagens foto har julepynt og bør suppleres med bilder uten.</li>
      <li><strong>Logoen.</strong> Laget fra IMG_9487.jpeg. En vektorfil (SVG, PDF eller AI) fra designeren gir skarpere logo og favicon.</li>
      <li><strong>Bestillingene.</strong> Skjemaene sender til samme adresse som i dag (/api/foresporsel og /api/kontakt). Bekreft at mottakssystemet er i drift, og hvem som svarer på forespørslene.</li>
      <li><strong>Grand Bar i Halden.</strong> Skal vi lenke til en nettside eller Instagram?</li>
      <li><strong>Personvern.</strong> Teksten om påmelding til åpningsvarsel er fjernet fordi skjemaet ikke lenger finnes. Bekreft at det stemmer.</li>
    </ol>
  </div></section>`;

  return s;
}

// ---------- RAMME RUNDT SIDENE ----------
function ramme(P, innhold, side) {
  const A = (f) => (P.forh ? f : '/' + f);
  const L = (href) => {
    if (!P.forh) return `href="${e(href)}"`;
    const u = new URL(href, DOMENE);
    const type = u.searchParams.get('type');
    const s = SIDER.find((x) => x.sti === u.pathname);
    return `href="#${u.hash ? u.hash.slice(1) : s ? s.id : 'forside'}"${type ? ` data-type="${e(type)}"` : ''}`;
  };
  const nav = ['meny', 'hva-skjer', 'besok', 'om'].map((id) => SIDER.find((s) => s.id === id));
  const aktiv = (id) => (!P.forh && side?.id === id ? ' aria-current="page"' : '');
  const v = { css: hash('src/stil.css'), js: hash('src/side.js') };
  const ap = I.apningstider;
  const ld = {
    '@context': 'https://schema.org', '@type': 'BarOrPub', '@id': `${DOMENE}/#sted`, name: 'BAHA', description: 'Kafé hver dag 09–19 og bar onsdag til lørdag 20–03 i Nygaardsgata 45, Fredrikstad.',
    url: `${DOMENE}/`, image: `${DOMENE}/logo/og-image.jpg`, logo: `${DOMENE}/logo/baha-logo.png`, servesCuisine: 'Kafé', acceptsReservations: true, hasMenu: `${DOMENE}/meny/`,
    address: { '@type': 'PostalAddress', streetAddress: I.kontakt.gate, postalCode: I.kontakt.postnr, addressLocality: I.kontakt.sted, addressCountry: 'NO' },
    geo: { '@type': 'GeoCoordinates', latitude: I.kontakt.breddegrad, longitude: I.kontakt.lengdegrad },
    ...(I.kontakt.telefon ? { telephone: I.kontakt.telefon } : {}),
    ...(I.kontakt.instagram ? { sameAs: [`https://www.instagram.com/${I.kontakt.instagram.replace('@', '')}/`] } : {}),
    ...(ap.bekreftet ? { openingHoursSpecification: ap.uke.flatMap((d, i) => ['kafe', 'bar'].filter((k) => d[k]).map((k) => { const [fra, til] = d[k].split('–').map((x) => (x.includes(':') ? x : `${x.padStart(2, '0')}:00`)); return { '@type': 'OpeningHoursSpecification', dayOfWeek: `https://schema.org/${['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'][i]}`, opens: fra, closes: til }; })) } : {}),
  };
  const tittel = P.forh ? 'BAHA – forslag til ny nettside' : side.tittel;
  const sti = side?.sti || '/';
  return `<!doctype html>
<html lang="nb">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${e(tittel)}</title>
${P.forh ? '<meta name="claude:search" content="Klikkbar forhåndsvisning av en ny nettside for en kafé og bar, i svart og gull med store foto av lokalet. Forsiden, menyen, arrangementer, besøksinformasjon og et skjema for bordforespørsel ligger som egne sider. Ligner en eksklusiv restaurant- eller barnettside.">\n<meta name="robots" content="noindex">' : `<meta name="description" content="${e(side.beskrivelse)}">
<link rel="canonical" href="${DOMENE}${sti}">
<meta property="og:type" content="website"><meta property="og:locale" content="nb_NO"><meta property="og:site_name" content="BAHA">
<meta property="og:title" content="${e(side.tittel)}"><meta property="og:description" content="${e(side.beskrivelse)}"><meta property="og:url" content="${DOMENE}${sti}">
<meta property="og:image" content="${DOMENE}/logo/og-image.jpg"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta property="og:image:alt" content="BAHA kafé og bar, Nygaardsgata 45, Fredrikstad">
<meta name="twitter:card" content="summary_large_image">`}
<meta name="theme-color" content="#0d0c0b">
<link rel="icon" href="${A('favicon.ico')}" sizes="48x48">
<link rel="icon" href="${A('favicon-32.png')}" type="image/png" sizes="32x32">
<link rel="apple-touch-icon" href="${A('logo/apple-touch-icon.png')}">
<link rel="preload" href="${A('fonter/marcellus.woff2')}" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="${A('fonter/mulish.woff2')}" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="${A('stil.css')}?v=${v.css}">
${!P.forh && (side.id === 'forside' || side.id === 'besok') ? `<script type="application/ld+json">${JSON.stringify(ld)}</script>` : ''}
</head>
<body data-side="${P.forh ? 'forside' : side.id}"${P.forh ? ' data-modus="forhandsvisning"' : ''}>
<a class="hopp" href="#innhold">Hopp til innholdet</a>
${P.forh ? `<p class="forhbanner">Forslag til ny nettside for BAHA. Ikke publisert. Merket innhold er eksempler. <a href="#avklaringer">Se hva som må avklares</a></p>` : ''}
<header class="topp">
  <div class="topp__indre">
    <a class="merke" ${L('/')} aria-label="BAHA, til forsiden"${!P.forh && side.id === 'forside' ? ' aria-current="page"' : ''}>
      <img class="merke__hel" src="${A('logo/baha-logo-mork-480.webp')}" srcset="${A('logo/baha-logo-mork-480.webp')} 480w, ${A('logo/baha-logo-mork.webp')} 821w" sizes="240px" width="821" height="291" alt="">
      <img class="merke__mono" src="${A('logo/baha-monogram.webp')}" width="211" height="290" alt="">
    </a>
    <nav class="hovednav" aria-label="Hovedmeny"><ul>${nav.map((s) => `<li><a ${L(s.sti)} data-nav="${s.id}"${aktiv(s.id)}>${e(s.navn)}</a></li>`).join('')}</ul></nav>
    <a class="knapp knapp--gull knapp--liten topp__bestill" ${L('/bord-og-selskap/#skjema')}>Bestill bord</a>
    <button class="menyknapp" type="button" aria-expanded="false" aria-controls="mobilmeny" aria-label="Åpne navigasjonen"><span></span><span></span></button>
  </div>
</header>
<div class="mobilmeny" id="mobilmeny" hidden>
  <nav aria-label="Navigasjon"><ul>
    <li><a ${L('/')} data-nav="forside">Forsiden</a></li>
    ${[...nav, SIDER.find((s) => s.id === 'bord-og-selskap'), SIDER.find((s) => s.id === 'kontakt')].map((s) => `<li><a ${L(s.sti)} data-nav="${s.id}"${aktiv(s.id)}>${e(s.navn)}</a></li>`).join('')}
  </ul></nav>
  <div class="mobilmeny__fot">
    <a class="knapp knapp--gull knapp--bred" ${L('/bord-og-selskap/#skjema')}>Bestill bord</a>
    <p>${e(I.kontakt.gate)}, ${e(I.kontakt.sted)}<br><a href="${e(I.kontakt.kartlenke)}">Veibeskrivelse</a>${I.kontakt.telefon ? `<br>Telefon <a href="tel:${e(I.kontakt.telefon.replace(/\s/g, ''))}">${e(I.kontakt.telefon)}</a>` : ''}</p>
  </div>
</div>
<main id="innhold" tabindex="-1">
${innhold}
</main>
<footer class="bunn">
  <div class="ramme bunn__rutenett">
    <div class="bunn__merke">
      <img src="${A('logo/baha-logo-mork.webp')}" width="821" height="291" alt="BAHA kafé og bar" loading="lazy">
      <p>${e(I.kontakt.gate)}, ${e(I.kontakt.postnr)} ${e(I.kontakt.sted)}<br><a href="${e(I.kontakt.kartlenke)}">Veibeskrivelse</a>${I.kontakt.telefon ? `<br>Telefon <a href="tel:${e(I.kontakt.telefon.replace(/\s/g, ''))}">${e(I.kontakt.telefon)}</a>` : ''}</p>
    </div>
    <nav aria-label="Bunnmeny"><h2 class="bunn__t">Sider</h2><ul>${['meny', 'hva-skjer', 'bord-og-selskap', 'besok', 'om', 'kontakt'].map((id) => { const s = SIDER.find((x) => x.id === id); return `<li><a ${L(s.sti)}>${e(s.navn)}</a></li>`; }).join('')}</ul></nav>
    <div><h2 class="bunn__t">Åpningstider</h2><dl class="tider tider--bunn">${ap.kort.map((t) => `<div><dt>${e(t.navn)}</dt><dd>${e(t.tid)}</dd></div>`).join('')}</dl></div>
    <div><h2 class="bunn__t">Søsterstedet</h2><p>Grand Bar, Halden</p></div>
  </div>
  <div class="ramme bunn__linje">
    <p>© ${new Date().getFullYear()} ${e(I.kontakt.firma.replace('BAHA FREDRIKSTAD AS', 'Baha Fredrikstad AS'))} · Org.nr. ${e(I.kontakt.orgnr)}</p>
    <p><a ${L('/personvern/')}>Personvern</a></p>
  </div>
</footer>
<nav class="handlinger" aria-label="Snarveier">
  <a ${L('/meny/')}>Se menyen</a>
  <a href="${e(I.kontakt.kartlenke)}">Finn oss</a>
  <a class="handlinger__bestill" ${L('/bord-og-selskap/#skjema')}>Bestill bord</a>
</nav>
<script src="${A('side.js')}?v=${v.js}" defer></script>
</body>
</html>
`;
}

// ---------- SKRIV FILER ----------
const kopier = (fra, til) => fs.cpSync(path.join(ROT, fra), til, { recursive: true });

function byggDist() {
  const ut = path.join(ROT, 'dist');
  fs.rmSync(ut, { recursive: true, force: true });
  fs.mkdirSync(ut, { recursive: true });
  kopier('public', ut);
  fs.copyFileSync(path.join(ROT, 'src/stil.css'), path.join(ut, 'stil.css'));
  fs.copyFileSync(path.join(ROT, 'src/side.js'), path.join(ut, 'side.js'));
  const s = lagSider({ forh: false });
  for (const side of SIDER) {
    const mappe = path.join(ut, side.sti);
    fs.mkdirSync(mappe, { recursive: true });
    fs.writeFileSync(path.join(mappe, 'index.html'), ramme({ forh: false }, s[side.id], side));
  }
  fs.writeFileSync(path.join(ut, 'robots.txt'), `User-agent: *\nAllow: /\nSitemap: ${DOMENE}/sitemap.xml\n`);
  fs.writeFileSync(path.join(ut, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${SIDER.map((x) => `  <url><loc>${DOMENE}${x.sti}</loc></url>`).join('\n')}\n</urlset>\n`);
  console.log('dist/ ferdig:', SIDER.map((x) => x.sti).join(' '));
}

function byggForhandsvisning() {
  const ut = path.join(ROT, 'forhandsvisning');
  fs.rmSync(ut, { recursive: true, force: true });
  fs.mkdirSync(ut, { recursive: true });
  kopier('public', ut);
  fs.copyFileSync(path.join(ROT, 'src/stil.css'), path.join(ut, 'stil.css'));
  fs.copyFileSync(path.join(ROT, 'src/side.js'), path.join(ut, 'side.js'));
  const s = lagSider({ forh: true });
  const alle = [...SIDER, { id: 'avklaringer', tittel: 'Dette må avklares – BAHA' }];
  const html = alle.map((x) => `<div class="side" id="${x.id}" data-sideid="${x.id}" data-tittel="${e(x.tittel)}"${x.id === 'forside' ? '' : ' hidden'}>${s[x.id]}</div>`).join('\n');
  fs.writeFileSync(path.join(ut, 'index.html'), ramme({ forh: true }, html, null));
  console.log('forhandsvisning/ ferdig');
}

byggDist();
byggForhandsvisning();
