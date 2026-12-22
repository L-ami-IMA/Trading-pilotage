/* ==========================================================================
   10. ANALYTIQUE, GRAPHIQUES RETINA & VUE D'ENSEMBLE
   ========================================================================== */


var ePer = 30; /* 30 j par défaut : assez de positions pour juger, assez récent pour agir */
/* ---------- Préparer plutôt qu'improviser : série, miroir chiffré, sas ---------- */
/* série en cours : positions exécutées d'affilée qui avaient été préparées dans l'app (une saisie hors app la remet à zéro) */
function prepStreak() {
  const ex = trades.filter(isExec).sort((a, b) => execTsOf(b) - execTsOf(a));
  let cur = 0; for (const t of ex) { if (t.source === 'retro') break; cur++; }
  let best = 0, run = 0; [...ex].reverse().forEach(t => { run = t.source === 'retro' ? 0 : run + 1; best = Math.max(best, run); });
  return { cur, best, n: ex.length, lastRetro: ex.find(t => t.source === 'retro') };
}
/* ce que te rapporte chaque façon d'entrer, sur tes propres chiffres (90 jours) */
function prepMirror() {
  const cl = trades.filter(t => isClosed(t) && closeTsOf(t) >= Date.now() - 90 * 864e5);
  const side = L => {
    const pn = L.map(t => Number(t.close.pnl) || 0), rr = L.map(rReal).filter(v => v !== null), ps = L.map(processScore).filter(x => !x.pending).map(x => x.n), pl = L.filter(t => t.close.plan);
    return { n: L.length, avg: pn.length ? pn.reduce((a, b) => a + b, 0) / pn.length : NaN, r: rr.length ? rr.reduce((a, b) => a + b, 0) / rr.length : NaN, sum: pn.reduce((a, b) => a + b, 0),
      disc: ps.length ? ps.reduce((a, b) => a + b, 0) / ps.length : NaN, plan: pl.length ? Math.round(100 * pl.filter(t => t.close.plan === 'yes').length / pl.length) : null };
  };
  return { prep: side(cl.filter(t => t.source !== 'retro')), imp: side(cl.filter(t => t.source === 'retro')) };
}
/* Un taux glissant plutôt qu'une série qui repart à zéro : un écart ne « casse » pas tout (pas d'effet « foutu pour foutu »),
   et il n'y a aucun intérêt à cacher une entrée hors app. */
