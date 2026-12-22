/* ==========================================================================
   10. ANALYTIQUE, GRAPHIQUES RETINA & VUE D'ENSEMBLE
   ========================================================================== */


var ePer = 30; /* 30 j par défaut : assez de positions pour juger, assez récent pour agir */
var evAlerts = [];
/* le verdict : lisible en 5 secondes, chaque ligne ouvre l'onglet qui l'explique */
function renderVerdict(done, P, prevDone = []) {
  const box = $('eVerdict'); if (!box) return;
  const cl = trades.filter(isClosed).sort((a, b) => closeTsOf(b) - closeTsOf(a));
  const avgS = (list, f) => { const v = list.map(f).filter(x => !x.pending).map(x => x.n); return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null; };
  /* une seule règle à l'écran : les 3 cases suivent la période choisie ; tendance = période précédente de même durée */
  const MIN_N = 3, nDone = done.filter(t => !processScore(t).pending).length;
  const few = nDone < MIN_N, prevOk = ePer && prevDone.filter(t => !processScore(t).pending).length >= MIN_N;
  const d10 = few ? null : avgS(done, processScore), dPrev = !few && prevOk ? avgS(prevDone, processScore) : null, q10 = few ? null : avgS(done, decisionScore);
  const pn = done.reduce((a, t) => a + (Number(t.close.pnl) || 0), 0), rr = done.map(rReal).filter(v => v !== null), rT = rr.reduce((a, b) => a + b, 0);
  const trend = d10 !== null && dPrev !== null ? (d10 - dPrev > 0.15 ? '<i class="tc-ok">↗</i>' : d10 - dPrev < -0.15 ? '<i class="tc-bad">↘</i>' : '<i class="hint">→</i>') : '';
  const sc5 = (l, v, prev, tone) => { const segs = [1, 2, 3, 4, 5].map(i => `<i class="${v !== null && v >= i - 0.25 ? 'on' : ''}"></i>`).join('');
    const tw = v !== null && prev !== null ? (v - prev > 0.15 ? '<em class="tc-ok">↗ en hausse</em>' : v - prev < -0.15 ? '<em class="tc-bad">↘ en baisse</em>' : '<em>→ stable</em>') : '';
    return `<button type="button" class="vd-t ${tone ? 'k-' + tone : ''}" data-vd="disc" data-vda="${l.includes('Décision') ? 'eDec' : 'eDisc'}"><small>${l}</small><b>${v !== null ? v.toFixed(1).replace('.', ',') : '—'}<u>/5</u></b><div class="vd-seg">${segs}</div>${few ? `<em>trop peu (${nDone}/${MIN_N})</em>` : tw || '<em>&nbsp;</em>'}<i class="vd-go-i">›</i></button>`; };
  const qPrev = !few && prevOk ? avgS(prevDone, decisionScore) : null;
  const resV = rr.length ? rT : null;
  const resTile = `<button type="button" class="vd-t k-${resV === null ? 'neu' : resV >= 0 ? 'ok' : 'bad'}" data-vd="stats" data-vda="eHero"><small>💰 Résultat</small><b class="${resV === null ? '' : resV >= 0 ? 'tc-ok' : 'tc-bad'}">${resV !== null ? rR(resV).replace('.', ',') : (pn > 0 ? '+' : '') + pn.toFixed(0)}</b><em>${money() ? `${pn > 0 ? '+' : ''}${pn.toFixed(0)} · ` : ''}${ePer ? `sur ${ePer} jours` : 'depuis le début'}</em><i class="vd-go-i">›</i></button>`;
  const qs = done.map(quadOf).filter(Boolean), qTop = ['behav', 'none', 'tech'].map(k => [k, qs.filter(q => q.k === k).length]).sort((a, b) => b[1] - a[1])[0];
  const w = topWeakness();
  const ch = qs.length >= 2 && qTop[1] ? { ic: QUAD[qTop[0]][1], t: QUAD[qTop[0]][2], n: `${qTop[1]} position${qTop[1] > 1 ? 's' : ''} sur ${qs.length}`, d: QUAD[qTop[0]][3], tone: QUAD[qTop[0]][0] }
    : w ? { ic: '🎯', t: w.label, n: `${w.n} sur ${w.total} · 30 jours`, d: '', tone: 'warn' }
    : qs.length >= 2 ? { ic: '🎯', t: 'Rien à corriger', n: '', d: 'Règles tenues et bonnes décisions : continue exactement comme ça.', tone: 'ok' } : null;
  const AL_TXT = { 'Dérive de style': 'Durée hors de ton style', 'Stop éloigné': 'Stop éloigné', 'Exposition': 'Risque en hausse', 'Lot > plan': 'Lot plus gros que prévu', 'Récupération': 'Trades juste après une perte', 'Profit rendu': 'Gains rendus au marché', 'Renforts': 'Renforts hors règle', 'Après coup': 'Entrées non préparées (hors app)', 'Break even': 'Break even posé', 'Photo avant': 'Préparées avant d’entrer' };
  const alv = c => String(c[2]).replace(/^(\d+)\/(\d+)$/, '$1 sur $2');
  const al = [...evAlerts].sort((x, y) => (x[4] === 'bad' ? 0 : 1) - (y[4] === 'bad' ? 0 : 1));
  const alRow = c => `<div class="al-l ${c[4]}"><span class="al-d"></span><span class="al-e">${c[0]}</span><span class="al-t">${esc(AL_TXT[c[1]] || c[1])}</span><b>${esc(alv(c))}</b></div>`;
  const cs = commitStatus(settings.commit);
  const eng = cs && !cs.over ? `<div class="vd-eng"><span>${cs.R[1]} ${esc(cs.R[2])}</span><b class="tc-${cs.broke.length ? 'bad' : 'ok'}">${cs.of ? `${cs.kept} tenue${cs.kept > 1 ? 's' : ''} sur ${cs.of}` : 'aucune position encore'}</b>${cs.of ? `<div class="vd-dots">${Array.from({ length: cs.of }, (_, i) => `<i class="${i < cs.kept ? 'ok' : 'bad'}"></i>`).join('')}</div>` : ''}<em>encore ${cs.daysLeft} jour${cs.daysLeft > 1 ? 's' : ''}</em></div>`
    : cs ? `<div class="vd-eng"><span>Semaine terminée : ${cs.kept} sur ${cs.of}</span><b>Fais le bilan</b></div>` : '<div class="vd-eng"><span>Aucun engagement cette semaine</span><b>Le fixer</b></div>';
  box.innerHTML = cl.length ? `<div class="vd">
    <div class="vd-tiles">
      ${sc5('⚙ Discipline', d10, dPrev, d10 === null ? '' : d10 >= 4.5 ? 'ok' : d10 >= 3 ? 'warn' : 'bad')}
      ${sc5('🧠 Décision', q10, qPrev, q10 === null ? '' : q10 >= 4 ? 'ok' : q10 >= 2.5 ? 'warn' : 'bad')}
      ${resTile}
    </div>
    <div class="vd-note">${ePer ? `Les 3 cases : tes positions clôturées sur ${ePer} jours, comparées aux ${ePer} jours d’avant.` : 'Les 3 cases : toutes tes positions clôturées.'} Touche une case pour le détail.</div>
    ${ch ? `<button type="button" class="vd-card ${ch.tone}" data-vd="disc"><small>🎯 Ton chantier n°1</small><b>${ch.ic} ${esc(ch.t.charAt(0).toUpperCase() + ch.t.slice(1))}</b>${ch.n ? `<span class="vd-n">${esc(ch.n)}</span>` : ''}${ch.d ? `<span>${esc(ch.d)}</span>` : ''}<i>›</i></button>` : `<div class="vd-card"><small>🎯 Ton chantier n°1</small><span>Pas encore assez de bilans complets pour en dégager un.</span></div>`}
    ${al.length ? `<div class="vd-card ${al.some(c => c[4] === 'bad') ? 'bad' : 'warn'}"><small>🛡 ${al.length} alerte${al.length > 1 ? 's' : ''} de discipline</small><div class="al-list">${al.slice(0, 3).map(alRow).join('')}</div>${al.length > 3 ? `<details class="al-more"><summary>${al.length - 3 > 1 ? `Voir les ${al.length - 3} autres` : 'Voir la dernière'}</summary><div class="al-list">${al.slice(3).map(alRow).join('')}</div></details>` : ''}<button type="button" class="vd-go" data-vd="disc">Comprendre ces alertes ›</button></div>` : ''}
    <button type="button" class="vd-card ${cs && !cs.over ? (cs.broke.length ? 'bad' : 'ok') : 'warn'}" data-vd="week"><small>🤝 Ton engagement de la semaine</small>${eng}<i>›</i></button>
  </div>` : '<p class="hint" style="margin:8px 0 0;text-align:center">Ton verdict apparaîtra après tes premières positions clôturées.</p>';
}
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
    cells.push(`<${tag} class="dc ${fut ? 'fut' : D.st}${k === today.toLocaleDateString('sv') ? ' td' : ''}${calPick === k ? ' pk' : ''}" title="${esc(d.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' }) + (tip ? ' · ' + tip : ''))}">${d.getDate()}${(settings.gageLog || {})[k] ? '<u>🔒</u>' : D.proto ? '<u>🧭</u>' : D.off ? `<u>${DAY_OFF[D.off][0]}</u>` : ''}</${free ? 'button' : 'i'}>`);
  }
  const pk = calPick ? (settings.dayOff || {})[calPick] || '' : '';
  const picker = calPick ? `<div class="doff-pick"><small>${esc(new Date(calPick + 'T12:00').toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' }))} · pourquoi pas de trading ?</small>
    <div class="chips" style="margin-top:6px">${Object.entries(DAY_OFF).map(([v, [ic, l]]) => `<button type="button" class="chip ${pk === v ? 'on' : ''}" data-doffset="${v}">${ic} ${esc(l)}</button>`).join('')}${pk ? '<button type="button" class="chip" data-doffset="">✕ Effacer</button>' : ''}</div>
    <p class="hint" style="margin:6px 0 0">📸 et 🔍 comptent comme jour tenu : ne pas entrer était la bonne décision.</p></div>` : '';
  const kept = cnt.ok + cnt.calm, act = kept + cnt.bad;
  if (!act && !cnt.pend) return '';
  return `<div class="dcal-w"><div class="dcal-top"><div><small>Jours tenus · 5 semaines</small><b class="${!act ? '' : cnt.bad ? (kept / act >= .7 ? 'tc-warn' : 'tc-bad') : 'tc-ok'}">${act ? `${kept}/${act}` : '—'}</b></div><span class="hint">${cnt.calm ? `dont ${cnt.calm} jour${cnt.calm > 1 ? 's' : ''} où renoncer était la bonne décision` : 'Un jour sans position où tu as renoncé compte comme tenu.'}</span></div>
    <div class="dcal">${['L', 'M', 'M', 'J', 'V', 'S', 'D'].map(x => `<b>${x}</b>`).join('')}${cells.join('')}</div>${picker}
    <div class="hleg"><span><u class="bg-ok"></u>tenu</span><span><u class="dc-calm"></u>renoncé à raison</span><span><u class="bg-bad"></u>règle cassée</span><span><u class="bg-pe"></u>bilan à faire</span><span>🧭 journée close</span><span>🔒 gage tenu</span></div><p class="hint" style="margin:4px 0 0;text-align:center">Jour gris = pas de trading, neutre. Touche-le pour dire pourquoi (facultatif).</p></div>`;
}
document.addEventListener('click', async e => {
  const c = e.target.closest('[data-doff]'), v = e.target.closest('[data-doffset]');
  if (c) { calPick = calPick === c.dataset.doff ? '' : c.dataset.doff; $('eCal').innerHTML = discCalHtml(); return; }
  if (!v || !calPick) return;
  const k = calPick, val = v.dataset.doffset, off = { ...(settings.dayOff || {}) };
  if (trades.some(t => isExec(t) && dayOf(execTsOf(t)) === k)) { toast('Une position a été prise ce jour-là : il ne se renseigne pas.', true); return; }
  if (val) off[k] = val; else delete off[k];
  try { await patchSettings({ dayOff: off }); calPick = ''; $('eCal').innerHTML = discCalHtml(); toast(val ? DAY_OFF[val][0] + ' ' + DAY_OFF[val][1] + '.' : 'Raison effacée.'); }
  catch (err) { toast('Erreur : ' + err.message, true); }
});
function renderEvolution() {
  evKey = evKeyNow();
  renderWeek();
  if ($('eCal')) $('eCal').innerHTML = discCalHtml();
  if ($('eSit')) $('eSit').innerHTML = sitStatsHtml() + fxStatsHtml();
  if ($('eCold')) $('eCold').innerHTML = coldMindHtml();
  const now = Date.now(), DAY = 864e5;
  const tsOf = closeTsOf; /* résultats, R, fierté : datés à la clôture */
  const P = trades.filter(t => !ePer || tsOf(t) >= now - ePer * DAY).sort((a, b) => tsOf(a) - tsOf(b));
  const prevP = ePer ? trades.filter(t => tsOf(t) >= now - 2 * ePer * DAY && tsOf(t) < now - ePer * DAY) : [];
  const done = P.filter(isClosed), prevDone = prevP.filter(isClosed);
  /* discipline d'entrée et comportement : positions EXÉCUTÉES sur la période (date d'exécution) ; résultats : positions CLÔTURÉES (date de clôture) */
  const PE = trades.filter(t => isExec(t) && (!ePer || execTsOf(t) >= now - ePer * DAY));
  const pnlOf = t => Number(t.close.pnl) || 0;
  const sumP = a => a.reduce((x, t) => x + pnlOf(t), 0);
  const rOf = rReal;
  const rs = a => a.map(rOf).filter(v => v !== null);
  const pct = (n, d) => d ? Math.round(100 * n / d) : null;
  const tone3 = p => p === null ? '' : p >= 70 ? 'ok' : p >= 40 ? 'warn' : 'bad';
  const kpi = (l, v, sub, tone) => `<div class="kpi ${tone ? 'k-' + tone : ''}"><small>${l}</small><b>${v}</b><span>${sub || ''}</span></div>`;
  const avgOf = a => a.length ? a.reduce((x, t) => x + pnlOf(t), 0) / a.length : NaN;
  const empty = '<p class="hint">—</p>';
  const ring = (p, label, sub, tone) => {
    const Rr = 26, C = 2 * Math.PI * Rr;
    return `<div class="ring ${tone ? 'r-' + tone : ''}"><svg viewBox="0 0 64 64" width="72" height="72"><circle cx="32" cy="32" r="${Rr}" class="rbg"/><circle cx="32" cy="32" r="${Rr}" class="rfg" stroke-dasharray="${(C * (p || 0) / 100).toFixed(1)} ${C.toFixed(1)}" transform="rotate(-90 32 32)"/><text x="32" y="37" text-anchor="middle" class="rtx">${p === null ? '—' : p + '%'}</text></svg><b>${label}</b><small>${sub}</small></div>`;
  };
  /* comparaisons : en R, à partir de CMP_MIN cas par côté ; le côté « interdit » n'est jamais coloré en vert,
     et s'il ressort positif, l'app le dit : un gain hors process est de la chance qui finira par se payer */
  const avgR = arr => { const v = arr.map(rReal).filter(x => x !== null); return v.length ? v.reduce((a, b) => a + b, 0) / v.length : NaN; };
  const cmpTile = (l, arr, bad) => {
    const v = avgR(arr), few = arr.length < CMP_MIN;
    const tone = few || !Number.isFinite(v) ? '' : bad ? 'neu' : v > 0 ? 'ok' : '';
    return `<div class="duel-t ${tone}${bad ? ' forbid' : ''}"><small>${l}</small><b>${few ? '—' : Number.isFinite(v) ? fmtR(v) : '—'}</b><span>n = ${arr.length}${few ? ' · trop peu pour conclure' : ''}</span></div>`;
  };
  /* une ligne par critère : deux barres en R sur la même échelle ; la note « la règle tient » n'apparaît qu'une fois en bas */
  let luckHit = false;
  const luckNote = (arrs) => { if (arrs.some(([arr, bad]) => bad && arr.length >= CMP_MIN && avgR(arr) > 0)) luckHit = true; return ''; };
  const luckOnce = () => { const h = luckHit ? `<p class="duel-note">⚠ Là où le côté interdit ressort gagnant : la règle tient quand même, un gain hors process est de la chance qui finira par se payer.</p>` : ''; luckHit = false; return h; };
  const prCell = (l, arr, bad) => {
    const v = avgR(arr), few = arr.length < CMP_MIN || !Number.isFinite(v), w = few ? 0 : Math.min(100, Math.abs(v) / 1.5 * 100);
    const tone = few ? 'few' : bad ? 'forbid' : v > 0 ? 'ok' : v < 0 ? 'bad' : '';
    return `<div class="pr-c ${tone}"><small>${l}</small><b>${few ? '—' : rR(v)}</b><div class="pr-bar"><i style="width:${Math.max(few ? 0 : 4, w).toFixed(0)}%"></i></div><span>${arr.length} trade${arr.length > 1 ? 's' : ''}${few ? ' · trop peu pour conclure' : ''}</span></div>`;
  };
  const duel = (cap, la, a, lb, b, badSide = '') => {
    if (!a.length || !b.length) return ''; /* une comparaison n'a de sens qu'avec des données des deux côtés */
    luckNote([[a, badSide === 'a'], [b, badSide === 'b']]);
    return `<div class="pr-row"><div class="pr-cap">${cap}</div><div class="pr-two">${prCell(la, a, badSide === 'a')}${prCell(lb, b, badSide === 'b')}</div></div>`;
  };
  const trio3 = (cap, list) => !list.some(x => x[1].length >= CMP_MIN) ? '' : (luckNote(list.map(([, arr, bad]) => [arr, bad])), `<div class="pr-row"><div class="pr-cap">${cap}</div><div class="pr-two three">${list.map(([l, arr, bad]) => prCell(l, arr, bad)).join('')}</div></div>`);
  const stack = parts => {
    const tot = parts.reduce((x, q) => x + q[1], 0);
    if (!tot) return '<p class="hint" style="margin:0 0 8px">—</p>';
    return `<div class="stack">${parts.filter(q => q[1]).map(([l, n, tn]) => `<i class="bg-${tn}" style="flex:${n}" title="${esc(l)}">${n}</i>`).join('')}</div><div class="stack-leg">${parts.map(([l, n, tn]) => `<span><u class="bg-${tn}"></u>${l} ${n}</span>`).join('')}</div>`;
  };
  const headline = (tone, html) => html ? `<div class="headline ${tone}">${html}</div>` : '';
  let miss = [];
  const noData = () => { const h = miss.length ? `<div class="nodata">Pas encore de données : ${esc(miss.join(' · '))}. Elles apparaîtront quand tu rempliras ces champs dans tes bilans.</div>` : ''; miss = []; return h; };
  const ringsOf = (list, pre = '') => { const ok = list.filter(x => x.n); list.filter(x => !x.n).forEach(x => miss.push(pre + x.l.toLowerCase())); return ok.length ? `<div class="rings">${ok.map(rg).join('')}</div>` : ''; };

  /* ---------- discipline ---------- */
  const entryTsT = t => toTs(t.tExecAt || t.tDate || t.created);
  const stopMoved = PE.filter(stopWidened).length;
  const lotOver = PE.filter(t => lotOverPlan(t)).length;
  const adds = PE.filter(t => Number(t.tAdds) > 0).length;
  const retro = PE.filter(t => t.source === 'retro').length, impulse = PE.filter(t => t.tPrep === 'impulse').length, feel = PE.filter(t => t.tPrep === 'mixed').length;
  const lat = PE.filter(t => t.tLatent === 'profit'), be = lat.filter(t => t.tSecure === 'be').length, gave = lat.filter(t => ['gave', 'lost'].includes(t.tSecure)).length;
  const withSnap = PE.filter(t => t.snapshot), pre = withSnap.filter(t => !t.snapshot.legacy && t.snapshot.preExec).length;
  const drift = PE.filter(t => Number(t.tLotPlan) > 0 && Number(t.tLotActual) > 0).map(t => (Number(t.tLotActual) - Number(t.tLotPlan)) / Number(t.tLotPlan) * 100);
  const dAvg = drift.length ? drift.reduce((a, b) => a + b, 0) / drift.length : null;
  const rec = PE.filter(t => riskContext(entryTsT(t), t.id).length), recDone = rec.filter(isClosed);
  const recSum = recDone.reduce((a, t) => a + pnlOf(t), 0), recR = rs(recDone).reduce((a, b) => a + b, 0);
  const recLow = rec.filter(t => ['low', 'casino'].includes(t.tProba)).length;
  const styC = PE.filter(t => String(t.tEntryActual || '').trim()).map(t => [t, styleCheck(t)]).filter(([, r]) => r.mode);
  const styUp = styC.filter(([, r]) => r.dir === 'up').length, styDown = styC.filter(([, r]) => r.dir === 'down').length, styRel = styC.filter(([, r]) => r.relabel && !r.dir).length, styN = styUp + styDown + styRel;
  const dcards = [
    ['⏱', 'Dérive de style', styN, styC.length ? `${styUp} ⤴ trop long · ${styDown} ⤵ trop court${styRel ? ` · ${plur(styRel, 'requalifié')}` : ''} / ${styC.length}` : 'mode non renseigné', styN ? (styUp + styRel ? 'bad' : 'warn') : styC.length ? 'ok' : ''],
    ['🧭', 'Stop éloigné', stopMoved, `/ ${PE.length}`, stopMoved ? 'bad' : 'ok'],
    ...(() => { const xi = exposureInfo(); return xi ? [['📈', 'Exposition', `${xi.ratio >= 1 ? '+' : ''}${Math.round((xi.ratio - 1) * 100)} %`, `5 dernières ${xi.last} vs médiane ${xi.med}`, xi.drift ? 'bad' : xi.ratio > 1.1 ? 'warn' : 'ok']] : []; })(),
    ['⚖️', 'Lot > plan', lotOver, dAvg === null ? '' : `${dAvg > 0 ? '+' : ''}${dAvg.toFixed(0)} % moy.`, lotOver ? 'bad' : 'ok'],
    ['🔁', 'Récupération', rec.length, `${sg(recSum)} · ${rR(recR)}`, rec.length ? 'bad' : 'ok'],
    ['💸', 'Profit rendu', gave, `/ ${lat.length} en profit`, gave ? 'bad' : 'ok'],
    ['➕', 'Renforts', adds, (() => { const ad = PE.filter(t => Number(t.tAdds) > 0), v = ad.filter(addViolation).length, u = ad.filter(addUnplanned).length; return ad.length ? `${ad.length - v - u} conformes · ${u} non prévus · ${v} hors règle` : ''; })(), PE.some(addViolation) ? 'bad' : PE.some(addUnplanned) ? 'warn' : 'ok'],
    ['⏱', 'Après coup', retro, `${feel} feeling · ${plur(impulse, 'impulsif')}`, retro ? 'warn' : 'ok'],
    ['🔒', 'Break even', lat.length ? `${be}/${lat.length}` : '—', '', lat.length ? (be / lat.length >= 0.5 ? 'ok' : 'warn') : ''],
    ['📸', 'Photo avant', withSnap.length ? `${pre}/${withSnap.length}` : '—', '', withSnap.length ? (pre === withSnap.length ? 'ok' : 'warn') : '']
  ];
  const rank = { bad: 0, warn: 1, ok: 2, '': 3 };
  const alerts = dcards.filter(c => c[4] === 'bad' || c[4] === 'warn');
  const dTone = alerts.some(c => c[4] === 'bad') ? 'bad' : alerts.length ? 'warn' : 'ok';
  const greens = dcards.filter(c => c[4] === 'ok'), shown = dcards.filter(c => c[4] === 'bad' || c[4] === 'warn');
  evAlerts = alerts;
  const dtile = c => `<div class="dt ${c[4]}"><span class="dt-ic">${c[0]}</span><b>${c[2]}</b><small>${esc(c[1])}</small>${c[3] ? `<em>${esc(String(c[3]).replace(/<[^>]+>/g, ''))}</em>` : ''}</div>`;
  $('eDisc').innerHTML = !PE.length ? empty : `<div class="ev-ans ${dTone}"><b>${alerts.length ? `${alerts.length} alerte${alerts.length > 1 ? 's' : ''}` : 'Aucune alerte'}</b><small>${alerts.length ? 'Ce qui a cassé tes règles sur la période' : 'Tes règles ont tenu sur toute la période'}</small></div>` +
    (shown.length ? `<div class="dtiles">${[...shown].sort((a, b) => rank[a[4]] - rank[b[4]]).map(dtile).join('')}</div>` : '') +
    (greens.length ? `<details class="ev-green"><summary>✅ <b>${greens.length}</b> indicateur${greens.length > 1 ? 's' : ''} au vert <span class="hint">· ${greens.map(c => c[0]).join(' ')}</span></summary><div class="kpis" style="margin-top:8px">${greens.map(c => kpi(`${c[0]} ${c[1]}`, c[2], c[3], c[4])).join('')}</div></details>` : '') +
    procCurvesHtml(done) + `<p class="hint" style="margin:8px 0 0">Indicateurs sur les positions exécutées dans la période (date d’entrée).</p>`;

  /* ---------- chiffres ---------- */
  const sum = sumP(done), prevSum = sumP(prevDone), nR = rs(done).length, rTot = rs(done).reduce((x, y) => x + y, 0);
  const wins = done.filter(t => pnlOf(t) > 0).length;
  const planSet = done.filter(t => t.close.plan), planYes = planSet.filter(t => t.close.plan === 'yes').length;
  const prepared = PE.filter(t => t.source !== 'retro').length; /* exécutées ET préparées dans l'app : une fiche jamais exécutée ne compte pas */
  const anaN = analyses.filter(a => !ePer || toTs(a.aDate || a.created) >= now - ePer * DAY).length;
  $('eKpis').innerHTML = [
    kpi('Préparées', PE.length ? pct(prepared, PE.length) + ' %' : '—', `${prepared}/${PE.length} exécutées`, tone3(pct(prepared, PE.length))),
    kpi('Plan respecté', planSet.length ? pct(planYes, planSet.length) + ' %' : '—', `${planYes}/${planSet.length}`, tone3(pct(planYes, planSet.length))),
    kpi('Positions · analyses', `${PE.length} · ${anaN}`, `dont ${plur(done.length, 'clôturée')}`, '')
  ].join('');

  /* ---------- sorties ---------- */
  $('eExit').innerHTML = exitStatsHtml(done);
  renderTrail();
  if ($('eExpo')) $('eExpo').innerHTML = expoEvoHtml() + expoHtml(done);
  if ($('eHero')) $('eHero').innerHTML = statsHeroHtml(done, money() ? { sum, prev: ePer ? sum - prevSum : null } : null);

  /* ---------- processus ---------- */
  /* exactement les 5 critères de la note « Décision » (DQ), même barème : la barre et la note racontent la même chose */
  const DQ_S = { read: 'Lecture', anticip: 'Anticipation', confirm: 'Confirmation', exec: 'Exécution', redo: 'Je referais' };
  const decR = Object.entries(DQ).map(([k, [, m]]) => { const v = done.map(t => m[t.close?.[k]]).filter(x => x !== undefined && x !== null); return { l: DQ_S[k], p: v.length ? Math.round(100 * v.reduce((a, b) => a + b, 0) / v.length) : null, n: v.length, g: v.filter(x => x === 1).length }; });
  const scored = decR.filter(x => x.p !== null); /* le titre ne parle que des critères affichés juste dessous */
  const best = [...scored].sort((a, b) => b.p - a.p)[0], worstR = [...scored].sort((a, b) => a.p - b.p)[0];
  const exOk = t => t.close.exec === 'ok';
  const readNoExec = done.filter(t => t.close.read === 'ok' && t.close.exec && !exOk(t)).length;
  const noSignal = done.filter(t => t.close.confirm === 'skipped').length;
  const ant = done.filter(t => t.tEntryType === 'Anticipation'), conf = done.filter(t => t.tEntryType === 'Confirmation');
  function rg(x) { return ring(x.p, x.l, x.n ? `${x.g}/${x.n}` : '—', tone3(x.p)); }
  const SK = skipped.filter(t => !ePer || toTs(t.skip.at) >= now - ePer * DAY), prepN = trades.filter(t => t.source !== 'retro' && (!ePer || toTs(t.created || t.tDate) >= now - ePer * DAY)).length;
  const skipHtml = SK.length ? `<div class="esub">🚫 Positions pas prises</div><p style="margin:0 0 8px;font-size:14px"><b>${SK.length}</b> ${SK.length > 1 ? 'abandonnées' : 'abandonnée'} sur ${plur(SK.length + prepN, 'préparée')} · <b>${pct(SK.length, SK.length + prepN)} %</b></p>${stack(SKIP_R.map(([k, l], i) => [l, SK.filter(t => t.skip.reason === k).length, ['ok', 'warn', 'warn', 'ok', 'ok', 'ok', ''][i]]).filter(x => x[1]))}<small class="hint" style="display:block;margin-top:4px">Vert : renoncer par discipline (pas de signal, état, limite, scénario invalidé). Orange : hésitation ou entrée manquée. Ce chiffre ne se mélange jamais à tes positions exécutées.</small>` : '';
  const bars = list => list.filter(x => x.p !== null).map(x => `<div class="brow"><div>${x.l}</div><div class="bt"><i class="b-${x.p >= 70 ? 'ok' : x.p >= 40 ? 'warn' : 'bad'}" style="width:${x.p}%"></i></div><div class="bv" title="${x.g}/${x.n}">${x.p}%</div></div>`).join('');
  const decBars = bars(decR);
  $('eDec').innerHTML = !done.length ? '' :
    `<div class="esub">Discipline × décision</div>` + quadMatrixHtml(done).replace('<div class="esub" style="margin-top:0">Discipline × décision</div>', '') +
    (decBars ? `<div class="esub">Décision · critère par critère</div>${headline(scored.length > 1 && best.l !== worstR.l ? (tone3(worstR.p) === 'bad' ? 'warn' : 'ok') : '', scored.length > 1 && best.l !== worstR.l ? `🏆 <b>${best.l}</b> ${best.p} % · 🎯 <b>${worstR.l}</b> ${worstR.p} %` : '')}${decBars}` : '') +
    (readNoExec || noSignal ? `<div class="chips" style="margin-top:10px">${readNoExec ? `<span class="chip" style="border-color:var(--amber)">Lecture ok, exécution ratée ${readNoExec}</span>` : ''}${noSignal ? `<span class="chip" style="border-color:var(--amber)">Entré sans signal ${noSignal}</span>` : ''}</div>` : '');
  const cmp = !done.length ? '' : [
    duel('Plan', 'Respecté', done.filter(t => t.close.plan === 'yes'), 'Non respecté', done.filter(t => t.close.plan === 'no' || t.close.plan === 'partial'), 'b'),
    duel('Discipline', 'Conformes 5/5', done.filter(t => !processScore(t).pending && processScore(t).n === 5), 'Hors règle', done.filter(t => !processScore(t).pending && processScore(t).n < 5), 'b'),
    duel('Entrée', 'Anticipation', ant, 'Confirmation', conf),
    duel('Prépa', 'Préparées', done.filter(t => t.source !== 'retro'), 'Après coup', done.filter(t => t.source === 'retro'), 'b'),
    duel('Fiche', '⚡ Express', done.filter(t => t.prepMode === 'express'), '🧪 Confrontation complète', done.filter(t => t.prepMode === 'full')),
    (() => { const sd = done.map(t => [t, styleCheck(t)]).filter(([, r]) => r.mode && Number.isFinite(r.dur)); return sd.length ? duel('Style', 'Cadre respecté', sd.filter(([, r]) => !r.drift).map(x => x[0]), 'Dérivé', sd.filter(([, r]) => r.drift).map(x => x[0]), 'b') : ''; })(),
    duel('Avantage', 'Forte', done.filter(t => t.tProba === 'high'), 'Faible / casino', done.filter(t => ['low', 'casino'].includes(t.tProba)), 'b')
  ].join('');
  $('eCmp').innerHTML = skipHtml;
  const pl = done.filter(t => t.close.plan === 'yes'), pn = done.filter(t => t.close.plan === 'no' || t.close.plan === 'partial'), aY = avgR(pl), aN = avgR(pn);
  const ans = pl.length >= CMP_MIN && pn.length >= CMP_MIN && Number.isFinite(aY) && Number.isFinite(aN) ? (aY > aN ? ['ok', 'Oui : tes trades dans le plan rapportent plus', `${rR(aY)} contre ${rR(aN)} par position`] : ['warn', 'Pas encore visible dans tes chiffres', `${rR(aY)} dans le plan, ${rR(aN)} hors plan : la règle tient quand même`]) : ['', 'Pas encore assez de positions pour trancher', `Il faut ${CMP_MIN} positions de chaque côté`];
  $('eProof').innerHTML = cmp ? `<div class="esub">⚖️ Face à face · ce que rapporte chaque façon de faire</div><div class="ev-ans ${ans[0]}"><small>Ta discipline paie-t-elle ?</small><b>${ans[1]}</b><small>${ans[2]}</small></div><div class="pr">${cmp}</div>${luckOnce()}<p class="hint" style="margin:6px 0 0">Chiffre = R moyen par trade. Le côté hors règle reste gris, même quand il gagne.</p>` : '';
  miss = [];
  renderVerdict(done, P, prevDone);

  /* ---------- mental ---------- */
  const tagRows = (list, field) => list.map(([k, l, tone]) => {
    const all = PE.filter(t => (field === 'tSelf' ? selfTrue(t) : t[field] || []).includes(k)); /* comportement à l'entrée : positions exécutées, datées à l'entrée ; une déclaration corrigée à froid ne compte plus */
    const c = all.filter(isClosed);
    return { l, n: all.length, avg: c.length >= CMP_MIN ? avgR(c) : NaN, tone };
  }).filter(r => r.n).sort((a, b) => b.n - a.n);
  const hbars = (rows, max = 5) => {
    if (!rows.length) return '<p class="hint" style="margin:0">—</p>';
    const mx = Math.max(...rows.map(r => r.n)), row = r => `<div class="hb ${r.tone || ''}"><span class="hb-l">${r.l}</span><div class="hb-t"><i style="width:${Math.round(r.n / mx * 100)}%"></i></div><b>${r.n}×</b>${Number.isFinite(r.avg) ? `<em class="${r.avg < -0.05 ? 'tc-bad' : r.tone === 'neg' ? '' : r.avg > 0.05 ? 'tc-ok' : ''}">${rR(r.avg)}</em>` : '<em></em>'}</div>`;
    return `<div class="hbs">${rows.slice(0, max).map(row).join('')}</div>${rows.length > max ? `<details class="ev-more sm"><summary>${rows.length - max} autre${rows.length - max > 1 ? 's' : ''}</summary><div class="hbs">${rows.slice(max).map(row).join('')}</div></details>` : ''}`;
  };
  const tagChips = rows => hbars(rows);
  const eRows = tagRows(SELF, 'tSelf'), gRows = tagRows(SELFG, 'tSelfG');
  const cnt3 = (arr, f, vals, labels, tones) => stack(vals.map((v, i) => [labels[i], arr.filter(t => f(t) === v).length, tones[i]]));
  const negE = ['dominated', 'revenge', 'fomo', 'impatience', 'bored', 'quickgain'], posE = ['control', 'patient', 'plan'], negG = ['greed', 'ego', 'fear', 'hope', 'stubborn', 'panic', 'impatience'], posG = ['discipline', 'cool', 'patience'];
  const has = (t, f, list) => (f === 'tSelf' ? selfTrue(t) : t[f] || []).some(k => list.includes(k));
  const aP = acts.filter(a => !ePer || toTs(a.date) >= now - ePer * DAY);
  const trig = TAGS.map(t => [t, aP.filter(a => (a.triggers || []).includes(t)).length]).filter(x => x[1]).sort((a, b) => b[1] - a[1]);
  const worstOf = rows => rows.filter(r => r.tone === 'neg').sort((a, b) => (Number.isFinite(a.avg) ? a.avg : 1e9) - (Number.isFinite(b.avg) ? b.avg : 1e9) || b.n - a.n)[0];
  const topE = worstOf(eRows), topG = worstOf(gRows), costT = [topE, topG].some(r => r && Number.isFinite(r.avg) && r.avg < 0);
  const mCard = (lab, r) => `<div class="mh-c"><small>${lab}</small><b>${r.l}</b><span>${r.n} fois${Number.isFinite(r.avg) ? ` · <i class="${r.avg < 0 ? 'tc-bad' : ''}">${rR(r.avg)}</i> par trade` : ''}</span></div>`;
  const stTiles = (arr, f) => `<div class="mst">${[['calm', '😌', 'Calme'], ['tense', '😬', 'Tendu'], ['hot', '🔥', 'Chaud']].map(([v, ic, l]) => { const A = arr.filter(t => f(t) === v), C = A.filter(isClosed), av = C.length >= 3 ? avgR(C) : NaN; return `<div class="mst-c ${v}${A.length ? '' : ' none'}"><span>${ic} ${l}</span><b>${A.length}</b><small>${Number.isFinite(av) ? `<i class="${av < -0.05 ? 'tc-bad' : v === 'calm' && av > 0.05 ? 'tc-ok' : ''}">${rR(av)}</i> par trade` : `trade${A.length > 1 ? 's' : ''}`}</small></div>`; }).join('')}</div>`;
  $('eMind').innerHTML = !PE.length && !acts.length ? empty :
    (topE || topG ? `<div class="mh ${costT ? 'bad' : 'warn'}"><small>${costT ? '💸 L’émotion qui te coûte le plus' : '🧭 L’émotion qui te pilote le plus souvent'}</small><div class="mh-two">${topE ? mCard('À l’entrée', topE) : ''}${topG ? mCard('Pendant la position', topG) : ''}</div></div>` : '') + `
    ${eRows.length ? `<div class="esub" style="margin-top:0">Moteurs d’entrée</div>${tagChips(eRows)}` : (miss.push('moteurs d’entrée'), '')}
    ${gRows.length ? `<div class="esub">Moteurs de gestion</div>${tagChips(gRows)}` : (miss.push('moteurs de gestion'), '')}
    ${(() => { /* une rangée de zéros ne dit rien : chaque bloc n'apparaît que s'il a au moins une réponse */
      const stIn = PE.some(t => stateOf(t)), stOut = done.some(t => t.close.emo), hon = PE.some(t => t.tHonest);
      if (!stIn) miss.push('état à l’entrée'); if (!stOut) miss.push('état à la clôture'); if (!hon) miss.push('honnêteté');
      return stIn || stOut || hon ? `<div class="esub">Dans quel état tu trades</div><div class="st3">
      ${stIn ? `<div><small>À l’entrée</small>${stTiles(PE, stateOf)}</div>` : ''}
      ${stOut ? `<div><small>À la clôture</small>${stTiles(done, t => t.close.emo)}</div>` : ''}
      ${hon ? `<div><small>Honnêteté avec toi-même</small>${cnt3(PE, t => t.tHonest, ['yes', 'half', 'no'], ['🪞 Franc', '🤔 Moitié', '🙈 Je me mentais'], ['ok', 'warn', 'bad'])}</div>` : ''}
    </div>` : ''; })()}
    ${(() => { const md = duel('Entrée', 'Émotion', done.filter(t => has(t, 'tSelf', negE)), 'Maîtrisée', done.filter(t => has(t, 'tSelf', posE) && !has(t, 'tSelf', negE)), 'a') + duel('Gestion', 'Émotion', done.filter(t => has(t, 'tSelfG', negG)), 'Discipline', done.filter(t => has(t, 'tSelfG', posG) && !has(t, 'tSelfG', negG)), 'a'); return md ? `<div class="esub">Émotion ou maîtrise : ce que ça donne</div><div class="pr">${md}</div>${luckOnce()}` : ''; })()}
    ${PE.some(t => t.source === 'retro' && t.tPrep) ? `<div class="esub">Entrée hors app</div>${cnt3(PE.filter(t => t.source === 'retro'), t => t.tPrep, ['thought', 'mixed', 'impulse'], ['🧠 Préparé', '🫀 Feeling', '⚡ Impulsif'], ['ok', 'warn', 'bad'])}${trio3('R moyen', [['🧠 Préparé', done.filter(t => t.tPrep === 'thought')], ['🫀 Feeling', done.filter(t => t.tPrep === 'mixed'), true], ['⚡ Impulsif', done.filter(t => t.tPrep === 'impulse'), true]])}` : ''}
    ${trig.length ? `<div class="esub">Déclencheurs notés dans tes relevés</div>${hbars(trig.map(([t, n]) => ({ l: `${TRIG_EMO[t] || ''} ${esc((TAG_UI[t] || [, t])[1])}`, n, tone: TRIG_RISK.includes(t) ? 'neg' : 'neu', avg: NaN })))}` : ''}${noData()}`;
}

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

