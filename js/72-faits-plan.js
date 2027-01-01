/* ==========================================================================
   LES FAITS FACE AU PLAN (27/12, 15 h 16, sa demande : « Vas-y. Faut que je teste »)
   Avant : des points (3 éléments, décisif, 5 pour le vert). Un premier passage voulu était refusé, trois éléments faibles passaient.
   Maintenant, trois temps :
     1. OÙ il est : huit lieux, chacun avec son UT et SA question (passage pour un support, bord pour une figure, première fois pour une zone) ;
     2. CE QU'IL JOUE : rebond court, grand rebond, cassure ;
     3. l'appli compare. VERT = tout va ensemble. ORANGE = un fait contredit le plan : il passe en écrivant pourquoi (une EXCEPTION).
        ROUGE = nulle part, ou un plan qui se contredit : refusé.
   CONTRE ELLE, JUSQU'OÙ ? (28/12, son accord) : « jusqu'à un niveau » (F.to = niv) = vert si la figure est cassée (H1 ou plus, ou deux UT) et l'objectif sur sa prochaine ligne H3 ou plus, ou avant. « Plus loin » (far) = orange, comme avant.
   Les règles d'argent, d'état, de stop et de signal ne sont pas ici : elles n'ont pas bougé.
   Données dans tFx : v: 2, el (lieux), d (réponses par lieu), srU (autres supports au même endroit), tr, tn, play, vd (g/o/r), fl (ce qui contredit), why, exc.
   Les fiches d'avant (sans v: 2) gardent leur calcul et leur affichage (18, 35).
   ========================================================================== */
const FP_PL = ['sr', 'flip', 'obl', 'range', 'canal', 'tri', 'zone', 'psy'], FP_FIG = ['range', 'canal', 'tri'];
const FP_LB = { sr: 'Support ou résistance', flip: 'Cassé puis retesté', obl: 'Oblique', range: 'Range', canal: 'Canal', tri: 'Triangle ou biseau', zone: 'Zone de départ', psy: 'Prix rond', none: 'Au milieu' };
const FP_BORD = { k: 'b', l: 'Tu es où dedans ?', o: [['haut', 'Bord haut'], ['mid', 'Au milieu'], ['bas', 'Bord bas']] };
const FP_Q = { sr: { k: 'n', l: 'Quel passage ?', o: [['1', '1ᵉʳ'], ['2', '2ᵉ'], ['3', '3ᵉ'], ['4', '4ᵉ et +']] }, range: FP_BORD, canal: FP_BORD, tri: FP_BORD, zone: { k: 'f', l: 'Le prix y revient…', o: [['1', 'Pour la 1ʳᵉ fois'], ['2', 'Encore une fois']] } };
const FP_PLAY = { court: 'Rebond court', grand: 'Grand rebond', cas: 'Cassure' };
const FP_GROS = ['W1', 'D1', 'H3', 'H4'], FP_RK = ['W1', 'D1', 'H4', 'H3', 'H1', 'M15', 'M5'];
const FP_OPEN = { t: '', c: '' }; /* le lieu dont la question est ouverte */

const fpD = (F, k) => (F.d || {})[k] || {}, fpEl = F => (F.el || []).filter(k => FP_PL.includes(k));
const fpOk = (F, k) => k === 'psy' || (!!fpD(F, k).ut && (!FP_Q[k] || !!fpD(F, k)[FP_Q[k].k]));
const fpLive = F => fpEl(F).filter(k => !(FP_FIG.includes(k) && fpD(F, k).b === 'mid')); /* au milieu d'une figure = pas sur un bord : ne compte pas */
/* un autre support au même endroit compte s'il vient d'H1 ou plus, ou d'une autre UT (même règle qu'avant) */
const fpSup = F => { if (!(F.el || []).includes('sr')) return []; const seen = new Set([fpD(F, 'sr').ut]); return (F.srU || []).filter(u => { const ok = !!u && (FX_BIG.includes(u) || !seen.has(u)); seen.add(u); return ok; }); };
const fpN = F => fpLive(F).length + fpSup(F).length;
const fpUts = F => [...new Set([...fpLive(F).map(k => fpD(F, k).ut), ...fpSup(F)].filter(Boolean))].sort((a, b) => FP_RK.indexOf(a) - FP_RK.indexOf(b));
const isExcT = t => { const F = fxParse(t && t.tFx); return F.v === 2 && !!F.exc; };
const fpNew = p => { const F = fxGet(p); return F.v === 2 || !(F.el || []).length || (p === 't' && notExecuted()); };

/* ---------- le calcul, à la place des points ---------- */
function fpCalc(F, exec) {
  const el = F.el; if (!Array.isArray(el) || !el.length) return null;
  const none = el.includes('none'), rs = exec ? fxRsN(F) : null, miss = [];
  if (!none) { if (!fpEl(F).every(k => fpOk(F, k))) miss.push('el'); if (!F.tr) miss.push('tr'); if (!exec && F.tr === 'turn') { if (!F.et) miss.push('et'); else if (F.et === 'Confirmation' && !F.tn) miss.push('tn'); } if (!exec && F.tr === 'against' && !F.to) miss.push('to'); if (!F.play) miss.push('play'); }
  if (exec && !F.ent) miss.push('ent');
  const n = none ? 0 : fpN(F); if (miss.length) return { v2: 1, n, rs, done: false, miss };
  let vd = none ? 'r' : exec || !F.vd ? fpWorst(fpFacts(F, { exec })) : F.vd; if (exec && vd === 'g' && F.vd === 'o') vd = 'o'; /* passé en exception : compléter la fiche après coup ne l'efface pas */
  let pr = none ? 'casino' : { g: 'high', w: 'high', o: 'mid', r: 'low' }[vd]; if (exec && rs <= 1 && (pr === 'high' || pr === 'mid')) pr = 'low';
  return { v2: 1, n, rs, done: true, vd, exc: !!F.exc, pr, ok: vd === 'g' || (vd === 'o' && !!F.exc) };
}
const fpWorst = L => L.some(x => x.v === 'x') ? 'r' : L.some(x => x.v === 'w') ? 'w' : L.some(x => x.v === 'no') ? 'o' : 'g';
/* la fiche en cours peut-elle passer, côté graphique ? (ancienne fiche : avantage fort) */
const fpPass = () => { const c = fxCalc($('tFx').value, false); return c && c.v2 ? !!(c.done && c.ok) : $('tProba').value === 'high'; };