function prepRate(n = 20) {
  const ex = trades.filter(isExec).sort((a, b) => execTsOf(b) - execTsOf(a)).slice(0, n);
  return { n: ex.length, prep: ex.filter(t => t.source !== 'retro').length };
}
var DISC_SKIP = ['risk', 'signal', 'state', 'limit', 'invalid'];
function patienceCount(days = 30) { return skipped.filter(t => DISC_SKIP.includes(t.skip?.reason) && toTs(t.skip.at) >= Date.now() - days * 864e5).length; }
function streakHtml(big) {
  const st = prepStreak(), r = prepRate(), pat = patienceCount();
  if (!r.n && !pat) return '';
  const pct = r.n ? r.prep / r.n : 0;
  const sub = ['', pat ? `🧘 ${pat} fiche${pat > 1 ? 's' : ''} non prise${pat > 1 ? 's' : ''} par discipline (30 j)` : ''].filter(Boolean).join(' · ');
  return `<div class="pstreak ${pct >= 0.8 || (!r.n && pat) ? 'on' : ''}${big ? ' big' : ''}"><span>🔗</span><div>${r.n ? `<b>${r.prep}/${r.n}</b> dernières positions préparées` : '<b>Patience</b>'}<small>${sub}</small></div></div>`;
}
function mirrorHtml() {
  const m = prepMirror(); if (!m.prep.n && !m.imp.n) return '';
  /* d'abord le respect du cadre et la qualité d'exécution, ensuite le R, l'argent en dernier : on prépare parce que c'est le métier, pas parce que ça rapporte */
  const tone = x => !Number.isFinite(x.disc) ? '' : x.disc >= 4.5 ? 'ok' : x.disc >= 3 ? 'warn' : 'bad';
  const tile = (l, x) => `<div class="duel-t ${x.n ? tone(x) : ''}"><small>${l}</small><b>${x.n && Number.isFinite(x.disc) ? x.disc.toFixed(1).replace('.', ',') + '/5' : '—'}</b><span>${x.n ? `discipline · plan respecté ${x.plan === null ? '—' : x.plan + ' %'}<br>${Number.isFinite(x.r) ? `${x.r > 0 ? '+' : ''}${frN(x.r, 2)} R / pos. · ` : ''}n = ${x.n}` : 'aucune'}</span></div>`;
  return `<div class="duel-cap">Tes chiffres, 90 jours · discipline d’abord</div><div class="duel">${tile('🎯 Préparées', m.prep)}<span class="duel-vs">vs</span>${tile('⚡ Hors app', m.imp)}</div>`;
}
function xDirty() { return ['xInstrument', 'xEntry', 'xStop', 'xLot'].some(k => $(k).value.trim()); }
function showXSas() {
  if (xDirty()) { $('xSas').classList.add('hide'); $('prepExec').classList.remove('hide'); syncDock(); return; }
  const st = prepStreak(), log = settings.sasLog || [], back = log.filter(x => x.c === 'prep').length;
  $('xSas').innerHTML = `<div class="xsas">
    <div class="xsas-q"><div class="xsas-ic">⏱</div><h2>Es-tu déjà<br>dans le marché&nbsp;?</h2><p>${typeof ordAvail === 'function' && ordAvail() ? '🔗 Une position prise dans cTrader arrive <b>toute seule</b> sur l’Accueil. Cette page ne sert que pour un trade pris ailleurs.' : 'L’ordre est-il déjà passé chez ton broker&nbsp;?'}</p></div>
    <div class="xsas-proof">
      ${sitSasHtml()}
      ${streakHtml(true)}
      ${mirrorHtml()}
      ${back ? `<p class="xsas-back">🛑 Ce sas t’a déjà ramené <b>${back}</b> fois vers une préparation.</p>` : ''}
    </div>
    <div class="xsas-wait hide" id="xSasWait"><div class="xsas-ring"><svg viewBox="0 0 120 120"><circle cx="60" cy="60" r="52" class="rbg"/><circle cx="60" cy="60" r="52" class="rfg" id="xSasArc" transform="rotate(-90 60 60)"/></svg><b id="xSasSec">60</b></div><p>Respire. Regarde ton graphique sans rien toucher.<br>Si l’opportunité est réelle, elle supportera une fiche.</p></div>
    <div class="xsas-choices" id="xSasChoices">
      <button type="button" class="xsas-c prep" data-sas="prep"><span>🎯</span><div><b>Non, pas encore</b><small>Je prépare ma fiche · 60 s si le contexte est calme</small></div></button>
      <button type="button" class="xsas-c wait" data-sas="wait"><span>⏳</span><div><b>J’hésite</b><small>60 secondes pour laisser passer l’envie</small></div></button>
      <button type="button" class="xsas-c in" data-sas="in"><span>✅</span><div><b>Oui, j’y suis déjà</b><small>Je note la réalité : un écart enregistré vaut mieux qu’un écart caché</small></div></button>
    </div>
  </div>`;
  $('xSas').classList.remove('hide'); $('prepExec').classList.add('hide'); syncDock(); window.scrollTo(0, 0);
}
async function logSas(c) {
  try { await patchSettings(b => ({ sasLog: [...(b.sasLog || []), { at: new Date().toISOString(), c }].slice(-200) })); } catch (e) { /* journal du sas : sans importance si l'écriture échoue */ }
}
let sasTimer = null;
$('xSas').addEventListener('click', e => {
  const b = e.target.closest('[data-sas]'); if (!b) return;
  const k = b.dataset.sas;
  if (k === 'prep') { logSas('prep'); try { navigator.vibrate?.(15); } catch (er) { } go('prepare'); setPrepTab('pos'); toast('Bon choix. Commence par ton état, puis la lecture.'); return; }
  if (k === 'wait') {
    logSas('wait');
    $('xSasChoices').classList.add('hide'); $('xSasWait').classList.remove('hide');
    const C = 2 * Math.PI * 52, arc = $('xSasArc'), t0 = Date.now(); arc.style.strokeDasharray = `${C} ${C}`;
    clearInterval(sasTimer);
    sasTimer = setInterval(() => {
      const left = Math.max(0, 60 - (Date.now() - t0) / 1000);
      if (!$('xSasSec')) { clearInterval(sasTimer); return; }
      $('xSasSec').textContent = Math.ceil(left); arc.style.strokeDashoffset = String(C * (1 - left / 60));
      if (left <= 0) { clearInterval(sasTimer); $('xSasWait').classList.add('hide'); $('xSasChoices').classList.remove('hide'); $('xSasChoices').querySelector('[data-sas="wait"]').classList.add('hide'); try { navigator.vibrate?.([20, 60, 20]); } catch (er) { } toast('60 secondes passées. Alors : tu prépares, ou tu es déjà dedans ?'); }
    }, 250);
    return;
  }
  logSas('in'); clearInterval(sasTimer);
  $('xSas').classList.add('hide'); $('prepExec').classList.remove('hide'); syncDock(); window.scrollTo(0, 0);
});
var evKey = '';
const evKeyNow = () => `${dataRev}|${trades.length}|${acts.length}|${todayKey()}|${ePer}`;
var CMP_MIN = 5; /* en dessous, une comparaison ne prouve rien (et peut faire croire que casser une règle paie) */
/* calendrier de discipline : chaque jour coloré par ce que tu as fait de tes règles, pas par ce que tu as gagné */
var DAY_OFF = { time: ['🕐', 'Pas le temps'], want: ['😴', 'Pas envie'], prep: ['📸', 'Pas préparé, donc pas d’entrée'], edge: ['🔍', 'Aucune opportunité assez solide'] };
var DAY_OFF_KEPT = ['prep', 'edge']; /* raisons où ne pas trader = règle tenue */
function dayDisc(k) {
  const ex = trades.filter(t => isExec(t) && dayOf(execTsOf(t)) === k);
  const bad = ex.filter(t => stopWidened(t) || addViolation(t) || (t.execBreach || []).length || (isClosed(t) && !processScore(t).pending && processScore(t).n < 5)).length;
  const pend = ex.filter(t => !isClosed(t) || processScore(t).pending).length;
  const skip = skipped.filter(t => DISC_SKIP.includes(t.skip?.reason) && dayOf(toTs(t.skip.at)) === k).length;
  const proto = !!(settings.dayLog || {})[k];
  /* jour sans position : la raison notée après coup ; « pas préparé » ou « aucune opportunité assez solide » = règle tenue */
  const off = ex.length ? '' : (settings.dayOff || {})[k] || '';
  const st = bad ? 'bad' : ex.length ? (pend ? 'pend' : 'ok') : skip || DAY_OFF_KEPT.includes(off) ? 'calm' : '';
  return { st, n: ex.length, bad, pend, skip, proto, off };
}
var calPick = '';
function discCalHtml() {
  const W = 5, today = new Date(); today.setHours(12, 0, 0, 0);
  const dow = (today.getDay() + 6) % 7, start = new Date(today.getTime() - ((W - 1) * 7 + dow) * 864e5);
  const cells = [], cnt = { ok: 0, calm: 0, bad: 0, pend: 0 };
  for (let i = 0; i < W * 7; i++) {
    const d = new Date(start.getTime() + i * 864e5), k = d.toLocaleDateString('sv'), fut = d > today;
    const D = fut ? { st: '' } : dayDisc(k); if (D.st) cnt[D.st]++;
    const tip = fut ? '' : D.st === 'ok' ? `${plur(D.n, 'position')}, toutes conformes` : D.st === 'calm' ? (D.skip ? `aucune position, ${plur(D.skip, 'renoncement')} par discipline` : (DAY_OFF[D.off] || DAY_OFF.prep)[1].toLowerCase()) : D.st === 'bad' ? `${plur(D.bad, 'position')} hors règle sur ${D.n}` : D.st === 'pend' ? `${plur(D.pend, 'bilan')} à faire` : D.off ? DAY_OFF[D.off][1].toLowerCase() : 'pas de trading · touche pour dire pourquoi';
    const free = !fut && !D.n && !D.skip; /* seuls les jours sans aucune position se renseignent : rien ne recouvre une règle cassée */
    const tag = free ? 'button type="button" data-doff="' + k + '"' : 'i';
    cells.push(`<${tag} class="dc ${fut ? 'fut' : D.st}${k === today.toLocaleDateString('sv') ? ' td' : ''}${calPick === k ? ' pk' : ''}" title="${esc(d.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' }) + (tip ? ' · ' + tip : ''))}">${d.getDate()}${(settings.gageLog || {})[k] ? '<u title="gage tenu">🔒</u>' : D.proto ? '<u title="journée close">🌙</u>' : D.off ? `<u>${DAY_OFF[D.off][0]}</u>` : ''}</${free ? 'button' : 'i'}>`);
  }
  const pk = calPick ? (settings.dayOff || {})[calPick] || '' : '';
  const picker = calPick ? `<div class="doff-pick"><small>${esc(new Date(calPick + 'T12:00').toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' }))} · pourquoi pas de trading ?</small>
    <div class="chips" style="margin-top:6px">${Object.entries(DAY_OFF).map(([v, [ic, l]]) => `<button type="button" class="chip ${pk === v ? 'on' : ''}" data-doffset="${v}">${ic} ${esc(l)}</button>`).join('')}${pk ? '<button type="button" class="chip" data-doffset="">✕ Effacer</button>' : ''}</div>
    <p class="hint" style="margin:6px 0 0">📸 et 🔍 comptent comme jour tenu : ne pas entrer était la bonne décision.</p></div>` : '';
  const kept = cnt.ok + cnt.calm, act = kept + cnt.bad;
  if (!act && !cnt.pend) return '';
  return evSec('Jours tenus', `<div class="ev-c"><div class="dcal">${['L', 'M', 'M', 'J', 'V', 'S', 'D'].map(x => `<b>${x}</b>`).join('')}${cells.join('')}</div>${picker}
    <p class="ec-l">${cnt.ok ? '<span><i class="jd-o ok"></i>tenu</span>' : ''}${cnt.bad ? '<span><i class="jd-o bad"></i>écart</span>' : ''}${cnt.pend ? '<span><i class="jd-o wait"></i>bilan à faire</span>' : ''}${cnt.calm ? '<span><i class="jd-o calm"></i>renoncé à raison</span>' : ''}</p>${picker ? '' : '<p class="en">Touche un jour sans position pour dire pourquoi.</p>'}</div>`, act ? `<b>${kept} sur ${act}</b>` : '');
}
document.addEventListener('click', async e => {
  const c = e.target.closest('[data-doff]'), v = e.target.closest('[data-doffset]');
  if (c) { calPick = calPick === c.dataset.doff ? '' : c.dataset.doff; setHtml($('eCal'), discCalHtml()); return; }
  if (!v || !calPick) return;
  const k = calPick, val = v.dataset.doffset, off = { ...(settings.dayOff || {}) };
  if (trades.some(t => isExec(t) && dayOf(execTsOf(t)) === k)) { toast('Une position a été prise ce jour-là : il ne se renseigne pas.', true); return; }
  if (val) off[k] = val; else delete off[k];
  try { await patchSettings({ dayOff: off }); calPick = ''; setHtml($('eCal'), discCalHtml()); toast(val ? DAY_OFF[val][0] + ' ' + DAY_OFF[val][1] + '.' : 'Raison effacée.'); }
  catch (err) { toast('Erreur : ' + err.message, true); }
});
/* ---------- Relecture après coup : file d'attente, progression, carte à réponse directe ---------- */
const RV_DAYS = 30;
let rvFocus = null, rvOpen = false;
function afterKeyOf(how) { return ['manual', 'trail', 'be'].includes(how) ? 'afterM' : how === 'tp' ? 'afterT' : how === 'sl' ? 'afterS' : null; }
const RV_AFTER = {
  afterM: ['Après ta sortie, le prix a d’abord touché…', [['tp', '🎯 Mon TP'], ['sl', '🛑 Mon SL initial'], ['none', '↔ Aucun des deux'], ['wait', '⏳ Trop tôt']]],
  afterT: ['Après ton TP, le prix…', [['run', '🚀 A continué'], ['back', '↩ S’est retourné'], ['wait', '⏳ Trop tôt']]],
  afterS: ['Après ton stop, le prix…', [['tp', '🎯 A atteint mon TP'], ['run', '📉 A continué contre moi'], ['none', '↔ Ni l’un ni l’autre'], ['wait', '⏳ Trop tôt']]]
};
function emStamp(em, prev = {}) {
  const k = afterKeyOf(em.how); if (!k) return em;
  if (em[k] === 'wait' && (prev[k] !== 'wait' || !em.waitAt)) em.waitAt = new Date().toISOString();
  return em;
}
function reviewState(t) {
  const em = t.exitm || {};
  if (em.reviewSkip) return 'skip';
  if (!em.how) return 'how';
  if (trailOf(t)) return 'done'; /* suiveur prévu : rien à demander, cTrader compare tout seul ta sortie au suiveur */
  const av = em[afterKeyOf(em.how)];
  if (av === 'wait') return Date.now() - toTs(em.waitAt || 0) < 20 * 36e5 ? 'waiting' : 'after';
  return av ? 'done' : 'after';
}
function recentClosed() { const since = Date.now() - RV_DAYS * 864e5; return trades.filter(t => isClosed(t) && closedTs(t) >= since); }
function reviewQueue() { return recentClosed().filter(t => ['how', 'after'].includes(reviewState(t))).sort((a, b) => closedTs(b) - closedTs(a)); }
/* dose quotidienne : 3 relectures par jour, les plus instructives d'abord (règle cassée, sortie où tu es intervenu).
   Le reste attend sans peser sur le compteur : 3 par jour, c'est tenable ; 23 d'un coup, on n'en relit aucune. */
