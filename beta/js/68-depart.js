/* ==========================================================================
   68. REPARTIR À ZÉRO, UNE SEULE FOIS (26/12, sa demande : « repartir sur un historique propre… validé qu'une seule fois, après je garde mon historique »)
   · Avant : les essais. Après : le vrai historique, écrit par cTrader. Le point de départ (`settings.zr` = { at, n }) ne se déplace plus et ne s'efface plus.
   · Part : positions prises, « pas prises », relevés, lectures jugées, idées finies, compteurs (droit d'exposition, règle du moment, envies, phrases).
     Reste : traits et notes, idées en cours, fiches préparées pas prises, règles, couleurs, ses phrases, la clé, et le compte FTMO : la perte est vraie, elle reste affichée.
   · cTrader renverrait 30 jours de transactions : tout ce qui s'est fermé avant le départ est ignoré (`zrOut`, dans `ctPositions`) et refusé à l'écriture (`dbPut`).
   · Jamais un moyen d'effacer la journée : rien d'ouvert, rien qui attend, aucune position prise aujourd'hui, pas de pause ni de gage en cours. Sinon la ligne d'arrêt repartirait pleine.
   · Après : toute position fermée chez cTrader s'écrit seule, même prise ailleurs (`ogAdopt`, 39) ; elle ne se supprime plus, ses chiffres ne se corrigent plus à la main (`zrFix` les remet), et une vieille sauvegarde ne ramène rien d'avant ni n'enlève rien d'après (`zrRestore`).
   · Limite dite : effacer les données de Chrome efface aussi l'appli, départ compris. cTrader, lui, garde toujours tout.
   ========================================================================== */
const ZR_K = 'tp-depart' + (IS_BETA ? '-beta' : '');
var ZR = { step: 0, busy: '', err: '' };
const zrAt = () => (settings && settings.zr && Number(settings.zr.at)) || 0;
/* fermée (ou laissée passer) avant le départ */
const zrOut = t => { const at = zrAt(); return !!at && (t.skip ? toTs(t.skip.at) < at : isExec(t) && isClosed(t) && closedTs(t) < at); };
const zrDate = ts => { const d = new Date(ts); return `${d.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })} à ${d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}`; };

/* ---------- le départ survit à tout ce que l'appli sait faire ---------- */
async function zrKeep() { /* noté à deux autres endroits du téléphone : une restauration ou une base refaite ne rend pas la remise à zéro une 2e fois */
  let L = null; try { L = JSON.parse(localStorage.getItem(ZR_K) || 'null'); } catch { }
  if (!L) L = await bkTx('readonly', (t, o) => { t.objectStore('meta').get('zr').onsuccess = e => { o.v = e.target.result ? e.target.result.zr : null; }; }).catch(() => null);
  const S = settings.zr, Z = S && L ? (Number(S.at) <= Number(L.at) ? S : L) : S || L; if (!Z || !(Number(Z.at) > 0)) return;
  if (!S || S.at !== Z.at) await patchSettings({ zr: Z });
  try { localStorage.setItem(ZR_K, JSON.stringify(Z)); } catch { }
  await bkTx('readwrite', t => { t.objectStore('meta').put({ id: 'zr', zr: Z }); }).catch(() => { });
}

/* ---------- ce qui empêche de le faire maintenant ---------- */
function zrWhy() {
  const L = [], open = trades.some(t => isExec(t) && !isClosed(t)) || Object.keys(OR.pos || {}).length > 0, wait = ordListOrds().length + lnList().length + rsList().length;
  if (!ctReady()) L.push('cTrader n’est pas branché : c’est lui qui écrira ton historique.');
  if (open) L.push('Une position est encore ouverte.');
  if (wait) L.push(`${plur(wait, 'entrée')} ${wait > 1 ? 'attendent' : 'attend'} encore.`);
  if (dayStats().n > 0) L.push('Tu as pris une position aujourd’hui. Fais-le un matin, avant la première.');
  if (pauseLeft() > 0) L.push('Ta pause n’est pas finie.'); if (gageActive()) L.push('Ton gage de 24 h court encore.');
  return L;
}
const zrCount = () => ({ t: trades.filter(isExec).length, s: skipped.length, a: acts.length });