/* ---------- les mots ---------- */
const fpIc = k => FX_ICON[{ sr: 'hz', range: 'sr', flip: 'ret' }[k] || k] || ''; /* l'ancien dessin « support / résistance » (deux lignes) est celui du range */
const FP_ORD = { 1: '1ᵉʳ', 2: '2ᵉ', 3: '3ᵉ', 4: '4ᵉ (ou plus)' };
/* le nom d'un lieu : « Biseau » ou « Triangle » quand l'appli l'a lu sur le trait (`d.tri.g`), les deux mots quand il l'a coché à la main */
const fpNm = (F, k) => k === 'tri' ? { biseau: 'Biseau', triangle: 'Triangle' }[fpD(F, k).g] || 'Triangle ou biseau' : FP_LB[k];
function fpSay(F, k, dir) {
  const D = fpD(F, k), u = D.ut ? ' ' + D.ut : '';
  if (k === 'sr') return `${dir ? ((dir > 0) === (F.play !== 'cas') ? 'Support' : 'Résistance') : 'Support ou résistance'}${u}${D.n ? `, ${FP_ORD[D.n]} passage` : ''}`;
  if (k === 'flip') return `Niveau${u} cassé puis retesté`;
  if (FP_FIG.includes(k)) return `${fpNm(F, k)}${u}${D.b ? { haut: ', bord haut', bas: ', bord bas', mid: ', au milieu' }[D.b] : ''}`;
  if (k === 'zone') return `Zone de départ${u}${D.f === '1' ? ', 1ʳᵉ fois' : D.f ? ', déjà revue' : ''}`;
  return FP_LB[k] + u;
}
const fpSub = (F, k) => { const D = fpD(F, k); return [D.ut, k === 'sr' ? D.n && `${{ 1: '1ᵉʳ', 2: '2ᵉ', 3: '3ᵉ', 4: '4ᵉ et +' }[D.n]} passage` : FP_FIG.includes(k) ? { haut: 'bord haut', mid: 'au milieu', bas: 'bord bas' }[D.b] : k === 'zone' ? { 1: '1ʳᵉ fois', 2: 'déjà revue' }[D.f] : ''].filter(Boolean).join(' · '); };
function fpSum(F, dir) {
  if ((F.el || []).includes('none')) return 'Nulle part, au milieu';
  return [fpEl(F).map((k, i) => { const s = fpSay(F, k, dir) + (k === 'sr' && fpSup(F).length ? ` (+${fpSup(F).length})` : ''); return i ? s.replace(/^./, x => x.toLowerCase()) : s; }).join(' + '), F.tr === 'turn' ? 'retournement' : fpNiv(F) ? 'retour vers un niveau' : FX_TRN[F.tr], (FP_PLAY[F.play] || '').toLowerCase()].filter(Boolean).join(' · ');
}
function fpSumTxt(t, F) {
  const c = fxCalc(F, t.source === 'retro'); if (!c) return '';
  return `🔍 ${fpSum(F, sgn(t.tDirection))}${F.tr === 'turn' ? ({ Anticipation: ', sur le niveau', Confirmation: F.tn ? ', ' + FX_TS[F.tn] : ', après un signal' }[fxEt(F)] || '') : ''}${F.ent === 'late' ? ' · entrée en retard' : F.ent === 'early' ? ' · entrée trop tôt' : ''}${F.exc ? ` · exception : « ${F.why || ''} »` : ''}`;
}
/* la qualité, en mots, pour les fiches (badges) : ce n'est plus une probabilité */
const FP_PB = { high: ['ok', '✅ Faits d’accord'], mid: ['warn', '⚠️ Exception'], low: ['bad', '⚠️ Plan contredit'], casino: ['bad', '⚠️ Nulle part'] };
const probaOf = t => fxParse(t.tFx).v === 2 ? FP_PB[t.tProba] : PROBA[t.tProba];

/* ---------- contre la tendance, jusqu'à un niveau ---------- */
const fpNiv = F => F.tr === 'against' && F.to === 'niv', FP_CAS = ['tri', 'canal', 'range', 'obl'], FP_TRAIT = { tri: d => d.type === 'tri', canal: d => d.type === 'chan', obl: d => d.type === 'seg' && lnOblique(d) };
/* sa figure est-elle cassée dans SON sens ? Lu sur ses traits (rangés en « ancien » compris : l'appli le propose justement quand il les quitte). Dernière bougie CLOSE franchement dehors ; une mèche ne suffit pas.
   out : vue cassée ; in : vue encore dedans ; '' : pas tracée, on le croit ; load : bougies en route */
function fpOut(rd, k, ut) {
  const T = FP_TRAIT[k], all = rd && rd.dir && T ? rdDraws(rd.inst) : null; if (!all) return ''; const C = rd.fig || (rd.fig = {}), key = k + ut; if (C[key]) return C[key];
  const want = rd.dir > 0 ? 'haut' : 'bas'; let r = '', near = Infinity;
  for (const d of all) {
    if (!T(d) || utNear(d.ut) !== ut) continue; const u = CV_UT[d.ut] ? d.ut : 'H1', B = rdBars(rd.inst, u); if (!B) { const Z = RD.C[rd.inst.toUpperCase() + '|' + u]; if (Z && Z.busy) return 'load'; continue; }
    const e = cvEdges(d, rd.inst).find(x => k === 'obl' || String(x.nm || '').includes(want)); if (!e) continue;
    const V = lnEvents(e, B, cvPer(u), rd.inst, true), gap = Math.abs(lnAt(e, Date.now(), rd.inst) - rd.ref);
    if (V.side === rd.dir && V.brk && V.brk.dir === rd.dir && B.length - V.brk.i <= 60) { r = 'out'; break; } /* une vieille cassure n'est pas SA cassure */
    if (V.side && gap < near) { near = gap; r = V.side === -rd.dir ? 'in' : ''; } /* sinon, c'est la plus proche qui parle */
  }
  return (C[key] = r);
}
function fpFig(F, o) {
  const dir = o.dir || 0, want = dir > 0 ? 'haut' : 'bas', L = fpLive(F).filter(k => FP_CAS.includes(k) && (k === 'obl' || !dir || fpD(F, k).b === want)).map(k => ({ k, ut: fpD(F, k).ut, s: fpOut(o.rd, k, fpD(F, k).ut) }));
  const big = Q => Q.some(x => [...FP_GROS, 'H1'].includes(x.ut)) || new Set(Q.map(x => x.ut)).size > 1, K = L.filter(x => x.s !== 'in'), O = L.filter(x => x.s === 'out'), wait = o.et === 'Confirmation' && !o.now; /* son ordre attend encore le signal : la cassure peut venir */
  return { L, load: L.some(x => x.s === 'load'), out: big(O), ok: F.play === 'cas' && big(wait ? L : K), big: big(L), wait: wait && !big(K) };
}
/* sa prochaine ligne H3 ou plus devant l'entrée ; undefined = traits pas encore lus */
function fpNext(rd) { const A = fpAhead(rd, RD_BIG); return A ? A.hit || A.next : undefined; }

