/* ==========================================================================
   ACCUEIL (refonte du 22/12) : un coup d'œil, un geste.
   · L'ANNEAU = ta journée. Entier et lumineux le matin ; chaque position prise use un segment. Il ne se remplit jamais :
     rien ici ne récompense le fait de trader (un jour sans position est un jour tenu, pas un jour vide).
   · Position ouverte → elle passe en haut, l'anneau se réduit à côté du verdict.
   · Chaque chose à faire = une ligne qui se déplie ; la première est déjà ouverte.
   · Plus de « Clore ma séance » : cTrader dit seul ce qui est ouvert, clôturé ou pas encore relié (pastille en haut).
   · Pas de prix qui défilent ni de gain en € ici : le graphique est à un toucher, pas sous les yeux.
   ========================================================================== */
var hqOpen = false;                 /* « Mon état » déplié */
var hmLanes = {}, hmDef = {};                   /* lignes « À faire » ouvertes / fermées à la main (sinon : la première est ouverte) */
var hmInfo = false, hmSits = false, hmDaySel = '', hmDirty = false, hmSegs = null, hmSegsNow = null;

/* ---------- petites icônes au trait (même dessin partout sur l'Accueil) ---------- */
const HM_I = {
  target: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4"/><path d="M12 1.5v4M12 18.5v4M1.5 12h4M18.5 12h4"/>',
  read: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5 21 21M7.5 12l2-3 2 2 2-3"/>',
  chart: '<path d="M6 3v4M6 15v6M12 2v3M12 13v5M18 6v3M18 17v4"/><rect x="4" y="7" width="4" height="8" rx="1"/><rect x="10" y="5" width="4" height="8" rx="1"/><rect x="16" y="9" width="4" height="8" rx="1"/>',
  temp: '<path d="M14 14.2V5a2.5 2.5 0 0 0-5 0v9.2a4.5 4.5 0 1 0 5 0Z"/><path d="M11.5 9v8"/>',
  plan: '<rect x="3.5" y="5" width="17" height="15.5" rx="2.5"/><path d="M3.5 10h17M8 2.5v4M16 2.5v4M8.5 15l2.3 2.3L15.5 13"/>',
  link: '<path d="M9.5 14.5l5-5M8 11l-2.6 2.6a3.5 3.5 0 0 0 5 5L13 16M16 13l2.6-2.6a3.5 3.5 0 0 0-5-5L11 8"/>',
  pin: '<path d="M12 21s-6.5-6-6.5-11a6.5 6.5 0 0 1 13 0c0 5-6.5 11-6.5 11Z"/><circle cx="12" cy="10" r="2.3"/>',
  flag: '<path d="M5.5 21.5V3.5M5.5 4.5h12l-2.5 4 2.5 4h-12"/>',
  mirror: '<path d="M12 2.5v19M8.5 7 3 17h5.500ZM15.500 7 21 17h-5.500Z"/>',
  loop: '<path d="M4 12a8 8 0 0 1 14-5.300L20.500 9M20.500 4v5h-5M20 12a8 8 0 0 1-14 5.300L3.500 15M3.500 20v-5h5"/>',
  wait: '<path d="M6.500 2.500h11M6.500 21.500h11M7.500 2.500c0 5 9 5.500 9 9.500s-9 4.500-9 9.500M16.500 2.500c0 5-9 5.500-9 9.500s9 4.500 9 9.500"/>',
  alert: '<path d="M12 3 2.500 20h19ZM12 10v4.500M12 17.300v.2"/>', stop: '<path d="M8 2.500h8L21.500 8v8L16 21.500H8L2.500 16V8ZM8 12h8"/>',
  go: '<path d="m9 5 7 7-7 7"/>', wave: '<path d="M2 16c4 0 4.500-9 9-9s3.500 6 6 6 2.500-2 5-2M2 20.500h20"/>', down: '<path d="m5 9 7 7 7-7"/>', book: '<path d="M5 3.500h11.500a2.500 2.500 0 0 1 2.500 2.500v14.500H7.500A2.500 2.500 0 0 1 5 18ZM5 18a2.500 2.500 0 0 1 2.500-2.500H19M9 8h6"/>'
};
const hmNb = s => String(s).replace(/ ([?!:;»%€])/g, '\u00a0$1').replace(/« /g, '«\u00a0');
const hmIc = k => `<svg class="hm-ic" viewBox="0 0 24 24" aria-hidden="true">${HM_I[k]}</svg>`;

/* n'écrit que si le contenu change (pas de clignotement, un panneau ouvert reste ouvert) ; un bloc touché depuis se redessine toujours */
function hmSet(id, h) {
  const el = $(id); if (!el) return;
  if (el._h === h && (!el._hit || el.querySelector('.xc-panel:not(.hide)'))) return;
  el._h = h; el._hit = false; el.innerHTML = h;
}
$('home').addEventListener('click', e => { const b = [...$('home').children].find(x => x.contains(e.target)); if (b) b._hit = true; }, true);
const hmTyping = () => { const a = document.activeElement; return !!a && /^(TEXTAREA|INPUT)$/.test(a.tagName) && !/checkbox|radio|button/.test(a.type) && $('home').contains(a); };
document.addEventListener('focusout', e => { if (!$('home').contains(e.target)) return; setTimeout(() => { if (hmDirty && !hmTyping()) renderHome(); }, 1500); });
setInterval(() => { if (curPage === 'home' && !document.hidden && dataLoaded && !hmTyping()) { hmHead(); hmSyncDraw(); } }, 30000); /* décompte de pause, heure de la synchro */

/* ---------- pastille cTrader : elle remplace « Clore ma séance » (rien à vérifier soi-même) ---------- */
function hmSync() {
  if (typeof ctReady !== 'function' || !ctReady()) return null;
  if (ctBusy) return ['busy', 'Synchro…'];
  if (CT.lastErr) return ['bad', 'cTrader injoignable'];
  let n = 0; try { n = ctPending().filter(p => p.closed).length + opAsk().length; } catch (e) { }
  if (n) return ['warn', `${n} à relier`];
  const age = Date.now() - toTs(CT.lastSync || 0);
  return !CT.lastSync ? ['warn', 'Jamais synchronisé'] : age < 20 * 6e4 || OR.c ? ['ok', 'cTrader à jour'] : ['warn', `cTrader ${ago(CT.lastSync)}`];
}
function hmSyncDraw() {
  const s = hmSync();
  hmSet('hSync', s ? `<button type="button" class="hm-sync ${s[0]}" data-hm-sync aria-label="${esc(s[1])}. Toucher pour vérifier maintenant"><i></i>${esc(s[1])}</button>` : '');
}

