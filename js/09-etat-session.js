/* ==========================================================================
   14. ÉTAT ÉMOTIONNEL, SESSION, SAISIE RAPIDE, LOT SUGGÉRÉ
   ========================================================================== */
const TAGS = ['Opportunité manquée', 'Euphorie / gains', 'Perte / frustration', "Ennui / envie d'agir", 'Fatigue', 'Accumulation'];
const DEF = { red: 8, fresh: 45, pause: 10, loss: '', maxPos: '', favs: '', pv: '', recMin: 120, lossPause: 10, riskFavs: '50, 100, 200', streak: 3, riskDef: '', scaleTol: 0.1, pg: '2', gage: { on: true, stop: true, adds: true, loss: true }, acctBase: '100000', acctType: '2step' };
let settings = { ...DEF };
let qaTags = new Set();
const cfgN = k => Number(settings[k]) || DEF[k];
const cfg0 = k => Number(settings[k]) || 0;
const actAge = () => acts.length ? (Date.now() - toTs(acts[0].date)) / 60000 : Infinity;
const isRed = a => !!a && (a.level >= cfgN('red') || a.urge >= cfgN('red'));
const pauseLeft = () => isRed(acts[0]) ? Math.max(0, Math.ceil(cfgN('pause') - actAge())) : 0;
let _pvC = null; /* relu seulement quand le réglage change : appelé des milliers de fois par écran */
function pvMap() {
  const src = String(settings.pv || ''); if (_pvC && _pvC.src === src) return _pvC.m;
  const m = {}; _pvC = { src, m };
  src.split(/[\n;]+/).forEach(l => { const [k, v] = l.split('='); const n = num(v); if (k && Number.isFinite(n)) m[k.trim().toUpperCase()] = n; });
  return m;
}

async function loadSettings() {
  const st = await dbGet('meta', 'settings');
  if (st) settings = { ...DEF, ...st };
  await applyPending(true);
  if (SET.keep) SET.keep = false; else setFill(); /* changements pas encore enregistrés : la saisie reste */
  renderPending();
  renderSettingsExtras();
  try { renderTodayCut(); } catch {}
}
/* valeur du point en petit tableau (le texte INSTRUMENT=valeur reste la donnée enregistrée), cadenas, âge de la sauvegarde */
/* CONTRÔLE DE LA VALEUR DU POINT : sur tes trades sortis au stop initial, la perte réelle doit valoir ~1 × le risque affiché.
   Sinon ta valeur du point est fausse, et TOUT ton risque affiché l'est aussi (lot, droit, ligne d'arrêt). */
function pvAudit() {
  const pv = pvMap(), by = {};
  trades.filter(t => isClosed(t) && t.exitm?.how === 'sl' && !(t.addsLog || []).length && !(Number(t.tPart) > 0) && !(t.ct && Number(t.ct.nDeals) > 2)).forEach(t => {
    const k = String(t.tInstrument || '').trim().toUpperCase(); if (!pv[k]) return;
    const risk = riskReal(t, { entry: t.tEntryFirst || t.tEntryActual, lot: t.tLotFirst || t.tLotActual, stop: stop0(t) || t.tStop });
    const gross = t.ct && Number.isFinite(Number(t.ct.gross)) ? Number(t.ct.gross) : NaN; /* hors commission et swap : seul le prix compte ici */
    const loss = Math.abs(Number.isFinite(gross) ? gross : Number(t.close?.pnl));
    if (!(risk > 0) || !(loss > 0)) return;
    (by[k] = by[k] || []).push({ r: loss / risk, ct: Number.isFinite(gross) });
  });
  return Object.entries(by).map(([k, L]) => {
    const v = L.map(x => x.r).sort((a, b) => a - b), n = v.length, med = n % 2 ? v[(n - 1) / 2] : (v[n / 2 - 1] + v[n / 2]) / 2; /* médiane : un glissement isolé ne fausse pas le verdict */
    return { k, n: L.length, med, ct: L.every(x => x.ct), pv: pv[k], fix: +(pv[k] * med).toPrecision(3), bad: L.length >= 2 && Math.abs(med - 1) > 0.1 };
  }).sort((a, b) => b.bad - a.bad || b.n - a.n);
}
function pvAuditHtml() {
  const A = pvAudit();
  if (!A.length) return '<p class="st-n">Contrôle automatique : dès 2 positions sorties au stop de départ sur un instrument, l’appli vérifie que ta perte réelle correspond au risque affiché.</p>';
  return `<div class="pva">${A.map(a => {
    const x = String(+a.med.toFixed(2)).replace('.', ',');
    if (a.n < 2) return `<div class="pva-r"><b>${esc(a.k)}</b><span>1 stop seulement : contrôle à partir de 2.</span></div>`;
    return a.bad ? `<div class="pva-r bad"><b>${esc(a.k)}</b><span>Sur ${a.n} stops, tu as perdu en réalité <b>${x} ×</b> le risque affiché. Ta valeur du point (${String(a.pv).replace('.', ',')}) semble ${a.med > 1 ? 'trop basse' : 'trop haute'} : plutôt <b>${String(a.fix).replace('.', ',')}</b>.${a.ct ? '' : ' (pertes saisies à la main : vérifie-les)'}</span><button type="button" class="small-btn" data-pvfix="${esc(a.k)}=${a.fix}">Corriger</button></div>`
      : `<div class="pva-r ok"><b>${esc(a.k)}</b><span>${a.n} stops : perte réelle = ${x} × le risque affiché. Valeur du point juste.</span></div>`;
  }).join('')}</div>`;
}
function renderPvAudit() { const b = $('pvAudit'); if (b) b.innerHTML = pvAuditHtml(); }
document.addEventListener('click', async e => {
  const b = e.target.closest('[data-pvfix]'); if (!b) return;
  if (!armOnce(b)) { b.textContent = 'Touche encore pour corriger'; return; }
  const [k, v] = b.dataset.pvfix.split('='), m = { ...pvMap() }; m[k] = Number(v);
  const txt = Object.entries(m).map(([a, c]) => `${a}=${c}`).join('\n');
  try { await patchSettings({ pv: txt }); } catch (err) { toast('Erreur : ' + err.message, true); return; }
  $('sPv').value = txt; renderPvTable(); renderPvAudit(); updatePrepareStatus(); setSync();
  toast(`Valeur du point ${k} : ${String(v).replace('.', ',')}. Tes risques affichés sont recalculés.`);
});
/* favoris et valeurs du point, une seule table : étoile = favori, dans l'ordre affiché ; les deux textes enregistrés (sFavs, sPv) ne changent pas de format */
function renderPvTable() {
  const box = $('pvTable'); if (!box) return;
  const fav = String($('sFavs').value || '').split(/[,;\n]+/).map(x => x.trim()).filter(Boolean), pv = String($('sPv').value || '').split(/[\n;]+/).map(l => l.split('=')).filter(x => x[0] && x[0].trim()).map(([k, v]) => [k.trim(), (v || '').trim()]), P = Object.fromEntries(pv.map(([k, v]) => [k.toUpperCase(), v]));
  const rows = [...fav.map(k => [k, P[k.toUpperCase()] || '', true]), ...pv.filter(([k]) => !fav.some(x => x.toUpperCase() === k.toUpperCase())).map(([k, v]) => [k, v, false])], br = {};
  Object.values((typeof CT !== 'undefined' && CT && CT.syms) || {}).forEach(y => { if (y.name) br[ctInstr(y.name).toUpperCase()] = y.name; });
  box.innerHTML = (rows.length ? '<div class="pv-h"><span></span><span>Instrument</span><span>1 point =</span></div>' : '') + rows.map(([k, v, f], i) => pvRowHtml(k, v, f, i, br[k.toUpperCase()])).join('') + '<button type="button" class="hl-do" data-pvadd>Ajouter un instrument</button>';
}
const pvRowHtml = (k, v, f, i, b) => `<div class="pv-row" data-pvr><button type="button" class="pv-st${f ? ' on' : ''}" data-pvstar aria-pressed="${!!f}" aria-label="Favori">${hmIc('star')}</button><label><input data-pvk value="${esc(k)}" placeholder="DAX" autocomplete="off" aria-label="Nom">${b && b.toUpperCase() !== k.toUpperCase() ? `<small>${esc(b)}</small>` : ''}</label><span class="${v || !k ? '' : 'miss'}"><input data-pvv value="${esc(v)}" placeholder="?" inputmode="decimal" autocomplete="off" aria-label="Valeur d’un point"><em>${cuS()}</em></span><button type="button" data-pvup aria-label="Monter"${i ? '' : ' disabled'}>${hmIc('up')}</button><button type="button" data-pvdel aria-label="Retirer">${cvIc('x')}</button></div>`;
function syncPvFromTable() {
  const L = [...$('pvTable').querySelectorAll('[data-pvr]')].map(r => [r.querySelector('[data-pvk]').value.trim(), r.querySelector('[data-pvv]').value.trim(), r.querySelector('[data-pvstar]').classList.contains('on')]).filter(x => x[0]);
  /* rien n'est réécrit si seul l'ordre d'affichage diffère : ouvrir l'écran ne compte pas comme un changement */
  const fv = L.filter(x => x[2]).map(x => x[0]), pt = L.filter(x => x[1]).map(([k, v]) => `${k.toUpperCase()}=${v}`), same = (a, b) => a.length === b.length && a.every((x, i) => x === b[i]);
  if (!same(fv, String($('sFavs').value).split(/[,;\n]+/).map(x => x.trim()).filter(Boolean))) $('sFavs').value = fv.join(', ');
  if (!same([...pt].sort(), String($('sPv').value).split(/[\n;]+/).map(x => x.trim()).filter(Boolean).sort())) $('sPv').value = pt.join('\n');
}
$('pvTable').addEventListener('input', syncPvFromTable);
$('pvTable').addEventListener('click', e => {
  const r = e.target.closest('[data-pvr]'), q = s => e.target.closest(s); let ch = false;
  if (q('[data-pvadd]')) { q('[data-pvadd]').insertAdjacentHTML('beforebegin', pvRowHtml('', '', true, 1)); const L = $('pvTable').querySelectorAll('[data-pvk]'); L[L.length - 1].focus(); return; }
  if (q('[data-pvstar]')) { q('[data-pvstar]').classList.toggle('on'); q('[data-pvstar]').setAttribute('aria-pressed', q('[data-pvstar]').classList.contains('on')); ch = true; }
  if (q('[data-pvup]') && r.previousElementSibling && r.previousElementSibling.matches('[data-pvr]')) { r.previousElementSibling.before(r); $('pvTable').querySelectorAll('[data-pvup]').forEach((b, i) => { b.disabled = !i; }); ch = true; }
  if (q('[data-pvdel]')) { r.remove(); ch = true; }
  if (ch) { ordVib(8); syncPvFromTable(); setSync(); }
});
/* demande au navigateur de ne jamais effacer les données de l'app quand l'appareil manque de place */
var storeSafe = null;
async function askPersist() {
  try {
    if (!navigator.storage?.persist) return;
    storeSafe = await navigator.storage.persisted() || await navigator.storage.persist();
    if ($('bkAge')) renderSettingsExtras();
  } catch {}
}
function renderSettingsExtras() {
  renderPvAudit(); if (!setDirty()) renderPvTable();
  const d = bkAge();
  if ($('bkAge')) $('bkAge').innerHTML = `<div class="st-age ${d === null || d >= 7 ? 'bad' : d >= 3 ? 'warn' : 'ok'}"><b>${d === null ? 'Aucune sauvegarde encore' : d < 1 ? 'Sauvegardé aujourd’hui' : `Sauvegardé il y a ${Math.floor(d)} j`}</b><small>${d === null ? 'Tes données ne sont que sur ce téléphone. ' : d >= 7 ? 'Une par semaine suffit. ' : ''}${storeSafe === true ? 'Stockage protégé : le navigateur ne l’effacera pas pour faire de la place.' : storeSafe === false ? 'Stockage non protégé : Chrome peut l’effacer si le téléphone manque de place. Installe l’appli sur l’écran d’accueil et sauvegarde chaque semaine.' : ''}</small></div>${bkHtml()}`;
  setSync();
}