const RV_PER_DAY = 3;
let rvExtra = false; /* « continuer quand même » : vaut pour la séance en cours */
function rvPrio(t) {
  const P = processScore(t);
  return (!P.pending && P.n < 5 ? 2 : 0) + (['manual', 'trail', 'be'].includes(t.exitm?.how) ? 1 : 0) + (reviewState(t) === 'after' ? 0.5 : 0);
}
function rvDaily() {
  const q = reviewQueue().sort((a, b) => rvPrio(b) - rvPrio(a) || closedTs(b) - closedTs(a));
  const tk = dayOf(Date.now()), doneToday = trades.filter(t => t.exitm?.rvAt && dayOf(toTs(t.exitm.rvAt)) === tk).length;
  const left = Math.max(0, RV_PER_DAY - doneToday), today = rvExtra ? q : q.slice(0, left);
  return { q, today, later: q.length - today.length, doneToday, left };
}
function reviewProgress() {
  const base = recentClosed().filter(t => reviewState(t) !== 'skip'), done = base.filter(t => reviewState(t) === 'done');
  const man = done.filter(t => ['manual', 'trail', 'be'].includes(t.exitm.how) && ['tp', 'sl'].includes(t.exitm.afterM));
  const net = man.map(t => exitCalc(emCtxT(t), t.exitm).diffR).filter(Number.isFinite).reduce((a, b) => a + b, 0);
  return { n: base.length, done: done.length, man: man.length, net };
}
function reviewCard(t) {
  const em = t.exitm || {}, st = reviewState(t);
  let q, opts, key, step;
  if (st === 'how') {
    const c = exitCalc(emCtxT(t), {}), near = (a, b) => Number.isFinite(a) && Number.isFinite(b) && Math.abs(a - b) <= 0.03;
    const sug = !Number.isFinite(c.exitR) ? '' : near(c.exitR, c.rTP) ? 'tp' : near(c.exitR, -1) ? 'sl' : near(c.exitR, 0) ? 'be' : 'manual';
    q = 'Comment s’est-elle clôturée ?' + (em.howAsk ? ' <small class="hint">Sortie trop proche d’un de tes niveaux pour que l’app tranche seule.</small>' : ''); key = 'how'; step = '1/2';
    opts = EM_HOW.map(([v, l]) => [v, l, v === sug]);
  } else {
    key = afterKeyOf(em.how); step = '2/2';
    q = RV_AFTER[key][0] + ' <small class="hint">Regarde ton graphique depuis ta sortie.</small>';
    opts = RV_AFTER[key][1].map(([v, l]) => [v, l, false]);
  }
  const ca = t.closedAt || t.tExecAt || t.tDate;
  return `<div class="item rv ${itemCls(t)}" data-rv="${t.id}">
    <div class="row" style="margin-top:0;justify-content:space-between"><b>${esc(t.tInstrument || 'Sans instrument')} · ${dirHtml(t)}</b>${statusBadgeCore(t)}</div>
    <small>Clôturée ${esc(ago(ca))}${S2(t.tExitActual) ? ' · sortie ' + esc(t.tExitActual) : ''}${em.how && st === 'after' ? ' · ' + esc(emHowLabel(em.how)) : ''}</small>
    <div class="rv-q"><span class="rv-step">${step}</span>${q}</div>
    <div class="eseg">${opts.map(([v, l, s]) => `<button type="button" data-rv-set="${key}:${v}" class="${s ? 'sug' : ''}">${l}</button>`).join('')}</div>${opts.some(o => o[2]) ? '<small class="hint" style="display:block;margin-top:5px">💡 Bordure dorée : suggéré d’après ton prix de sortie.</small>' : ''}
    ${ctWatchHtml(t)}
    <div class="rv-foot"><button type="button" class="ghost small-btn" data-rv-skip>Pas de données</button><button type="button" class="ghost small-btn" data-rv-open>Prix et détails ›</button></div>
  </div>`;
}
const S2 = v => String(v ?? '').trim();
function reviewIntro(p) {
  const pct = p.n ? Math.round(p.done / p.n * 100) : 0;
  const teaser = p.man < 3
    ? `Encore <b>${3 - p.man}</b> sortie(s) manuelle / suiveur / BE relue(s) pour savoir si tes interventions te <b>rapportent ou te coûtent</b>.`
    : `Ce mois, tes interventions sur les sorties : <b class="${p.net > 0.05 ? 'tc-ok' : p.net < -0.05 ? 'tc-bad' : ''}">${fmtR(p.net)}</b> par rapport à laisser faire ton plan.`;
  return `<div class="rv-prog">📊 ${teaser}<div class="bt"><i class="b-${pct >= 80 ? 'ok' : pct >= 50 ? 'warn' : 'bad'}" style="width:${pct}%"></i></div><small class="hint">${p.done}/${p.n} sorties relues sur ${RV_DAYS} jours · 2 touches par position</small></div>`;
}
function rvVerdict(c) {
  const d = Number.isFinite(c.diffR) ? ' ' + fmtR(c.diffR) : '';
  return { right: `✅ Tu as eu raison${d ? ' :' + d + ' vs laisser faire' : ''}`, wrong: `❌ Manque à gagner${d}`, missed: '🚀 Le marché a continué après ton TP', neutral: '↔ Marché neutre après ta sortie', even: '⚖️ Même résultat que ton plan' }[c.verdict] || 'Sortie relue ✓';
}
$('hTodo').addEventListener('click', async e => {
  const ln = e.target.closest('[data-lane]'); if (ln) { const el = $('lane-' + ln.dataset.lane); if (el) window.scrollTo({ top: el.getBoundingClientRect().top + scrollY - (typeof kbTop === 'function' ? kbTop() : 120) - 8, behavior: 'smooth' }); return; }
  const fb = e.target.closest('[data-rv-focus]');
  if (fb) { rvFocus = fb.dataset.rvFocus; renderHome(); $('hTodo').querySelector('[data-rv]')?.scrollIntoView({ behavior: 'smooth', block: 'center' }); return; }
  const card = e.target.closest('[data-rv]');
  if (!card) return;
  const t = trades.find(x => x.id === card.dataset.rv);
  if (!t) return;
  if (e.target.closest('[data-rv-open]')) { go('journal'); showT(t.id, false, 'edit', 'exitm'); return; }
  const skip = e.target.closest('[data-rv-skip]'), set = e.target.closest('[data-rv-set]');
  if (!skip && !set) return;
  const em = { ...(t.exitm || {}) };
  let label;
  if (skip) { em.reviewSkip = '1'; label = 'Après coup : pas de données'; }
  else {
    const [k, v] = set.dataset.rvSet.split(':');
    em[k] = v;
    if (v === 'wait') em.waitAt = new Date().toISOString();
    label = k === 'how' ? 'Clôture : ' + emHowLabel(v) : v === 'wait' ? 'Après coup : trop tôt pour juger, à revoir demain' : 'Après coup : ' + set.textContent.replace('💡', '').trim();
  }
  const nowIso = new Date().toISOString();
  if (skip || reviewState({ ...t, exitm: em }) === 'done') em.rvAt = nowIso; /* compte dans la dose du jour */
  const updated = { ...t, exitm: em, events: [...(t.events || []), { date: nowIso, label }], updated: nowIso };
  try { await dbPut('trades', updated); upsert(trades, updated); } catch (err) { toast('Erreur : ' + err.message, true); return; }
  if (reviewState(updated) === 'done') { const p = reviewProgress(); toast(`${rvVerdict(exitCalc(emCtxT(updated), em))} · ${p.done}/${p.n} relues`); }
  else if (skip) toast('Passée : elle ne te sera plus proposée.');
  else if (em.waitAt && set && set.dataset.rvSet.endsWith(':wait')) toast('⏳ Noté : je te la repropose demain, quand le marché aura parlé.');
  renderAll();
});

/* l’Accueil (renderHome) vit dans 28-accueil.js */
function syncLinks() {
  const keep = new Set([...$('tLinks').selectedOptions].map(o => o.value));
  $('tLinks').innerHTML = analyses.map(a => `<option value="${a.id}"${keep.has(a.id) ? ' selected' : ''}>${esc(anaTitle(a))}</option>`).join('');
  /* la liste brute reste cachée : le lien se fait par les cartes « Partir d’une analyse » (doublon visuel supprimé) */
  renderXAna();
}

function renderAll() {
  renderActs();
  renderInstChips();
  renderSession();
  renderQA();
  renderAnalyses();
  renderTrades();
  syncLinks();
  renderHome();
  renderEvolution();
  renderLive();
}