/* ---------- la journée, en faits ---------- */
/* règle cassée sur cette position (le « plan respecté ? » pas encore rempli ne compte pas comme une faute) */
const hmBroke = t => { const P = processScore(t); return P.items.some(([, ok], i) => !ok && !(i === 4 && P.pending)); };
const hmTone = t => hmBroke(t) ? 'bad' : !isClosed(t) ? 'live' : processScore(t).pending ? 'wait' : 'ok';
const hmOn = k => trades.filter(t => isExec(t) && dayOf(execTsOf(t)) === k).sort((a, b) => execTsOf(a) - execTsOf(b));
function hmDay(k) {
  const T = hmOn(k), D = dayStats(k), st = T.map(hmTone);
  return { k, T, st: !T.length && !D.n ? 'rest' : st.includes('bad') || D.moved || D.addViol ? 'bad' : T.length < D.n || st.includes('wait') || st.includes('live') ? 'wait' : 'ok' };
}

/* ---------- verdict : une couleur, un mot ---------- */
function hmVerdict() {
  const n = nextAction(), left = pauseLeft(), lp = lossPauseLeft(), G = gageActive(), sk = sitsNow({}), closed = !!(settings.dayLog || {})[todayKey()], over = protoPending();
  const vt = left > 0 || G || closed || over || n.tone === 'bad' ? 'bad' : sk.length || (n.tone === 'warn' && !hmLiveN()) ? 'warn' : 'ok';
  return { n, sk, vt, pause: Math.max(left, lp), G, over: over || closed, vol: dayVol() && !over, word: { ok: 'Feu vert', warn: 'Prudence', bad: 'Stop' }[vt] };
}
const hmLiveL = () => trades.filter(t => !isClosed(t) && String(t.tEntryActual || '').trim()).sort((a, b) => execTsOf(b) - execTsOf(a));
const hmLiveN = () => hmLiveL().length + (typeof opAsk === 'function' ? opAsk().length : 0);

/* l'anneau : un segment par position permise aujourd'hui ; plein = disponible, fin = utilisé, bleu = en cours */
function hmRing(vt, d, mp) {
  const T = hmOn(todayKey()), seg = T.map(t => isClosed(t) ? hmTone(t) : 'live'); while (seg.length < d.n) seg.push('wait');
  const N = mp ? Math.max(mp, d.n) : 1, S = []; for (let i = 0; i < N; i++) S.push(!mp ? (d.n ? seg[seg.length - 1] : 'free') : seg[i] ? (i >= mp && seg[i] !== 'live' ? 'bad' : seg[i]) : 'free');
  const R = 86, gap = N === 1 ? 0 : N > 12 ? 4 : N > 6 ? 12 : 17, st = 360 / N, P = (a, r) => { const x = (a - 90) * Math.PI / 180; return [(100 + r * Math.cos(x)).toFixed(2), (100 + r * Math.sin(x)).toFixed(2)]; };
  const mark = { ok: '<path d="m-3.600 .3 2.600 2.700 4.800-5.500"/>', bad: '<path d="m-3-3 6 6M3-3l-6 6"/>', wait: '<path d="M0-3.800v4l2.500 1.500"/>' };
  const h = S.map((s, i) => {
    const a0 = i * st + gap / 2, a1 = (i + 1) * st - gap / 2, c = `hr-s ${s}`;
    const arc = N === 1 ? `<circle cx="100" cy="100" r="${R}" class="${c}"/>` : (() => { const [x0, y0] = P(a0, R), [x1, y1] = P(a1, R); return `<path d="M${x0} ${y0}A${R} ${R} 0 ${a1 - a0 > 180 ? 1 : 0} 1 ${x1} ${y1}" class="${c}" pathLength="100"/>`; })();
    if (!mark[s] || N > 8) return arc;
    const [mx, my] = P((a0 + a1) / 2, R); return arc + `<g class="hr-m ${s}" transform="translate(${mx} ${my})"><circle r="10"/>${mark[s]}</g>`;
  }).join('');
  hmSegsNow = S;
  return `<svg class="hr" viewBox="0 0 200 200" aria-hidden="true">${h}</svg>`;
}
/* le segment qui vient de changer d'état s'anime une fois (et l'anneau entier à l'ouverture) */
function hmRingMove() {
  const svg = $('hDial').querySelector('.hr'), was = hmSegs, now = hmSegsNow; hmSegs = now; if (!svg || !dataLoaded) return;
  if (!was) { svg.classList.add('in'); return; }
  if (was.length === now.length) svg.querySelectorAll('.hr-s').forEach((x, i) => { if (was[i] !== now[i]) x.classList.add('chg'); });
}
function hmDialHtml(V) {
  const d = dayStats(), mp = dayMaxPos(), per = riskCap(), stop = dayStopLine(), lost = Math.max(0, -d.pnl), used = dayLoss(d), live = hmLiveN() > 0, left = mp ? Math.max(0, mp - d.n) : 0;
  const sub = V.vol ? 'Par choix, jusqu’à demain' : V.pause > 0 ? `Pause : ${V.pause} min` : V.vt === 'bad' ? 'Plus d’entrée aujourd’hui' : !mp ? (d.n ? `${plur(d.n, 'position')} aujourd’hui` : 'Aucune position') : !left ? 'Plus de position' : d.n ? `Encore ${left} position${left > 1 ? 's' : ''}` : `${plur(left, 'position')} max`;
  const S = [mp ? `${d.n} position${d.n > 1 ? 's' : ''} sur ${mp}` : '', per ? `${Math.round(per)} € par trade` : '', stop ? `arrêt à moins ${Math.round(stop)} €` : ''].filter(Boolean).join(', ');
  const st = (cls, v, l) => `<span class="hd-st ${cls}"><b>${v}</b><small>${l}</small></span>`;
  const stR = stop ? st('r' + (used >= stop - 0.5 ? ' bad' : ''), `−${Math.round(stop)} €`, 'ligne d’arrêt') : st('r', '—', 'ligne d’arrêt');
  const eu = v => v < 10 ? frN(v, 2) : Math.round(v); /* petites mises : les centimes comptent aussi (23/12 : sa perte du jour ne s'affichait pas sous 0,50 €) */
  const use = stop && used > 0.004 ? `<div class="hd-use" aria-hidden="true"><i class="l" style="width:${lost > 0.004 ? Math.max(1.5, Math.min(100, 100 * lost / stop)).toFixed(1) : 0}%"></i><i class="p" style="width:${Math.min(100 - Math.min(100, 100 * lost / stop), 100 * d.exposed / stop).toFixed(1)}%"></i></div><p class="hd-ut">${[lost > 0.004 ? `<b class="l">${eu(lost)} € ${lost < 2 ? 'perdu' : 'perdus'} aujourd’hui</b>` : '', d.exposed > 0.004 ? `<b class="p">${d.expEst ? '≈ ' : ''}${eu(d.exposed)} € en jeu</b>` : ''].filter(Boolean).join(' et ')}</p>` : '';
  return `<div class="hd ${V.vt}${V.vol ? ' vol' : ''}${live ? ' mini' : ''}${hmInfo ? ' open' : ''}">
    <button type="button" class="hd-b" data-hm-info aria-expanded="${hmInfo}" aria-label="${V.word}. ${esc(sub)}. ${esc(S)}. Toucher pour le détail">
      ${live ? '' : st('l', per ? Math.round(per) + ' €' : '—', 'max par trade')}
      <span class="hd-ring">${hmRing(V.vt, d, mp)}${live ? `<b class="hd-n">${mp ? left : d.n}</b>` : `<span class="hd-c"><b>${V.word}</b><small>${esc(sub)}</small></span>`}</span>
      ${live ? `<span class="hd-w"><b>${V.word}</b><small>${esc(sub)}</small></span>` : ''}${stR}
    </button>
    ${use}${hmInfo ? hmInfoHtml(d, mp, per, stop, used, lost) : ''}</div>`;
}
/* toucher l'anneau : d'où viennent ces chiffres */
function hmInfoHtml(d, mp, per, stop, used, lost) {
  const X = expoLadder(), L0 = cfg0('loss'), R0 = cfg0('riskDef'), byPos = stop && mp > 0 && per > 0 && mp * per <= dayLossLim() + 0.5, left = Math.max(0, stop - used), nl = per > 0 ? Math.floor((left + Math.max(0.5, per * 0.02)) / per) : 0;
  const row = (l, v, s = '') => `<div class="hi-r"><span>${l}${s ? `<small>${s}</small>` : ''}</span><b>${v}</b></div>`;
  const ec = [d.moved ? plur(d.moved, 'stop éloigné') : '', d.over ? `${plur(d.over, 'lot')} au-dessus du plan` : '', d.addViol ? `${plur(d.addViol, 'renfort')} hors règle` : '', d.breach ? `${plur(d.breach, 'entrée')} hors limites` : ''].filter(Boolean);
  return `<div class="hi">
    ${row('Positions aujourd’hui', mp ? `${d.n} sur ${mp}` : d.n)}
    ${row('Max par trade', per ? Math.round(per) + ' €' : 'à fixer', X ? `ton droit gagné : ${fpct(X.pct)} du compte` : per ? 'ton réglage' : 'Réglages')}
    ${row('Ligne d’arrêt', stop ? `−${Math.round(stop)} €` : 'à fixer', !stop ? 'Réglages' : byPos ? `${mp} position${mp > 1 ? 's' : ''} × ${Math.round(per)} €` : dayLossCut() < 1 && L0 > 0 && R0 > 0 ? `ta règle de ${String(+(L0 / R0).toFixed(2)).replace('.', ',')} stops par jour × ${Math.round(per)} €` : esc(dayStopSrc()))}
    ${stop && used > 0.004 ? row('Avant la ligne d’arrêt', `${used < 10 ? frN(left, 2) : Math.round(left)} €`, per > 0 ? (nl ? `${nl} stop${nl > 1 ? 's' : ''} plein${nl > 1 ? 's' : ''}` : 'moins d’un stop plein') : '') : ''}
    ${row('Écarts aujourd’hui', ec.length ? `<span class="tc-bad">${esc(ec.join(', '))}</span>` : '<span class="tc-ok">aucun</span>')}
    <p>La ligne d’arrêt ne bouge pas quand tu perds : tes pertes s’en rapprochent. C’est ton pire cas, pas un budget à dépenser.</p>
    ${X ? '<button type="button" class="ghost small-btn" data-exi>Comment monte mon droit</button>' : ''}</div>`;
}

