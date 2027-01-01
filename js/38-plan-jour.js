/* ==========================================================================
   38. PLAN DU JOUR (refait le 23/12, à sa demande : même esprit que le reste)
   Une carte, un dessin : l'anneau de la journée se construit sous le doigt (un segment = une position permise).
   · Instruments et nombre repris du dernier plan (ils changent peu) ; l'obstacle, lui, se choisit CHAQUE matin : c'est la seule vraie question.
   · Chaque obstacle porte ce qui s'est vraiment passé sur 30 jours. La parade reprend SES mots s'il l'a déjà réécrite.
   · Élargir le plan après une première position du jour : deux touches, avec ce qui change écrit sur le bouton. Jamais refusé, gardé dans `prev`.
   Données inchangées : settings.dayPlans[jour] = { instr, maxPos, obst, parade, at, prev? }.
   ========================================================================== */
var planOpen = false, planDraft = null, planArm = 0;
Object.assign(HM_I, { move: '<path d="M12 3v18M7.500 7.500 12 3l4.500 4.500M7.500 16.500 12 21l4.500-4.500"/>', early: '<path d="m4 6 7 6-7 6ZM13 6l7 6-7 6Z"/>', pen: '<path d="M4 20l1-4.500L16.500 4a2 2 0 0 1 3 0l.500.500a2 2 0 0 1 0 3L8.500 19Z"/>' });
/* court pour la tuile ; le libellé long reste dans OBST */
const PL_O = { revenge: ['Me refaire', 'après une perte', 'loop'], gains: ['Grossir', 'après des gains', 'coin'], stop: ['Toucher à mon stop', '', 'move'], bored: ['L’ennui', '', 'wait'], early: ['Entrer trop tôt', 'avant le signal', 'early'], dare: ['Ne pas oser', 'alors que le plan est bon', 'dare'], none: ['Rien de particulier', '', 'plan'] };
const plPast = () => Object.entries(settings.dayPlans || {}).filter(([k]) => k < todayKey()).sort((a, b) => b[0].localeCompare(a[0])).map(x => x[1]);
/* ce qui est arrivé pour de vrai, sur 30 jours */
function plFacts() {
  const s = Date.now() - 30 * 864e5, L = trades.filter(t => isExec(t) && execTsOf(t) >= s), n = f => L.filter(f).length, has = (t, k) => sitsOfTrade(t).includes(k);
  return { revenge: n(t => has(t, 'loss')), gains: n(t => has(t, 'gains') && (lotOverPlan(t) || has(t, 'big'))), stop: n(stopWidened), bored: n(t => selfTrue(t).includes('bored')), early: n(t => t.close?.confirm === 'skipped'), dare: skipped.filter(t => t.skip && t.skip.reason === 'fear' && toTs(t.skip.at) >= s).length };
}
const plStd = k => (OBST.find(o => o[0] === k) || [])[2] || '';
/* sa dernière phrase pour cet obstacle, sinon la phrase de départ */
function plParade(k) { const p = plPast().find(x => x.obst === k && String(x.parade || '').trim()); return p ? p.parade : plStd(k); }
const plCap = () => cfg0('maxPos') || 0; /* sa limite des Réglages : le plan du jour peut seulement être plus strict */
function plDraft() {
  if (planDraft) return planDraft;
  const P = dayPlan(), Q = P || plPast()[0], c = plCap(), known = knownInstr(), n = Q ? Q.maxPos : c || 2;
  return planDraft = { instr: Q ? (Q.instr || []).filter(i => P || known.includes(i)) : [], maxPos: c ? Math.min(c, n) : n, obst: P ? P.obst : '', parade: P ? P.parade || '' : '' };
}
const plUsed = () => dayStats().n;
/* l'anneau du jour, en petit : plein = permis, fin = déjà utilisé */
function plRing(n) {
  const N = Math.max(1, n), u = Math.min(N, plUsed()), R = 40, st = 360 / N, gap = N === 1 ? 0 : N > 10 ? 8 : 22, P = a => { const x = (a - 90) * Math.PI / 180; return `${(50 + R * Math.cos(x)).toFixed(1)} ${(50 + R * Math.sin(x)).toFixed(1)}`; };
  return `<svg class="pl-r" viewBox="0 0 100 100" aria-hidden="true">${N === 1 ? `<circle cx="50" cy="50" r="${R}" class="${u ? 'u' : ''}"/>` : Array.from({ length: N }, (_, i) => `<path d="M${P(i * st + gap / 2)}A${R} ${R} 0 0 1 ${P((i + 1) * st - gap / 2)}" class="${i < u ? 'u' : ''}"/>`).join('')}<text x="50" y="61">${n}</text></svg>`;
}
function plHead(d) {
  const per = riskCap(), l = dayLossLim(), w = riskCapFree() > 0 ? d.maxPos * riskCapFree() : 0, stop = Math.min(l > 0 && w > 0 ? Math.min(l, w) : l > 0 ? l : w, pgCapEur());
  return `<div class="pl-h">${plRing(d.maxPos)}<span><b>Ton plan du jour</b><small>${plur(d.maxPos, 'position')} au plus${stop ? `, arrêt à −${Math.round(stop)} ${cuS()}` : ''}</small></span><button type="button" class="or-x" data-plan-close aria-label="Replier">${cvIc('x')}</button></div>`;
}
/* ce qui s'élargit par rapport au plan déjà posé, une fois qu'une position a été prise */
function plLoosen(d) {
  const P = dayPlan(); if (!P || !plUsed()) return '';
  const add = d.instr.filter(i => !(P.instr || []).includes(i)); return d.maxPos > P.maxPos ? `Passer de ${P.maxPos} à ${d.maxPos} en cours de journée ?` : add.length ? `Ajouter ${add.join(', ')} en cours de journée ?` : '';
}
const plMiss = d => !d.instr.length ? ['i', 'Choisis ce que tu trades'] : !(d.maxPos >= 1) ? ['n', 'Choisis un nombre de positions'] : !d.obst ? ['o', 'Choisis ton obstacle'] : null;
function dayPlanHtml() {
  if (!planOpen) return hmPlanRow(dayPlan());
  const P = dayPlan(), d = plDraft(), c = plCap(), F = plFacts(), ins = [...new Set([...knownInstr(), ...d.instr])], top = c ? Math.min(6, c) : 6, more = !c || c > 6, m = plMiss(d), arm = Date.now() - planArm < 6e4 && plLoosen(d);
  return `<div class="pl">${plHead(d)}
    <div class="pl-q" data-pl-s="i"><h4>Tu trades quoi ?</h4>${ins.length ? `<div class="pl-i">${ins.map(i => `<button type="button" class="${d.instr.includes(i) ? 'on' : ''}" aria-pressed="${d.instr.includes(i)}" data-pl-i="${esc(i)}">${esc(i)}</button>`).join('')}</div>` : '<p>Ajoute d’abord tes instruments dans les Réglages.</p>'}</div>
    <div class="pl-q" data-pl-s="n"><h4>Combien de positions, au plus ?</h4><div class="pl-n">${Array.from({ length: top }, (_, i) => `<button type="button" class="${d.maxPos === i + 1 ? 'on' : ''}" aria-pressed="${d.maxPos === i + 1}" data-pl-n="${i + 1}">${i + 1}</button>`).join('')}${more ? `<button type="button" class="${d.maxPos > 6 ? 'on' : ''}" data-pl-n="+" aria-label="Une de plus">${d.maxPos > 6 ? d.maxPos + ' +' : '+'}</button>` : ''}</div></div>
    <div class="pl-q" data-pl-s="o"><h4>Qu’est-ce qui peut te faire dérailler ?<small>${Object.values(F).some(Boolean) ? 'Compté sur tes 30 derniers jours' : 'Le plus probable, aujourd’hui'}</small></h4><div class="pl-o">${OBST.map(([k]) => { const [a, b, ic] = PL_O[k]; return `<button type="button" class="${d.obst === k ? 'on' : ''}" aria-pressed="${d.obst === k}" data-pl-o="${k}">${hmIc(ic)}<span><b>${a}</b>${b ? `<small>${b}</small>` : ''}</span>${F[k] ? `<i>${F[k]} fois</i>` : ''}</button>`; }).join('')}</div></div>
    ${d.obst && d.obst !== 'none' ? `<label class="pl-p"><small>${hmIc('pen')}Ta parade, avec tes mots</small><textarea rows="2" data-pl-p>${esc(d.parade || plParade(d.obst))}</textarea></label>` : ''}
    <button type="button" class="pl-go${m ? ' off' : arm ? ' arm' : ''}" data-pl-go>${m ? m[1] : arm ? `${esc(arm)}<small>Touche encore pour confirmer</small>` : P ? 'Garder ce plan' : 'C’est mon plan'}</button></div>`;
}
function renderDayPlan() {
  document.querySelectorAll('[data-dplan]').forEach(el => {
    if (el.contains(document.activeElement) && document.activeElement.tagName === 'TEXTAREA') return; /* jamais pendant qu'il écrit */
    const h = dayPlanHtml(); if (el.__h !== h || !el.firstChild) { el.__h = h; el.innerHTML = h; }
  });
}
function planToggle(on, host) {
  planOpen = on; planDraft = null; planArm = 0; document.activeElement?.blur(); renderDayPlan(); if (curPage === 'home') hmHead();
  const c = on && host.querySelector('.pl'); if (c) window.scrollTo({ top: Math.max(0, c.getBoundingClientRect().top + scrollY - (typeof kbTop === 'function' ? kbTop() : 56) - 10), behavior: 'smooth' });
}
document.addEventListener('click', async e => {
  const host = e.target.closest('[data-dplan]'); if (!host) return;
  const q = s => e.target.closest(s); let b;
  if (q('[data-plan-open]')) { ordVib(8); planToggle(true, host); return; }
  if (q('[data-plan-close]')) { ordVib(8); planToggle(false, host); return; }
  if (!planOpen) return;
  const d = plDraft(), ta = host.querySelector('[data-pl-p]'); if (ta) d.parade = ta.value;
  const draw = () => { ordVib(8); planArm = 0; document.activeElement?.blur(); renderDayPlan(); };
  if ((b = q('[data-pl-i]'))) { const v = b.dataset.plI; d.instr = d.instr.includes(v) ? d.instr.filter(x => x !== v) : [...d.instr, v]; draw(); return; }
  if ((b = q('[data-pl-n]'))) { const c = plCap(); d.maxPos = b.dataset.plN === '+' ? Math.min(c || 50, Math.max(6, d.maxPos) + 1) : +b.dataset.plN; draw(); return; }
  if ((b = q('[data-pl-o]'))) {
    if (d.obst !== b.dataset.plO) { d.obst = b.dataset.plO; d.parade = plParade(d.obst); } draw();
    const g = host.querySelector('.pl-go'), r = g && g.getBoundingClientRect(), nav = Math.min(...['nav', 'prepareStickyBar'].map($).filter(x => x && x.offsetHeight).map(x => x.getBoundingClientRect().top), innerHeight); if (r && r.bottom > nav - 8) window.scrollBy({ top: r.bottom - nav + 18, behavior: 'smooth' }); return;
  }
  if (!(b = q('[data-pl-go]')) || b.classList.contains('busy')) return;
  const m = plMiss(d); if (m) { const s = host.querySelector(`[data-pl-s="${m[0]}"]`); ordVib([30, 40, 30]); if (s) { s.classList.remove('hint-on'); void s.offsetWidth; s.classList.add('hint-on'); s.scrollIntoView({ block: 'center', behavior: 'smooth' }); } return; }
  if (plLoosen(d) && !(Date.now() - planArm < 6e4)) { document.activeElement?.blur(); planArm = Date.now(); ordVib(20); renderDayPlan(); return; }
  b.classList.add('busy');
  const P = dayPlan(), nowIso = new Date().toISOString(), plan = { instr: d.instr, maxPos: d.maxPos, obst: d.obst, parade: (d.parade || plParade(d.obst)).trim(), at: nowIso };
  if (P) plan.prev = [...(P.prev || []), { at: P.at, instr: P.instr, maxPos: P.maxPos, obst: P.obst }].slice(-6);
  try { await patchSettings(s => ({ dayPlans: { ...(s.dayPlans || {}), [todayKey()]: plan } })); } catch (err) { b.classList.remove('busy'); toast('Erreur : ' + err.message, true); return; }
  ordVib([20, 40, 20]); planToggle(false, host); renderStateCards?.(); updateHeaderBadge(); renderHome();
  if (curPage === 'home') window.scrollTo({ top: 0, behavior: 'smooth' }); /* l'anneau du haut a pris la forme du plan */
  toast('Plan posé. En dehors, l’appli te le dira avant d’entrer.');
});