/* ---------- ce que l'appli compare ---------- */
/* tes lignes entre l'entrée et l'objectif (H1 et plus, ni brouillon ni rangée), et la première après */
function fpAhead(rd, UT = [...RD_BIG, 'H1']) {
  const { inst, dir, E, S, T } = rd, all = rdDraws(inst); if (!all || !dir || ![E, T].every(Number.isFinite)) return null;
  const R = Number.isFinite(S) ? Math.abs(E - S) : 0, now = Date.now(), H = [];
  all.filter(d => !['a', 'b'].includes(d.st) && UT.includes(d.ut) && !(cvIsBox(d) && !bxGap(d, E))).forEach(d => cvEdges(d, inst).forEach(e => { const p = lnAt(e, now, inst), tol = lnTol(e); if (Number.isFinite(p) && dir * (p - E) > Math.max(3 * tol, .25 * R)) H.push({ p, tol, ut: utNear(d.ut), d: dir * (p - E) }); }));
  H.sort((a, b) => a.d - b.d); const past = H.filter(h => dir * (T - h.p) > h.tol);
  return { hit: past[0] || null, next: H.find(h => !past.includes(h)) || null };
}
/* traits ou bougies en route : pas de vert avant de les avoir lus (sinon l'ordre pouvait partir juste avant l'orange). 8 s au plus, puis il décide sans */
function fpBusy(rd, more) {
  const k = String(rd.inst || '').trim().toUpperCase() + '|', no = u => { const X = RD.C[k + u]; return !!X && X.busy && !rdOk(X); };
  const b = !!more || !!rd.inst && (!rd.ready || (!rd.bars && Object.keys(RD.C).some(x => x.startsWith(k) && no(x.slice(k.length)))));
  if (!b) { CF.fw = 0; return false; }
  if (!CF.fw) { CF.fw = Date.now(); setTimeout(() => { if (curPage === 'prepare') updatePrepareStatus(); }, 8100); } return Date.now() - CF.fw < 8000;
}
function fpFacts(F, o) {
  const L = [], add = (c, v, t, s) => L.push({ c, v, t, s: s || '' }), dir = o.dir || 0, rd = o.rd, live = fpLive(F), U = fpUts(F), pl = F.play, ach = dir > 0 ? 'à l’achat' : 'à la vente', niv = fpNiv(F), G = F.tr === 'against' || pl === 'cas' ? fpFig(F, o) : null;
  /* 1. l'endroit */
  if (!live.length) add('lieu', 'x', 'Tu n’es nulle part', (F.el || []).includes('none') ? 'au milieu, sans repère' : 'au milieu de la figure, loin des bords');
  else {
    const S = live.slice().sort((a, b) => (FP_RK.indexOf(fpD(F, a).ut) + 9) % 9 - (FP_RK.indexOf(fpD(F, b).ut) + 9) % 9), top = S[0], rest = [...S.slice(1).map(k => fpNm(F, k).toLowerCase() + (fpD(F, k).ut ? ' ' + fpD(F, k).ut : '')), ...fpSup(F).map(u => 'autre support ' + u)];
    if (U.some(u => FP_GROS.includes(u)) || U.length >= 2 || (niv && G.ok)) add('lieu', 'ok', fpSay(F, top, dir), rest.length ? 'avec ' + rest.join(', ') : '');
    else add('lieu', 'no', U.length ? `Endroit faible : ${U[0]} seulement` : 'Endroit faible : prix rond seul', 'fort = vu en H3 ou plus, ou deux UT au même endroit');
    /* le bon bord : acheter un rebond en bas, une cassure en haut (l'inverse à la vente) */
    const fig = live.filter(k => FP_FIG.includes(k)), want = (dir > 0) === (pl !== 'cas') ? 'bas' : 'haut', off = dir && F.tn !== 'fig' ? fig.filter(k => fpD(F, k).b !== want) : [];
    if (off.length) add('bord', off.length === live.filter(k => k !== 'psy').length ? 'x' : 'no', `${fpNm(F, off[0])} : tu es au bord ${fpD(F, off[0]).b}`, `${pl === 'cas' ? 'une cassure' : 'un rebond'} ${ach} se joue au bord ${want}`);
  }
  /* 2. la tendance */
  const tw = rd && rd.tr ? `tu lis ${rd.tr.ut} en ${{ up: 'hausse', down: 'baisse', range: 'range' }[rd.tr.t]}` : '';
  if (F.tr === 'with') add('tr', 'ok', 'Avec la tendance', tw); else if (F.tr === 'range') add('tr', 'ok', 'En range', tw);
  else if (niv) {
    const N = rd && !o.exec ? fpNext(rd) : null, x = G.L.find(q => q.s === 'in') || G.L[0], nm = x ? `${fpNm(F, x.k)} ${x.ut}` : '', f = x && x.k === 'obl' ? 'cassée' : 'cassé';
    add('tr', 'ok', `Retour vers ${N ? `ton niveau ${N.ut} (${rdNum(N.p, N.p)})` : 'un niveau'}`, tw ? 'contre la tendance : ' + tw : 'contre la tendance');
    if (!G.L.length) add('fig', 'no', 'Pas de figure cassée', 'triangle, canal, range ou oblique'); else if (pl !== 'cas') add('fig', 'no', 'Tu ne joues pas la cassure', 'un retour vers un niveau part d’une figure cassée');
    else if (!G.big) add('fig', 'no', `Figure trop petite : ${G.L[0].ut} seulement`, 'il faut H1 ou plus, ou deux UT'); else if (!G.ok) add('fig', 'no', `${nm} pas encore ${f}`, 'aucune bougie clôturée dehors');
    else add('fig', 'ok', G.wait ? `${nm} : l’ordre attend la cassure` : `${G.out ? `${fpNm(F, G.L.find(q => q.s === 'out').k)} ${G.L.find(q => q.s === 'out').ut}` : nm} ${(G.out ? G.L.find(q => q.s === 'out').k : x.k) === 'obl' ? 'cassée' : 'cassé'}`, G.wait ? 'une clôture dehors, pas une mèche' : G.out ? 'clôturé dehors, vu sur tes bougies' : 'd’après toi : pas tracé près d’ici');
  }
  else if (F.tr === 'against') add('tr', 'no', 'Contre la tendance', tw);
  else if (F.tr === 'turn') { const et = fxEt(F), n = fpN(F), ut = U.some(u => (FX_TURN[et] || FP_GROS).includes(u)), M = [ut ? '' : et === 'Anticipation' ? 'il faut W1 ou D1' : 'il faut H3 ou plus', n >= 3 ? '' : `${plur(n, 'élément')} sur 3`].filter(Boolean); add('turn', M.length ? 'no' : 'ok', M.length ? 'Retournement peu appuyé' : 'Retournement appuyé', M.join(', ') || (et === 'Anticipation' ? 'mais rien ne le prouve encore' : tw)); }
  if (o.exec) { if (F.ent === 'early') add('ent', 'no', 'Entrée trop tôt', 'avant le niveau ou le signal'); if (F.ent === 'late') add('ent', 'no', 'Entrée en retard', 'le prix était parti'); return L; }
  /* 3. l'ordre face au plan */
  if (pl === 'cas' && o.et === 'Anticipation' && !(F.el || []).includes('flip') && !(G && G.out)) add('ordre', 'x', 'Ordre posé sur le niveau', 'tu serais dedans avant la cassure');
  if (!rd) return L;
  if (rd.against) add('ligne', 'no', 'Ta ligne a cédé', rd.against);
  if (fpBusy(rd, G && G.load && (niv || o.et === 'Anticipation'))) { add('wait', 'w', 'Je vérifie tes lignes', 'une seconde'); return L; }
  const { E, S, T } = rd;
  if (pl !== 'cas' && [E, S].every(Number.isFinite) && dir) { const q = (rd.L || []).find(x => ['sr', 'hz', 'obl', 'canal', 'tri'].includes(x.k) && !(x.brk && x.brk.dir === -dir)); if (q && dir * (S - q.p) > 0) add('stop', 'no', `Stop devant ta ligne ${utNear(q.ut)}`, 'elle n’est pas cassée, et tu es déjà sorti'); }
  /* l'objectif : seulement face à SES lignes. Le ratio ne juge jamais l'entrée ; le rebond possible en points est dit (rbFact, 73-portee.js), sans changer la couleur */
  if (niv) {
    const N = fpNext(rd);
    if (!Number.isFinite(T)) add('obj', 'no', 'Pas d’objectif', N ? `ton niveau ${N.ut} est à ${rdNum(N.p, N.p)}` : 'tu vises un niveau : écris-le');
    else if (N && dir && dir * (T - N.p) > N.tol) add('obj', 'no', `Objectif derrière ton niveau ${N.ut} (${rdNum(N.p, N.p)})`, 'tu vises ce niveau, pas plus loin');
    else if (N) add('obj', 'ok', `Objectif au niveau ${N.ut}, ou avant`); else if (N === null) add('obj', 'q', 'Pas de ligne H3 ou plus devant toi', 'trace ton niveau : je vérifierai ton objectif');
  } else if ([E, T].every(Number.isFinite) && dir && dir * (T - E) > 0) {
    const A = fpAhead(rd);
    if (A && A.hit) add('obj', pl === 'court' ? 'no' : 'q', pl === 'court' ? `Objectif derrière ta ligne ${A.hit.ut} (${rdNum(A.hit.p, A.hit.p)})` : `Une ligne ${A.hit.ut} sur le chemin (${rdNum(A.hit.p, A.hit.p)})`, pl === 'court' ? 'pour un rebond court' : '');
    else if (A && A.next && pl === 'court') add('obj', 'ok', `Objectif avant ta ligne ${A.next.ut}`);
  }
  const rb = rbFact(F, rd); if (rb) L.push(rb);
  return L;
}
const fpDirC = () => { const t = trades.find(x => x.id === $('tDetail').dataset.tid) || trades.find(x => x.id === $('aDetail')?.dataset.tid) || {}; return sgn(t.tDirection); };
const fpCtx = () => ({ rd: cfRead(), dir: sgn(cfV('tDirection')), et: cfV('tEntryType'), now: $('tTiming').checked });

