// Les calculateurs et les boutons de la Toolbox. Tout se passe sur l'appareil du lecteur : rien n'est envoyé.
{
  const $ = i => document.getElementById(i), nb = (v, d = 2) => v.toLocaleString('fr-FR', { minimumFractionDigits: d, maximumFractionDigits: d }), euro = v => nb(v, v >= 100 ? 0 : 2) + '\u00a0€';
  const dit = d => d.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).replace(/\b1 (?=\D)/, '1er ');
  const brancher = (id, calcul) => { const f = $(id); if (!f) return; const o = f.querySelector('output'), va = () => { const [t, s] = calcul(); o.replaceChildren(Object.assign(document.createElement('b'), { textContent: t }), s); }; f.addEventListener('input', va); f.addEventListener('submit', e => e.preventDefault()); va(); };
  brancher('o-preavis', () => {
    const meuble = $('op-type').value === 'meuble', m = $('op-motif').value, n = meuble || (m && m !== 'non') ? 1 : 3, v = $('op-date').value, L = Math.max(0, parseFloat($('op-loyer').value) || 0);
    $('op-motif').disabled = meuble;
    if (!/^\d{4}-\d\d-\d\d$/.test(v)) return ['Indiquez une date', 'Celle où le propriétaire reçoit la lettre, pas celle où vous la postez.'];
    const [a, b, j] = v.split('-').map(Number), max = new Date(a, b - 1 + n + 1, 0).getDate(), fin = new Date(a, b - 1 + n, Math.min(j, max));
    const jours = fin.getDate(), mois = fin.toLocaleDateString('fr-FR', { month: 'long' }), de = /^[ao]/.test(mois) ? "d'" : 'de ';
    const preuve = meuble ? 'En meublé, aucun motif ni justificatif à donner.' : m === 'zone' ? "Écrivez dans la lettre l'adresse du logement et demandez le préavis réduit en zone tendue." : n === 1 ? 'Indiquez ce motif dans la lettre et joignez le justificatif, sinon le délai reste de trois mois.' : m === 'non' ? "Ces situations n'ouvrent pas droit au préavis réduit. Vérifiez si votre commune est en zone tendue." : "Vérifiez les motifs de préavis réduit : l'un d'eux s'applique peut-être.";
    return [`Fin le ${dit(fin)}, à minuit`, `Préavis ${n === 1 ? "d'un" : 'de trois'} mois. ${L ? `Pour le mois ${de}${mois}, vous devez ${jours} jour${jours > 1 ? 's' : ''} sur ${max}, soit ${euro(L * jours / max)}. ` : ''}${preuve}`];
  });
  brancher('o-fuite', () => {
    const l = +$('of-debit').value, p = Math.max(0, parseFloat($('of-prix').value) || 0), d = Math.max(0, parseInt($('of-jours').value) || 0), c = x => l * x / 1000 * p;
    return [`${euro(c(d))} perdus en ${d} jour${d > 1 ? 's' : ''}`, `Soit ${euro(c(1))} par jour et ${euro(c(365))} par an, pour ${nb(l * 365 / 1000, 0)} m³ d'eau partis dans la cuvette.`];
  });
  const lire = i => { const v = $(i).value; return /^\d{4}-\d\d-\d\d$/.test(v) ? new Date(...v.split('-').map((n, k) => k === 1 ? n - 1 : +n)) : null; };
  const plus = (d, n) => { const max = new Date(d.getFullYear(), d.getMonth() + n + 1, 0).getDate(); return new Date(d.getFullYear(), d.getMonth() + n, Math.min(d.getDate(), max)); };
  const jours = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n), num = i => Math.max(0, parseFloat($(i).value) || 0);
  brancher('o-depot', () => {
    const c = lire('od-cles'), r = lire('od-rendu'), n = +$('od-etat').value, L = num('od-loyer'); if (!c || !r) return ['Indiquez les deux dates', 'Celle de la remise des clés et celle du remboursement, ou la date du jour.'];
    const lim = plus(c, n); let m = 0; while (plus(lim, m) < r) m++;
    return m ? [`${euro(m * L / 10)} de pénalité`, `La date limite était le ${dit(lim)}. Le retard compte ${m} mois commencé${m > 1 ? 's' : ''}, à ${euro(L / 10)} chacun. Cette somme s'ajoute au dépôt à rendre, si votre nouvelle adresse a bien été communiquée.`] : [`À rendre le ${dit(lim)} au plus tard`, `Au-delà, chaque mois commencé ajoute ${euro(L / 10)}, soit 10 % du loyer sans les charges.`];
  });
  brancher('o-coloc', () => {
    const t = num('oc-loyer'), p = Math.min(num('oc-part'), t), a = +$('oc-preavis').value, b = +$('oc-rempl').value;
    return [`${euro(t * (a + b))} au maximum`, `C'est le loyer entier pendant ${a + b} mois : ${a} mois de préavis${b ? ` et ${b} mois de solidarité` : ''}. Si les autres paient leur part, vous ne devez que ${euro(p * a)}, votre part pendant le préavis.`];
  });
  brancher('o-essai', () => {
    const d = lire('oe-debut'), f = lire('oe-fin'); if (!d || !f || f <= d) return ['Vérifiez les dates', 'Le contrat doit finir après son premier jour.'];
    const j = Math.round((f - d) / 864e5) + 1, court = jours(f, 1) <= plus(d, 6), n = Math.floor(j / 7);
    if (court && n < 1) return ["Moins d'une semaine de contrat", "Le calcul légal, un jour par semaine, ne donne aucun jour d'essai entier."];
    const e = court ? Math.min(n, 14) : 0, fin = court ? jours(d, e - 1) : jours(plus(d, 1), -1);
    return [`Fin le ${dit(fin)} au plus tard`, court ? `Contrat de six mois au plus, ${n} semaines entières : ${e} jour${e > 1 ? 's' : ''} d'essai au maximum, samedis, dimanches et jours fériés compris.` : "Contrat de plus de six mois : un mois d'essai au maximum, de date à date."];
  });
  brancher('o-demission', () => {
    const d = lire('os-date'), v = $('os-duree').value, c = Math.round(num('os-conges')); if (!d) return ['Indiquez une date', "Celle de la première présentation du recommandé, ou de la remise en main propre."];
    const fin = jours(v[0] === 'j' ? jours(d, +v.slice(1) - 1) : jours(plus(d, +v[1]), -1), c);
    return [`Fin le ${dit(fin)} au soir`, `Le contrat s'arrête ce jour-là${c ? `, congés de ${c} jour${c > 1 ? 's' : ''} ajoutés` : ''}. L'employeur peut accepter une date plus proche si vous la demandez.`];
  });
  brancher('o-frigo', () => { const k = num('ok-kwh'), p = num('ok-prix'); return [`${euro(k * p)} par an`, `Soit ${nb(k / 365)} kWh et ${nb(k / 365 * p * 100, 0)} centimes par jour, hors abonnement.`]; });
  if ($('ok-type')) $('ok-type').addEventListener('change', e => { if (+e.target.value) { $('ok-kwh').value = e.target.value; $('ok-kwh').dispatchEvent(new Event('input', { bubbles: true })); } });
  brancher('o-goutte', () => { const l = num('og-ml') / Math.max(1, num('og-min')) * 1.44; return [`${euro(l * .365 * num('og-prix'))} par an`, `La fuite laisse partir ${nb(l, l < 10 ? 1 : 0)} litre${l >= 2 ? 's' : ''} par jour, soit ${nb(l * .365, 1)} m³ par an.`]; });
  document.querySelectorAll('[data-copie]').forEach(b => { if (!navigator.clipboard) return; b.hidden = false; b.onclick = async () => { const t = [...b.parentNode.querySelectorAll('p')].map(p => p.textContent).join('\n\n').replace(/\u00a0/g, ' '); try { await navigator.clipboard.writeText(t); b.textContent = 'Lettre copiée'; } catch (e) { b.textContent = 'Sélectionnez le texte pour le copier'; } setTimeout(() => { b.textContent = 'Copier la lettre'; }, 2500); }; });
}