/* --- sas de respiration (cohérence cardiaque : 5 s inspire / 5 s expire, 30 s) --- */
function breatheGate(why) {
  return new Promise(resolve => {
    const box = $('breathe'), ok = $('brOk'), circ = $('brCircle');
    const T = 30, t0 = Date.now();
    $('brWhy').textContent = why;
    ok.disabled = true;
    box.classList.remove('hide');
    let iv;
    const tick = () => {
      const el = (Date.now() - t0) / 1000, left = Math.max(0, Math.ceil(T - el)), inhale = Math.floor(el / 5) % 2 === 0;
      $('brTxt').textContent = left ? (inhale ? 'Inspire…' : 'Expire…') : 'C’est fait';
      circ.classList.toggle('in', !!left && inhale);
      $('brLeft').textContent = left ? left + ' s' : '✓';
      if (!left) { ok.disabled = false; clearInterval(iv); }
    };
    tick();
    iv = setInterval(tick, 250);
    const done = v => { clearInterval(iv); box.classList.add('hide'); circ.classList.remove('in'); ok.onclick = $('brCancel').onclick = null; resolve(v); };
    ok.onclick = () => { if (!ok.disabled) done(true); };
    $('brCancel').onclick = () => done(false);
  });
}
/* --- relevé d'état en 1 geste --- */
async function quickAct(level, urge, stay) { /* stay : répondu depuis « Comportement maintenant », la page reste où tu réponds (31/12) */
  if (level === 8 && urge === 7) level = Math.max(8, cfgN('red')); /* bouton « Chaud » : toujours au seuil rouge, même si tu l'as relevé */
  const left = pauseLeft();
  if (left > 0 && level < cfgN('red')) { toast(`Pause en cours : encore ${left} min avant un relevé plus bas.`, true); return; }
  if (level < 5) {
    const ll = lossPauseLeft(), rc = riskContext(Date.now(), '');
    if (ll > 0 || rc.length) {
      const why = ll > 0 ? `Une perte vient d’être clôturée (pause encore ${ll} min). « Calme » ne se coche pas en un réflexe.` : `Séquence à risque en cours : ${[...new Set(rc.map(c => c.label))].join(' + ')}. Vérifie ton calme avant de le déclarer.`;
      if (!await breatheGate(why)) { toast('Relevé annulé. Choisis l’état qui est vraiment le tien.'); return; }
    }
  }
  const entry = { date: new Date().toISOString(), level, urge, triggers: [], note: '' };
  const next = [entry, ...acts];
  try {
    await dbPut('meta', { id: 'acts', items: next });
    acts = next;
    relDetail = entry.date;
    hqOpen = false;
    qaTags.clear();
    $('tActivation').value = $('tActivationRange').value = level;
    $('tUrge').value = $('tUrgeRange').value = urge;
    renderActs(); updateHeaderBadge(); renderQA(); renderSession(); renderHome();
    toast(isRed(entry) ? `État chaud enregistré : pause de ${cfgN('pause')} min.` : 'État enregistré.');
    if (!stay) flAfter(() => flSee('.ckin:not(.act-ck)')); /* la question qui suit, en entier */
  } catch (err) { toast('Erreur : ' + err.message, true); }
}
document.querySelectorAll('.qs').forEach(b => b.onclick = () => quickAct(+b.dataset.l, +b.dataset.u));
/* --- sas de décompression : la pause devient active (compte à rebours + coût réel de cet état dans TON historique) --- */
function tiltCost() {
  const done = trades.filter(isClosed).filter(t => stateOf(t) === 'hot' || riskContext(entryTs(t), t.id).length).sort((x, y) => entryTs(y) - entryTs(x)).slice(0, 10);
  if (!done.length) return null;
  const pnl = done.reduce((a, t) => a + (Number(t.close.pnl) || 0), 0), r = done.reduce((a, t) => a + (rReal(t) ?? 0), 0);
  const sc = done.filter(t => !processScore(t).pending);
  return { n: done.length, pnl, r, wr: Math.round(100 * done.filter(t => Number(t.close.pnl) > 0).length / done.length), sc: sc.length, ok: sc.filter(t => processScore(t).n === 5).length };
}
/* « 0/2 conformes » sous « tes 4 derniers trades » se lisait comme une erreur (30/12) : un trade sans bilan n'est pas encore jugé, on le dit */
const confTxt = (ok, sc, n) => `${ok || 'aucune'} sur ${sc}${sc < n ? ` jugée${sc > 1 ? 's' : ''}` : ''} dans tes règles`;
function pauseSasHtml() {
  const lp = pauseLeft(), ll = lossPauseLeft(), left = Math.max(lp, ll);
  if (!left) return '';
  const tot = lp >= ll ? cfgN('pause') : cfgN('lossPause'), pr = Math.max(0, Math.min(1, left / tot)), Rr = 52, C = 2 * Math.PI * Rr;
  const c = tiltCost();
  /* ce que ces moments t'ont coûté : en discipline d'abord, le R ensuite, jamais l'argent */
  const cost = c ? `<div class="sas-cost ${c.ok < c.sc ? 'bad' : ''}"><small>${c.n > 1 ? `Tes ${c.n} dernières positions prises` : 'Ta dernière position prise'} en état chaud ou juste après une perte</small><b>${c.sc ? confTxt(c.ok, c.sc, c.n) : 'Pas encore jugées'}</b><span>${fmtR(c.r)} au total</span></div>`
    : '<p class="hint" style="margin:8px 0 0;text-align:center">Pas encore d’historique en état chaud : chaque pause respectée construit le tien.</p>';
  return `<div class="sas">
    <div class="sas-breath"><svg viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="${Rr}" class="sb-bg"/><circle cx="60" cy="60" r="${Rr}" class="sb-fg" stroke-dasharray="${(C * pr).toFixed(1)} ${C.toFixed(1)}" transform="rotate(-90 60 60)"/></svg>
      <div class="sb-core"></div><div class="sb-num"><b>${left}</b><small>min</small></div></div>
    <div class="sb-cue"><span class="in">Inspire…</span><span class="out">Expire…</span></div>
    <div class="sas-h"><b>${lp >= ll ? 'Pause après état chaud' : 'Pause après une perte'}</b><small>${hmNb(esc(fwTxt(fwPick('pause', (acts[0] || {}).date + '|' + (lp >= ll)))))}</small></div>
    ${cost}
  </div>`;
}
function renderQA() {
  const sasH = pauseSasHtml();
  ['pauseSas', 'pauseSasH'].forEach(id => { const el = $(id); if (el && el.dataset.k !== sasH) { el.dataset.k = sasH; el.innerHTML = sasH; } });
  const a = acts[0], left = pauseLeft(), stale = actAge() > cfgN('fresh');
  renderStateCards();
  renderRelDetail();
  $('quickAct').classList.toggle('red', left > 0);
  $('quickAct').classList.toggle('stale', stale && !left);
  $('qaInfo').textContent = !a ? 'Aucun relevé : fais-le avant d’entrer.' : left > 0 ? `Pause : encore ${left} min` : `${a.level}/10 · envie ${a.urge}/10 · ${ago(a.date)}${stale ? ' — à refaire' : ''}`;
}
function onEnterPrepare() {
  if (!$('tId').value && acts.length && actAge() <= cfgN('fresh')) {
    const a = acts[0];
    $('tActivation').value = $('tActivationRange').value = a.level;
    $('tUrge').value = $('tUrgeRange').value = a.urge;
  }
  renderQA();
  if (!$('tId').value && (pauseLeft() > 0 || lossPauseLeft() > 0)) setPTab('state');
  updatePrepareStatus();
}

