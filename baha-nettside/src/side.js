// BAHA – liten, avhengighetsfri oppførsel. Siden fungerer uten dette skriptet,
// unntatt sending av skjema, som da faller tilbake til vanlig POST.
{
  const d = document;
  const forh = d.body.dataset.modus === 'forhandsvisning';
  const idag = () => { const n = new Date(); return `${n.getFullYear()}-${String(n.getMonth() + 1).padStart(2, '0')}-${String(n.getDate()).padStart(2, '0')}`; };

  // ---- Mobilmeny ----
  const knapp = d.querySelector('.menyknapp');
  const meny = d.getElementById('mobilmeny');
  const settMeny = (åpen) => {
    if (!knapp || !meny) return;
    knapp.setAttribute('aria-expanded', String(åpen));
    knapp.setAttribute('aria-label', åpen ? 'Lukk navigasjonen' : 'Åpne navigasjonen');
    meny.hidden = !åpen;
    d.documentElement.style.overflow = åpen ? 'hidden' : '';
    if (åpen) meny.querySelector('a')?.focus();
  };
  knapp?.addEventListener('click', () => settMeny(meny.hidden));
  meny?.addEventListener('click', (ev) => { if (ev.target.closest('a')) settMeny(false); });
  d.addEventListener('keydown', (ev) => { if (ev.key === 'Escape' && meny && !meny.hidden) { settMeny(false); knapp.focus(); } });
  matchMedia('(min-width: 960px)').addEventListener('change', (m) => m.matches && settMeny(false));

  // ---- Arrangementer: skjul passerte, vis tom-tilstand ----
  const dato = idag();
  d.querySelectorAll('[data-arrangementer]').forEach((liste) => {
    liste.querySelectorAll('[data-til]').forEach((li) => { if (li.dataset.til && li.dataset.til < dato) li.remove(); });
    const tomt = liste.parentElement.querySelector('[data-tomt]');
    if (!liste.children.length) { liste.hidden = true; if (tomt) tomt.hidden = false; }
  });

  // ---- Skjema (samme API som dagens nettside: POST JSON til /api/<skjema>) ----
  const TAKK = {
    foresporsel: 'Takk! Forespørselen er sendt. Den gjelder først når vi har bekreftet den på telefon eller e-post.',
    kontakt: 'Takk! Meldingen er sendt. Vi svarer så raskt vi kan.',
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
    if (dag) dag.min = dato;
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
      let html;
      if (forh) {
        html = `<p><strong>Forhåndsvisning: ingenting ble sendt.</strong></p><p>På bahafredrikstad.no går ${f.dataset.skjema === 'foresporsel' ? 'forespørselen' : 'meldingen'} rett til BAHA. Gjesten ser da: «${TAKK[f.dataset.skjema]}»</p>`;
      } else {
        try {
          const r = await fetch(`/api/${f.dataset.skjema}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(data) });
          const j = await r.json().catch(() => ({}));
          if (r.ok && j.ok) html = `<p>${TAKK[f.dataset.skjema]}</p>`;
          else if (j.utkast) html = '<p><strong>Dette er et utkast, så ingenting ble sendt.</strong></p>';
          else throw new Error(j.feil || 'feil');
        } catch (err) {
          feil.textContent = err.message && err.message !== 'feil' ? err.message : 'Det gikk ikke å sende akkurat nå. Prøv igjen om litt.';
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

  // ---- Menyfaner: marker den du ser på ----
  const faner = [...d.querySelectorAll('[data-fane]')];
  if (faner.length && 'IntersectionObserver' in window) {
    const fanevakt = new IntersectionObserver((rader) => {
      rader.forEach((r) => { if (r.isIntersecting) faner.forEach((a) => a.setAttribute('aria-current', String(a.dataset.fane === r.target.id))); });
    }, { rootMargin: '-45% 0px -50% 0px' });
    faner.forEach((a) => { const m = d.getElementById(a.dataset.fane); if (m) fanevakt.observe(m); });
    faner[0].setAttribute('aria-current', 'true');
  }

  // ---- Forhåndsvisning: alle sider i én fil, styrt av #adresse ----
  if (forh) {
    const sider = [...d.querySelectorAll('.side')];
    const vis = (rull) => {
      const navn = decodeURIComponent(location.hash.slice(1)) || 'forside';
      const mål = d.getElementById(navn);
      if (!mål || navn === 'innhold') return;
      const side = mål.classList.contains('side') ? mål : mål.closest('.side');
      if (!side) return;
      sider.forEach((s) => { s.hidden = s !== side; });
      d.body.dataset.side = side.id;
      d.title = side.dataset.tittel;
      d.querySelectorAll('[data-nav]').forEach((a) => { if (a.dataset.nav === side.id) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
      if (rull !== false) {
        if (mål === side) window.scrollTo(0, 0); else mål.scrollIntoView();
      }
    };
    d.addEventListener('click', (ev) => { const a = ev.target.closest('a[data-type]'); if (a) velgType(a.dataset.type); });
    window.addEventListener('hashchange', () => vis());
    vis();
  }
}
