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
  document.querySelectorAll('[data-copie]').forEach(b => { if (!navigator.clipboard) return; b.hidden = false; b.onclick = async () => { const t = [...b.parentNode.querySelectorAll('p')].map(p => p.textContent).join('\n\n').replace(/\u00a0/g, ' '); try { await navigator.clipboard.writeText(t); b.textContent = 'Lettre copiée'; } catch (e) { b.textContent = 'Sélectionnez le texte pour le copier'; } setTimeout(() => { b.textContent = 'Copier la lettre'; }, 2500); }; });
}