/* --- bandeau de session --- */
/* Trois dates, chacune pour ce qu'elle mesure :
   préparation = tDate · exécution = tExecAt · clôture = closedAt · écart de gestion = date de l'événement (stopLog, addsLog) */
/* appelée des centaines de fois par écran : le jour d'un quart d'heure ne se calcule qu'une fois (aucun fuseau ne change de jour en dehors d'un quart d'heure rond) */
const dayC = new Map(); document.addEventListener('visibilitychange', () => dayC.clear()); /* fuseau changé pendant l'absence */
function dayOf(ts) {
  if (!Number.isFinite(ts) || ts <= 0) return ''; const q = Math.floor(ts / 9e5); let d = dayC.get(q);
  if (d === undefined) { if (dayC.size > 4000) dayC.clear(); dayC.set(q, d = new Date(ts).toLocaleDateString('sv')); } return d;
}
function isExec(t) { return !!String(t?.tEntryActual || '').trim(); }
function execTsOf(t) { return toTs(t.tExecAt || t.tDate || t.created); }
function closeTsOf(t) { return toTs(t.closedAt || t.tExitAt || t.tExecAt || t.tDate || t.created); }
/* Risque réel au stop : entrée, stop et lot RÉELLEMENT exécutés × valeur du point (o remplace des champs).
   Stop au-delà de l'entrée (break even, stop en gain) = 0. Valeur du point, stop ou lot inconnu : null, jamais inventé. */
function riskReal(t, o = {}) {
  const dir = o.dir ?? t.tDirection, d = dir === 'Achat' ? 1 : dir === 'Vente' ? -1 : 0;
  const e = num(o.entry ?? t.tEntryActual), s = num(o.stop ?? t.tStop), lot = num(o.lot ?? (String(t.tLotActual ?? '').trim() || t.tLotPlan));
  const pv = pvMap()[String(t.tInstrument || '').trim().toUpperCase()];
  if (!d || !pv || ![e, s, lot].every(Number.isFinite) || lot <= 0) return null;
  return Math.max(0, d * (e - s)) * lot * pv;
}
/* pourquoi le risque réel n'est pas calculable (texte court), ou '' */
function riskWhyUnk(t) {
  if (!pvMap()[String(t.tInstrument || '').trim().toUpperCase()]) return `valeur du point inconnue pour ${String(t.tInstrument || '?').trim() || '?'} (Réglages)`;
  if (!String(t.tStop ?? '').trim()) return 'stop non renseigné';
  return 'entrée, lot ou direction incomplets';
}
/* risque encore ouvert d'une position : réel si calculable, sinon le risque déclaré (estimation) */
/* stop en place à l'instant ts, reconstitué depuis le journal des stops (le premier changement postérieur donne l'ancien stop) */
function stopAt(t, ts) {
  if (!Number.isFinite(ts)) return t.tStop;
  const later = (t.stopLog || []).filter(x => toTs(x.at) > ts).sort((a, b) => toTs(a.at) - toTs(b.at))[0];
  return later && String(later.from ?? '').trim() ? later.from : t.tStop;
}
/* risque encore ouvert d'une position, maintenant ou à l'instant at (stop et lot de ce moment-là).
   est = estimation : lot réel absent (lot prévu utilisé) ou risque déclaré faute de mieux. */
function riskOpen(t, at = Infinity) {
  const o = {}, lotA = String(t.tLotActual ?? '').trim();
  if (at !== Infinity) {
    o.stop = stopAt(t, at);
    if ((t.addsLog || []).some(a => toTs(a.at) > at) && String(t.tLotFirst ?? '').trim()) o.lot = t.tLotFirst;
  }
  if (at === Infinity && lotA && Number(t.ct?.closedLots) > 0 && num(lotA) > Number(t.ct.closedLots)) o.lot = String(num(lotA) - Number(t.ct.closedLots)); /* une part déjà clôturée chez cTrader ne risque plus rien */
  const r = riskReal(t, o);
  if (r !== null) return { v: r, est: !lotA && o.lot === undefined };
  const tr = num(t.tRisk); return { v: Number.isFinite(tr) && tr > 0 ? tr : 0, est: true };
}
/* Statistiques d'une journée vues à un instant donné : seuls comptent les événements ANTÉRIEURS à cut.
   cut = Infinity : la journée telle qu'elle est maintenant. exId : la position qu'on est en train de contrôler.
   unk : écarts anciens sans date précise qu'on ne peut pas situer avant ou après cut (« non vérifiable »). */