/* ---------- ce qui demande ton attention : UNE carte, la phrase qui compte ---------- */
/* l'obstacle écrit ce matin est justement en train d'arriver : sa parade passe dans la carte d'attention (et plus dans la ligne du plan) */
const hmRuleNow = sk => { const P = dayPlan(); return !!P && ((P.obst === 'revenge' && sk[0] === 'loss') || (P.obst === 'gains' && sk[0] === 'gains')); };
function hmWatchHtml(V) {
  const out = [arCardHtml(), gfCardHtml(), nvHomeHtml(), gageBannerHtml(), laterHtml()];
  if (V.vol) { out.push(hmStoppedHtml()); return out.join(''); }
  if (V.vt === 'bad') {
    if (!V.over && !V.G && !(V.pause > 0)) out.push(`<div class="hw bad"><div class="hw-t">${hmIc('stop')}<b>C’est fini pour aujourd’hui</b></div><p>${hmNb(esc(V.n.text))}</p></div>`);
    return out.join('');
  }
  if (!V.sk.length) { if (V.n.tone === 'warn' && !hmLiveN()) out.push(`<div class="hw"><div class="hw-t">${hmIc('alert')}<b>Prudence</b></div><p>${hmNb(esc(V.n.text))}</p></div>`); return out.join(''); }
  const k = V.sk[0], more = V.sk.slice(1), P = dayPlan(), O = P && OBST.find(o => o[0] === P.obst), les = sitLesson(V.sk), mp = dayMaxPos();
  const rule = hmRuleNow(V.sk) ? P.parade || (O && O[2]) || '' : '';
  const mir = sitMirrorTxt(k), xp = !!(more.length || mir || les), o = xp && hmSits; /* rien de plus à montrer : pas de flèche */
  out.push(`<div class="hw${o ? ' open' : ''}">${xp ? `<button type="button" class="hw-t" data-hm-sits aria-expanded="${o}">` : '<div class="hw-t">'}${hmIc('alert')}<b>${esc(SIT_DEF[k][1])}</b>${more.length ? `<i>+${more.length}</i>` : ''}${xp ? hmIc('down') + '</button>' : '</div>'}
    <p>${hmNb(esc(sitSay(k)))}</p>
    ${k === 'gains' && !rule ? `<p class="hw-r">Lot du plan, pas plus${mp ? `. ${plur(mp, 'position')} max` : ''}. Aucun stop éloigné.</p>` : rule ? `<p class="hw-r">${esc(rule)}</p>` : ''}
    ${o ? `${mir ? `<p>${mir}</p>` : ''}${les ? `<blockquote>« ${esc(les.txt)} »<small>ta leçon du ${esc(les.when)}</small></blockquote>` : ''}<div data-sitcards data-sitkeys="${V.sk.join(',')}">${sitCardsHtml(V.sk)}</div>` : ''}</div>`);
  return out.join('');
}

/* ---------- plan du jour : une ligne (repliée ; dépliée : 38-plan-jour.js) ---------- */
function hmPlanRow(P) {
  if (!P) return `<button type="button" class="hp todo" data-plan-open>${hmIc('plan')}<span><b>Pose ton plan du jour</b><small>Trois touches, avant ta première fiche</small></span>${hmIc('go')}</button>`;
  const O = OBST.find(o => o[0] === P.obst), V = hmVerdict(), dup = V.vt !== 'bad' && hmRuleNow(V.sk);
  return `<button type="button" class="hp" data-plan-open>${hmIc('plan')}<span><b>${(P.instr || []).map(esc).join(', ')}</b><small>${dup ? 'Ton plan du jour' : esc(P.parade || (O ? O[2] : ''))}</small></span>${hmIc('down')}</button>`;
}

