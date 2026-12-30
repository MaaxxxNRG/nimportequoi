// Le peu de code utile dans chaque page : dates relatives, thème, recherche, hasard, longueur des savoirs.
{
  const $ = i => document.getElementById(i), h = document.documentElement, R = document.body.dataset.racine;
  const iso = t => new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Paris', year: 'numeric', month: '2-digit', day: '2-digit' }).format(t), AUJ = iso(Date.now()), HIER = iso(Date.now() - 864e5);
  // Une seule adresse par page, sans « .html », et la racine pour l'accueil. L'aperçu Claude ne connaît que les noms de fichiers : les liens y retrouvent leur extension.
  const PUBLIC = /(^|\.)nimporte-quoi\.fr$/.test(location.hostname);
  if (!PUBLIC) document.querySelectorAll('a[href]').forEach(a => { const u = a.getAttribute('href'), [c, x] = u.split('#'); if (!c || /^[a-z]+:|^\/\//.test(u)) return; if (/^(\.\.?\/)+$/.test(c)) a.setAttribute('href', R + 'index.html' + (x ? '#' + x : '')); else if (!/\.[a-z]+$/.test(c)) a.setAttribute('href', c + '.html' + (x ? '#' + x : '')); });
  else if (/\.html$/.test(location.pathname)) history.replaceState(history.state, '', location.pathname.replace(/(index)?\.html$/, '') + location.search + location.hash);
  const maj = s => s[0].toUpperCase() + s.slice(1), dit = (d, o) => { const [a, m, j] = d.split('-').map(Number); return maj(new Date(a, m - 1, j).toLocaleDateString('fr-FR', o)); };
  document.querySelectorAll('time[data-d]').forEach(t => { if (t.dateTime === AUJ) t.textContent = "Aujourd'hui"; else if (t.dateTime === HIER) t.textContent = 'Hier'; });
  document.querySelectorAll('[data-h]').forEach(t => { if (t.dataset.h === HIER) t.textContent = 'Hier'; });
  document.querySelectorAll('[data-neuf]').forEach(t => { if (t.dataset.neuf !== AUJ) t.textContent = t.dataset.neuf === HIER ? 'Hier' : dit(t.dataset.neuf, { day: 'numeric', month: 'long' }); });

  const mode = m => { if (m) h.dataset.mode = m; else delete h.dataset.mode; document.querySelectorAll('#theme button').forEach(b => b.setAttribute('aria-pressed', b.dataset.m === (m || ''))); };
  mode(h.dataset.mode || ''); $('theme').onclick = e => { const b = e.target.closest('button'); if (!b) return; mode(b.dataset.m); try { localStorage.setItem('nq-theme', b.dataset.m); } catch (x) {} };
  const M = $('menu'), ouvre = o => { M.setAttribute('aria-expanded', o); M.textContent = o ? 'Fermer' : 'Menu'; };
  M.onclick = () => ouvre(M.getAttribute('aria-expanded') !== 'true');
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && M.getAttribute('aria-expanded') === 'true') { ouvre(false); M.focus(); } });
  document.addEventListener('click', e => { if (!e.target.closest('header.nav')) ouvre(false); });
  document.querySelectorAll('.hasard').forEach(b => b.onclick = () => { const L = (window.PAGES || []).map(p => PUBLIC ? p.replace(/\.html$/, '') : p).filter(p => !location.pathname.endsWith(p)); location.href = R + L[Math.random() * L.length | 0]; });

  document.querySelector('.niv')?.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; document.querySelectorAll('.niv button').forEach(o => { const on = o === b; o.setAttribute('aria-pressed', on); $('n-' + o.dataset.n).hidden = document.querySelector(`[data-som="${o.dataset.n}"]`).hidden = !on; }); });
  document.querySelector('.som')?.addEventListener('click', e => { const b = e.target.closest('[data-sec]'); if (b) document.querySelectorAll('.texte:not([hidden]) h2')[b.dataset.sec].scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); });
  document.querySelector('.plan,.saut')?.addEventListener('click', e => { const b = e.target.closest('[data-va]'); if (b) e.preventDefault(), $(b.dataset.va).scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); });
  const q = $('q'); if (q) {
    const C = [...document.querySelectorAll('#q-r article')], plat = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''), dep = $('q-n').textContent;
    q.oninput = () => { const v = q.value.trim(), M = plat(v).split(/\s+/).filter(Boolean); let n = 0; C.forEach(c => { const ok = M.every(m => c.dataset.q.includes(m)); c.hidden = !ok; n += ok; }); $('q-n').textContent = !v ? dep : n ? `${n} article${n > 1 ? 's' : ''} sur « ${v} »` : `Rien sur « ${v} ». Essaie un mot plus court.`; };
    if (q.value) q.oninput(); q.focus({ preventScroll: true });
  }
}