function dayStats(k = todayKey(), cut = Infinity, exId = '', exT = null) {
  const live = cut === Infinity, bf = ts => ts < cut, T = trades.filter(t => t.id !== exId);
  const ex = T.filter(t => isExec(t) && dayOf(execTsOf(t)) === k && bf(execTsOf(t)));
  let unk = 0;
  const evCount = (logTs, legacy) => T.filter(t => {
    const L = logTs(t);
    if (L.length) return L.some(ts => dayOf(ts) === k && bf(ts));
    if (!legacy(t)) return false;
    const ts = execTsOf(t);
    if (dayOf(ts) !== k) return false;
    if (live) return true;
    if (bf(ts)) unk++;
    return false;
  }).length;
  const open = T.filter(t => isExec(t) && bf(execTsOf(t)) && (!isClosed(t) || closeTsOf(t) >= cut)).map(t => riskOpen(t, cut));
  const X = typeof opDay === 'function' ? opDay(k, cut, exT) : { n: 0, pnl: 0, exposed: 0, unk: 0 }; /* positions cTrader pas encore reliées à une fiche */
  return {
    n: ex.length + X.n,
    pnl: T.filter(t => isClosed(t) && dayOf(closeTsOf(t)) === k && bf(closeTsOf(t))).reduce((a, t) => a + (Number(t.close.pnl) || 0), X.pnl),
    moved: evCount(t => (t.stopLog || []).filter(x => x.widened).map(x => toTs(x.at)), stopWidened),
    over: ex.filter(t => lotOverPlan(t)).length,
    addViol: evCount(t => (t.addsLog || []).filter(x => x.violation).map(x => toTs(x.at)), addViolation),
    breach: ex.filter(t => (t.execBreach || []).length).length,
    /* risque encore ouvert au stop (pas un drawdown réel) ; expEst : au moins une valeur est le risque déclaré, faute de mieux */
    exposed: open.reduce((a, r) => a + r.v, X.exposed),
    expEst: open.some(r => r.est && r.v > 0) || X.unk > 0,
    unk
  };
}
/* états à un instant donné (contrôle des saisies après coup) */
function pauseAt(at) { const a = acts.filter(x => toTs(x.date) <= at).sort((x, y) => toTs(y.date) - toTs(x.date))[0]; if (!a || !isRed(a)) return 0; return Math.max(0, Math.ceil(cfgN('pause') - (at - toTs(a.date)) / 6e4)); }
function lossPauseAt(at, exId) { let last = 0; trades.forEach(t => { if (t.id !== exId && isClosed(t) && Number(t.close.pnl) < 0 && closeTsOf(t) <= at) last = Math.max(last, closeTsOf(t)); }); return last ? Math.max(0, Math.ceil(cfgN('lossPause') - (at - last) / 6e4)) : 0; }
function lossStreakAt(at, exId) {
  const k = dayOf(at), cl = trades.filter(t => t.id !== exId && isClosed(t) && dayOf(closeTsOf(t)) === k && closeTsOf(t) <= at).sort((a, b) => closeTsOf(b) - closeTsOf(a));
  let n = 0; for (const t of cl) { if (Number(t.close.pnl) < 0) n++; else break; } return n;
}
/* Limites revérifiées au moment même de l'exécution (une fiche préparée plus tôt ne les contourne pas).
   t doit porter l'entrée, le lot et le stop RÉELS. atTs = heure de l'entrée : pour une saisie après coup,
   seuls les événements antérieurs à l'entrée comptent ; ce qui ne peut pas être situé va dans .notes (« non vérifiable »).
   L'app ne bloque pas le courtier : si tu es déjà entré, l'entrée est enregistrée, mais comme violation. */
