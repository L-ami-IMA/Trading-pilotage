/* ==========================================================================
   POSITIONS PRISES SANS FICHE, HORS DU DIRECT (remplace l'ancien écran « Exécutée »)
   · nxFromCt : position cTrader déjà clôturée, sans fiche → sa fiche se crée seule avec les faits (une touche).
     Encore ouverte, elle est créée sans rien demander (26-positions.js).
   · la feuille « Position prise ailleurs » : autre compte, ou cTrader pas branché. Le strict nécessaire ;
     gestion, sortie et bilan se remplissent dans la fiche, au même endroit que toutes les autres.
   Dans les deux cas : source « retro », jamais « préparée » (l'appli enregistre toujours ce qui s'est passé, sans l'embellir).
   ========================================================================== */
async function nxFromCt(p) {
  try {
    let t = await opAdopt(p) || trades.find(x => x.id === `ct-${CT.acc}-${p.id}`); if (!t) throw new Error('position introuvable');
    if (p.closed && !isClosed(t)) { t = ctApplyPatch(t, p, [], true); await dbPut('trades', t); upsert(trades, t); }
    delete ctOpenCard[p.id]; renderAll(); go('journal'); showT(t.id, false, 'edit', 's1');
    toast('Les faits viennent de cTrader. Dis seulement comment tu es entré.');
    if (CT) ctSync(false);
  } catch (e) { toast('Fiche pas créée : ' + e.message, true); renderHome(); }
}