/* une fiche préparée avant : ses réponses reprises quand elles veulent dire la même chose ; le reste est redemandé */
function fpMig(F) {
  const el = F.el || [], D = {}, ut = F.ut || '', out = []; if (el.includes('none')) out.push('none');
  if (el.includes('sr') || el.includes('hz')) { out.push('sr'); D.sr = { ut, n: fxPs(F) }; }
  ['obl', 'canal', 'tri', 'zone'].forEach(k => { if (el.includes(k)) { out.push(k); D[k] = { ut }; } }); if (el.includes('psy')) out.push('psy');
  const G = { ...F, v: 2, el: out, d: D }; ['w', 'ut', 'ps', 're', 'ex', 'srN'].forEach(k => delete G[k]); return G;
}
/* recalcule le verdict quand la fiche, les traits ou les bougies changent. Vrai = quelque chose a bougé */
function fpJudge() {
  if (!dataLoaded || !notExecuted()) { CF.fp = null; return false; }
  let F = fxGet('t'); if (!(F.el || []).length) { CF.fp = null; return false; }
  const was = JSON.stringify(F), seen = JSON.stringify(CF.fp || 0); if (F.v !== 2) F = fpMig(F);
  if (F.tr === 'turn' && cfV('tEntryType')) F.et = cfV('tEntryType'); /* avant de juger : fxWrite le ferait après */
  const c = fpCalc(F, false);
  if (c && c.done) {
    const L = CF.fp = fpFacts(F, fpCtx()); F.vd = fpWorst(L); F.fl = L.filter(x => x.v === 'no' || x.v === 'x').map(x => x.c); { const r = L.find(x => x.rb); if (r) F.rb = r.rb; else delete F.rb; }
    /* une exception vaut pour ce qu'il a lu : un fait nouveau qui contredit la rouvre */
    if (F.exc && (F.vd === 'r' || !F.fl.every(k => (F.exf || []).includes(k)))) { delete F.exc; delete F.exf; } if (F.exc && F.vd === 'g') { delete F.exc; delete F.exf; }
  } else { CF.fp = null; ['vd', 'fl', 'exc', 'exf'].forEach(k => delete F[k]); }
  if (JSON.stringify(F) !== was) { fxWrite('t', F); return true; } return JSON.stringify(CF.fp || 0) !== seen; /* même verdict mais mots différents (« pas vérifié » → la distance) : à redessiner aussi */
}