function execBreaches(t, atTs, liveOpt) {
  /* temps réel = déclaré par l'appelant (bouton « j'entre maintenant »), jamais déduit d'une fenêtre de temps :
     une saisie après coup, même de 20 min, ne voit que ce qui précède son heure d'entrée */
  const given = Number.isFinite(atTs) && atTs > 0, at = given ? atTs : Date.now(), live = liveOpt ?? !given;
  const k = dayOf(at), ds = dayStats(k, live ? Infinity : at, t.id, t), out = [], notes = [];
  const left = pauseAt(at), ll = lossPauseAt(at, t.id), ls = lossStreakAt(at, t.id);
  if (left > 0) out.push(`pause active (${left} min)`);
  if (ll > 0) out.push(`pause après perte (${ll} min)`);
  const lk = (t.scalp && !t.scalp.z) || (t.auto && t.auto.from === 'ext') ? scLockAt(at) : null; /* scalps bloqués (85) : hors de Cran, l'appli ne peut pas empêcher, elle sanctionne */
  if (lk) out.push(t.scalp ? `${lk} : scalp sans zone préparée` : `${lk} : position ouverte hors de Cran pendant le blocage`);
  if (t.scalp && t.scalp.z && Math.max(t.scalp.z.lo - num(t.tEntryActual), num(t.tEntryActual) - t.scalp.z.hi) > .25 * t.scalp.sl) out.push('scalp pris hors de ta zone'); /* le prix a pu glisser à l'envoi : jusqu'à un quart du stop, ce n'est pas toi */
  if (cfg0('streak') && ls >= cfg0('streak') && !(t.scalp && t.scalp.z)) out.push(`série de ${ls} pertes`);
  const log = (settings.dayLog || {})[k];
  if (log && toTs(log.at) && toTs(log.at) <= at) out.push(log.vol ? 'journée arrêtée par toi' : 'journée déjà close (protocole)');
  if (['low', 'casino'].includes(t.tProba) && riskContext(at, t.id).length) out.push('faible avantage après une séquence à risque');
  const stop0 = live ? t.tStop : stopAt(t, at), lotA = String(t.tLotActual ?? '').trim();
  const r = riskReal(t, { stop: stop0 }), lim = k === todayKey() ? dayStopLine() : cfg0('loss'), pgF = k === todayKey() ? pgDayF(live ? Infinity : at, t) : null, lossDone = Math.max(0, -ds.pnl) + pgLock(ds.pnl, pgF, lim); /* gains du jour protégés : la ligne est montée (89) */
  const dd = sgn(t.tDirection), e0 = num(t.tEntryActual), s0 = num(stop0);
  /* un stop au niveau ou au-delà de l'entrée n'est pas « sans risque » à l'ouverture : c'est une saisie incohérente */
  if (dd && Number.isFinite(e0) && Number.isFinite(s0) && dd * (e0 - s0) <= 0) { notes.push(`stop ${stop0} du mauvais côté de l’entrée ${t.tEntryActual} : vérifie tes prix`); out.ack = true; }
  if (lim && lossDone >= lim - .004) out.push(pgF === null ? 'limite de perte du jour atteinte' : `ligne d’arrêt du jour touchée (montée à ${pgSg(pgF)} avec tes gains)`);
  else if (lim && r !== null && lossDone + ds.exposed + r > lim + (pgF === null ? 1e-9 : .05 * riskCap())) /* au plus haut, la place vaut pile un stop plein : un point de glissement n'est pas une faute (même marge que le plafond) */ out.push(pgF !== null ? `pire cas sous ta ligne d’arrêt du jour (montée à ${pgSg(pgF)} avec tes gains)` : `pire cas au-delà de ta perte max du jour (perte ${lossDone.toFixed(0)} + risques ouverts ${ds.exposed.toFixed(0)}${ds.expEst ? ' (estimé)' : ''} + cette position ${r.toFixed(0)} > ${lim})`);
  { const mpx = k === todayKey() ? dayMaxPos() : cfg0('maxPos'); if (mpx && ds.n >= mpx) out.push(`maximum de ${mpx} positions atteint`); }
  const cap = k === todayKey() ? riskCap() : cfg0('riskDef');
  if (cap > 0 && r !== null && r > cap * 1.05 + 1e-9) /* même tolérance que la fiche (arrondi du lot) */ out.push(`risque ${lotA ? 'réel' : 'estimé (lot prévu)'} ${r.toFixed(0)} au-dessus de ton plafond ${cap}`);
  if (r === null && (cap > 0 || lim)) { notes.push(`risque réel non calculable : ${riskWhyUnk(t)} · plafond non vérifié`); out.ack = true; }
  if (ds.moved > 0) out.push('stop éloigné plus tôt dans la journée');
  if (ds.addViol > 0) out.push('renfort hors règle plus tôt dans la journée');
  if (ds.breach > 0) out.push('entrée hors limites plus tôt dans la journée');
  if (ds.unk > 0) notes.push(`${plur(ds.unk, 'écart ancien')} sans heure précise ce jour-là : impossible de dire s’ils précèdent cette entrée`);
  if (!live && out.length && toTs(settings.rulesAt) > at) notes.push('évalué avec tes règles actuelles : elles ont changé depuis cette entrée');
  out.notes = notes;
  return out;
}
/* premier toucher = avertissement ; second toucher dans les 10 s = enregistrement de la réalité */
function armOnce(el) { const n = Date.now(); if (el._armed && n - el._armed < 6e4) { el._armed = 0; return true; } el._armed = n; return false; }
/* contrôle avant d'enregistrer une entrée en direct : hors limites ou risque invérifiable = second toucher (la réalité n'est jamais bloquée) */
function execGate(br, el) {
  if (!br.length && !br.ack) return true;
  if (armOnce(el)) return true;
  if (br.length) breachWarn(br);
  else toast(`À vérifier : ${br.notes.join(' ; ')}. Corrige si tu peux. Déjà entré ? Touche à nouveau pour enregistrer quand même.`, true);
  return false;
}
function breachWarn(br) { toast(`Hors limites : ${br.join(', ')}. Pas encore entré ? N’entre pas. Déjà entré chez le courtier ? Touche à nouveau pour l’enregistrer : violation, processus plafonné à 2/5.`, true); }
function breachPatch(br, at) {
  const ev = [];
  if (br.length) ev.push({ date: at, label: 'Entrée hors limites · VIOLATION : ' + br.join(', ') });
  if ((br.notes || []).length) ev.push({ date: at, label: 'Contrôle à l’entrée · non vérifiable : ' + br.notes.join(' ; ') });
  return { ...(br.length ? { execBreach: [...br] } : {}), ...(ev.length ? { events: ev } : {}) };
}
function renderSession() {
  const d = dayStats(), loss = dayStopLine(), mp = dayMaxPos(), a = acts[0], left = pauseLeft(), per = riskCap();
  const pc = loss && dayLoss(d) >= loss ? 'bad' : loss && dayLoss(d) >= loss * 0.7 ? 'warn' : d.pnl < 0 ? 'warn' : '';
  const nc = mp && d.n >= mp ? 'bad' : mp && d.n === mp - 1 ? 'warn' : '';
  const skS = sitsNow({});
  const sc = left > 0 ? 'bad' : skS.length ? 'warn' : 'ok';
  const st = left > 0 ? `Pause ${left} min` : skS.length ? `⚠️ ${skS.map(k => SIT_DEF[k][1]).join(' · ')}` : '✅ Aucune situation à risque';
  const chips = [
    `<span class="badge ${sc}" data-go="prepare" style="cursor:pointer">${esc(st)} ›</span>`,
    `<span class="badge ${nc}">Positions ${d.n}${mp ? ' / ' + mp : ''}</span>`,
    ...(per ? [`<span class="badge">Par trade ${Math.round(per)} ${cuS()} max</span>`] : []),
    ...(loss ? [`<span class="badge ${pc}" title="Ton pire cas autorisé aujourd’hui (${esc(dayStopSrc())}). Une protection, pas un budget.">Ligne d’arrêt ${dayLineTxt()}${pgDayF() === null ? ` · aujourd’hui −${Math.round(dayLoss(d))} ${cuS()}` : ''}</span>`] : []),
    ...(d.exposed > 0 ? [`<span class="badge ${pc}" title="Perte possible si tous les stops ouverts sont touchés. Ce n’est pas le drawdown réel du compte.">Risque ouvert au stop ${d.expEst ? '≈' : ''}${d.exposed.toFixed(0)}</span>`] : []),
    `<span class="badge ${d.moved ? 'bad' : ''}">Stops éloignés ${d.moved}</span>`,
    `<span class="badge ${d.over ? 'bad' : ''}">Lots &gt; plan ${d.over}</span>`
  ];
  const tones = [sc, nc, pc, d.moved ? 'bad' : '', d.over ? 'bad' : ''];
  const worst = tones.includes('bad') ? 'bad' : tones.includes('warn') ? 'warn' : 'ok';
  const em = left > 0 ? '⏸' : skS.length ? '⚠️' : '✅';
  const sum = [em + (left > 0 ? ` pause ${left} min` : skS.length ? ' situation à risque' : ''), `${d.n}${mp ? '/' + mp : ''} position${(mp || d.n) > 1 ? 's' : ''}`, ...(per ? [`${Math.round(per)} ${cuS()}/trade`] : []), ...(loss && dayLoss(d) >= loss ? ['ligne d’arrêt atteinte'] : []), ...(d.moved || d.over ? ['⚠ écart'] : [])].join(' · ');
  $('sessionBar').innerHTML = `<button type="button" class="sess-sum ${worst === 'ok' ? '' : worst}" data-sess aria-expanded="${sessOpen}"><b class="dot ${worst}"></b><span>${esc(sum)}</span><i>${sessOpen ? '▴' : '▾'}</i></button>${sessOpen ? `<div class="sess-det">${chips.join('')}</div>` : ''}`;
}
var sessOpen = false;
$('sessionBar').onclick = e => { if (e.target.closest('[data-go]')) { sessOpen = false; go('prepare'); return; } if (e.target.closest('[data-sess]')) { sessOpen = !sessOpen; renderSession(); } };
/* rafraîchissement léger : la fiche n'est recalculée que si elle est à l'écran */
setInterval(() => { renderQA(); renderSession(); applyPending(); if (curPage === 'prepare' && !document.hidden) updatePrepareStatus(); else updateHeaderBadge(); }, 30000);