/* ---------- agir ---------- */
function hmActHtml(V) {
  const bad = V.vt === 'bad', live = hmLiveN() > 0;
  const tile = (k, ic, l, on) => `<button type="button" class="ha-t${on ? ' on' : ''}" data-hm-act="${k}"${k === 'state' ? ` aria-expanded="${!!on}"` : ''}>${hmIc(ic)}<span>${l}</span></button>`;
  /* le graphique est dans la barre du bas ; Stop ou pause : la suite utile est de relire */
  return `<div class="ha">${bad ? (hmOn(todayKey()).length ? `<button type="button" class="ha-go calm" data-hm-act="review">${hmIc('book')}Relire mes positions du jour</button>` : '') : `<button type="button" class="ha-go${live || planOpen ? ' calm' : ''}" data-hm-act="prep">${hmIc('target')}Préparer une position</button>`}
    <div class="ha-g">${tile('ana', 'read', 'Analyser')}${tile('state', 'temp', 'Mon état', hqOpen)}${tile('envie', 'wave', 'J’ai envie', !!nvCur())}</div>${typeof ordAvail === 'function' && ordAvail() ? '' : '<button type="button" class="linkbtn jext" data-nx-open>Déjà en position ? La noter</button>'}${!bad || (V.pause > 0 && !V.over && !V.G) ? hmStopHtml(live) : ''}</div>`;
}

/* ---------- « J'arrête pour aujourd'hui » : le choix d'arrêter, écrit d'avance ----------
   Même journée close que le protocole (settings.dayLog), marquée `vol` : anneau en Stop, toute entrée ensuite = écart (execBreaches).
   Les ordres et entrées armées qui attendent seraient des entrées malgré toi : ils sont annulés avant, et l'appli vérifie chez cTrader. */
var hmStop = null; /* null | { wait: null (vérification) ou [clés], ko, busy, at } */
const hmWaiting = () => typeof ordAvail === 'function' && ordAvail() ? [...lnList().map(s => 'l:' + s.sid), ...ordListOrds().map(o => 'o:' + o.orderId)] : [];
function hmStopHtml(live) {
  if (!hmStop) return `<button type="button" class="ha-s" data-hm-stop="ask">${hmIc('moon')}J’arrête pour aujourd’hui</button>`;
  const n = (hmStop.wait || []).length, chk = !hmStop.wait;
  return `<div class="ha-q" role="group" aria-label="Arrêter la journée"><b>Plus aucune entrée avant demain ?</b>
    <p>Toute position prise d’ici minuit comptera comme un écart.${live ? ' Ce qui est déjà ouvert garde son stop et son objectif.' : ''}</p>
    ${chk ? '<p class="w">Je regarde si des ordres attendent encore…</p>' : n ? `<p class="w"><b>${n > 1 ? `${n} entrées attendent` : '1 entrée attend'} encore le prix.</b> ${n > 1 ? 'Elles seront annulées' : 'Elle sera annulée'}.</p>` : hmStop.ko ? '<p class="w">cTrader ne répond pas : je ne peux pas voir tes ordres en attente.</p>' : ''}
    <div><button type="button" data-hm-stop="no">Pas encore</button><button type="button" class="go" data-hm-stop="yes" ${chk || hmStop.busy ? 'disabled' : ''}>${hmStop.busy ? 'Un instant…' : n ? `Annuler et arrêter` : 'J’arrête'}</button></div></div>`;
}
function hmStoppedHtml() {
  const L = settings.dayLog[todayKey()], n = hmWaiting().length;
  return `<div class="hw vol"><div class="hw-t">${hmIc('moon')}<b>Arrêtée à ${new Date(L.at).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}</b></div><p>${hmNb('C’est toi qui as choisi la fin de ta journée. La prochaine entrée, c’est demain.')}</p>
    ${L.ordKo || n ? `<p class="hw-r">${n ? `${n > 1 ? `${n} entrées attendent` : '1 entrée attend'} encore chez cTrader.` : 'Ordres en attente pas vérifiés : cTrader ne répondait pas.'}</p><button type="button" class="hw-b" data-hm-stop="clean">${n ? 'Annuler' : 'Vérifier maintenant'}</button>` : ''}</div>`;
}
/* ce qui attend vraiment chez cTrader, relu maintenant ; une erreur si on ne peut pas le savoir */
async function hmWaitRead() { if (typeof ordAvail !== 'function' || !ordAvail()) return []; await ordC(); await ordReconcile(); return hmWaiting(); }
async function hmWaitCancel(W) {
  for (const w of W) { if (w[0] === 'l') await lnDisarm(w.slice(2), 'Désarmée : tu as arrêté ta journée', 'day'); else await ordCancel(w.slice(2), false, 'day'); }
  return hmWaitRead();
}
async function hmStopGo(a) {
  if (a === 'no') { hmStop = null; hmHead(); return; }
  if (a === 'ask') {
    const S = hmStop = { wait: null, at: Date.now() }; hmHead();
    try { S.wait = await hmWaitRead(); } catch { S.wait = hmWaiting(); S.ko = true; }
    if (hmStop === S) hmHead();
    return;
  }
  if (a === 'clean') {
    try {
      const left = await hmWaitCancel(await hmWaitRead()), k = todayKey(), L = { ...(settings.dayLog || {})[k] }; if (left.length) throw new Error('un ordre attend encore');
      delete L.ordKo; await patchSettings({ dayLog: { ...(settings.dayLog || {}), [k]: L } }); toast('Plus aucune entrée en attente.');
    } catch (e) { toast('Pas confirmé (' + e.message + '). Annule-les dans cTrader.', true); }
    renderHome(); return;
  }
  const S = hmStop; if (!S || !S.wait || S.busy || Date.now() - S.at < 600) return; /* pas de double toucher */
  S.busy = true; hmHead();
  let ko = !!S.ko;
  if (!ko) try {
    const W = await hmWaitRead(), more = W.filter(w => !S.wait.includes(w));
    if (more.length) { hmStop = { wait: W, at: Date.now() }; hmHead(); toast('Une autre entrée attend : regarde avant de confirmer.', true); return; } /* jamais annuler ce qu'il n'a pas vu */
    if (W.length && (await hmWaitCancel(W)).length) ko = true;
  } catch { ko = true; }
  try { await patchSettings({ dayLog: { ...(settings.dayLog || {}), [todayKey()]: { at: new Date().toISOString(), vol: true, why: [], ...(ko ? { ordKo: true } : {}) } } }); }
  catch (e) { S.busy = false; hmHead(); toast('Erreur : ' + e.message, true); return; }
  hmStop = null; ordVib([30, 60, 30]); toast(ko ? 'Journée arrêtée. Vérifie tes ordres en attente dans cTrader.' : 'Journée arrêtée. À demain.', ko);
  renderHome(); renderEvolution(); updatePrepareStatus(); window.scrollTo({ top: 0, behavior: 'smooth' });
}
function hmStateHtml() {
  if (!hqOpen) return '';
  const a = acts[0], stale = actAge() > cfgN('fresh');
  return `<div class="hs"><small>${a ? `Dernier relevé ${esc(ago(a.date))} : ${a.level}/10${stale ? ', à refaire' : ''}` : 'Comment es-tu, là, maintenant ?'}</small>
    <div class="qa-states sm hq4">
      <button type="button" class="qs ok" data-l="3" data-u="1"><i class="qd"></i>Calme</button><button type="button" class="qs warn" data-l="6" data-u="5"><i class="qd"></i>Tendu</button>
      <button type="button" class="qs bad" data-l="8" data-u="7"><i class="qd"></i>Chaud</button><button type="button" class="qs hq-more" id="hActMore"><i>${hmIc('temp')}</i>Précis</button></div>${hDaySpark()}</div>`;
}