/* ---------- la feuille ---------- */
var NX = null; /* saisie en cours, gardée si tu fermes sans enregistrer */
const nxNew = () => ({ inst: '', dir: '', e: '', sl: '', lot: '', at: now(), st: 'open', x: '', xAt: '', pnl: '', prep: '' });
function nxOpen() {
  if (document.querySelector('.nxs')) return;
  NX = NX || nxNew();
  const el = document.createElement('div'); el.className = 'nxs'; el.setAttribute('data-noswipe', '');
  const seg = (k, L) => `<div class="nx-seg" data-nxs="${k}">${L.map(([v, l, c]) => `<button type="button" data-v="${v}" class="${c || ''}">${l}</button>`).join('')}</div>`;
  const f = (k, l, ph = '') => `<label class="nx-f"><small>${l}</small><input data-nx="${k}" inputmode="decimal" autocomplete="off" placeholder="${ph}"></label>`;
  const insts = [...new Set([...favList(), NX.inst].filter(Boolean))].slice(0, 8);
  el.innerHTML = `<div class="nx-scrim" data-nx-x></div><div class="nx-p" role="dialog" aria-modal="true" aria-label="Position prise ailleurs">
    <div class="nx-h"><b>Position prise ailleurs</b><button type="button" class="or-x" data-nx-x aria-label="Fermer">${cvIc('x')}</button></div>
    <p>${ordAvail() ? 'Prise dans cTrader, elle arrive toute seule sur l’Accueil : rien à noter ici.' : 'Note la réalité : un écart enregistré vaut mieux qu’un écart caché.'}</p>
    ${seg('inst', insts.map(x => [esc(x), esc(x)]))}
    ${seg('dir', [['Achat', '▲ Achat', 'up'], ['Vente', '▼ Vente', 'dn']])}
    <div class="nx-g">${f('e', 'Entrée', 'prix')}${f('sl', 'Stop', 'prix')}${f('lot', 'Lot', '0,01')}</div>
    <label class="nx-f"><small>Heure d’entrée</small><input type="datetime-local" data-nx="at"></label>
    ${seg('st', [['open', 'Encore ouverte'], ['closed', 'Déjà fermée']])}
    <div class="nx-c"><div class="nx-g two">${f('x', 'Sortie', 'prix')}${f('pnl', 'Résultat (' + cuS() + ')', '')}</div><label class="nx-f"><small>Heure de sortie</small><input type="datetime-local" data-nx="xAt"></label></div>
    <small class="nx-q">Comment es-tu entré ?</small><input type="hidden" id="nxPrep"><div class="seg nx-seg" data-for="nxPrep" data-nxs="prep"><button type="button" data-v="thought" class="ok">Préparé</button><button type="button" data-v="mixed" class="warn">Au feeling</button><button type="button" data-v="impulse" class="bad">Impulsif</button></div>
    <button type="button" class="nx-go" data-nx-go></button></div>`;
  document.body.appendChild(el); requestAnimationFrame(() => el.classList.add('on'));
  el.querySelectorAll('[data-nx]').forEach(i => { i.value = NX[i.dataset.nx]; });
  navPush({ ...(history.state || { page: curPage }), nx: 1 }); nxDraw();
}
function nxClose(fromPop) {
  const el = document.querySelector('.nxs'); if (!el) return; el.remove();
  if (!fromPop && history.state && history.state.nx) { ignorePop++; history.back(); }
}
/* résultat calculé depuis les prix tant que tu n'en écris pas un autre */
function nxPnl() {
  const pv = pvMap()[String(NX.inst).toUpperCase()], v = sgn(NX.dir) * (num(NX.x) - num(NX.e)) * num(NX.lot) * pv;
  return String(NX.pnl).trim() !== '' ? num(NX.pnl) : Number.isFinite(v) && sgn(NX.dir) ? +v.toFixed(2) : NaN;
}
/* ce qui manque, une seule chose à la fois */
function nxMiss() {
  const d = sgn(NX.dir), e = num(NX.e), sl = num(NX.sl), cl = NX.st === 'closed', soon = Date.now() + 5 * 6e4, a = NX.at ? new Date(NX.at).getTime() : NaN, x = NX.xAt ? new Date(NX.xAt).getTime() : NaN;
  return !NX.inst ? 'Choisis l’instrument' : !d ? 'Achat ou vente ?' : !(e > 0) ? 'Indique ton entrée' : !cl && !Number.isFinite(sl) ? 'Indique ton stop : sans lui, ton risque est inconnu' : Number.isFinite(sl) && !cl && d * (e - sl) < 0 && Math.abs(e - sl) / e > 0.2 ? 'Vérifie ton stop' : !(num(NX.lot) > 0) ? 'Indique ton lot'
    : !Number.isFinite(a) ? 'Indique l’heure d’entrée' : a > soon ? 'Heure d’entrée dans le futur' : cl && !(num(NX.x) > 0) ? 'Indique ta sortie' : cl && !Number.isFinite(x) ? 'Indique l’heure de sortie' : cl && x < a ? 'Sortie avant l’entrée : vérifie les heures' : cl && x > soon ? 'Heure de sortie dans le futur' : cl && !Number.isFinite(nxPnl()) ? 'Indique le résultat' : !NX.prep ? 'Dis comment tu es entré' : '';
}
function nxDraw() {
  const el = document.querySelector('.nxs'); if (!el) return;
  el.querySelectorAll('[data-nxs]').forEach(s => [...s.children].forEach(b => { const on = NX[s.dataset.nxs] === b.dataset.v; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); }));
  el.querySelector('.nx-c').classList.toggle('hide', NX.st !== 'closed');
  { const p = el.querySelector('[data-nx=pnl]'), v = nxPnl(); p.placeholder = String(NX.pnl).trim() === '' && Number.isFinite(v) ? fmM(v) : ''; }
  const m = nxMiss(), g = el.querySelector('[data-nx-go]'); g.textContent = m || 'Enregistrer'; g.classList.toggle('off', !!m);
}
async function nxSave() {
  if (nxMiss()) { ordVib([30, 40, 30]); return; } /* le bouton dit déjà ce qui manque */
  const g = document.querySelector('[data-nx-go]'); if (g.disabled) return; g.disabled = true; /* un seul enregistrement, même en double toucher */
  const nowIso = new Date().toISOString(), cl = NX.st === 'closed', raw = v => String(v).trim().replace(',', '.'), execAt = new Date(NX.at).toISOString(), exitAt = cl ? new Date(NX.xAt).toISOString() : '', rec = {};
  TF.forEach(k => { rec[k] = ''; });
  Object.assign(rec, {
    id: crypto.randomUUID(), source: 'retro', tDate: NX.at, tInstrument: NX.inst, tDirection: NX.dir, tEntryActual: raw(NX.e), tLotActual: raw(NX.lot), tStop: raw(NX.sl), stopInit: raw(NX.sl), tExecAt: execAt, tPrep: NX.prep,
    tExitActual: cl ? raw(NX.x) : '', tExitAt: exitAt, closedAt: exitAt, closedApprox: false, close: cl ? { pnl: String(nxPnl()) } : {}, exitm: {},
    tSelf: [], tSelfG: [], noMiss: false, quality: false, plan: false, images: [], links: [], created: nowIso, updated: nowIso, events: [{ date: nowIso, label: 'Position prise ailleurs, notée après l’entrée' }]
  });
  try {
    const r0 = riskReal(rec); if (r0 > 0) rec.tRisk = String(+r0.toFixed(2));
    rec.hot = hotSnap(rec); rec.sits = sitsAt(toTs(execAt), { retro: true, risk: riskAtEntry(rec), excludeId: rec.id, instr: rec.tInstrument, now: Date.now() - toTs(execAt) < 36e5 });
    rec.snapshot = await makeSnapshot(rec, false);
    const bp = breachPatch(execBreaches(rec, toTs(execAt), false), nowIso); if (bp.execBreach) rec.execBreach = bp.execBreach; rec.events.push(...(bp.events || []));
    await dbPut('trades', rec); upsert(trades, rec);
  } catch (e) { g.disabled = false; toast('Pas enregistrée : ' + e.message, true); return; }
  NX = null; nxClose(); renderAll(); ordVib([15, 30, 15]);
  const r = prepRate(); toast(`Notée honnêtement : ton journal reste vrai. ${r.prep} de tes ${r.n} dernières positions étaient préparées.`);
  setTimeout(() => { if (cl) { go('journal'); showT(rec.id, false, 'edit', 's4'); } else goHomeTo(rec.id); }, 60); /* après le « retour » de la feuille */
}
document.addEventListener('click', e => {
  if (e.target.closest('[data-nx-open]')) { ordVib(8); nxOpen(); return; }
  const el = e.target.closest('.nxs'); if (!el) return;
  if (e.target.closest('[data-nx-x]')) { nxClose(); return; }
  if (e.target.closest('[data-nx-go]')) { nxSave(); return; }
  const b = e.target.closest('[data-nxs] button'); if (!b) return;
  const k = b.parentNode.dataset.nxs; ordVib(8); NX[k] = b.dataset.v; if (k === 'prep') $('nxPrep').value = b.dataset.v;
  if (k === 'st' && NX.st === 'closed' && !NX.xAt) { NX.xAt = now(); el.querySelector('[data-nx=xAt]').value = NX.xAt; }
  nxDraw();
});
document.addEventListener('input', e => { const i = e.target.closest && e.target.closest('.nxs [data-nx]'); if (i) { NX[i.dataset.nx] = i.value; nxDraw(); } });