/* --- saisie rapide --- */
function syncSeg() {
  fillInst('instChips', 'tInstrument');
  [['#aListInstChips', 'aSearch']].forEach(([sel, id]) => { const c = $(id).value.trim().toUpperCase(); document.querySelectorAll(sel + ' .chip[data-v]').forEach(ch => ch.classList.toggle('on', ch.dataset.v.toUpperCase() === c)); });
  const et = $('tEntryType').value;
  document.querySelectorAll('#scnChips .scn').forEach(b => b.classList.toggle('on', (b.dataset.sc === 'anti' ? 'Anticipation' : 'Confirmation') === et));
  document.querySelectorAll('.seg[data-for]').forEach(g => [...g.children].forEach(b => b.classList.toggle('on', $(g.dataset.for).value === b.dataset.v)));
  const cur = $('tInstrument').value.trim().toUpperCase();
  document.querySelectorAll('#instChips .chip[data-v]').forEach(c => c.classList.toggle('on', c.dataset.v.toUpperCase() === cur));
}
document.querySelectorAll('.seg[data-for]').forEach(g => g.onclick = e => {
  const b = e.target.closest('button');
  if (!b) return;
  const sel = $(g.dataset.for);
  sel.value = sel.value === b.dataset.v ? '' : b.dataset.v;
  sel.dispatchEvent(new Event('change'));
  updatePrepareStatus();
});
function renderInstChips() {
  const favs = (String(settings.favs || '').trim() ? String(settings.favs) : 'BTC, DJ, DAX, NASDAQ, EURUSD, XAUUSD').split(/[\n;,]+/).map(x => x.trim()).filter(Boolean);
  const rec = [...trades.map(t => [t.created, t.tInstrument]), ...analyses.map(a => [a.created || a.aDate, a.aInstrument])].sort((a, b) => toTs(b[0]) - toTs(a[0])).map(x => String(x[1] || '').trim()).filter(Boolean);
  const all = [...new Map([...favs, ...rec].map(x => [x.toUpperCase(), x])).values()].slice(0, 12);
  const chipsHtml = all.map(x => `<button type="button" class="chip" data-v="${esc(x)}">${esc(x)}</button>`).join('');
  const filterChips = [...new Map(rec.map(x => [x.toUpperCase(), x])).values()].slice(0, 12).map(x => `<button type="button" class="chip" data-v="${esc(x)}">${esc(x)}</button>`).join('');
  $('aListInstChips').innerHTML = filterChips;
  syncSeg();
}
$('instChips').onclick = e => {
  const b = e.target.closest('[data-v]');
  if (!b) return;
  $('tInstrument').value = b.dataset.v;
  $('tInstrument').dispatchEvent(new Event('input', { bubbles: true }));
};
/* risque en un geste : fixe le risque max et applique le lot qui le respecte */
function riskFavList() { return String(settings.riskFavs || DEF.riskFavs).split(/[;,\s]+/).map(num).filter(x => Number.isFinite(x) && x > 0).slice(0, 5); }
function renderRiskChips() {
  const cur = num($('tRisk').value), lim = dayStopLine(), used = dayLoss(dayStats()), cap = riskCap();
  const rest = lim ? Math.floor(lim - used) : 0, list = cap ? [...new Set([cap, ...(rest >= 1 && rest < cap ? [rest] : []), ...riskFavList().filter(x => x < cap)])].sort((a, b) => b - a) : riskFavList(); /* moins de place qu'un risque plein : ce qui tient encore, prêt à toucher */
  $('riskChips').innerHTML = `<small class="hint">${cap ? `Risque (${opEur(cap)} max, fixé à froid)\u00a0:` : 'Risque rapide :'}</small>` + list.map(x => {
    const over = lim && used + x > lim;
    return `<button type="button" class="chip${cur === x ? ' on' : ''}${over ? ' neg' : ''}" data-riskq="${x}"${over ? ' title="Dépasserait ta ligne d’arrêt"' : ''}>${x}</button>`;
  }).join('');
}
$('riskChips').onclick = e => {
  const b = e.target.closest('[data-riskq]');
  if (!b) return;
  const r = num(b.dataset.riskq);
  $('tRisk').value = r;
  const e0 = num($('tEntryPlan').value), st = num($('tStop').value), pv = pvMap()[$('tInstrument').value.trim().toUpperCase()];
  if (pv && Number.isFinite(e0) && Number.isFinite(st) && e0 !== st) {
    const lot = Math.floor(r / (Math.abs(e0 - st) * pv) * 100) / 100;
    if (lot > 0) {
      $('tLotPlan').value = lot;
      const sp = PAIRS.find(p => p.c === 'pos' && p.k === 'stop'); if (sp) sp.last = 'p';
      refreshPairs('pos', true);
      toast(`Risque ${r} → lot ${lot}${settings.pvOk ? '' : ' (valeur du point non vérifiée)'}.`);
    } else toast(`Avec ce stop, même 0,01 lot dépasse ${r} : élargis le risque ou rapproche le stop.`, true);
  } else toast('Risque fixé. Renseigne instrument, entrée et stop : le lot se calcule en touchant à nouveau le montant.');
  updatePrepareStatus();
};
$('tCheck').onclick = e => {
  const b = e.target.closest('[data-lot]');
  if (b) { $('tLotPlan').value = b.dataset.lot; updatePrepareStatus(); }
};

const TPL = {
  anti: { tEntryType: 'Anticipation', tAnticip: 'Mouvement attendu depuis ce niveau : ', tConfirm: 'Aucune : entrée sur le niveau.', tContext: 'Niveau clé (support/résistance) : \nTendance grandes UT : ', tSetup: 'Réaction attendue au niveau : ', tExecution: 'Anticipation : entrée sur le niveau, sans confirmation. \nInvalidation : ', tReason: 'Pourquoi ce niveau mérite du capital : ', tManagement: 'Sortie anticipée si : ' },
  conf: { tEntryType: 'Confirmation', tAnticip: 'Mouvement attendu après le signal : ', tConfirm: 'Signal attendu (clôture, rejet, cassure) : ', tContext: 'Niveau clé (support/résistance) : \nTendance grandes UT : ', tSetup: 'Réaction attendue au niveau : ', tExecution: 'Confirmation attendue (clôture, rejet, cassure) : \nEntrée seulement après confirmation. \nInvalidation : ', tReason: 'Pourquoi ce niveau mérite du capital : ', tManagement: 'Sortie anticipée si : ' }
};
/* Le type d’entrée ne remplit plus rien : une amorce pré-écrite comptait comme une réponse (et validait un champ indispensable).
   Il adapte seulement l’exemple en gris de chaque champ. */
const TPL_STUBS = new Set(Object.values(TPL).flatMap(o => Object.entries(o).filter(([k]) => k !== 'tEntryType').map(([, v]) => v.trim())));
function clearStubs() {
  let n = 0;
  ['tAnticip', 'tConfirm', 'tContext', 'tSetup', 'tExecution', 'tManagement', 'tReason', 'tFractal'].forEach(k => { const el = $(k); if (el && el.value.trim() && TPL_STUBS.has(el.value.trim())) { el.value = ''; n++; } });
  return n;
}
function applyTplHints() {
  const t = $('tEntryType').value === 'Anticipation' ? TPL.anti : $('tEntryType').value === 'Confirmation' ? TPL.conf : null;
  Object.keys(TPL.anti).filter(k => k !== 'tEntryType').forEach(k => {
    const el = $(k); if (!el) return;
    if (el.dataset.ph0 === undefined) el.dataset.ph0 = el.placeholder || '';
    el.placeholder = t && t[k] ? `${t[k].trim()} ${el.dataset.ph0 ? '(' + el.dataset.ph0.replace(/^Ex\.\s*/, 'ex. ') + ')' : ''}`.trim() : el.dataset.ph0;
  });
  const bm = document.querySelector('.brx[data-br="tAnticip"] .br-in[data-k="main"]');
  if (bm) { if (bm.dataset.ph0 === undefined) bm.dataset.ph0 = bm.placeholder; bm.placeholder = t ? `${t.tAnticip.replace(/\s*:\s*$/, '')} (${bm.dataset.ph0.replace(/^Ex\.\s*/, 'ex. ')})` : bm.dataset.ph0; }
}
var tplReady = true;
/* ==========================================================================
   ÉCHELLE DE PRIX : TP / entrée / stop à leur vraie distance, zones gain et perte, montants et R
   ========================================================================== */