/* ---------- à faire : une ligne par tâche ---------- */
function hmLaneData(live) {
  const byDate = (x, y) => toTs(y.tDate || y.created) - toTs(x.tDate || x.created), S = v => String(v ?? '').trim();
  const armed = typeof lnList === 'function' && typeof CT !== 'undefined' && CT ? lnList() : [], lnF = new Set(armed.map(s => s.fid).filter(Boolean)); /* entrée armée : sa carte est dans « Entrées armées », pas une 2ᵉ fois ici */
  const prepd = trades.filter(t => !isClosed(t) && !S(t.tEntryActual) && !lnF.has(t.id)).sort(byDate);
  const opps = analyses.filter(x => x.aNextKind === 'opp' && ![...trades, ...skipped].some(t => (t.links || []).includes(x.id))), waits = analyses.filter(x => x.aNextKind === 'wait');
  const XL = expoLadder(), bil = XL ? XL.pend.map(p => ({ ...p, t: trades.find(t => t.id === p.id) })).filter(p => p.t).sort((a, b) => a.left - b.left) : []; /* bilan attendu sous 48 h : au-delà, le compteur du droit repart à zéro */
  const ctP = typeof ctPending === 'function' ? ctPending().filter(p => p.closed) : [], cq = coldQueue(), RV = rvDaily(), rvq = RV.today, OA = typeof ordAvail === 'function' && ordAvail();
  const tItem = t => `<div class="item ${itemCls(t)}" data-open-t="${t.id}">
      <div class="row" style="margin-top:0;justify-content:space-between"><b>${esc(t.tInstrument || 'Sans instrument')} ${dirHtml(t)}</b><span class="pills"><span data-stylive="${t.id}">${styleBadge(t)}</span>${statusBadge(t)}</span></div>
      <div class="meta"><span>entrée ${esc(pxTxt(t.tEntryPlan))}</span><span>stop ${esc(pxTxt(t.tStop))}</span>${S(t.tTarget) ? `<span>TP ${esc(pxTxt(t.tTarget))}</span>` : ''}</div>${xcHtml(t)}</div>`;
  const aItem = x => `<div class="item ${x.aNextKind === 'opp' ? 't-ok' : 't-warn'}" data-open-a="${x.id}">${x.aNextKind === 'opp' ? `<button type="button" class="small-btn aprep" data-prep-a="${x.id}">🎯 Préparer</button>` : ''}
      <div class="row" style="margin-top:0;justify-content:space-between"><b>${esc(anaTitle(x))}</b><span class="pills"><span class="badge ${x.aNextKind === 'opp' ? 'ok' : 'warn'}">${x.aNextKind === 'opp' ? (x.aOppDir === 'Vente' ? '▼ ' : x.aOppDir === 'Achat' ? '▲ ' : '') + esc(x.aOppDir || 'Opportunité') : 'En attente'}</span></span></div>
      ${x.aNextKind === 'opp' ? `<div class="meta"><span>entrée ${esc(pxTxt(x.aOppEntry))}</span><span>stop ${esc(pxTxt(x.aOppStop))}</span><span>TP ${esc(pxTxt(x.aOppTarget))}</span></div>` : `<small>${esc(String(x.aWaitUntil || x.aWaitWhat || '').slice(0, 110))}</small>`}</div>`;
  const body = (L, r, max) => L.slice(0, max).map(r).join('') + (L.length > max ? `<p class="hint" style="margin:6px 2px 0">+ ${plur(L.length - max, 'autre')} dans le journal.</p>` : '');
  /* relecture : dose du jour, une à la fois */
  const later = RV.later ? `<div class="rvsum rv-later"><span>${rvq.length ? `+ ${RV.later} plus tard` : `✅ ${RV.doneToday} relue${RV.doneToday > 1 ? 's' : ''} aujourd’hui, ${RV.later} plus tard`}<small>${RV_PER_DAY} par jour suffisent</small></span><button type="button" class="ghost small-btn" data-rvextra>Continuer quand même</button></div>` : '';
  const rvB = () => { if (!rvq.length) return later; const f = rvq.find(t => t.id === rvFocus) || rvq[0], rest = rvq.filter(t => t !== f);
    return reviewIntro(reviewProgress()) + reviewCard(f) + rest.slice(0, 4).map(t => `<div class="rvmini ${itemCls(t)}"><div><b>${esc(t.tInstrument || '—')} ${dirHtml(t)}</b><small>Clôturée ${esc(ago(t.closedAt || t.tDate))}</small></div>${statusBadgeCore(t)}<button type="button" class="ghost small-btn" data-rv-focus="${t.id}">Relire</button></div>`).join('') + (rest.length > 4 ? `<p class="hint" style="margin:6px 2px 0">+ ${plur(rest.length - 4, 'autre')} ensuite.</p>` : '') + later; };
  const arw = d => sgn(d) > 0 ? '▲' : sgn(d) < 0 ? '▼' : '', names = (L, f) => L.slice(0, 2).map(f).join(', ') + (L.length > 2 ? '…' : '');
  /* clé, icône, titre, aperçu, ton, nombre, contenu, demande un geste maintenant ? */
  const og = typeof ogWrongL === 'function' ? ogWrongL() : [];
  const da = daTodo(), daN = !daCut();
  return [
    ['og', 'link', og.length > 1 ? 'Fiches à vérifier' : 'Fiche à vérifier', names(og, t => `${t.tInstrument || '—'} ${arw(t.tDirection)}`) + ', reliée à la mauvaise position ?', 'amber', og.length, () => body(og, ogCardHtml, 3), 1],
    ['bil', 'book', bil.length > 1 ? 'Bilans à faire' : 'Bilan à faire', bil.length ? `${bil[0].t.tInstrument || '—'} ${arw(bil[0].t.tDirection)}, ${bil.every(p => bilCold(p.t)) ? `mieux à froid, dès ${new Date(Math.min(...bil.map(p => closedTs(p.t))) + BIL_COLD).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}` : `deux questions, encore ${bil[0].left} h`}` : '', 'amber', bil.length, () => body(bil, bilCard, 3), bil.length && (bil.some(p => !bilCold(p.t)) || Object.keys(BIL).length) ? 1 : 0],
    ['ct', 'link', 'À relier à une fiche', names(ctP, p => `${p.instr} ${arw(p.dir)}`) + ' clôturée' + (ctP.length > 1 ? 's' : ''), 'blue', ctP.length, () => ctLaneHtml(), 1],
    ['da', 'loop', da.length > 1 ? 'Entrées désarmées' : 'Entrée désarmée', daN ? (da.length > 1 ? 'Ont-elles encore du sens ?' : `${da.length ? `${da[0].inst} ${da[0].side > 0 ? '▲' : '▼'} : ` : ''}encore du sens ?`) : 'À revoir demain', 'amber', da.length, () => daLaneHtml(), daN ? 1 : 0],
    ['prep', 'target', prepd.length > 1 ? 'Positions préparées' : 'Position préparée', names(prepd, t => `${t.tInstrument || 'Sans instrument'} ${arw(t.tDirection)}${S(t.tEntryPlan) ? ' à ' + pxTxt(t.tEntryPlan) : ''}`), 'green', prepd.length, () => body(prepd, tItem, 3), 1],
    ['armed', 'pin', armed.length > 1 ? 'Entrées armées' : 'Entrée armée', names(armed, s => `${s.inst} ${s.side > 0 ? '▲' : '▼'}`) + ' attend' + (armed.length > 1 ? 'ent' : '') + ' le prix', 'amber', armed.length, () => lnHomeHtml(), 0],
    ['opp', 'flag', opps.length > 1 ? 'Opportunités à préparer' : 'Opportunité à préparer', names(opps, anaTitle), 'green', opps.length, () => body(opps, aItem, 3), 1],
    ['cold', 'mirror', 'Relecture à froid', 'Ce que tu as déclaré en entrant, 10 s', 'violet', cq.length, () => coldCard(cq[0]) + (cq.length > 1 ? `<p class="hint" style="margin:6px 0 0">+ ${plur(cq.length - 1, 'autre')} ensuite, une à la fois.</p>` : ''), 1],
    ['rv', 'loop', rvq.length ? (rvq.length > 1 ? 'Sorties à relire' : 'Sortie à relire') : 'Relecture du jour faite', rvq.length ? 'Deux touches chacune' : `${RV.later} plus tard`, 'blue', rvq.length || (RV.q.length ? -1 : 0), rvB, 1],
    ['wait', 'wait', waits.length > 1 ? 'Analyses en attente' : 'Analyse en attente', names(waits, x => String(x.aWaitUntil || x.aWaitWhat || anaTitle(x))), 'grey', waits.length, () => body(waits, aItem, 3), 0]
  ].filter(l => l[5]);
}
function hmTodoHtml(L) {
  if (!L.length) return '';
  const def = (L.find(l => l[7] && l[0] !== 'rv') || [])[0]; hmDef = Object.fromEntries(L.map(l => [l[0], l[0] === def]));
  const n = L.filter(l => l[7]).reduce((a, l) => a + (l[0] === 'cold' ? 1 : Math.max(0, l[5])), 0);
  return `<section class="hm-sec"><h2>À faire${n ? `<i>${n}</i>` : ''}</h2>${L.map(([k, ic, t, sub, tn, c, fn]) => `<div class="hl ${tn}" id="lane-${k}"><button type="button" class="hl-h" data-hm-lane="${k}" aria-expanded="false"><span class="hl-i">${hmIc(ic)}</span><span class="hl-t"><b>${esc(t)}</b><small>${esc(sub)}</small></span>${c > 1 ? `<i>${c}</i>` : ''}${hmIc('down')}</button><div class="hl-w" inert><div class="hl-b"><div>${fn()}</div></div></div></div>`).join('')}</section>`;
}
/* ouvre une ligne sans rien redessiner (le contenu ne dépend pas de l'ouverture : un panneau en cours de saisie reste en place) */
function hmLane(k, on) { const el = $('lane-' + k); if (!el) return null; hmLanes[k] = on ?? !el.classList.contains('open'); return hmLaneShow(k, hmLanes[k]); }
function hmLaneShow(k, o) {
  const el = $('lane-' + k); if (!el || !el.classList.contains('hl') || el.classList.contains('open') === o) return el;
  el.classList.toggle('open', o); const w = el.querySelector('.hl-w'), h = el.querySelector('.hl-h'); if (w) w.inert = !o; if (h) h.setAttribute('aria-expanded', o);
  return el;
}
/* « va là » depuis n'importe quel écran : 'live' ou une ligne à faire ; faux si elle n'existe pas */
function hmGo(k) {
  go('home'); renderHome(); hmLane(k, true);
  const el = $('lane-' + k); if (!el) return false;
  setTimeout(() => window.scrollTo({ top: el.getBoundingClientRect().top + scrollY - (typeof kbTop === 'function' ? kbTop() : 56) - 10, behavior: 'smooth' }), 60);
  return true;
}
/* ouvre la ligne qui contient cette fiche (goHomeTo la fait ensuite défiler et clignoter) */
function hmOpenFor(id) { const el = id && $('hTodo').querySelector(`[data-open-t="${id}"],[data-open-a="${id}"],[data-cold="${id}"],[data-rv="${id}"]`), l = el && el.closest('.hl'); if (l) hmLane(l.id.slice(5), true); }