/* ---------- la remise à zéro ---------- */
/* ce qui reste, calculé d'un coup ; écrit d'un seul bloc (`dbRestore`) : tout ou rien */
function zrPlan(at) {
  const today = todayKey(), day = o => Object.fromEntries(Object.entries(o || {}).filter(([k]) => k >= today)), clean = x => { const { rd, rdOld, ...r } = x; return r; };
  const T = trades.filter(t => !isExec(t)), used = new Set([...trades.filter(isExec), ...skipped].flatMap(t => t.links || [])), mine = new Set(T.flatMap(t => t.links || [])), live = new Set(idLive().filter(o => o.a).map(o => o.a.id));
  const A = analyses.filter(a => mine.has(a.id) || (live.has(a.id) && !a.end && !used.has(a.id)));
  return { trades: T.map(clean), analyses: A.map(clean), acts: acts.filter(a => dayOf(toTs(a.date)) === today), set: s => ({ ...s, zr: { at, n: zrCount() }, expoStart: new Date(at).toISOString(), commit: s.commit ? { ...s.commit, since: new Date(at).toISOString() } : s.commit, commitHist: [], envies: [], msgs: {}, disarmed: [], dayLog: day(s.dayLog), dayPlans: day(s.dayPlans), dayOff: {}, gageLog: {}, laterT: null, lastReview: '', repriseAck: '' }) };
}
async function zrGo() {
  if (ZR.busy || zrAt()) return; ZR.busy = 'Vérification…'; ZR.err = ''; zrDraw();
  try {
    if (!await zrFresh()) throw new Error('cTrader ne répond pas. Rien n’a été effacé.');
    const W = zrWhy(); if (W.length) throw new Error(W[0] + ' Rien n’a été effacé.');
    await patchSettings({}); /* les écritures en attente passent d'abord */
    const at = Date.now(), P = zrPlan(at), gone = trades.filter(isExec).map(t => t.id);
    await dbRestore({ trades: P.trades, analyses: P.analyses, acts: P.acts, settings: P.set(await freshSettings()) });
    settings = await freshSettings(); ZR.step = 0; await zrKeep();
    /* à partir d'ici c'est fait ; le reste n'est que du rangement */
    await ctSave({ matchFrom: new Date(at).toISOString(), arLog: [], gfLog: [], flLog: [] }).catch(() => { });
    for (const id of gone) await dbDel('meta', 'film-' + id).catch(() => { }); await dbDel('meta', 'trailSim').catch(() => { });
    FM.D = {}; RC.at = {}; _expoC = null; ctPosC = null; evPick = ''; await loadSettings(); await refresh(); bkCopy().catch(() => { });
    ordVib([30, 60, 30, 60, 60]); toast('C’est fait. Ton vrai historique commence maintenant.');
  } catch (e) { ZR.step = 0; ZR.err = e.message; ordVib(30); }
  ZR.busy = ''; setSync(); zrDraw();
}
/* relire cTrader : une position fermée il y a une minute, ou ouverte ailleurs, doit être vue avant */
async function zrFresh() { for (let i = 0; i < 40 && ctBusy; i++) await new Promise(r => setTimeout(r, 250)); return await ctSync(false); }
async function zrNext() {
  if (ZR.busy) return; ZR.busy = 'Je relis cTrader…'; ZR.err = ''; zrDraw();
  try {
    if (!await zrFresh()) throw new Error('cTrader ne répond pas. Réessaie avec du réseau.');
    if (!zrWhy().length) { await bkCopy('depart').catch(() => { }); downloadBlob(new Blob([JSON.stringify(await backupData())], { type: 'application/json' }), `trading-archive-essais-${todayKey()}.json`); ZR.step = 1; }
  } catch (e) { ZR.err = e.message; }
  ZR.busy = ''; zrDraw();
}

/* ---------- après : l'historique tient ---------- */
/* une sauvegarde qu'on restaure : rien d'avant le départ, rien d'après ne disparaît */
function zrRestore(d, ns) {
  const at = zrAt(); if (!at) return d; const day = dayOf(at), old = v => toTs(v) < at, here = new Set(analyses.map(a => a.id)), has = new Set(), keyed = o => Object.fromEntries(Object.entries(o || {}).filter(([k]) => k >= day));
  const T = d.trades.filter(t => !zrOut(t)); T.forEach(t => has.add(t.id)); trades.filter(t => isExec(t) && !has.has(t.id)).forEach(t => T.push(t));
  const strip = x => { const r = { ...x }; if (r.rd && r.rd.at < at) delete r.rd; if (r.rdOld) r.rdOld = r.rdOld.filter(q => q.at >= at); return r; };
  if (ns) Object.assign(ns, { zr: settings.zr, expoStart: settings.expoStart, dayLog: keyed(ns.dayLog), dayPlans: keyed(ns.dayPlans), dayOff: keyed(ns.dayOff), gageLog: keyed(ns.gageLog), envies: (ns.envies || []).filter(x => !old(x.at)), commitHist: settings.commitHist || [], msgs: old(d.exported) ? settings.msgs || {} : ns.msgs, commit: ns.commit && old(ns.commit.since) ? settings.commit : ns.commit, disarmed: (ns.disarmed || []).filter(x => x.at >= at) });
  return { ...d, trades: T.map(strip), analyses: (d.analyses || []).filter(a => here.has(a.id) || !old(a.updated || a.created)).map(strip), acts: (d.acts || d.activations || []).filter(a => dayOf(toTs(a.date)) >= day) };
}
const zrLock = t => !!zrAt() && !!(t && t.ct && t.ct.posId);
/* chiffres d'une position cTrader changés à la main : cTrader a le dernier mot */
function zrFix(t, p) {
  if (!zrLock(t) || !p || !p.closed || !isClosed(t) || !Number.isFinite(p.net)) return [];
  const far = (a, b, e) => Number.isFinite(b) && !(Math.abs(num(a) - b) <= e), px = Math.max(1e-6, .6 / 10 ** (p.digits || 2)), K = [];
  if (far(t.close.pnl, p.net, .011)) K.push('pnl'); if (far(t.tExitActual, p.exit, px)) K.push('exit'); if (far(t.tEntryActual, p.entry, px)) K.push('entry'); if (far(t.tLotActual, p.lots, .0051)) K.push('lot');
  return K;
}