function ladderHtml(o) {
  const d = o.dir === 'Achat' ? 1 : o.dir === 'Vente' ? -1 : 0, e = o.e, sl = o.s, tp = o.t;
  if (!Number.isFinite(e) || !Number.isFinite(sl) || e === sl) return `<div class="lad-empty">${!d ? 'Choisis la direction, puis' : ''} entre ton <b>entrée</b> et ton <b>stop</b> : ton trade se dessine ici.</div>`;
  const wrongSl = d && d * (e - sl) <= 0, wrongTp = d && Number.isFinite(tp) && d * (tp - e) <= 0;
  const dist = Math.abs(e - sl), rr = Number.isFinite(tp) ? Math.abs(tp - e) / dist : NaN;
  const money = x => o.pv && o.lot > 0 ? x * o.lot * o.pv : NaN;
  const risk$ = money(dist), gain$ = Number.isFinite(tp) ? money(Math.abs(tp - e)) : NaN;
  const pts = [e, sl, tp, o.exit, ...(o.scale || []).map(l => l.px)].filter(Number.isFinite);
  let lo = Math.min(...pts), hi = Math.max(...pts); const pad = (hi - lo) * 0.1 || dist; lo -= pad; hi += pad;
  const W = 320, H = 170, T = 8, B = H - 8, Y = p => T + (hi - p) / (hi - lo) * (B - T), X0 = 92, X1 = 150;
  const dec = Math.max(decOf(o.raw || ''), 0), f = p => Number(p).toLocaleString('fr-FR', { minimumFractionDigits: pts.every(Number.isInteger) ? 0 : Math.min(dec, 5), maximumFractionDigits: Math.min(Math.max(dec, 2), 5) }); /* prix ronds : pas de « ,00 » */
  const line = (p, col, lab, right, dash, w = 2) => `<line x1="8" x2="${W - 8}" y1="${Y(p).toFixed(1)}" y2="${Y(p).toFixed(1)}" stroke="${col}" stroke-width="${w}" ${dash ? 'stroke-dasharray="4 3"' : ''}/><text x="10" y="${(Y(p) - 4).toFixed(1)}" font-size="12" fill="${col}" font-weight="600">${lab} ${f(p)}</text>${right ? `<text x="${W - 10}" y="${(Y(p) - 4).toFixed(1)}" font-size="12" text-anchor="end" fill="${col}">${right}</text>` : ''}`;
  let g = '';
  if (Number.isFinite(tp) && !wrongTp) g += `<rect x="${X0}" width="${X1 - X0}" y="${Math.min(Y(tp), Y(e)).toFixed(1)}" height="${Math.abs(Y(tp) - Y(e)).toFixed(1)}" fill="var(--green)" opacity=".22" rx="4"/>`;
  if (!wrongSl) g += `<rect x="${X0}" width="${X1 - X0}" y="${Math.min(Y(sl), Y(e)).toFixed(1)}" height="${Math.abs(Y(sl) - Y(e)).toFixed(1)}" fill="var(--red)" opacity=".24" rx="4"/>`;
  (o.scale || []).forEach((l, i) => { g += line(l.px, '#8fb3e0', `+${i + 1}`, `${l.lot} lot`, true, 1.4); });
  const same = x => Number.isFinite(o.exit) && Number.isFinite(x) && Math.abs(o.exit - x) <= Math.abs(dist) * 1e-6;
  const exAt = same(tp) ? 'tp' : same(sl) ? 'sl' : same(e) ? 'e' : '';
  if (Number.isFinite(tp)) g += line(tp, wrongTp ? 'var(--red)' : '#6fe0a8', exAt === 'tp' ? '🏁 Objectif' : 'Objectif', Number.isFinite(gain$) ? `+${fmM(gain$)}${Number.isFinite(rr) ? ` · ${frN(rr, 2)} R` : ''}` : Number.isFinite(rr) ? `${frN(rr, 2)} R` : '');
  g += line(sl, wrongSl ? '#ff5d6c' : '#ff9aa6', exAt === 'sl' ? '🏁 Stop' : 'Stop', Number.isFinite(risk$) ? `−${fmM(risk$)} · 1 R` : '1 R');
  g += line(e, '#8fc3ff', exAt === 'e' ? '🏁 Entrée' : 'Entrée', o.lot > 0 ? `${o.lot} lot` : '', false, 2.4);
  if (Number.isFinite(o.exit) && !exAt) { const xr = d ? d * (o.exit - e) / dist : NaN; g += line(o.exit, '#e6edf7', 'Sortie', Number.isFinite(xr) ? `${xr >= 0 ? '+' : ''}${frN(xr, 2)} R` : '', true, 2); }
  const over = Number.isFinite(risk$) && o.riskMax > 0 && risk$ > o.riskMax * 1.001;
  const tile = (lab, val, cls, sub) => `<div class="lad-t ${cls}"><small>${lab}</small><b>${val}</b>${sub ? `<span>${sub}</span>` : ''}</div>`;
  const tiles = `<div class="lad-tiles">${tile('Risque', Number.isFinite(risk$) ? '−' + opEur(risk$) : '—', over ? 'bad' : Number.isFinite(risk$) ? 'ok' : '', o.riskMax > 0 ? `max ${opEur(o.riskMax)}` : Number.isFinite(risk$) ? '' : (o.pv ? 'lot ?' : 'valeur du point ?'))}${tile('Ratio', Number.isFinite(rr) && !wrongTp ? fmM(rr) + ' R' : '—', !Number.isFinite(rr) || wrongTp ? '' : rr >= 2 ? 'ok' : rr >= 1 ? 'warn' : 'bad', Number.isFinite(rr) && !wrongTp && rr < 1 ? 'gain < risque' : '')}${tile('Gain visé', Number.isFinite(gain$) && !wrongTp ? '+' + opEur(gain$) : '—', Number.isFinite(gain$) && !wrongTp ? 'ok' : '', '')}</div>`;
  const warn = wrongSl ? `<div class="cf-ch bad" style="margin-top:6px">Stop du mauvais côté : en ${o.dir.toLowerCase()}, il doit être ${d > 0 ? 'sous' : 'au-dessus de'} l’entrée.</div>` : wrongTp ? `<div class="cf-ch bad" style="margin-top:6px">Objectif du mauvais côté : en ${o.dir.toLowerCase()}, il doit être ${d > 0 ? 'au-dessus de' : 'sous'} l’entrée.</div>` : over ? `<div class="cf-ch bad" style="margin-top:6px">Ce lot risque ${opEur(risk$)}, au-delà de ton maximum (${opEur(o.riskMax)}). Baisse le lot, ou passe ton tour : le stop, lui, ne bouge pas pour rentrer dans le budget.</div>` : '';
  const ruler = wrongSl ? '' : planRuler({ d, e, sl, tp: wrongTp ? NaN : tp, exit: o.exit, scale: o.scale, f });
  return tiles + ruler + warn;
}
/* sous « Entrée », « Stop », « TP » : la ligne à laquelle le niveau est accroché */
function lnNotes(sc) { if (typeof lkBadge !== 'function') return; const F = ORD_PLF[sc]; [['price', 'E'], ['sl', 'S'], ['tp', 'T']].forEach(([k, s]) => { const b = lkBadge(F, k), el = $(sc + 'Ln' + s + 'N'); if (el && el.textContent !== b) el.textContent = b; }); }
function setHtml(el, h) { if (el && el.dataset.h !== h) { el.dataset.h = h; el.innerHTML = h; } }
function renderLadderPos() {
  const v = k => $(k).value.trim(), inst = v('tInstrument').toUpperCase();
  $('tPlaceBox').classList.toggle('hide', !(typeof ordOn === 'function' && ordOn()));
  setHtml($('tLadder'), ladderHtml({ dir: v('tDirection'), e: num(v('tEntryPlan')), s: num(v('tStop')), t: num(v('tTarget')), lot: num(v('tLotPlan')), pv: pvMap()[inst], riskMax: num(v('tRisk')), scale: parseScale(v('tScale')), raw: v('tEntryPlan') }));
  $('tPxGrid').classList.toggle('sell', v('tDirection') === 'Vente');
  const e = num(v('tEntryPlan')), st = num(v('tStop'));
  const h = lotSugHtml(v('tInstrument'), e, st, num(v('tRisk')), num(v('tLotPlan')), '');
  lnNotes('t');
  setHtml($('tLotSug'), h);
  setHtml($('pUtAlign2'), v('tDirection') && UTS.some(([k]) => newPUT[k] && newPUT[k].trend) ? utAlignHtml(newPUT, v('tDirection')) : '');
  $('tEntryNote').textContent = Number.isFinite(e) && Number.isFinite(st) && e !== st ? `distance au stop ${+Math.abs(e - st).toFixed(5)}` : '';
}
const lotFor = (rk, e, st, pv) => Math.floor(rk / (Math.abs(e - st) * pv) * 100 + 1e-9) / 100;
/* le lot découle du stop et du risque : il se remplit et suit tout seul, jusqu'à ce que TU écrives un autre lot (vider le champ = automatique) */
var lotAuto = {};
function lotFill(lotId, inst, e, st, rk) {
  const el = $(lotId), pv = pvMap()[String(inst || '').trim().toUpperCase()]; if (document.activeElement === el || !pv || !(rk > 0) || !Number.isFinite(e) || !Number.isFinite(st) || e === st) return;
  const sug = lotFor(rk, e, st, pv), cur = num(el.value);
  if (sug > 0 && (!el.value.trim() || cur === lotAuto[lotId] || cur === sug)) { if (cur !== sug) el.value = String(sug); lotAuto[lotId] = sug; }
}
/* lot qui respecte le risque max, calculé depuis le stop (même règle partout) */
function lotSugHtml(inst, e, st, rk, lp, ctx) {
  const pv = pvMap()[String(inst || '').toUpperCase()];
  if (inst && !pv) return ''; /* déjà signalé juste dessous (valeur du point inconnue) : pas deux fois */
  if (pv && rk > 0 && Number.isFinite(e) && Number.isFinite(st) && e !== st) {
    const sug = lotFor(rk, e, st, pv);
    return sug <= 0 ? `<div class="lotsug bad">🎚 Même 0,01 lot dépasse ${rk} avec ce stop : passe ton tour, ou un stop logique plus proche.</div>`
      : lp === sug ? `<small class="hint" style="display:block;margin-top:6px">✓ Lot calculé depuis ton stop${settings.pvOk ? '' : ' (valeur du point non vérifiée)'}</small>`
      : `<div class="lotsug">🎚 Lot pour risquer ${rk} : <b>${sug}</b>${`<button type="button" class="small-btn" data-lotapply="${sug}"${ctx ? ` data-lotctx="${ctx}"` : ''}>Appliquer</button>`}${settings.pvOk ? '' : ' <span class="hint">(valeur du point non vérifiée)</span>'}</div>`;
  }
  return rk > 0 ? '' : '<div class="lotsug">🎚 Fixe ton risque max : le lot se calcule tout seul depuis ton stop.</div>';
}
/* TP en un geste à 1 / 1,5 / 2 / 3 R depuis l’entrée et le stop */
document.addEventListener('click', e => {
  const b = e.target.closest('[data-rr]'); if (!b) return;
  const c = b.closest('[data-rrctx]').dataset.rrctx, P = ['tEntryPlan', 'tStop', 'tTarget', 'tDirection'];
  const en = num($(P[0]).value), st = num($(P[1]).value), d = $(P[3]).value === 'Achat' ? 1 : $(P[3]).value === 'Vente' ? -1 : 0;
  if (!d || !Number.isFinite(en) || !Number.isFinite(st) || en === st) { toast('Direction, entrée et stop d’abord.', true); return; }
  if (d * (en - st) <= 0) { toast('Ton stop est du mauvais côté de l’entrée.', true); return; }
  const dec = decOf($(P[0]).value), tp = en + d * Number(b.dataset.rr) * Math.abs(en - st);
  $(P[2]).value = +tp.toFixed(Math.min(Math.max(dec, 0), 6));
  const pr = PAIRS.find(x => x.c === c && x.k === 'target'); if (pr) pr.last = 'p';
  refreshPairs(c, true);
  updatePrepareStatus();
});
document.addEventListener('click', e => { const b = e.target.closest('[data-lotapply]'); if (!b) return; $('tLotPlan').value = b.dataset.lotapply; refreshPairs('pos', true); updatePrepareStatus(); toast(`Lot ${b.dataset.lotapply} appliqué.`); });
/* type d’entrée : ton historique au moment de choisir + cohérence avec le signal écrit */
function etStats(type) {
  const ts = trades.filter(t => isClosed(t) && t.tEntryType === type);
  if (!ts.length) return null;
  const rs = ts.map(rReal).filter(Number.isFinite);
  const win = t => { const r = rReal(t); return Number.isFinite(r) ? r > 0.02 : Number(t.close.pnl) > 0; };
  return { n: ts.length, w: Math.round(100 * ts.filter(win).length / ts.length), r: rs.length ? rs.reduce((a, b) => a + b, 0) / rs.length : NaN, bad: ts.filter(resultMismatch).length };
}
/* un vrai signal est-il écrit ? « Aucun », « Entrée sur niveau. », « Au contact »… disent qu'il n'y en a pas */
const sigReal = v => { const s = String(v || '').trim(); return !!s && !/^(aucune?|sans|pas de|rien|non|n\/?a|entr[ée]e? (directe|sur|au|à)|sur (le |mon )?niveau|au (contact|niveau|toucher))(?![a-zà-ÿ])/i.test(s); };
function etIssue() {
  const et = $('tEntryType').value, sig = $('tConfirm').value.trim(), noSig = !sigReal(sig);
  if (et === 'Confirmation' && noSig) return ['bad', 'Après un signal… lequel ? Écris le signal exact dans « Signal attendu » : sinon tu entreras sur une impression.', 'signal de confirmation non écrit'];
  if (et === 'Anticipation' && !noSig) return ['warn', 'Tu entres sur le niveau, ou tu attends le signal que tu as écrit ? Choisis : les deux à la fois, c’est entrer avant le signal en se racontant qu’on l’a eu.', 'anticipation ou confirmation : à trancher'];
  return null;
}
function renderEtInfo() {
  const f = (lab, x) => x ? `${lab} <b>${x.w} %</b> gagnantes${Number.isFinite(x.r) ? `, <b>${x.r >= 0 ? '+' : ''}${frN(x.r, 2)} R</b> en moyenne` : ''} <span class="hint">(${x.n})</span>${x.bad ? ` <span class="tc-warn">· ${x.bad} résultat${x.bad > 1 ? 's' : ''} à vérifier</span>` : ''}` : `${lab} <span class="hint">pas encore d’historique</span>`;
  const a = etStats('Anticipation'), c = etStats('Confirmation'), iss = etIssue(), et = $('tEntryType').value;
  const etH = `${a || c ? `<div class="et-stats">${[a ? f('🎯 Sur le niveau :', a) : '', c ? f('✅ Après un signal :', c) : ''].filter(Boolean).join('<br>')}</div>` : ''}${iss ? `<div class="cf-ch ${iss[0]}" style="margin-top:6px">${esc(iss[1])}</div>` : ''}`;
  if ($('etInfo')._h !== etH) { $('etInfo')._h = etH; $('etInfo').innerHTML = etH; } /* redessiné seulement s'il change */
}
$('scnChips').onclick = e => {
  const b = e.target.closest('[data-sc]');
  if (!b) return;
  const v = TPL[b.dataset.sc].tEntryType;
  $('tEntryType').value = $('tEntryType').value === v ? '' : v;
  applyTplHints();
  updatePrepareStatus();
};
$('dupLast').onclick = () => {
  if (pauseLeft() > 0 || lossPauseLeft() > 0 || riskContext(Date.now(), '').length) { toast('Duplication bloquée : pause ou séquence à risque en cours. Refais ta préparation depuis zéro.', true); return; }
  const last = [...trades].sort((a, b) => toTs(b.created) - toTs(a.created))[0];
  if (!last) { toast('Aucune position à dupliquer.', true); return; }
  ['tInstrument', 'tDirection', 'tMode', 'tEntryType', 'tUT1', 'tUT2', 'tUT3', 'tLotPlan', 'tRisk', 'tManagement'].forEach(k => $(k).value = last[k] || '');
  updatePrepareStatus();
  toast('Réglages de la dernière position repris. Entrée, stop et objectif à saisir.');
};