/* ---------- ce que l'appli lit sur ses traits, dans les mots d'ici ---------- */
function fpRd(rd) {
  const R = []; (rd.L || []).forEach(q => {
    const flip = ['sr', 'hz'].includes(q.k) && q.brk && rd.dir && q.brk.dir === rd.dir, k = flip ? 'flip' : q.k === 'hz' ? 'sr' : q.k, ev = q.ev;
    R.push({ k, ut: utNear(q.ut), q, n: k === 'sr' && ev ? String(Math.min(4, Math.max(1, ev.brk ? ev.nR + (ev.armed ? 1 : 0) : q.next || 1))) : '', b: q.e.nm ? (/haut/.test(q.e.nm) ? 'haut' : 'bas') : '', g: k === 'tri' ? cvFig(q.d) : '' });
  }); return R;
}
function fpRdF(rd) { const el = [], d = {}, srU = []; fpRd(rd).forEach(r => { if (el.includes(r.k)) { if (r.k === 'sr') srU.push(r.ut); return; } el.push(r.k); d[r.k] = { ut: r.ut, ...(r.n ? { n: r.n } : {}), ...(r.b ? { b: r.b } : {}), ...(r.g ? { g: r.g } : {}) }; }); return { v: 2, el, d, ...(srU.length ? { srU: srU.slice(0, 4) } : {}) }; }