/* ---------- Réglages → la dernière ligne ---------- */
HM_I.flag = '<path d="M5 21V4M5 4h11l-2 4 2 4H5"/>';
const zrSum = () => zrAt() ? ['green', 'Ton historique', `depuis le ${new Date(zrAt()).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })}, définitif`] : ['', 'Repartir à zéro', 'une seule fois, après tes essais'];
function zrHtml() {
  if (zrAt()) return `<p class="st-n">Il compte depuis le <b>${zrDate(zrAt())}</b>. Il ne peut plus être remis à zéro.</p><ul class="zr-l ok"><li>${hmIc('ok')}Tes positions et leurs résultats viennent de cTrader, sans les corriger à la main.</li><li>${hmIc('ok')}Une position prise ne se supprime plus.</li><li>${hmIc('ok')}Une vieille sauvegarde ne ramène rien d’avant.</li></ul>`;
  const n = zrCount(), W = zrWhy(), E = ZR.err ? `<p class="zr-e">${esc(ZR.err)}</p>` : '';
  if (ZR.busy) return `<p class="st-n">${esc(ZR.busy)}</p>`;
  if (ZR.step === 1 && !W.length) return `<p class="zr-b">C’est la seule fois.</p><p class="st-n">Une archive de tes essais vient d’être téléchargée. Elle sert de souvenir : elle ne reviendra pas dans l’appli.</p>
    <button type="button" class="or-hold zr-h" data-hold="zr" data-ms="3000"><span class="or-hold-fill"></span><b>Repartir à zéro pour de bon</b><small>Maintiens 3 s</small></button><button type="button" class="hl-do" data-zr="stop">Pas maintenant</button>`;
  return `<p class="st-n">À faire quand tes essais sont finis. Ton vrai historique commence là, et tu ne pourras plus jamais l’effacer.</p>
    <div class="zr-2"><div><b>S’efface</b><ul class="zr-l"><li>${plur(n.t, 'position')}</li>${n.s ? `<li>${n.s} pas ${n.s > 1 ? 'prises' : 'prise'}</li>` : ''}${n.a ? `<li>${plur(n.a, 'relevé')} d’état</li>` : ''}<li>tes compteurs et ton droit d’exposition</li></ul></div>
    <div class="k"><b>Reste</b><ul class="zr-l"><li>tes traits et tes notes</li><li>tes idées en cours</li><li>tes règles et tes couleurs</li><li>ton solde FTMO, perte comprise</li></ul></div></div>
    ${W.length ? `<div class="zr-w"><b>Pas maintenant</b>${W.map(x => `<span>${x}</span>`).join('')}</div>` : ''}${E}<button type="button" class="hl-do zr-go" data-zr="next" ${W.length ? 'disabled' : ''}>Continuer</button>`;
}
function zrDraw() { if (OR.hold && OR.hold.el.dataset.hold === 'zr') return; if (SET.open !== 'rz' && !ZR.busy) { ZR.step = 0; ZR.err = ''; } setHtml($('zrBox'), zrHtml()); }
$('zrBox').addEventListener('pointerdown', ordHoldStart);
$('zrBox').addEventListener('click', e => { const b = e.target.closest('[data-zr]'); if (!b) return; ordVib(10); if (b.dataset.zr === 'next') zrNext(); else { ZR.step = 0; zrDraw(); } });
/* « corriger » les faits d'une position cTrader, une fois l'historique lancé : fermé, et dit pourquoi */
document.addEventListener('click', e => { const s = e.target.closest('.ct-facts[data-lock] > summary'); if (!s) return; e.preventDefault(); ordVib(10); toast('Ces chiffres viennent de cTrader. Depuis ton départ, ils ne se changent plus.'); }, true);