/* mon cap, au moment où il sert : juste avant d'agir */
var hqOpen = false;
function renderHome() {
  if (OR.hold && $('home').contains(OR.hold.el)) { OR.homeDirty = true; return; } /* pas de redessin sous le doigt : l'appui maintenu irait dans le vide */
  const n = nextAction();
  if (protoPending()) { n.tone = 'bad'; n.btn = '🧭 Clore ma journée (protocole)'; n.run = () => { protoOpen = true; renderProto(); $('hProto').scrollIntoView({ behavior: 'smooth', block: 'start' }); }; }

  /* 1. maintenant : état, verdict, action */
  const a = acts[0], left = pauseLeft(), stale = actAge() > cfgN('fresh');
  const tone = left > 0 || isRed(a) ? 'bad' : !a || stale ? 'warn' : stTense(a) ? 'warn' : 'ok';
  const word = !a ? 'Aucun relevé' : isRed(a) ? 'Chaud' : stTense(a) ? 'Tendu' : stCold(a) ? 'Froid' : 'Calme';
  const emoji = !a ? '❔' : isRed(a) ? '🔥' : stTense(a) ? '😬' : stCold(a) ? '🧊' : '😌';
  const verdict = { ok: ['ok', '✅ Feu vert'], warn: ['warn', '⚠ Prudence'], bad: ['bad', '⛔ Stop'] }[n.tone];
  const showBtn = n.btn && n.run !== newTrade;
  const skH = sitsNow({});
  if (!settings.expoStart && num(settings.acctBase) > 0) patchSettings({ expoStart: new Date().toISOString() }).catch(() => {});
  const HV = homeVerdictHtml(n, skH, left);
  $('hState').className = 'hero s-' + HV.vt;
  const les = skH.length ? sitLesson(skH) : null;
  const z = a ? stZone(a.level, a.urge) : null, fresh = cfgN('fresh'), age = actAge(), fLeft = Math.max(0, Math.round(fresh - age));
  const fPct = a ? Math.max(0, Math.min(100, Math.round((1 - age / fresh) * 100))) : 0;
  const freshHtml = !a ? '<div class="hfresh stale"><span>L’app ne sait pas encore dans quel état tu es.</span></div>'
    : stale ? `<div class="hfresh stale"><span>⌛ Relevé périmé (${ago(a.date)}) : refais-le avant toute entrée.</span></div>`
    : `<div class="hfresh"><div class="bt"><i class="b-${tone === 'bad' ? 'bad' : tone === 'warn' || fLeft <= 10 ? 'warn' : 'ok'}" style="width:${fPct}%"></i></div><span>Valable encore <b>${fLeft} min</b></span></div>`;
  $('hState').innerHTML = `
    ${HV.html}
    ${gageBannerHtml()}${laterHtml()}
    ${les ? `<div class="hv-les">« ${esc(les.txt)} »<small>ta leçon du ${esc(les.when)}</small></div>` : ''}
    ${skH.length ? `<div data-sitcards data-sitkeys="${skH.join(',')}">${sitCardsHtml(skH)}</div>` : ''}
    ${gainsBannerHtml()}
    <button type="button" class="hgauge hide" id="hGauge" aria-hidden="true"></button>
    <div class="hero-next"><div class="hfeu"><small>Prochaine étape</small><b>${esc(n.text)}</b></div>${showBtn ? `<div class="actions"><button type="button" id="hNextBtn">${esc(n.btn)}</button></div>` : ''}</div>
    ${hqOpen || left > 0 ? '' : `<button type="button" class="hq-link" data-hqopen>🌡️ Noter mon état <b>· facultatif${a && !stale ? ` · ${emoji} ${esc(word).toLowerCase()} ${esc(ago(a.date))}` : ''} ›</b></button>`}
    <div class="hero-q${hqOpen ? '' : ' hide'}"><small>Ton état maintenant :</small>
      <div class="qa-states sm hq4">
        <button type="button" class="qs ok" data-l="3" data-u="1"><i>😌</i>Calme</button>
        <button type="button" class="qs warn" data-l="6" data-u="5"><i>😬</i>Tendu</button>
        <button type="button" class="qs bad" data-l="8" data-u="7"><i>🔥</i>Chaud</button>
        <button type="button" class="qs hq-more" id="hActMore"><i>🌡️</i>Précis</button>
      </div>
    </div>
    ${!a || stale || hqOpen ? hDaySpark() : ''}
    <div id="pauseSasH"></div>
    <div id="relDetailH"></div>`;
  if (showBtn) $('hNextBtn').onclick = n.run;
  $('hGauge').onclick = $('hActMore').onclick = () => go('activation');
  if ($('hSpark')) $('hSpark').onclick = () => go('activation');
  $('pauseSasH').innerHTML = pauseSasHtml();
  renderRelDetail();
  renderProto();

  /* 2. à traiter : regroupé par urgence */
  const byDate = (x, y) => toTs(y.tDate || y.created) - toTs(x.tDate || x.created);
  const live = trades.filter(t => !isClosed(t) && String(t.tEntryActual || '').trim()).sort(byDate);
  const OA = typeof ordAvail === 'function' && ordAvail(), lnF = new Set(typeof lnList === 'function' && typeof CT !== 'undefined' && CT ? lnList().map(s => s.fid).filter(Boolean) : []); /* entrée armée : sa carte est dans « Entrées armées », pas une 2ᵉ fois ici */
  const prepd = trades.filter(t => !isClosed(t) && !String(t.tEntryActual || '').trim() && !lnF.has(t.id)).sort(byDate);
  $('hTileExe').parentElement.classList.toggle('hide', OA); /* une position prise dans cTrader arrive seule : rien à saisir */
  const opps = analyses.filter(x => x.aNextKind === 'opp' && ![...trades, ...skipped].some(t => (t.links || []).includes(x.id)));
  const waits = analyses.filter(x => x.aNextKind === 'wait');
  const tItem = t => `
    <div class="item ${itemCls(t)}" data-open-t="${t.id}">
      <div class="row" style="margin-top:0;justify-content:space-between"><b>${esc(t.tInstrument || 'Sans instrument')} · ${dirHtml(t)}${t.tMode ? ` <span class="hint" style="font-weight:400">· ${esc(STY_TAG[t.tMode] || t.tMode)}</span>` : ''}</b><span class="pills"><span data-stylive="${t.id}">${styleBadge(t)}</span>${statusBadge(t)}</span></div>
      <div class="meta"><span>${String(t.tEntryActual || '').trim() ? '⏱ ' + esc(ago(t.tExecAt || t.tDate)) : '🗓 ' + esc(fmtWhen(t.tDate || t.created))}</span><span>entrée ${esc(t.tEntryActual || t.tEntryPlan || '—')}</span><span>stop ${esc(t.tStop || '—')}</span>${S2(t.tTarget) ? `<span>TP ${esc(t.tTarget)}</span>` : ''}</div>
      ${xcHtml(t)}
    </div>`;
  const aItem = x => `
    <div class="item ${x.aNextKind === 'opp' ? 't-ok' : 't-warn'}" data-open-a="${x.id}">${x.aNextKind === 'opp' ? `<button type="button" class="small-btn aprep" data-prep-a="${x.id}">🎯 Préparer</button>` : ''}
      <div class="row" style="margin-top:0;justify-content:space-between"><b>${esc(anaTitle(x))}</b><span class="pills"><span class="badge ${x.aNextKind === 'opp' ? 'ok' : 'warn'}">${x.aNextKind === 'opp' ? (x.aOppDir === 'Vente' ? '▼ ' : x.aOppDir === 'Achat' ? '▲ ' : '') + esc(x.aOppDir || 'Opportunité') : 'En attente'}</span></span></div>
      ${x.aNextKind === 'opp' ? `<div class="meta"><span>entrée ${esc(x.aOppEntry || '—')}</span><span>SL ${esc(x.aOppStop || '—')}</span><span>TP ${esc(x.aOppTarget || '—')}</span><span>${esc(ago(x.updated || x.created))}</span></div>` : `<small>${esc(String(x.aWaitUntil || x.aWaitWhat || '').slice(0, 110))}</small><div class="meta"><span>${esc(ago(x.updated || x.created))}</span></div>`}
    </div>`;
  const grp = (title, tone, list, render, max = 4) => list.length
    ? `<div class="grp-h ${tone}"><span>${title}</span><b>${list.length}</b></div>${list.slice(0, max).map(render).join('')}${list.length > max ? `<p class="hint" style="margin:4px 2px 0">+ ${plur(list.length - max, 'autre')} dans le journal.</p>` : ''}`
    : '';
  const RV = rvDaily(), rvq = RV.today;
  const rvLater = RV.later ? `<div class="rvsum rv-later"><span>${RV.today.length ? `+ ${RV.later} plus tard` : `✅ ${RV.doneToday} relue${RV.doneToday > 1 ? 's' : ''} aujourd’hui · ${RV.later} plus tard`}<small>${RV_PER_DAY} par jour suffisent</small></span><button type="button" class="ghost small-btn" data-rvextra>Continuer quand même</button></div>` : '';
  /* la relecture n'est pas urgente : une carte résumée, dépliée à la demande */
  const rvHtml = !RV.q.length ? '' : !rvq.length ? rvLater : !rvOpen ? `<div class="rvsum"><span>${rvq.length} sortie${rvq.length > 1 ? 's' : ''} à relire aujourd’hui · deux touches chacune</span><button type="button" class="small-btn" data-rvopen>Commencer</button></div>${rvLater}` : `${reviewIntro(reviewProgress())}${(() => {
    const f = rvq.find(t => t.id === rvFocus) || rvq[0], rest = rvq.filter(t => t !== f);
    return reviewCard(f) + rest.slice(0, 4).map(t => `<div class="rvmini ${itemCls(t)}"><div><b>${esc(t.tInstrument || '—')} · ${dirHtml(t)}</b><small>Clôturée ${esc(ago(t.closedAt || t.tDate))} · ${reviewState(t) === 'how' ? '2 questions' : '1 question'}</small></div>${statusBadgeCore(t)}<button type="button" class="ghost small-btn" data-rv-focus="${t.id}">Relire</button></div>`).join('') + (rest.length > 4 ? `<p class="hint" style="margin:6px 2px 0">+ ${plur(rest.length - 4, 'autre')} ensuite.</p>` : '') + rvLater;
  })()}`;
  const cq = coldQueue();
  const coldHtml = cq.length ? `${coldCard(cq[0])}${cq.length > 1 ? `<p class="hint" style="margin:6px 2px 0">+ ${plur(cq.length - 1, 'autre')} ensuite, une à la fois.</p>` : ''}` : '';
  const ctP = typeof ctPending === 'function' ? ctPending().filter(p => p.closed) : [], asks = typeof opAsk === 'function' ? opAsk() : [];
  /* le chiffre ne compte que ce qui demande un geste maintenant ; les analyses en attente et les relectures reportées n'y pèsent pas */
  const nUrg = live.length + asks.length + ctP.length + prepd.length + opps.length + rvq.length + Math.min(cq.length, 1);
  const armed = typeof lnList === 'function' && typeof CT !== 'undefined' && CT ? lnList() : []; /* entrées armées : elles attendent le prix, rien à faire */
  const nTodo = nUrg + waits.length + RV.q.length + cq.length + armed.length;
  $('hTodoTab').textContent = '📋 À traiter' + (nUrg ? ' · ' + nUrg : '');
  $('hTilesBox').classList.toggle('hide', nTodo > 0);
  $('hTodoTitle').textContent = '📋 À traiter' + (nUrg ? ' · ' + nUrg : '');
  /* une « voie » par type de tâche : couleur, icône, ce qu'il y a à faire, le nombre. Ordre = urgence. */
  const body = (list, render, max) => list.slice(0, max).map(render).join('') + (list.length > max ? `<p class="hint" style="margin:6px 2px 0">+ ${plur(list.length - max, 'autre')} dans le journal.</p>` : '');
  const LANES = [
    ['live', '📡', 'En cours', 'Gère ta position, ici, en direct', 'red', live.length + asks.length, () => (typeof opFreshHtml === 'function' ? opFreshHtml() : '') + (asks.length ? opAskHtml() : '') + body(live, t => liveCardHtml(t, true, false), 6)],
    ['ct', '🔗', 'À rapprocher', 'Clôturées chez cTrader : relie chacune à sa fiche', 'blue', ctP.length, () => ctLaneHtml()],
    ['armed', '📌', 'Entrées armées', 'Elles attendent le prix · touche pour gérer', 'amber', armed.length, () => lnHomeHtml()],
    ['prep', '🎯', 'Préparées', OA ? 'Passe l’ordre, ou classe-la' : 'Exécutée ou pas prise : dis-le', 'blue', prepd.length, () => body(prepd, tItem, 3)],
    ['opp', '🟢', 'Opportunités', 'Une analyse t’attend : prépare la position', 'green', opps.length, () => body(opps, aItem, 3)],
    ['cold', '🪞', 'Relecture à froid', 'Ce que tu as déclaré en entrant, vu d’aujourd’hui · 10 s', 'violet', cq.length, () => coldHtml],
    ['rv', '🔍', 'À relire', rvq.length ? `Tes sorties du jour, deux touches chacune` : 'Ta dose du jour est faite', rvq.length ? 'amber' : 'grey', RV.q.length, () => rvHtml, rvq.length || '✓'],
    ['wait', '⏳', 'Analyses en attente', 'Rien à faire tant que le marché n’a pas parlé', 'grey', waits.length, () => body(waits, aItem, 3)]
  ].filter(l => l[5]);
  $('hTodo').innerHTML = nTodo
    ? (LANES.length > 1 ? `<div class="lane-map">${LANES.map(([k, ic, ti, , tn, n, , shown]) => `<button type="button" class="lane-chip ${tn}" data-lane="${k}"><span>${ic}</span>${esc(ti)}<b>${shown ?? n}</b></button>`).join('')}</div>` : '') +
      LANES.map(([k, ic, ti, verb, tn, n, fn, shown]) => `<section class="lane ${tn}" id="lane-${k}"><div class="lane-h"><span class="lane-ic">${ic}</span><div class="lane-t"><b>${esc(ti)}</b><small>${esc(verb)}</small></div><span class="lane-n">${shown ?? n}</span></div><div class="lane-b">${fn()}</div></section>`).join('')
    : '<div class="empty">✅ Rien en attente. Prépare ta prochaine analyse ou ta prochaine position.</div>';

  /* 3. ta séance : plan, positions, montant par trade, ligne d'arrêt, discipline du jour, fin de séance */
  $('hDay').innerHTML = seanceHtml();
  renderSession();

  /* 4. mon cap : point à surveiller, engagement, rappels */
  const w = topWeakness(), cm = String(settings.weekly || '').trim();
  $('hAlert').className = 'capx';
  $('hAlert').innerHTML = (() => {
    const st = commitStatus(settings.commit), r = prepRate(), xi = exposureInfo(), out = [];
    if (st && !st.over) out.push(`<button type="button" class="cx ${st.broke.length ? 'bad' : 'ok'}" onclick="goCommit()"><small>🤝 Ton engagement · encore ${st.daysLeft} j</small><b>${st.R[1]} ${esc(st.R[2])}</b>${st.of ? `<span class="vd-dots">${Array.from({ length: st.of }, (_, i) => `<i class="${i < st.kept ? 'ok' : 'bad'}"></i>`).join('')}</span><span class="cx-s ${st.broke.length ? 'tc-bad' : 'tc-ok'}">${st.kept} tenue${st.kept > 1 ? 's' : ''} sur ${st.of}</span>` : '<span class="cx-s">Aucune position depuis : il sera mesuré à la prochaine.</span>'}</button>`);
    else if (st && st.over) out.push(`<button type="button" class="cx warn" onclick="goCommit()"><small>🤝 Engagement terminé</small><b>${st.R[1]} ${st.kept} tenue${st.kept > 1 ? 's' : ''} sur ${st.of}</b><span class="cx-s">Fais le bilan et fixe le suivant ›</span></button>`);
    else out.push(`<button type="button" class="cx warn" onclick="goCommit()"><small>🤝 Ton engagement de la semaine</small><b>${cm ? esc(cm) : 'Pas encore fixé'}</b><span class="cx-s">Une seule règle à tenir cette semaine · le fixer ›</span></button>`);
    if (r.n) { const pc = Math.round(100 * r.prep / r.n); out.push(`<div class="cx ${pc >= 80 ? 'ok' : 'bad'}"><small>📸 Préparées avant d’entrer · 30 j</small><b>${r.prep} sur ${r.n}</b><div class="sh-bar"><i class="${pc >= 80 ? 'ok' : 'bad'}" style="width:${pc}%"></i></div><span class="cx-s">${pc >= 80 ? 'Continue : c’est ce qui fait monter ton droit.' : 'Une position non préparée ne compte jamais pour ton droit.'}</span></div>`); }
    if (w) out.push(`<div class="cx warn"><small>⚠ Ton point faible · 30 j</small><b>${esc(w.label.charAt(0).toUpperCase() + w.label.slice(1))}</b><div class="sh-bar"><i class="bad" style="width:${Math.round(w.rate * 100)}%"></i></div><span class="cx-s">${w.n} cas sur ${w.total} (${Math.round(w.rate * 100)} %)</span></div>`);
    if (xi && xi.drift) out.push(`<div class="cx bad"><small>📈 Dérive d’exposition</small><b>+${Math.round((xi.ratio - 1) * 100)} % de risque</b><span class="cx-s">Tes 5 dernières positions : ${xi.last} contre ${xi.med} d’habitude.</span></div>`);
    return out.join('');
  })();
  renderRemind();

  /* 5. ma journée : relevés, préparations, entrées, sorties d'aujourd'hui, dans l'ordre (le détail vit dans le Journal) */
  const tk = dayOf(Date.now()), isT = d0 => d0 && dayOf(toTs(d0)) === tk, ev = [];
  acts.filter(x => isT(x.date)).forEach(x => ev.push({ k: 'act', id: '', ts: toTs(x.date), icon: isRed(x) ? '🔥' : stTense(x) ? '😬' : '😌', tone: isRed(x) ? 'bad' : stTense(x) ? 'warn' : 'ok', title: 'Relevé d’état', sub: `${x.level}/10 · envie ${x.urge}/10` }));
  trades.forEach(t => {
    const nm = `${esc(t.tInstrument || 'Sans instrument')} ${dirHtml(t)}`;
    if (t.source !== 'retro' && isT(t.created)) ev.push({ k: 't', id: t.id, ts: toTs(t.created), icon: '🎯', tone: 'open', title: nm, sub: 'Fiche préparée' });
    if (isExec(t) && isT(t.tExecAt || t.tDate)) ev.push({ k: 't', id: t.id, ts: toTs(t.tExecAt || t.tDate), icon: '⏱', tone: 'warn', title: nm, sub: t.auto ? 'Entrée · non préparée' : t.source === 'retro' ? 'Entrée · hors app' : 'Entrée' });
    if (isClosed(t) && isT(t.closedAt)) { const P = processScore(t); ev.push({ k: 't', id: t.id, ts: toTs(t.closedAt), icon: P.pending ? '🏁' : P.n === 5 ? '✅' : '⚠️', tone: P.pending ? '' : P.n === 5 ? 'ok' : 'bad', title: nm, sub: 'Sortie' + (P.pending ? ' · bilan à faire' : P.n === 5 ? ' · conforme' : ` · discipline ${P.n}/5`) }); }
  });
  analyses.filter(x => isT(x.created)).forEach(x => ev.push({ k: 'a', id: x.id, ts: toTs(x.created), icon: '🔎', tone: x.aNextKind === 'opp' ? 'ok' : x.aNextKind === 'wait' ? 'warn' : '', title: esc(anaTitle(x)), sub: 'Analyse' + (x.aNextKind === 'opp' ? ' · opportunité' : x.aNextKind === 'wait' ? ' · en attente' : '') }));
  ev.sort((x, y) => x.ts - y.ts);
  const tlRow = x => `<div class="tl" tabindex="0" role="button" data-rk="${x.k}" data-rid="${x.id}"><span class="tl-t">${new Date(x.ts).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}</span><span class="tl-i ${x.tone}">${x.icon}</span><div class="tl-m"><b>${x.title}</b><small>${x.sub}</small></div></div>`;
  const older = ev.slice(0, Math.max(0, ev.length - 5)), recentEv = ev.slice(-5);
  const html = ev.length ? (older.length ? `<details class="ev-more sm tl-older"><summary>${older.length} moment${older.length > 1 ? 's' : ''} plus tôt</summary><div class="tl-list">${older.map(tlRow).join('')}</div></details>` : '') + `<div class="tl-list">${recentEv.map(tlRow).join('')}</div>` : '';
  if ($('hDayTl')) { $('hDayTl').innerHTML = html || '<p class="hint" style="margin:6px 0">Rien encore aujourd’hui.</p>'; const sm = $('hDayTlSum'); if (sm) sm.textContent = ev.length ? `🕘 Ma journée · ${ev.length} moment${ev.length > 1 ? 's' : ''}` : '🕘 Ma journée'; }
}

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
