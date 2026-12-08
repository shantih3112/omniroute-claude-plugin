// BAHA – «BAHA følger klokka». Liten og avhengighetsfri.
// Uten skriptet virker alt unntatt klokka, «Åpent nå» og allergenfilteret.
{
  const d = document;
  const rot = d.documentElement;
  const forh = d.body.hasAttribute('data-forh');
  const rolig = matchMedia('(prefers-reduced-motion: reduce)');
  const lager = { hent: (k) => { try { return sessionStorage.getItem(k); } catch { return null; } }, sett: (k, v) => { try { sessionStorage.setItem(k, v); } catch {} } };

  // ---- Klokka i Fredrikstad ----
  const oslo = () => {
    const p = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Oslo', weekday: 'short', hour: 'numeric', minute: 'numeric', year: 'numeric', month: '2-digit', day: '2-digit', hourCycle: 'h23' }).formatToParts(new Date()).map((x) => [x.type, x.value]));
    return { dag: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].indexOf(p.weekday), min: +p.hour * 60 + +p.minute, dato: `${p.year}-${p.month}-${p.day}` };
  };
  const nå = oslo();

  // ---- Modus: dag (kafé) eller kveld (bar) ----
  const tema = d.querySelector('[data-temafarge]');
  const settModus = (m, lagre) => {
    rot.dataset.modus = m;
    tema?.setAttribute('content', m === 'dag' ? '#f3ede3' : '#170c10');
    if (lagre) lager.sett('baha-modus', m);
  };
  settModus(rot.dataset.modus || 'dag');
  requestAnimationFrame(() => requestAnimationFrame(() => rot.classList.add('klar')));

  // ---- Åpent nå ----
  const uke = JSON.parse(d.getElementById('apningstider')?.textContent || '[]');
  const tolk = (s) => { if (!s) return null; const [a, b] = s.split(/[–-]/).map((x) => parseInt(x, 10) * 60); return { a, b, over: b <= a }; };
  const kl = (m) => `kl. ${String(Math.floor(m / 60) % 24).padStart(2, '0')}`;
  const status = () => {
    const i = nå.dag, m = nå.min, går = (i + 6) % 7;
    const kafe = tolk(uke[i]?.kafe), bar = tolk(uke[i]?.bar), barIgår = tolk(uke[går]?.bar);
    if (barIgår?.over && m < barIgår.b) return { apen: true, tekst: `Åpent nå: baren til ${kl(barIgår.b)}` };
    if (bar && m >= bar.a && (bar.over || m < bar.b)) return { apen: true, tekst: `Åpent nå: baren til ${kl(bar.b)}` };
    if (kafe && m >= kafe.a && m < kafe.b) return { apen: true, tekst: `Åpent nå: kafé til ${kl(kafe.b)}${bar ? `, bar fra ${kl(bar.a)}` : ''}` };
    if (kafe && m < kafe.a) return { apen: false, tekst: `Stengt nå. Kafeen åpner ${kl(kafe.a)}` };
    if (bar && m < bar.a) return { apen: false, tekst: `Stengt nå. Baren åpner ${kl(bar.a)}` };
    for (let n = 1; n <= 7; n++) {
      const dag = uke[(i + n) % 7], k = tolk(dag?.kafe) || tolk(dag?.bar);
      if (k) return { apen: false, tekst: `Stengt nå. ${dag.kafe ? 'Kafeen' : 'Baren'} åpner ${n === 1 ? 'i morgen ' : `${dag.dag.toLowerCase()} `}${kl(k.a)}` };
    }
    return { apen: false, tekst: 'Stengt nå' };
  };
  if (uke.length) {
    const s = status();
    d.querySelectorAll('[data-status]').forEach((el) => { el.dataset.apen = s.apen ? 'ja' : 'nei'; el.querySelector('[data-status-tekst]').textContent = s.tekst; });
    d.querySelectorAll('[data-tider] tr[data-dag="' + nå.dag + '"]').forEach((tr) => tr.setAttribute('data-idag', ''));
  }

  // ---- Døgnlinja på forsiden ----
  const glider = d.querySelector('[data-dognet]');
  const faser = JSON.parse(d.getElementById('faser')?.textContent || '[]');
  if (glider && faser.length) {
    const klokke = d.querySelector('[data-klokke]');
    const tittel = d.querySelector('[data-fasetittel]');
    const tekst = d.querySelector('[data-fasetekst]');
    const bilder = [...d.querySelectorAll('[data-bilde]')];
    let forrige = null;
    const tid = (v) => { const t = 9 * 60 + v * 15; return `${String(Math.floor(t / 60) % 24).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`; };
    const vis = (v, { lagre = false, rolig: stille = false } = {}) => {
      const timer = 9 + v / 4;
      const f = [...faser].reverse().find((x) => timer >= x.fra) || faser[0];
      klokke.textContent = `kl. ${tid(v)}`;
      glider.setAttribute('aria-valuetext', `kl. ${tid(v)}, ${f.modus === 'dag' ? 'kafé' : 'bar'}: ${f.tittel}`);
      if (f !== forrige) {
        tittel.textContent = f.tittel;
        tekst.textContent = f.tekst;
        if (!stille) for (const el of [tittel, tekst]) { el.classList.remove('skift'); void el.offsetWidth; el.classList.add('skift'); }
        bilder.forEach((b) => b.toggleAttribute('data-vis', b.dataset.bilde === f.bilde));
        settModus(f.modus, lagre);
        forrige = f;
      }
      if (lagre) lager.sett('baha-tid', String(v));
    };
    const lagret = lager.hent('baha-tid');
    let start;
    if (lagret !== null) start = +lagret;
    else { let t = nå.min / 60; if (t < 3) t += 24; start = t < 9 ? 0 : Math.min(72, Math.round((t - 9) * 4)); }
    glider.value = start;
    vis(start, { rolig: true });
    glider.addEventListener('input', () => vis(+glider.value, { lagre: true }));
  }

  // ---- Mobilmeny ----
  const knapp = d.querySelector('.menyknapp');
  const skuff = d.getElementById('skuff');
  const settSkuff = (åpen) => {
    if (!knapp || !skuff) return;
    knapp.setAttribute('aria-expanded', String(åpen));
    knapp.setAttribute('aria-label', åpen ? 'Lukk navigasjonen' : 'Åpne navigasjonen');
    skuff.hidden = !åpen;
    rot.classList.toggle('skuff-apen', åpen);
    if (åpen) skuff.querySelector('a')?.focus();
  };
  knapp?.addEventListener('click', () => settSkuff(skuff.hidden));
  skuff?.addEventListener('click', (ev) => { if (ev.target.closest('a')) settSkuff(false); });
  d.addEventListener('keydown', (ev) => { if (ev.key === 'Escape' && skuff && !skuff.hidden) { settSkuff(false); knapp.focus(); } });
  matchMedia('(min-width: 900px)').addEventListener('change', (m) => m.matches && settSkuff(false));

  // ---- Program: fjern det som er over, vis tom-tilstand ----
  d.querySelectorAll('[data-program]').forEach((liste) => {
    liste.querySelectorAll('[data-til]').forEach((li) => { if (li.dataset.til && li.dataset.til < nå.dato) li.remove(); });
    if (!liste.children.length) { liste.hidden = true; const t = liste.parentElement.querySelector('[data-tomt]'); if (t) t.hidden = false; }
  });

  // ---- Menyen: den som gjelder nå står først, og siden skifter modus når du blar ----
  const menyer = [...d.querySelectorAll('[data-menydel]')];
  const faner = [...d.querySelectorAll('[data-fane]')];
  let menyVakt;
  const velgFane = (id) => faner.forEach((a) => a.setAttribute('aria-selected', String(a.dataset.fane === id)));
  const ordneMeny = () => {
    if (menyer.length < 2) return;
    const lagretModus = lager.hent('baha-modus') || rot.dataset.modus;
    const først = menyer.find((m) => m.dataset.modus === lagretModus) || menyer[0];
    const forelder = menyer[0].parentElement;
    const førsteNå = forelder.querySelector('[data-menydel]');
    if (først !== førsteNå) forelder.insertBefore(først, førsteNå);
    const fanerot = faner[0].parentElement;
    const fane = faner.find((a) => a.dataset.fane === først.id);
    if (fane && fanerot.firstElementChild !== fane) fanerot.insertBefore(fane, fanerot.firstElementChild);
    velgFane(først.id);
    settModus(først.dataset.modus);
  };
  if (menyer.length) {
    ordneMeny();
    faner.forEach((a) => a.addEventListener('click', () => { velgFane(a.dataset.fane); settModus(a.dataset.modus, true); }));
    if ('IntersectionObserver' in window) {
      menyVakt = new IntersectionObserver((rader) => rader.forEach((r) => {
        if (!r.isIntersecting || (forh && d.body.dataset.side !== 'meny')) return;
        velgFane(r.target.id);
        settModus(r.target.dataset.modus);
      }), { rootMargin: '-40% 0px -55% 0px' });
      menyer.forEach((m) => menyVakt.observe(m));
    }
    // Allergenfilter
    const valg = [...d.querySelectorAll('[data-filter]')];
    const info = d.querySelector('[data-filterinfo]');
    const filtrer = () => {
      const ut = valg.filter((x) => x.checked).map((x) => x.value);
      let skjult = 0;
      d.querySelectorAll('.vare').forEach((v) => {
        const har = (v.dataset.allergener || '').split(' ');
        const skjul = ut.some((a) => har.includes(a));
        v.hidden = skjul; if (skjul) skjult++;
      });
      d.querySelectorAll('.gruppe').forEach((g) => { g.hidden = !g.querySelector('.vare:not([hidden])'); });
      const liste = ut.length > 1 ? `${ut.slice(0, -1).join(', ')} eller ${ut.at(-1)}` : ut[0];
      info.textContent = ut.length ? `Skjuler ${skjult} ${skjult === 1 ? 'vare' : 'varer'} med ${liste}. Spør oss gjerne om annet.` : '';
    };
    valg.forEach((x) => x.addEventListener('change', filtrer));
  }

  // ---- Skjema (samme API som dagens nettside: POST JSON til /api/<skjema>) ----
  const TAKK = {
    foresporsel: ['Takk! Vi har fått forespørselen.', 'Den gjelder først når vi har bekreftet den på telefon eller e-post.'],
    kontakt: ['Takk for meldingen!', 'Vi svarer så raskt vi kan.'],
  };
  const velgType = (type) => {
    if (!type) return;
    const r = d.querySelector(`form[data-skjema=foresporsel] input[name=type][value="${CSS.escape(type)}"]`);
    if (r) r.checked = true;
  };
  velgType(new URLSearchParams(location.search).get('type'));
  d.querySelectorAll('form[data-skjema]').forEach((f) => {
    const start = Date.now();
    const feil = f.querySelector('.skjema__feil');
    const svar = f.querySelector('.skjema__svar');
    const dag = f.querySelector('input[type=date]');
    if (dag) dag.min = nå.dato;
    f.addEventListener('submit', async (ev) => {
      ev.preventDefault();
      feil.hidden = true;
      f.querySelectorAll('[aria-invalid]').forEach((x) => x.removeAttribute('aria-invalid'));
      const ugyldige = [...f.querySelectorAll('[required]')].filter((x) => !x.checkValidity());
      if (ugyldige.length) {
        ugyldige.forEach((x) => x.setAttribute('aria-invalid', 'true'));
        feil.textContent = 'Fyll inn feltene som er merket, så kan du sende.';
        feil.hidden = false;
        ugyldige[0].focus();
        return;
      }
      const data = Object.fromEntries(new FormData(f));
      data.tid = Date.now() - start;
      const send = f.querySelector('button[type=submit]');
      send.disabled = true;
      const [t1, t2] = TAKK[f.dataset.skjema];
      let html;
      if (forh) {
        html = `<h3>Forhåndsvisning: ingenting ble sendt.</h3><p>På bahafredrikstad.no går ${f.dataset.skjema === 'foresporsel' ? 'forespørselen' : 'meldingen'} rett til BAHA. Gjesten ser da: «${t1} ${t2}»</p>`;
      } else {
        try {
          const r = await fetch(`/api/${f.dataset.skjema}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(data) });
          const j = await r.json().catch(() => ({}));
          if (r.ok && j.ok) html = `<h3>${t1}</h3><p>${t2}</p>`;
          else if (j.utkast) html = '<p><strong>Dette er et utkast, så ingenting ble sendt.</strong></p>';
          else throw new Error(j.feil || 'feil');
        } catch (err) {
          feil.textContent = err.message && err.message !== 'feil' ? err.message : 'Det gikk ikke å sende akkurat nå. Prøv igjen om litt, eller ring oss.';
          feil.hidden = false;
          send.disabled = false;
          return;
        }
      }
      svar.innerHTML = html;
      svar.hidden = false;
      send.hidden = true;
      svar.setAttribute('tabindex', '-1');
      svar.focus();
    });
  });

  // ---- Flytende «Bestill bord»: borte der skjemaet allerede er ----
  const flyt = d.querySelector('.flytende');
  const oppdaterFlyt = () => { if (flyt) flyt.toggleAttribute('data-skjul', forh ? d.body.dataset.side === 'bord-og-selskap' : !!d.querySelector('form[data-skjema=foresporsel]')); };
  oppdaterFlyt();

  // ---- Forhåndsvisning: alle sider i én fil, styrt av #adresse ----
  if (forh) {
    const sider = [...d.querySelectorAll('.side')];
    const vis = (rull) => {
      const navn = decodeURIComponent(location.hash.slice(1)) || 'forside';
      const mål = d.getElementById(navn);
      if (!mål || navn === 'innhold') return;
      const side = mål.classList.contains('side') ? mål : mål.closest('.side');
      if (!side) return;
      const fra = d.body.dataset.side;
      sider.forEach((s) => { s.hidden = s !== side; });
      d.body.dataset.side = side.id;
      d.title = side.dataset.tittel;
      d.querySelectorAll('[data-nav]').forEach((a) => { if (a.dataset.nav === side.id) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
      if (side.id === 'meny' && fra !== 'meny') { if (mål === side) ordneMeny(); }
      else if (side.id !== 'meny' && fra === 'meny') settModus(lager.hent('baha-modus') || rot.dataset.modus);
      oppdaterFlyt();
      if (rull !== false) { if (mål === side) window.scrollTo({ top: 0, behavior: 'instant' }); else mål.scrollIntoView({ behavior: rolig.matches ? 'instant' : 'smooth' }); }
    };
    d.addEventListener('click', (ev) => {
      const a = ev.target.closest('a[data-type]'); if (a) velgType(a.dataset.type);
      // Lenker til siden man allerede står på: hashchange fyrer ikke, så vis likevel
      const l = ev.target.closest('a[href^="#"]');
      if (l && l.getAttribute('href') === location.hash) { ev.preventDefault(); vis(); }
    });
    window.addEventListener('hashchange', () => vis());
    vis();
  }
}