/* ---------- ta progression : le droit qui se gagne, la semaine tenue ---------- */
function hmProgHtml() {
  const X = expoLadder(); if (!X) return '';
  if (!X.next) return `<div class="hg"><div class="hg-h"><b>Palier maximum : ${fpct(X.pct)}</b></div></div>`;
  return `<button type="button" class="hg" data-exi aria-label="${X.streak} trades propres sur ${EXPO_N}. Toucher pour les règles"><span class="hg-h"><b>${X.streak}<small> sur ${EXPO_N} trades propres</small></b><span>${fpct(X.pct)}<em>${hmIc('go')}</em><strong>${fpct(X.next)}</strong></span></span>
    <span class="hg-b">${Array.from({ length: EXPO_N / 5 }, (_, g) => `<span>${[0, 1, 2, 3, 4].map(i => `<i class="${g * 5 + i < X.streak ? 'on' : ''}"></i>`).join('')}</span>`).join('')}</span>${X.nSmall ? `<span class="hg-n">${plur(X.nSmall, 'petite mise', 'petites mises')} sans effet : il faut ${jEur(X.min)} en jeu pour compter</span>` : ''}</button>`;
}
const HM_WD = { ok: ['tenu', '<path d="m6.500 12.500 3.700 3.700 7.500-8.500"/>'], bad: ['écart', '<path d="m7.500 7.500 9 9M16.500 7.500l-9 9"/>'], wait: ['en cours', '<path d="M12 7v5.500l3.500 2"/>'], rest: ['repos', '<path d="M8 12h8"/>'] };
function hmWeekHtml() {
  const D = Array.from({ length: 7 }, (_, i) => { const x = new Date(); x.setHours(12, 0, 0, 0); x.setDate(x.getDate() - 6 + i); return { d: x, ...hmDay(dayOf(+x)) }; });
  const tr = D.filter(x => x.st !== 'rest'), ok = tr.filter(x => x.st === 'ok').length, bad = tr.filter(x => x.st === 'bad').length, tk = todayKey();
  const sum = !tr.length ? 'Aucune position sur 7 jours' : bad ? `${plur(bad, 'jour')} avec un écart sur ${tr.length} tradé${tr.length > 1 ? 's' : ''}` : ok === tr.length ? `${ok > 1 ? `Tes ${ok} jours tradés sont tous tenus` : 'Ton jour tradé est tenu'}` : `Aucun écart sur ${plur(tr.length, 'jour')} tradé${tr.length > 1 ? 's' : ''}`;
  const sel = D.find(x => x.k === hmDaySel);
  return `<div class="hk"><div class="hk-g">${D.map(x => `<button type="button" class="hk-d ${x.st}${x.k === tk ? ' now' : ''}${x.k === hmDaySel ? ' on' : ''}" data-hm-day="${x.k}" aria-pressed="${x.k === hmDaySel}" aria-label="${esc(x.d.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric' }))} : ${HM_WD[x.st][0]}"><small>${esc(x.k === tk ? 'auj.' : x.d.toLocaleDateString('fr-FR', { weekday: 'short' }).replace('.', ''))}</small><svg viewBox="0 0 24 24" aria-hidden="true">${HM_WD[x.st][1]}</svg></button>`).join('')}</div><p>${sum}</p>${sel ? hmDayHtml(sel, sel.k === tk) : ''}</div>`;
}
/* détail d'un jour : aujourd'hui = tous les moments, sinon les positions */
function hmDayHtml(x, today) {
  const hm = ts => new Date(ts).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }), isT = d => d && dayOf(toTs(d)) === x.k, ev = [], nm = t => `${esc(t.tInstrument || 'Sans instrument')} ${dirHtml(t)}`;
  if (today) {
    acts.filter(a => isT(a.date)).forEach(a => ev.push({ k: 'act', id: '', ts: toTs(a.date), icon: isRed(a) ? '🔥' : stTense(a) ? '😬' : '😌', tone: isRed(a) ? 'bad' : stTense(a) ? 'warn' : 'ok', title: 'Relevé d’état', sub: `${a.level}/10, envie ${a.urge}/10` }));
    analyses.filter(a => isT(a.created)).forEach(a => ev.push({ k: 'a', id: a.id, ts: toTs(a.created), icon: '🔎', tone: a.aNextKind === 'opp' ? 'ok' : a.aNextKind === 'wait' ? 'warn' : '', title: esc(anaTitle(a)), sub: a.aNextKind === 'opp' ? 'Analyse : opportunité' : a.aNextKind === 'wait' ? 'Analyse en attente' : 'Analyse' }));
    trades.forEach(t => {
      if (t.source !== 'retro' && isT(t.created)) ev.push({ k: 't', id: t.id, ts: toTs(t.created), icon: '🎯', tone: 'open', title: nm(t), sub: 'Fiche préparée' });
      if (isExec(t) && isT(t.tExecAt || t.tDate)) ev.push({ k: 't', id: t.id, ts: execTsOf(t), icon: '⏱', tone: 'warn', title: nm(t), sub: t.auto ? 'Entrée non préparée' : t.source === 'retro' ? 'Entrée saisie après coup' : 'Entrée' });
    });
  }
  trades.forEach(t => { if (!isClosed(t) || !(today ? isT(t.closedAt) : isExec(t) && dayOf(execTsOf(t)) === x.k)) return; const P = processScore(t), r = rReal(t), b = hmBroke(t);
    ev.push({ k: 't', id: t.id, ts: today ? toTs(t.closedAt) : execTsOf(t), icon: b ? '⚠️' : P.pending ? '🏁' : '✅', tone: b ? 'bad' : P.pending ? '' : 'ok', title: nm(t) + (Number.isFinite(r) && r !== null ? ` <span class="hint">${rR(r)}</span>` : ''), sub: (today ? 'Sortie, ' : '') + (b ? esc(P.items.map(([, o], i) => !o && !(i === 4 && P.pending) ? PROC_BROKE[i].toLowerCase() : '').filter(Boolean).join(', ')) : P.pending ? 'bilan à faire' : 'dans tes règles') }); });
  if (!today) hmOn(x.k).filter(t => !isClosed(t)).forEach(t => ev.push({ k: 't', id: t.id, ts: execTsOf(t), icon: '⏱', tone: 'open', title: nm(t), sub: 'Encore ouverte' }));
  ev.sort((a, b) => a.ts - b.ts);
  return ev.length ? `<div class="tl-list">${ev.map(v => `<div class="tl" tabindex="0" role="button" data-hm-ev="${v.k}" data-id="${v.id}"><span class="tl-t">${hm(v.ts)}</span><span class="tl-i ${v.tone}">${v.icon}</span><div class="tl-m"><b>${v.title}</b><small>${v.sub}</small></div></div>`).join('')}</div>` : `<div class="hk-e">${today ? 'Rien encore aujourd’hui. L’anneau est entier.' : 'Pas de position ce jour-là : ne pas trader, c’est aussi tenir son plan.'}</div>`;
}