/* ---------- l'écran ---------- */
function fpPanel(p, F, k) {
  const D = fpD(F, k), Q = FP_Q[k], sm = (x, o) => o.map(([v, l]) => `<button type="button" data-fpd="${k}|${x}|${v}" class="ft sm${D[x] === v ? ' on' : ''}" aria-pressed="${D[x] === v}"><b>${l}</b></button>`).join(''), U = F.srU || [];
  const fig = v => { const y = { haut: { range: 13, canal: 12, tri: 27 }, mid: { range: 32, canal: 25, tri: 32 }, bas: { range: 51, canal: 38, tri: 38 } }[v][k], x = { range: 74, canal: 66, tri: 74 }[k], ln = { range: 'M8 12h80M8 52h80', canal: 'M8 34 88 4M8 60 88 30', tri: 'M8 8 88 30M8 56 88 34' }[k], px = { range: 'm10 44 14-28 16 32 16-32 16 30', canal: 'm10 52 12-18 12 12 14-22 12 8', tri: 'm10 14 12 36 14-32 12 25 12-17' }[k]; return FX_TD.wrap(`<path d="${ln}" stroke="#6fb2ff"/><path d="${px}" stroke="#8aa0bd" stroke-width="2.200"/><circle cx="${x}" cy="${y}" r="6.500" fill="#fff" stroke="none"/>`); };
  return `<div class="fpp" data-fpp="${k}"><div class="fpp-h"><b>${FP_LB[k]}</b><button type="button" data-fprm="${k}">Enlever</button></div><h6>Vu en</h6><div class="fg g6">${sm('ut', FX_UT.map(u => [u, u]))}</div>
    ${Q ? `<h6>${Q.l}</h6><div class="fg g${Q.o.length}">${Q.k === 'b' ? Q.o.map(([v, l]) => `<button type="button" data-fpd="${k}|b|${v}" class="ft lqt trd${D.b === v ? ' on' : ''}" aria-pressed="${D.b === v}">${fig(v)}<b>${l}</b></button>`).join('') : sm(Q.k, Q.o)}</div>` : ''}
    ${k === 'sr' ? U.map((u, i) => `<h6>Un autre au même endroit, vu en</h6><div class="fg g6">${FX_UT.map(x => `<button type="button" data-fpsu="${i}|${x}" class="ft sm${u === x ? ' on' : ''}"><b>${x}</b></button>`).join('')}</div>`).join('') + (fpOk(F, 'sr') && U.length < 3 && U.every(Boolean) ? '<button type="button" class="fpp-a" data-fpsu="+">+ Un autre au même endroit</button>' : '') : ''}</div>`;
}
function fpGrid(p, F) {
  const el = F.el || [], open = FP_OPEN[p], all = [...FP_PL, 'none']; let h = '';
  all.forEach((k, i) => {
    const on = el.includes(k), sub = on && k !== 'none' ? fpSub(F, k) + (k === 'sr' && fpSup(F).length ? ` · ×${1 + fpSup(F).length}` : '') : '';
    h += `<button type="button" data-fpt="${k}" class="ft elt${on ? ' on' : ''}${open === k ? ' cur' : ''}" aria-pressed="${on}"><span class="fxi">${k === 'none' ? '<svg class="fxsvg" viewBox="0 0 28 22" fill="none" stroke-linecap="round" aria-hidden="true"><path d="M3 11h22" stroke="#8aa0bd" stroke-width="2.200" stroke-dasharray="2.500 4"/></svg>' : fpIc(k)}</span><b>${FP_LB[k]}</b>${sub ? `<small>${sub}</small>` : ''}</button>`;
    if (i % 3 === 2) { const o = all.slice(i - 2, i + 1).find(x => x === open && el.includes(x) && x !== 'none' && x !== 'psy'); if (o) h += fpPanel(p, F, o); }
  }); return `<div class="fg g3 fpg">${h}</div>`;
}
/* « Contre elle » : une seule question de plus, dessinée */
const fpToHtml = (F, rx, exec) => F.tr !== 'against' ? '' : `<div class="fq" id="fpTo"><h5>${exec ? 'Tu visais jusqu’où ?' : 'Jusqu’où ?'}</h5><div class="fg g2">${fxTd('to', 'niv', 'Jusqu’à un niveau', F.to === 'niv', fxDir(rx))}${fxTd('to', 'far', 'Plus loin', F.to === 'far', fxDir(rx), 1)}</div>${F.to === 'niv' && !exec ? '<p class="fn">Figure cassée, objectif sur ton prochain niveau H3 ou plus, ou avant.</p>' : ''}</div>`;
function fpHtml(p) {
  const F0 = fxGet(p), F = F0.v === 2 || !(F0.el || []).length ? F0 : fpMig(F0), exec = p !== 't', c = fxCalc(F, exec), el = F.el || [], E = fpEl(F), none = el.includes('none'), rd = exec ? null : cfRead(), dir = exec ? fpDirC() : sgn(cfV('tDirection')), rx = rd || { dir };
  const q = (l, body, g, hint) => `<div class="fq"><h5>${l}${hint ? `<small>${hint}</small>` : ''}</h5><div class="fg ${g}">${body}</div></div>`, tile = (k, v, w, s, bad) => `<button type="button" data-fxk="${k}" data-fxv="${v}" class="ft${F[k] === v ? ' on' : ''}${bad ? ' bad' : ''}"><b>${w}</b>${s ? `<small>${s}</small>` : ''}</button>`;
  const prop = rd && (!el.length || (F.tk && F.tk.n)) && !CF.man && (rd.L || []).length, chart = rd && Number.isFinite(rd.ref) ? rdChart(prop ? { ...rd, h: 100 } : rd) : ''; let h = '';
  if (prop) {
    const W = fpRd(rd);
    h = `${chart}${sfTkHtml(F)}<div class="fq"><h5>${Number.isFinite(rd.E) ? 'Autour de ton entrée, tu as tracé' : 'Autour du prix, tu as tracé'}</h5><div class="fv">${W.map(r => `<div><span class="fxi">${fpIc(r.k)}</span><span><b>${r.g ? r.g.replace(/^./, c => c.toUpperCase()) : FP_LB[r.k]} ${r.ut}</b><small>${esc([r.n ? FP_ORD[r.n] + ' passage' : '', r.q.t].filter(Boolean).join(', '))}${(w => w ? `<br>« ${esc(w)} »` : '')(r.q.d && r.q.d[/#1$/.test(r.q.e.id) ? 'nt1' : 'nt'])}</small></span></div>`).join('')}${rd.tr ? `<div><span class="fxi tr ${rd.tr.v}">${{ up: '▲', down: '▼', range: '↔' }[rd.tr.t]}</span><span><b>${FX_TRN[rd.tr.v].replace(/^./, x => x.toUpperCase())}</b><small>Tu lis ${rd.tr.ut} en ${{ up: 'hausse', down: 'baisse', range: 'range' }[rd.tr.t]}, tu ${rd.dir > 0 ? 'achètes' : 'vends'}</small></span></div>` : ''}</div></div>${rd.against ? `<div class="fu"><p>${esc(rd.against)}</p></div>` : ''}
      ${rd.tr && rd.tr.v === 'against' ? `<button type="button" class="tn-q" data-cf-ok data-cf-turn>${fxTrd('turn', rd.dir)}<span><b>Elle se retourne</b><small>Si c’est ton idée. Sinon, tu es contre elle.</small></span>${hmIc('go')}</button>` : ''}
      <div class="fb"><button type="button" class="go" data-cf-ok>C’est bien ça</button><button type="button" data-cf-fix>Corriger</button></div>`;
  } else {
    h = chart + `<div class="fq"><h5>${exec ? 'Tu étais où ?' : 'Où es-tu ?'}<small>plusieurs possibles</small></h5>${exec ? '' : sfTkHtml(F)}${fpGrid(p, F)}</div>`;
    const okEl = E.length && E.every(k => fpOk(F, k)), sr = E.includes('sr');
    if (rd && sr && rd.pn && fpD(F, 'sr').n && rd.pn.n !== fpD(F, 'sr').n) h += `<p class="fn warn">Sur ta ligne ${utNear(rd.pn.ut)}, l’appli compte le ${FP_ORD[rd.pn.n]} passage.</p>`;
    if (okEl) {
      h += q(exec ? 'Par rapport à la grande tendance, tu étais…' : 'Par rapport à la grande tendance, tu es…', [['with', 'Avec elle'], ['range', 'En range'], ['turn', 'Elle se retourne'], ['against', 'Contre elle', F.to === 'far']].map(([v, l, bad]) => fxTd('tr', v, l, F.tr === v, fxDir(rx), bad)).join(''), 'g2') + fxTrNote(F, rd) + fpToHtml(F, rx, exec) + (exec ? '' : fxTurnHtml(F, c, rx));
      if (F.tr && (exec || F.tr !== 'turn' || (F.et && (F.et !== 'Confirmation' || F.tn))) && (exec || F.tr !== 'against' || F.to)) {
        if (!exec) h += `<div id="rbFx">${rbHtml()}</div>`;
        h += `<div id="${exec ? 'fpPlayC' : 'fpPlay'}">${q(exec ? 'Tu jouais quoi ?' : 'Tu joues quoi ?', fxTd('play', 'court', 'Rebond court', F.play === 'court', fxDir(rx), 0, sr ? '1ᵉʳ, 2ᵉ passage' : '') + fxTd('play', 'grand', 'Grand rebond', F.play === 'grand', fxDir(rx), 0, sr ? '3ᵉ passage' : '') + fxTd('play', 'cas', 'Cassure', F.play === 'cas', fxDir(rx), 0, 'clôture dehors'), 'g3')}</div>`;
        if (exec && F.play) h += q('Mon entrée, je l’ai prise…', tile('ent', 'early', 'Trop tôt', 'avant niveau ou signal', 1) + tile('ent', 'level', 'Sur le niveau') + tile('ent', 'signal', 'Au signal') + tile('ent', 'late', 'En retard', 'le prix était parti', 1), 'g2');
      }
    } else if (none && exec) h += q('Mon entrée, je l’ai prise…', tile('ent', 'early', 'Trop tôt', '', 1) + tile('ent', 'late', 'En retard', '', 1) + tile('ent', 'level', 'Sur un prix') + tile('ent', 'signal', 'Au signal'), 'g2');
    if (rd && rd.ready && Number.isFinite(rd.E) && okEl && (rd.bars || !rd.L.length)) {
      const S = fpRd(rd).map(r => r.k), ln = ['sr', 'flip', 'obl'], M = E.filter(k => k !== 'psy' && k !== 'zone' && k !== 'range' && !S.includes(k) && !(ln.includes(k) && ln.some(x => S.includes(x))));
      if (M.length) h += `<div class="fu"><p><b>${M.map(k => fpNm(F, k)).join(', ')}</b> : pas tracé près de ton entrée. Tu le vois, ou tu le supposes ?</p><button type="button" data-rd-open="${esc(rd.inst)}|${rd.ut}|${[rd.E, rd.S, rd.T].filter(Number.isFinite).join(',')}">Tracer</button></div>`;
    }
    if (rd && Number.isFinite(rd.E) && E.includes('psy')) { const x = rdCheck('psy', rd.inst, rd.E, rd.S); if (x && !x.ok) h += `<div class="fu"><p><b>Prix rond</b> : ${esc(x.t)} de ton entrée. Tu es vraiment dessus ?</p></div>`; }
    if (exec && c && c.done) h += fxReasons(F);
  }
  const life = fxLife(p, F, exec), old = !c && $(p + 'Proba').value && PROBA[$(p + 'Proba').value] ? `<p class="fn">Avant : ${PROBA[$(p + 'Proba').value][1]} déclaré. Réponds pour le remplacer.</p>` : '';
  if (exec) return `<div class="fx-new"><h4>Ce que montrait le graphique${fxForce4(c)}</h4>${h}${old}</div><div class="fx-new"><h4>Ton temps de vie</h4>${life.h}</div>`;
  return cfCard('fx', c && c.done ? fpSum(F, dir) : '', h + old, fxForce4(c)) + cfCard('life', life.s, life.h, life.dots);
}
/* ce qui vient de s'ouvrir arrive à l'écran, au plus court */
function fpSee(sel) { requestAnimationFrame(() => { const x = document.querySelector(sel); if (!x || !x.offsetParent) return; const r = x.getBoundingClientRect(), d = r.bottom - (bottomObstacle() - 14), m = r.top - kbTop() - 90; const y = m < 0 ? m : d > 0 ? Math.min(d, m) : 0; if (Math.abs(y) > 4) scrollTo({ top: scrollY + y, behavior: 'smooth' }); }); }
document.addEventListener('click', e => {
  const h = e.target.closest('[data-fxh]'), b = h && e.target.closest('[data-fpt],[data-fpd],[data-fprm],[data-fpsu]'); if (!b) return;
  const p = h.dataset.fxh, F0 = fxGet(p), F = F0.v === 2 ? F0 : { ...fpMig(F0) }, el = (F.el || []).slice(), D = F.d = { ...(F.d || {}) }, y = h.getBoundingClientRect().top; let see = '';
  const drop = k => { F.el = el.filter(x => x !== k); delete D[k]; if (k === 'sr') delete F.srU; FP_OPEN[p] = ''; };
  if (b.dataset.fpt) {
    const k = b.dataset.fpt, on = el.includes(k);
    if (k === 'none') { F.el = on ? [] : ['none']; if (!on) { F.d = {}; delete F.srU; ['tr', 'trA', 'tn', 'play'].forEach(x => delete F[x]); } FP_OPEN[p] = ''; }
    else if (!on) { F.el = [...el.filter(x => x !== 'none'), k]; FP_OPEN[p] = k === 'psy' ? '' : k; see = `[data-fpp=${k}]`; }
    else if (k === 'psy') drop(k);
    else if (FP_OPEN[p] !== k) { FP_OPEN[p] = k; see = `[data-fpp=${k}]`; } /* retoucher un lieu rempli = le rouvrir */
    else if (fpOk(F, k)) FP_OPEN[p] = ''; else drop(k);
  } else if (b.dataset.fprm) drop(b.dataset.fprm);
  else if (b.dataset.fpsu) { const U = (F.srU || []).slice(); if (b.dataset.fpsu === '+') { U.push(''); see = '[data-fpp=sr]'; } else { const [i, u] = b.dataset.fpsu.split('|'); if (U[+i] === u) U.splice(+i, 1); else U[+i] = u; if (U.every(Boolean)) FP_OPEN[p] = ''; } F.srU = U; }
  else { const [k, x, v] = b.dataset.fpd.split('|'); D[k] = { ...(D[k] || {}), [x]: (D[k] || {})[x] === v ? '' : v }; if (fpOk(F, k) && D[k][x]) FP_OPEN[p] = ''; }
  /* tous remplis sauf un : sa question s'ouvre d'elle-même */
  if (!FP_OPEN[p]) { const w = fpEl(F).find(k => !fpOk(F, k)); if (w) { FP_OPEN[p] = w; see = see || `[data-fpp=${w}]`; } }
  F.v = 2; if (F.tk) F.tk = { ...F.tk, n: 0 }; ordVib(8);
  if (p === 't') { const was = cfDone(), done = b.dataset.fpd || b.dataset.fpsu; cfAutoTr(F); fxWrite(p, F); fxRender(p); if (!FP_OPEN.t && (done || F.el.includes('none'))) cfAfter('fx', was.fx && !done); fxAfter(p, h); if (see) fpSee(see); else if (done && CF.open === 'fx' && !fxCalc(F, false)?.done) fpSee(F.tr === 'against' && !F.to ? '#fpTo' : F.tr ? '#fpPlay' : '[data-cq=fx] [data-fxk=tr][data-fxv=against]'); return; }
  fxWrite(p, F); fxRender(p); fxAfter(p, h); const d = h.getBoundingClientRect().top - y; if (Math.abs(d) > 2) scrollBy(0, d);
});

/* ---------- le verdict : les faits, puis ce qu'on en fait ---------- */
const FP_IC = { i: '<path d="M12 11v6.500M12 6.700v.300"/>', ok: '<path d="m5 12.500 4.500 4.500L19 7.500"/>', no: '<path d="M12 5.500v8M12 18.200v.300"/>', x: '<path d="M6.500 6.500l11 11M17.500 6.500l-11 11"/>', q: '<path d="M12 11v6.500M12 6.700v.300"/>', w: '<path d="M12 7v5.500l3.500 2"/>' };
const fpRow = f => `<div class="fpf ${f.v}"><i><svg viewBox="0 0 24 24" aria-hidden="true">${FP_IC[f.v]}</svg></i><span><b>${esc(f.t)}</b>${f.s ? `<small>${esc(f.s)}</small>` : ''}</span></div>`;
const fpRows = keep => (CF.fp || []).filter(f => !keep || keep.includes(f.v)).map(fpRow).join('');
const FP_FIX = { obj: ['Corriger l’objectif', '=objectif'], stop: ['Corriger le stop', '=stop'] };
/* exceptions prises depuis lundi, celle-ci non comprise */
function fpWeek() { const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - (d.getDay() + 6) % 7); return trades.filter(t => isExec(t) && isExcT(t) && execTsOf(t) >= +d && t.id !== $('tId').value).length; }
function fpRed() {
  const L = CF.fp || [], X = L.filter(f => f.v === 'x'), lieu = X.some(f => f.c === 'lieu'), ord = X.some(f => f.c === 'ordre'), bord = X.some(f => f.c === 'bord');
  return `<div class="vdt bad"><i>${hmIc('stop')}</i><b>${lieu || !L.length ? 'Tu n’es nulle part' : 'Ton plan se contredit'}</b>${fpRows(['x']) || fpRow({ v: 'x', t: 'Au milieu, sans repère', s: 'rien ne justifie une entrée ici' })}${fpRows(['no'])}
    ${ord ? '<div class="fpb"><button type="button" data-fp-do="wait">Attendre la cassure</button><button type="button" data-fp-do="reb">Jouer le rebond</button></div>' : `<div class="fpb"><button type="button" data-cf-go="test|fx">${bord ? 'Revoir mes réponses' : 'Dire où je suis'}</button></div>`}
    <button type="button" class="vdt-go" data-cf-skip>Je ne la prends pas</button><small>Elle reste dans ton Journal, avec les « pas prises ».</small></div>`;
}
/* le cadre orange est fixe dans la page : redessiner la liste n'efface jamais ce qu'il écrit */
function fpExcSync(show) {
  const box = $('cfExc'), F = fxGet('t'), N = (CF.fp || []).filter(f => f.v === 'no'); box.classList.toggle('hide', !show); if (!show) return;
  $('cfExcT').textContent = N.length > 1 ? `${N.length} faits te contredisent` : 'Un fait te contredit'; setHtml($('cfExcF'), fpRows(['no', 'i'])); 
  const ta = $('tExcWhy'); if (document.activeElement !== ta && ta.value !== (F.why || '')) ta.value = F.why || '';
  const f = FP_FIX[(N.find(x => FP_FIX[x.c]) || {}).c] || ['Revoir mes réponses', 'test|fx'], b = $('cfExcFix'); if (b.textContent !== f[0]) b.textContent = f[0]; b.dataset.cfGo = f[1];
  $('cfExcGo').classList.toggle('off', ta.value.trim().length < RAISON_MIN); const n = fpWeek() + 1; $('cfExcN').textContent = `${n === 1 ? '1ʳᵉ' : n + 'ᵉ'} exception cette semaine. Elle ne compte pas pour ton droit d’exposition.`; if (ta.value) minShow(ta);
}
const fpExcOk = () => { const F = fxGet('t'), n = fpWeek() + 1; return `<div class="vdt vexc"><b>Tu passes en exception</b><blockquote>« ${esc(F.why || '')} »</blockquote>${fpRows(['no', 'i'])}<small>${n === 1 ? '1ʳᵉ' : n + 'ᵉ'} cette semaine. Ton bilan te la remontrera.</small><div class="fpb"><button type="button" class="q" data-fp-do="undo">Revenir dessus</button></div></div>`; };
$('tExcWhy').addEventListener('input', e => { const F = fxGet('t'); F.why = e.target.value; $('tFx').value = JSON.stringify(F); const h = document.querySelector('[data-fxh="t"]'); if (h) h.dataset.sig = fxSig('t'); $('cfExcGo').classList.toggle('off', e.target.value.trim().length < RAISON_MIN); });
$('cfExcGo').onclick = () => {
  const ta = $('tExcWhy'), F = fxGet('t'); if (ta.value.trim().length < RAISON_MIN) { ordVib([10, 40, 10]); minShow(ta); ta.focus(); return; }
  ta.blur(); ordVib([12, 40, 12]); F.why = ta.value.trim(); F.exc = 1; F.exf = (F.fl || []).slice(); fxWrite('t', F); updatePrepareStatus(); saveDraftT(); cfEnd();
};
document.addEventListener('click', e => {
  const b = e.target.closest('[data-fp-do]'); if (!b) return; ordVib(8); const k = b.dataset.fpDo, F = fxGet('t');
  if (k === 'undo') { delete F.exc; delete F.exf; fxWrite('t', F); }
  else if (k === 'reb') { F.play = ''; fxWrite('t', F); fxRender('t'); updatePrepareStatus(); CF.open = 'fx'; cfSync(); fpSee('#fpPlay'); return; } /* court ou grand : c'est lui qui le dit */
  else if (k === 'wait') { const c = $('scnChips').querySelector('[data-sc=conf]'); if (c) c.click(); updatePrepareStatus(); if (!sigReal(cfV('tConfirm'))) { setPTab('read', true); toggleFold('tConfirm', true); toast('Écris la cassure que tu attends.'); return; } } /* la cassure devient son signal : il l'écrit, l'ordre l'attendra */
  updatePrepareStatus(); if (k !== 'undo') cfEnd();
});

/* ---------- Évolution : tes verts, tes exceptions, tes passages ---------- */
function fpStatsHtml(row) {
  const D = trades.filter(t => isClosed(t) && fxParse(t.tFx).v === 2).map(t => [t, fxParse(t.tFx)]).filter(([t, F]) => fpCalc(F, t.source === 'retro')?.done), sel = f => D.filter(x => f(x[1], x[0])).map(x => x[0]); if (!D.length) return '';
  return `${row('Verts', sel((F, t) => t.source !== 'retro' && F.vd === 'g'))}${row('Exceptions', sel(F => F.exc))}${row('Retour vers un niveau', sel(fpNiv))}${['1', '2', '3', '4'].map(n => row(`${{ 1: '1ᵉʳ', 2: '2ᵉ', 3: '3ᵉ', 4: '4ᵉ et +' }[n]} passage`, sel(F => (F.el || []).includes('sr') && fpD(F, 'sr').n === n))).join('')}${Object.keys(FP_PLAY).map(k => row(FP_PLAY[k], sel(F => F.play === k))).join('')}`;
}