/* ---------- ton cap ---------- */
function hmCapHtml() {
  const w = topWeakness(), cm = String(settings.weekly || '').trim(), st = commitStatus(settings.commit), r = prepRate(), xi = exposureInfo(), out = [];
  const dots = s => glCells(s.W), nS = nvStat(7);
  if (st && !st.over) out.push(`<button type="button" class="hc ${st.broke.length ? 'bad' : st.of ? 'ok' : ''}" onclick="goCommit()"><small>Ta règle du moment</small><b>${st.R[1]} ${esc(st.R[2])}</b>${dots(st)}<span>${st.of ? `Encore ${st.left} fois et elle est acquise` : 'Comptée dès ta prochaine position'}</span></button>`);
  else if (st) out.push(`<button type="button" class="hc ok" onclick="goCommit()"><small>Règle acquise</small><b>${st.R[1]} ${esc(st.R[2])}</b>${dots(st)}<span>Choisis la suivante</span></button>`);
  else out.push(`<button type="button" class="hc warn" onclick="goCommit()"><small>Ta règle du moment</small><b>${cm ? esc(cm) : 'À fixer'}</b><span>Une seule règle à tenir</span></button>`);
  if (nS.n) out.push(`<button type="button" class="hc ok" data-hm-act="nvevo"><small>Envies laissées passer</small><b>${nS.pass} sur ${nS.n}</b><span>Ces 7 derniers jours</span></button>`);
  if (r.n && !(ruleAcq('prep') && r.prep === r.n)) { const pc = Math.round(100 * r.prep / r.n), C = 2 * Math.PI * 15; out.push(`<div class="hc ${pc >= 80 ? 'ok' : 'bad'}"><small>Préparées avant d’entrer</small><div class="hc-p"><svg viewBox="0 0 36 36" aria-hidden="true"><circle cx="18" cy="18" r="15"/><circle cx="18" cy="18" r="15" class="v" stroke-dasharray="${(C * pc / 100).toFixed(1)} ${C.toFixed(1)}" transform="rotate(-90 18 18)"/></svg><b>${r.prep}<small> sur ${r.n}</small></b></div><span>Tes dernières positions</span></div>`); }
  if (w) out.push(`<div class="hc wide warn"><small>Ton point faible sur 30 jours</small><b>${esc(w.label.charAt(0).toUpperCase() + w.label.slice(1))}</b><span>${w.n} cas sur ${w.total}</span></div>`);
  if (xi && xi.drift) out.push(`<div class="hc wide bad"><small>Dérive d’exposition</small><b>+${Math.round((xi.ratio - 1) * 100)} % de risque</b><span>Tes 5 dernières positions : ${xi.last} contre ${xi.med} d’habitude.</span></div>`);
  return `<div class="hc-g">${out.join('')}</div>`;
}

/* barre d'onglets : point bleu sur Graphique quand une position vit ; en Stop, Préparer et Graphique s'effacent (sans se bloquer) */
function navSync(V) {
  const n = hmLiveN(), i = $('navChart').querySelector('.nav-live'); i.hidden = !n; $('navChart').setAttribute('aria-label', n ? `Graphique, ${plur(n, 'position')} en cours` : 'Graphique');
  $('nav').classList.toggle('rest', V.vt === 'bad' && !n);
}
/* ---------- assemblage ---------- */
function hmHead() {
  const V = hmVerdict();
  hmSet('hDate', esc(new Date().toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })));
  navSync(V); hmSet('hDial', hmDialHtml(V)); hmRingMove(); hmSet('hWatch', hmWatchHtml(V)); hmSet('hAct', hmActHtml(V));
  return V;
}
function renderHome() {
  if (OR.hold && $('home').contains(OR.hold.el)) { OR.homeDirty = true; return; } /* pas de redessin sous le doigt : l'appui maintenu irait dans le vide */
  if (hmTyping()) { hmDirty = true; return; } /* ni pendant que tu écris */
  hmDirty = false;
  if (!settings.expoStart && num(settings.acctBase) > 0) patchSettings({ expoStart: new Date().toISOString() }).catch(() => { });
  renderProto(); hmHead(); hmSyncDraw(); renderDayPlan();
  hmSet('hState', hmStateHtml());
  { const h = pauseSasHtml(), el = $('pauseSasH'); if (el.dataset.k !== h) { el.dataset.k = h; el.innerHTML = h; } } renderRelDetail();
  const live = hmLiveL(), asks = typeof opAsk === 'function' ? opAsk() : [], psy = new Set([...$('hLive').querySelectorAll('details.lv-psy[open]')].map(x => x.closest('[data-lv]')?.dataset.lv));
  hmSet('hLive', live.length || asks.length ? `<div id="lane-live">${opFreshHtml()}${asks.length ? opAskHtml() : ''}${live.slice(0, 6).map(t => liveCardHtml(t, true, false, psy.has(t.id))).join('')}</div>` : '');
  hmDef = {}; hmSet('hTodo', hmTodoHtml(hmLaneData(live))); Object.keys(hmDef).forEach(k => hmLaneShow(k, hmLanes[k] ?? (hmDef[k] || (k === 'rv' && rvOpen))));
  hmSet('hProg', hmProgHtml()); hmSet('hWeek', hmWeekHtml());
  hmSet('hAlert', hmCapHtml()); renderRemind();
  renderSession();
}

/* ---------- gestes : tout répond sous le doigt ---------- */
$('hLive').addEventListener('click', xcHandler);
$('home').addEventListener('click', async e => {
  const q = s => e.target.closest(s); let b;
  if ((b = q('[data-hm-stop]'))) { ordVib(8); await hmStopGo(b.dataset.hmStop); return; }
  if (q('[data-hm-info]')) { ordVib(8); hmInfo = !hmInfo; hmHead(); return; }
  if (q('[data-hm-sits]')) { ordVib(8); hmSits = !hmSits; hmHead(); return; }
  if (q('[data-hm-sync]')) { ordVib(8); const n = (hmSync() || [])[1]; if (/à relier/.test(n || '')) { if (!hmGo(ctPending().some(p => p.closed) ? 'ct' : 'live')) ctSyncNow(true); } else ctSyncNow(true); return; }
  if ((b = q('[data-hm-lane]'))) { ordVib(8); hmLane(b.dataset.hmLane); return; }
  if ((b = q('[data-hm-day]'))) { ordVib(8); hmDaySel = hmDaySel === b.dataset.hmDay ? '' : b.dataset.hmDay; hmSet('hWeek', hmWeekHtml()); return; }
  if ((b = q('[data-hm-bil]'))) { ordVib(8); go('journal'); showT(b.dataset.hmBil, false, 'edit', 's4'); return; }
  if ((b = q('[data-hm-ev]'))) { const k = b.dataset.hmEv, id = b.dataset.id; if (k === 'act') goAct('day'); else if (k === 't') { go('journal'); showT(id); } else { go('analyses'); showA(id); } return; }
  if (q('#hActMore') || q('#hSpark')) { goAct(q('#hSpark') ? 'day' : 'now'); return; }
  if ((b = q('[data-hm-act]'))) {
    ordVib(8); const k = b.dataset.hmAct;
    if (k === 'envie') nvOpen(); else if (k === 'nvevo') { go('evolution'); setETab('mind'); } else if (k === 'prep') newTrade(); else if (k === 'ana') newAnalysis();
    else if (k === 'review') { $('jStatus').value = 'today'; renderTrades(); go('journal'); }
    else { hqOpen = !hqOpen; hmSet('hState', hmStateHtml()); hmHead(); }
  }
});
