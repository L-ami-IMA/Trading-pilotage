/* ==========================================================================
   CONFRONTATION (refonte du 23/12) : une carte ouverte à la fois, du plus objectif au plus intime.
   1. LE GRAPHIQUE    ce que l'appli voit sur tes traits, tu confirmes ou tu corriges (33-lecture-graphique.js)
   2. TON TEMPS DE VIE   ce trade va-t-il t'encombrer la tête ? (facultatif, rangé après les autres cartes depuis le 28/12)
   3. TA TÊTE         sans ce qui vient de se passer, le prendrais-tu ? qu'est-ce qui te pousse ?
   4. SI ÇA TOURNE MAL   combien, et pourquoi
   5. LE MIROIR       tout remis bout à bout, tes chiffres dans le même cas, puis « franchement ? »
   Au calme : 1, 5 ; à la 2ᵉ position du jour : 1, 3, 5 ; tout le reste (perte, série de gains, état tendu, gros risque…) : 1, 3, 4, 5. Le verdict tombe au premier refus : inutile de répondre à la suite.
   Les RÈGLES de blocage n'ont pas changé (rd = refus, or = incomplet, feu vert = ni l'un ni l'autre).
   ========================================================================== */
var CF = { open: null, cur: '', bad: null, form: null, man: false, tap: 0, was: '' };
function cfReset() { Object.assign(CF, { open: null, cur: '', bad: null, man: false, was: '', nh: 0 }); }
const CF_N = { fx: 'Le graphique', life: 'Ton temps de vie', head: 'Ta tête', loss: 'Si ça tourne mal', mir: 'Le miroir' };
const cfV = k => $(k).value.trim();
/* OÙ tu es (neuf lieux, tous lus sur le prix), puis ce que le prix y FAIT : numéro du passage + réaction. Aucun indicateur. */
const FX_PLC = ['sr', 'flip', 'obl', 'range', 'canal', 'tri', 'zone', 'psy'], FX_PLC0 = ['sr', 'hz', 'obl', 'canal', 'tri', 'zone', 'ext', 'psy', 'gap']; /* FX_PLC0 : fiches d'avant le 27/12 (il n'utilise ni gap ni plus haut / plus bas) */
const FX_RT = [['att', 'Il arrive', 'pas de réaction'], ['rej', 'Il rejette', ''], ['cas', 'Il casse', ''], ['ret', 'Il casse et revient', ''], ['faux', 'Fausse cassure', ''], ['comp', 'Il se resserre', '']], FX_PT = [['1', '1ᵉʳ'], ['2', '2ᵉ'], ['3', '3ᵉ'], ['4', '4ᵉ et +']];
const FX_LB = { flip: ['Cassé puis retesté', ''], range: ['Range', 'un des bords'], sr: ['Support ou résistance', 'touché 2 fois ou plus'], hz: ['Niveau', 'peu ou pas touché'], obl: ['Oblique', 'ligne de tendance'], canal: ['Canal', 'un des bords'], tri: ['Triangle ou biseau', 'un des bords'], zone: ['Zone de départ', 'd’un grand mouvement'], ext: ['Plus haut ou plus bas', 'hier, semaine'], psy: ['Prix rond', ''], gap: ['Gap', 'trou de cotation'], ind: ['Autre', ''] };
const FX_NM = { flip: 'cassé puis retesté', range: 'range', sr: 'S/R', hz: 'niveau', obl: 'oblique', canal: 'canal', tri: 'triangle ou biseau', zone: 'zone de départ', ext: 'plus haut / plus bas', psy: 'prix rond', gap: 'gap', ind: 'autre', p3: '3ᵉ passage', rej: 'rejet', cas: 'cassure', ret: 'cassure puis retour', faux: 'fausse cassure', none: 'rien' };
const FX_TRN = { with: 'avec la tendance', range: 'en range', against: 'contre la tendance', turn: 'retournement' };
const FX_TW = { Anticipation: 'Retournement, sur le niveau', Confirmation: 'Retournement, après un signal' };

/* ---------- ce que l'appli lit pour cette fiche (recalculé seulement si quelque chose change) ---------- */
var cfRdM = null;
function cfRead() {
  const inst = cfV('tInstrument'), mode = cfV('tMode'), key = [inst, cfV('tDirection'), cfV('tEntryPlan'), cfV('tStop'), cfV('tTarget'), mode, RD.v, UTS.map(([k]) => newPUT[k].trend).join(), CV.drAll ? JSON.stringify(rdDraws(inst) || []).length : -1, Math.floor(Date.now() / 6e4)].join('|');
  if (cfRdM && cfRdM.key === key) return cfRdM;
  const dir = sgn(cfV('tDirection')), E = num(cfV('tEntryPlan')), S = num(cfV('tStop')), T = isTrailPlan() ? NaN : num(cfV('tTarget'));
  /* pas encore d'entrée : on lit autour du prix actuel */
  const ut0 = { 'Scalping': 'M15', 'Day trading': 'H1', 'Swing': 'H3' }[mode] || 'H1', B0 = Number.isFinite(E) ? null : rdBars(inst, ut0), ref = Number.isFinite(E) ? E : B0 ? B0[B0.length - 1].c : NaN;
  const r = inst ? rdRead(inst, dir, ref, S, Number.isFinite(E) ? 'de ton entrée' : 'du prix') : { L: [], F: { el: [] }, why: {}, all: [] }, ut = r.L.length && CV_UTS.includes(r.L[0].ut) && !['W1', 'D1'].includes(r.L[0].ut) ? r.L[0].ut : ut0;
  return (cfRdM = { key, ...r, inst, dir, E, S, T, ut, ref, tr: rdTrend(mode, newPUT, dir) });
}
/* la tendance vient de ta lecture (étape Marché) : elle suit si tu la changes, sauf si tu as répondu autrement ici */
function cfAutoTr(F) { const t = cfRead().tr; if (t && Array.isArray(F.el) && F.el.length && (!F.tr || F.trA) && F.tr !== t.v) { F.tr = t.v; F.trA = 1; return true; } return false; }

/* ---------- force de l'avantage : quatre crans ---------- */
function fxForce4(c) {
  if (c && c.v2) return c.done ? `<span class="fs fv ${c.vd}"><b>${{ g: 'Vert', w: 'Je vérifie', o: c.exc ? 'Exception' : 'Orange', r: 'Rouge' }[c.vd]}</b></span>` : '';
  const n = c && c.done ? { casino: 1, low: 2, mid: 3, high: 4 }[c.pr] : 0; if (!n) return '';
  return `<span class="fs f${n}">${[1, 2, 3, 4].map(i => `<i class="${i <= n ? 'on' : ''}"></i>`).join('')}<b>${{ 1: 'Casino', 2: 'Faible', 3: 'Moyenne', 4: 'Forte' }[n]}</b></span>`;
}
const fxShort = F => (F.el || []).map(k => FX_NM[k] + (k === 'sr' && Number(F.srN) > 1 ? ' ×' + F.srN : '')).join(', ');

/* ---------- la grande tendance, dessinée ; à la vente, les dessins se renversent ---------- */
const FX_TD = (() => {
  const P = '#e8eef7', G = '#8aa0bd', B = '#6fb2ff';
  return {
    with: '<path d="M10 54 30 34l10 9 20-24 9 8 17-19"/><path d="M75 8h11v11"/>',
    range: `<path d="M8 12h80M8 52h80" stroke="${G}" stroke-dasharray="4 5"/><path d="m10 44 14-26 16 28 16-28 16 28 14-24"/>`,
    turn: `<path d="m8 10 14 20 8-8 16 30 11-17 9 9 20-32"/><path d="M75 12h11v11"/><path d="M28 22h44" stroke="${B}" stroke-dasharray="4 5"/><circle cx="46" cy="52" r="4" fill="${B}" stroke="none"/>`,
    against: `<path d="m8 8 16 18 9-7 17 20 9-7 17 20"/><path d="M76 41v11H65"/><path d="M50 60V48m-5 5 5-5 5 5" stroke="${B}"/>`,
    niv: `<path d="M8 30 56 60" stroke="${G}" stroke-dasharray="4 5"/><path d="M46 14h42" stroke="${B}" stroke-dasharray="4 5"/><path d="m8 8 12 24 8-6 12 24 12-11 5 4 15-27"/><circle cx="73" cy="14" r="4.500" fill="${B}" stroke="none"/>`,
    far: `<path d="M8 34 50 60" stroke="${G}" stroke-dasharray="4 5"/><path d="M46 28h42" stroke="${G}" stroke-dasharray="4 5"/><path d="m8 14 12 22 8-6 11 22 12-13 5 4 26-37"/><path d="M71 6h11v11"/>`,
    brk: `<path d="m8 12 16 22 10-10 14 28 34-42"/><path d="M34 24h44" stroke="${B}" stroke-dasharray="4 5"/><circle cx="70.500" cy="24" r="4.500" fill="${B}" stroke="none"/>`,
    hl: `<path d="m8 10 20 42 16-28 14 18 26-32"/><path d="M28 52h52" stroke="${G}" stroke-dasharray="4 5"/><circle cx="58" cy="42" r="4.500" fill="${B}" stroke="none"/>`,
    fig: `<path d="M10 8 70 27M10 56 70 37" stroke="${B}" stroke-dasharray="4 5"/><path d="m11 14 11 35 12-32 11 24 10-15 9 9 8-12"/><path d="M81 4v28"/><rect x="76" y="8" width="10" height="16" rx="1.500" fill="${B}" stroke="none"/>`,
    court: `<path d="M8 52h80" stroke="${B}" stroke-dasharray="4 5"/><path d="M54 27h34" stroke="${G}" stroke-width="2.200"/><path d="m10 10 15 22 8-8 14 27 20-17"/><path d="M56 32h12v12"/>`,
    grand: `<path d="M8 52h80" stroke="${B}" stroke-dasharray="4 5"/><path d="m8 14 11 17 6-6 12 26 14-20 9 8 25-31"/><path d="M74 7h12v12"/>`,
    cas: `<path d="M8 25h80" stroke="${B}" stroke-dasharray="4 5"/><path d="m8 52 12-24 11 18 12-17 11 12 12-14"/><path d="M77 3v31"/><rect x="71.500" y="7" width="11" height="22" rx="1.500" fill="${B}" stroke="none"/>`,
    lvl: `<path d="M8 50h80" stroke="${B}" stroke-dasharray="4 5"/><path d="m10 10 16 20 8-7 14 26 12-18 8 7 18-24"/><circle cx="48" cy="49" r="4.500" fill="${B}" stroke="none"/>`,
    sig: `<path d="M8 34h80" stroke="${B}" stroke-dasharray="4 5"/><path d="m10 56 14-13 9 9 17-32 14 14 24-20"/><circle cx="64" cy="34" r="4.500" fill="${B}" stroke="none"/>`,
    wrap: (b, f) => `<svg class="lqd${f ? ' inv' : ''}" viewBox="0 0 96 64" fill="none" stroke="${P}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${b}</svg>`
  };
})();
const fxTrd = (k, dir) => FX_TD.wrap(FX_TD[k], dir < 0);
const fxTd = (key, v, l, on, dir, bad, sub) => `<button type="button" data-fxk="${key}" data-fxv="${v}" class="ft lqt trd${on ? ' on' : ''}${bad ? ' bad' : ''}" aria-pressed="${on}">${fxTrd(v, dir)}<b>${l}</b>${sub ? `<small>${sub}</small>` : ''}</button>`;
const fxDir = rd => rd && rd.dir ? rd.dir : 1;
function fxTrNote(F, rd) {
  if (!rd || !rd.tr) return ''; const w = { up: 'hausse', down: 'baisse', range: 'range' }[rd.tr.t], v = rd.tr.v;
  if (F.tr === 'turn' && v === 'against') return `<p class="fn">Tu lis ${rd.tr.ut} en ${w}, tu joues son retournement.</p>`;
  if (F.tr === 'turn') return `<p class="fn warn">${v === 'range' ? `Tu lis ${rd.tr.ut} en range : il n’y a pas de tendance à retourner.` : `Tu lis ${rd.tr.ut} en ${w}, et tu ${rd.dir > 0 ? 'achètes' : 'vends'} : tu es avec elle.`}</p>`;
  return F.tr && F.tr !== v ? `<p class="fn warn">À l’étape Marché, tu lis ${rd.tr.ut} en ${w}. Laquelle de tes deux réponses est fausse ?</p>` : `<p class="fn">D’après ta lecture ${rd.tr.ut}.</p>`;
}
/* « Elle se retourne » : ce qui doit être solide, coché ou pas, selon l'entrée déjà choisie dans Scénario */
function fxTurnHtml(F, c, rd) {
  if (F.tr !== 'turn') return ''; const dir = fxDir(rd), et = F.et || '';
  if (!et) return `<div class="lq" id="fxTurn"><h5>Tu entres comment ?</h5><div class="fg g2">${[['anti', 'lvl', 'Sur le niveau'], ['conf', 'sig', 'Après un signal']].map(([k, d, l]) => `<button type="button" data-fx-et="${k}" class="ft lqt trd">${fxTrd(d, dir)}<b>${l}</b></button>`).join('')}</div></div>`;
  const n = c ? c.n : 0, conf = et === 'Confirmation', K = [...(F.v === 2 ? [] : [[F.w === 'dec', 'Niveau décisif']]), [(F.v === 2 ? fpUts(F) : [F.ut]).some(u => FX_TURN[et].includes(u)), conf ? 'Vu en H3 ou plus' : 'Vu en W1 ou D1'], [n >= 3, n >= 3 ? '3 éléments' : `${n} élément${n > 1 ? 's' : ''} sur 3`]];
  return `<div class="tn-k${F.v === 2 ? ' two' : ''}">${K.map(([ok, l]) => `<span class="${ok ? 'ok' : 'no'}"><svg class="hm-ic" viewBox="0 0 24 24" aria-hidden="true">${ok ? '<path d="m5 12.500 4.500 4.500L19 7.500"/>' : '<path d="M6.500 6.500l11 11M17.500 6.500l-11 11"/>'}</svg>${l}</span>`).join('')}</div>${fxFig(F) ? '<p class="fn">Figure + cassure = 1 élément.</p>' : ''}`
    + (conf ? `<div class="lq" id="fxTurn"><h5>Ton signal, ce sera…</h5><div class="fg g3">${fxTd('tn', 'brk', dir < 0 ? 'Dernier creux cassé' : 'Dernier sommet cassé', F.tn === 'brk', dir)}${fxTd('tn', 'hl', dir < 0 ? 'Sommet plus bas' : 'Creux plus haut', F.tn === 'hl', dir)}${fxTd('tn', 'fig', 'Figure cassée', F.tn === 'fig', dir, 0, 'clôture dehors')}</div></div>` : `<p class="fn warn" id="fxTurn">Rien ne prouve encore le retournement : c’est le niveau qui doit être solide.</p>`);
}
/* la question suivante vient à l'écran */
function fxTurnSee() { requestAnimationFrame(() => { const x = $('fxTurn'); if (!x || !x.offsetParent) return; const d = x.getBoundingClientRect().bottom - (bottomObstacle() - 14); if (d > 0) scrollTo({ top: scrollY + d, behavior: 'smooth' }); }); }

function fxHtml(p) {
  if (fpNew(p)) return fpHtml(p); /* 72-faits-plan.js ; la suite ne sert plus qu'aux fiches d'avant */
  const F = fxGet(p), exec = p !== 't', c = fxCalc(F, exec), el = F.el || [], none = el.includes('none'), X = fxSrX(F), rd = exec ? null : cfRead(), Fs = rd ? rd.F : { el: [] };
  const tile = (k, v, w, sub, bad) => `<button type="button" data-fxk="${k}" data-fxv="${v}" class="ft${F[k] === v ? ' on' : ''}${bad ? ' bad' : ''}"><b>${w}</b>${sub ? `<small>${sub}</small>` : ''}</button>`;
  const q = (lab, body, cls, hint) => `<div class="fq"><h5>${lab}${hint ? `<small>${hint}</small>` : ''}</h5><div class="fg ${cls}">${body}</div></div>`;
  const chart = rd && Number.isFinite(rd.ref) ? rdChart(rd) : '', pl = fxPl(F), ps = fxPs(F), re = fxRe(F);
  const elTile = k => {
    const on = el.includes(k), sr = k === 'sr', nS = sr && on ? Math.max(1, Number(F.srN) || 1) : 0, [l, s] = FX_LB[k], seen = on && Fs.el.includes(k);
    return `<button type="button" data-fxel="${k}" class="ft elt${on ? ' on' : ''}"><span class="fxi">${FX_ICON[k]}</span><b>${l}</b>${sr && on ? `<small>${'touche : un de plus'}</small>` : seen ? '<small>tracé</small>' : s ? `<small>${s}</small>` : ''}${nS > 1 ? `<em>×${nS}</em>` : ''}${nS ? '<u data-fxsrm role="button" aria-label="Un niveau de moins">−</u>' : ''}</button>`;
  };
  let h = '';
  const prop = rd && !el.length && !CF.man && Fs.el.length;
  if (prop) {
    /* l'appli a vu quelque chose : une phrase par preuve, une touche pour confirmer */
    const W = Object.entries(rd.why).flatMap(([k, L]) => L.map(t => k === 'ps' ? [Fs.ps === '3' ? 'p3' : 'obl', `${FX_PT.find(x => x[0] === Fs.ps)[1]} passage`, t] : k === 're' ? [Fs.re, FX_RT.find(x => x[0] === Fs.re)[1], t] : [k, FX_LB[k][0], t]));
    h = `${chart}<div class="fq"><h5>${Number.isFinite(rd.E) ? 'Autour de ton entrée, tu as tracé' : 'Autour du prix, tu as tracé'}</h5><div class="fv">${W.map(([k, l, t]) => `<div><span class="fxi">${FX_ICON[k]}</span><span><b>${l}</b><small>${esc(t)}</small></span></div>`).join('')}${rd.tr ? `<div><span class="fxi tr ${rd.tr.v}">${{ up: '▲', down: '▼', range: '↔' }[rd.tr.t]}</span><span><b>${FX_TRN[rd.tr.v].replace(/^./, x => x.toUpperCase())}</b><small>Tu lis ${rd.tr.ut} en ${{ up: 'hausse', down: 'baisse', range: 'range' }[rd.tr.t]}, tu ${rd.dir > 0 ? 'achètes' : 'vends'}</small></span></div>` : ''}</div></div>${rd.against ? `<div class="fu"><p>${esc(rd.against)}</p></div>` : ''}
      ${rd.tr && rd.tr.v === 'against' ? `<button type="button" class="tn-q" data-cf-ok data-cf-turn>${fxTrd('turn', rd.dir)}<span><b>Elle se retourne</b><small>Si c’est ton idée. Sinon, tu es contre elle.</small></span>${hmIc('go')}</button>` : ''}
      <div class="fb"><button type="button" class="go" data-cf-ok>C’est bien ça</button><button type="button" data-cf-fix>Corriger</button></div>`;
  } else {
    const Q = [
      [() => q('Où es-tu ?', [...FX_PLC0, ...(el.includes('ind') ? ['ind'] : [])].map(elTile).join(''), 'g3', 'plusieurs possibles') + fxSrRow(F) + (pl.length && !none ? '' : `<button type="button" data-fxel="none" class="f0${none ? ' on' : ''}">Nulle part, au milieu</button>`), () => pl.length],
      ...(none ? [] : [[() => q('Que fait le prix ?', FX_PT.map(([v, l]) => `<button type="button" data-fxk="ps" data-fxv="${v}" class="ft sm${ps === v ? ' on' : ''}"><b>${l}</b></button>`).join(''), 'g4', 'le combientième passage sur ce niveau') + `<div class="fg g3">${FX_RT.map(([v, l, sb]) => `<button type="button" data-fxk="re" data-fxv="${v}" class="ft elt re${re === v ? ' on' : ''}"><span class="fxi">${FX_ICON[v]}</span><b>${l}</b>${sb ? `<small>${sb}</small>` : ''}</button>`).join('')}</div>` + fxExpect(p, F, ps, re, exec, rd), () => (ps && re) || (F.w && F.ut)]]),
      ...(none ? [] : [[() => q('Quel poids a ce niveau ?', FX_UT.map(u => `<button type="button" data-fxk="ut" data-fxv="${u}" class="ft sm${F.ut === u ? ' on' : ''}"><b>${u}</b></button>`).join(''), 'g6', 'la plus grande UT où il se voit') + `<div class="fg g2">${tile('w', 'dec', 'Décisif', 'grande UT, déjà testé')}${tile('w', 'sec', 'Secondaire', 'petite UT, ou peu testé')}</div>`, () => F.w && F.ut]]),
      [() => q('Par rapport à la grande tendance, tu es…', [['with', 'Avec elle'], ['range', 'En range'], ['turn', 'Elle se retourne'], ['against', 'Contre elle', 1]].map(([v, l, bad]) => fxTd('tr', v, l, F.tr === v, fxDir(rd), bad)).join(''), 'g2') + fxTrNote(F, rd) + (exec ? '' : fxTurnHtml(F, c, rd)), () => F.tr && (exec || F.tr !== 'turn' || (F.et && (F.et !== 'Confirmation' || F.tn)))],
      ...(exec ? [[() => q('Mon entrée, je l’ai prise…', tile('ent', 'early', 'Trop tôt', 'avant niveau ou signal', 1) + tile('ent', 'level', 'Sur le niveau') + tile('ent', 'signal', 'Au signal') + tile('ent', 'late', 'En retard', 'le prix était parti', 1), 'g2'), () => F.ent]] : [])
    ];
    h = chart; for (const [r, ok] of Q) { h += r(); if (!ok()) break; }
    /* coché, mais nulle part sur le graphique : on le dit, sans bloquer */
    if (rd && rd.ready && Number.isFinite(rd.E) && el.length && !none && (rd.bars || !rd.L.length)) {
      const U = el.filter(k => ['sr', 'hz', 'obl', 'canal', 'tri'].includes(k) && !Fs.el.includes(k) && !(/^(sr|hz|obl)$/.test(k) && ['sr', 'hz', 'obl'].some(x => Fs.el.includes(x)))); 
      if (U.length) h += `<div class="fu"><p><b>${U.map(k => FX_NM[k]).join(', ').replace(/^./, x => x.toUpperCase())}</b> : pas tracé près de ton entrée. Tu le vois, ou tu le supposes ?</p><button type="button" data-rd-open="${esc(rd.inst)}|${rd.ut}|${[rd.E, rd.S, rd.T].filter(Number.isFinite).join(',')}">Tracer</button></div>`;
    }
    /* faits de prix : vérifiés sur les bougies quand tu les coches */
    if (rd && Number.isFinite(rd.E)) ['ext', 'psy'].filter(k => el.includes(k)).forEach(k => { const c1 = rdCheck(k, rd.inst, rd.E, rd.S); if (c1 && !c1.ok) h += `<div class="fu"><p><b>${FX_LB[k][0]}</b> : ${esc(c1.t)} de ton entrée. Tu es vraiment dessus ?</p></div>`; });
    const allQ = Q.every(([, ok]) => ok());
    if (exec && allQ) h += fxReasons(F);
  }
  const old = !c && $(p + 'Proba').value && PROBA[$(p + 'Proba').value] ? `<p class="fn">Avant : ${PROBA[$(p + 'Proba').value][1]} déclaré. Réponds pour le remplacer.</p>` : '';
  const life = fxLife(p, F, exec);
  if (exec) return `<div class="fx-new"><h4>Ce que montre le graphique${fxForce4(c)}</h4>${h}${c && c.done && c.rs <= 1 && c.pts >= 4 ? '<p class="fn warn">Plafonné : moins de deux raisons distinctes.</p>' : ''}${old}</div><div class="fx-new"><h4>Ton temps de vie</h4>${life.h}</div>`;
  const s = c && c.done ? `${none ? 'Aucun élément' : fxShort(F).replace(/^./, x => x.toUpperCase())}${!none && ps && ps !== '3' ? `, ${FX_PT.find(x => x[0] === ps)[1]} passage` : ''}${F.ut && !none ? `, ${F.ut} ${F.w === 'dec' ? 'décisif' : 'secondaire'}` : ''}, ${FX_TRN[F.tr]}` : '';
  return cfCard('fx', s, h + old, fxForce4(c)) + cfCard('life', life.s, life.h, life.dots);
}
/* le prix n'a pas encore réagi : ce que tu attends se décide AVANT (au 3ᵉ passage surtout, c'est rejet ou cassure) ; et ton compte de passages est comparé à celui de l'appli */
function fxExpect(p, F, ps, re, exec, rd) {
  let h = '';
  if (rd && rd.pn && ps && ps !== rd.pn.n) h += `<p class="fn warn">Sur ta ligne ${rd.pn.ut}, l’appli compte le ${FX_PT.find(x => x[0] === rd.pn.n)[1]} passage.</p>`;
  if (exec || !['att', 'comp'].includes(re)) return h;
  h += `<div class="fq"><h5>Tu attends quoi ?<small>${ps === '3' ? 'au 3ᵉ passage, c’est l’un ou l’autre : choisis avant, pas pendant' : ps === '4' ? 'beaucoup touché : il tient encore, ou il s’use ?' : 'choisis avant, pas pendant'}</small></h5><div class="fg g2">${[['rej', 'Le rejet'], ['cas', 'La cassure']].map(([v, l]) => `<button type="button" data-fxk="ex" data-fxv="${v}" class="ft elt side${F.ex === v ? ' on' : ''}"><span class="fxi">${FX_ICON[v]}</span><b>${l}</b></button>`).join('')}</div></div>`;
  if (F.ex === 'cas' && cfV('tEntryType') === 'Anticipation') h += '<p class="fn warn">Tu attends une cassure, mais ton entrée est posée sur le niveau : tu serais dedans avant elle.</p>';
  return h;
}
/* quatre questions, chacune avec ses réponses DESSINÉES (27/12, « plus visuel »). En haut, quatre cases : ce qu'il a répondu, en petit ; toucher une case = y revenir.
   La carte garde la même hauteur d'une question à l'autre : rien ne bouge sous le doigt. Les dessins sont neutres (blanc, bleu) tant qu'il n'a pas répondu : aucun ne lui souffle la « bonne » réponse. */
const FX_LQ = { q: ['Ce trade, c’est…', [['good', 'Un bon trade', 0, 'Bon trade'], ['dk', 'Je ne sais pas', 1, 'Pas sûr'], ['pol', 'De la pollution', 1, 'Pollution']]], t: ['Pendant qu’il vit, je…', [['calm', 'Ferme l’écran', 0, 'Écran fermé'], ['some', 'Un œil de temps en temps', 0, 'Un œil'], ['watch', 'Le surveille sans arrêt', 1, 'Surveillé']]], s: ['S’il touche mon stop, ma soirée…', [['ok', 'Reste bonne', 0, 'Soirée bonne'], ['rum', 'Est gâchée', 1, 'Soirée gâchée']]], r: ['Si je le laisse passer, demain je serai…', [['frust', 'Frustré', 0, 'Frustré'], ['flat', 'Ni chaud, ni froid', 0, 'Neutre'], ['relief', 'Soulagé', 1, 'Soulagé']]] };
const FX_LD = (() => {
  const P = '#e8eef7', G = '#8aa0bd', B = '#6fb2ff', w = b => `<svg class="lqd" viewBox="0 0 96 64" fill="none" stroke="${P}" stroke-width="2.600" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${b}</svg>`;
  const phone = '<rect x="12" y="7" width="28" height="50" rx="6"/>', house = '<path d="M20 36 42 17l22 19"/><path d="M26 32v24h32V32"/>', sol = `<path d="M8 56h80" stroke="${G}"/>`, face = '<circle cx="48" cy="33" r="22"/>';
  return {
    good: w(`<path d="M6 51h84" stroke="${G}" stroke-dasharray="4 5"/><path d="M7 20 21 47l11-9 10 11 18-22 8 7 12-15"/><circle cx="83" cy="14" r="6.500" stroke="${B}"/><circle cx="83" cy="14" r="1.800" fill="${B}" stroke="none"/>`),
    dk: w(`<path d="M7 20 21 47l11-9 9 10" /><path d="m46 42 4-5M53 33l3-4" stroke="${G}"/><path d="M64 23c0-6 4.500-10 10-10s10 4 10 9.500c0 7-10 7.500-10 15" stroke="${B}" stroke-width="3.400"/><circle cx="74" cy="47" r="2.400" fill="${B}" stroke="none"/>`),
    pol: w(`<path d="m6 47 6-14 5 21 6-25 6 24 5-17 6 19 6-24 6 23 5-19 6 18 6-22 6 21 5-15 6 9" stroke-width="2.200"/><path d="M27 27a8 8 0 0 1-1-16 12 12 0 0 1 22-3 9.500 9.500 0 0 1 16 5 7.300 7.300 0 0 1 1 14z" fill="#53657f" stroke="${G}"/>`),
    calm: w(`${phone}<path d="M21.500 27a8 8 0 1 0 9 0M26 22v9" stroke="${B}"/><path d="M52 31h26v14a10 10 0 0 1-10 10h-6a10 10 0 0 1-10-10z"/><path d="M78 35h3a5.500 5.500 0 0 1 0 11h-3.500"/><path d="M60 24c-3-4 3-6 0-10M70 24c-3-4 3-6 0-10" stroke="${G}"/>`),
    some: w(`${phone}<path d="M20 25v18M26 18v20M32 23v12" stroke="${G}"/><path d="M20 30v8M26 23v9M32 26v6" stroke-width="5"/><circle cx="68" cy="33" r="17" stroke="${B}"/><path d="M68 23v10l7 5" stroke="${B}"/>`),
    watch: w(`${phone}<path d="M20 25v18M26 18v20M32 23v12" stroke="${G}"/><path d="M20 30v8M26 23v9M32 26v6" stroke-width="5"/><path d="M48 33c9-13 32-13 41 0-9 13-32 13-41 0z"/><circle cx="68.500" cy="33" r="7.500" stroke="${B}"/><circle cx="68.500" cy="33" r="2.400" fill="${B}" stroke="none"/><path d="m55 17-3-5M68.500 14V8M82 17l3-5" stroke="${G}"/>`),
    ok: w(`${sol}${house}<rect x="35" y="38" width="14" height="11" rx="1.500" fill="${P}"/><path d="M80 25a9 9 0 1 1-6-15.500A7.500 7.500 0 0 0 80 25z" stroke="${B}"/><path d="M14 12v5M11.500 14.500h5M86 35v4M84 37h4" stroke="${G}" stroke-width="2"/>`),
    rum: w(`${sol}<path d="M29 41 42 30l13 11"/><path d="M32 39v17h20V39"/><path d="M39 45h6v6h-6z" stroke="${G}" stroke-width="2"/><path d="M27 26a7.500 7.500 0 0 1 0-15 11.500 11.500 0 0 1 21-2.500 9.500 9.500 0 0 1 17 5 6.300 6.300 0 0 1 1 12.500z" fill="#53657f" stroke="${G}"/><path d="m18 31-3 7M25 31l-3 7M80 30l-3 7M87 30l-3 7" stroke="${G}"/><path d="m69 28-6 9h7l-5 9" stroke="${B}"/>`),
    frust: w(`${face}<path d="m35.500 24 8 4M60.500 24l-8 4" stroke-width="3"/><path d="M40 33v1M56 33v1" stroke-width="4"/><path d="M39.500 46c4-5.500 13-5.500 17 0"/><path d="M18 14c-5 0-5-7 0-7M12 24c-6 0-6-7 0-7M78 14c5 0 5-7 0-7M84 24c6 0 6-7 0-7" stroke="${B}"/>`),
    flat: w(`${face}<path d="M40 30v1M56 30v1" stroke-width="4"/><path d="M39 43h18"/><path d="M7 29h11M7 37h11M78 29h11M78 37h11" stroke="${B}"/>`),
    relief: w(`${face}<path d="M35.500 29c2 3 6 3 8 0M52.500 29c2 3 6 3 8 0"/><path d="M38.500 40c4 6.500 15 6.500 19 0"/><path d="M76 38c5-3 7 3 12 0M76 46c4-3 6 3 10 0" stroke="${B}"/>`)
  };
})();
function fxLife(p, F, exec) {
  const ks = Object.keys(FX_LQ).filter(k => !exec || k !== 'r'), cur = ks.find(k => !F[k]), pn = fxPolN(F);
  const cells = `<div class="lqs" style="--n:${ks.length}">${ks.map((k, i) => { const on = FX_LQ[k][1].find(o => o[0] === F[k]); return on ? `<button type="button" class="${on[2] ? 'bad' : 'ok'}" data-fxk="${k}" data-fxv="${on[0]}" aria-label="${esc(FX_LQ[k][0].replace(/…$/, ''))} : ${esc(on[1].toLowerCase())}. Changer">${FX_LD[on[0]]}<b>${on[3]}</b></button>` : `<span class="${k === cur ? 'cur' : ''}">${i + 1}</span>`; }).join('')}</div>`;
  const h = cells + (cur ? (([l, O]) => `<div class="lq"><h5>${l}</h5><div class="fg g${O.length}">${O.map(o => `<button type="button" data-fxk="${cur}" data-fxv="${o[0]}" class="ft lqt">${FX_LD[o[0]]}<b>${o[1]}</b></button>`).join('')}</div></div>`)(FX_LQ[cur]) : '');
  const all = !cur, end = pn ? `<div class="fu bad"><p><b>${pn} signa${pn > 1 ? 'ux' : 'l'} de pollution.</b> ${exec ? '' : 'Ce trade te coûtera du temps de vie, même gagnant.'}</p>${exec ? '' : '<button type="button" data-fx-skip>Je ne la prends pas</button>'}</div>` : '';
  return { h: h + end + (exec ? fxPolMirror() : ''), s: all ? (pn ? `${pn} signa${pn > 1 ? 'ux' : 'l'} de pollution` : F.t === 'some' ? 'Bon pour ta tête : stop et objectif posés, un œil de temps en temps' : 'Bon pour ta tête : stop et objectif posés, puis loin de l’écran') : pn ? `${pn} signa${pn > 1 ? 'ux' : 'l'} de pollution` : exec ? '' : 'facultatif', dots: `<span class="fd">${ks.map(k => { const o = FX_LQ[k][1].find(x => x[0] === F[k]); return `<i class="${!o ? '' : o[2] ? 'bad' : 'ok'}"></i>`; }).join('')}</span>` };
}
/* après coup : cite tes raisons, une par ligne */
function fxReasons(F) {
  const rs = F.rs || [], rsN = fxRsN(F);
  return `<div class="fxrs"><div class="fxrs-h"><span><b>Cite tes raisons</b>, de tête, une par ligne</span> <span class="fxrs-n ${rsN >= 2 ? 'ok' : 'bad'}" data-fxrsn>${rsN}</span></div>
    ${[0, 1, 2].map(i => { const r = rs[i] || {}, show = i === 0 || String((rs[i - 1] || {}).txt || '').trim().length >= 3 || r.txt; return `<div class="fx-r${show ? '' : ' hide'}" data-fxrow="${i}"><div class="fx-rk">${FX_RK.filter(([k]) => ['trend', 'sig'].includes(k) || (F.el || []).includes(k) || rs.some(x => x && x.k === k)).map(([k]) => `<button type="button" data-fxri="${i}" data-fxrk="${k}" class="${r.k === k ? 'on' : ''}"><span class="fxi sm">${FX_ICON[k]}</span> ${({ trend: 'Tendance', sig: 'Signal' }[k] || FX_NM[k]).replace(/^./, x => x.toUpperCase())}</button>`).join('')}</div><input data-fxrt="${i}" value="${esc(r.txt || '')}" placeholder="${i ? 'Une autre ?' : 'Ma raison n°1'}" autocomplete="off"></div>`; }).join('')}
    <div class="fq"><h5>Mon invalidation, au moment de cliquer</h5><input data-fxinv value="${esc(F.inv || '')}" placeholder="Un prix ou une phrase (vide = aucune)" autocomplete="off"></div></div>`;
}

/* « oui » et « non », dessinés aussi */
document.querySelectorAll('.seg[data-for=tAnsMiss] button').forEach(b => { b.innerHTML = SELF_D[b.dataset.v] + `<b>${b.textContent}</b>`; b.addEventListener('click', () => setTimeout(() => { if (cfV('tAnsMiss') === 'yes' && CF.open === 'head') fpSee('#cfQ2'); }, 60)); }); /* « oui » : ce qui te pousse arrive en entier à l'écran */

/* ---------- les cartes ---------- */
const cfHead = (k, s, right) => `<i class="cq-i"></i><span><b>${CF_N[k]}</b><small>${esc(s || '')}</small></span>${right || ''}${hmIc('down')}`;
function cfCard(k, s, body, right) { return `<div class="cq" data-cq="${k}"><button type="button" class="cq-h" data-cq-t="${k}">${cfHead(k, s, right)}</button><div class="cq-b">${body}</div></div>`; }
function cfDone() {
  const F = fxGet('t'), c = fxCalc(F, false);
  return { fx: !!(c && c.done), life: FX_POL.every(([k]) => F[k]), head: !!cfV('tAnsMiss') && !!$('tSelfP').querySelector('.chip.on'), loss: !!cfV('tAccept') && cfV('tPremortem').length >= 10 };
}
const cfFull = () => !lastFx || lastFx.full, cfHeadOn = () => cfFull() || lastFx.mid; /* « Ta tête » : version complète, ou 2ᵉ position au calme */
const cfSeq = () => cfFull() ? ['fx', 'head', 'loss'] : cfHeadOn() ? ['fx', 'head'] : ['fx']; /* « Ton temps de vie » n'est plus sur le chemin : rangé en dernier, il l'ouvre s'il veut */
const cfNextOf = k => { const D = cfDone(), S = cfSeq(), i = S.indexOf(k); return S.slice(i + 1).find(x => !D[x]) || S.find(x => !D[x]) || ''; };
/* carte où se règle un point manquant */
const cfCardOf = l => /réponse 1/.test(l) ? 'head' : /réponse [35]/.test(l) ? 'loss' : /honnêteté/.test(l) ? 'mir' : 'fx';
function cfGo(k, open) {
  if (k !== 'mir' && open !== false) CF.open = k; cfSync();
  requestAnimationFrame(() => { const el = k === 'mir' ? $('cfMir') : document.querySelector(`#cfCards [data-cq="${k}"]`); if (!el || !el.offsetParent) return; const t = $('pTabs'), y = el.getBoundingClientRect().top - ((parseFloat(getComputedStyle(t).top) || 0) + t.offsetHeight) - 6; /* la place des étapes une fois collées en haut, pas celle du moment */ if (Math.abs(y) > 4) scrollTo({ top: scrollY + y, behavior: 'smooth' }); });
}
/* plus rien à remplir dans les cartes : tout en bas, le verdict et le signal entiers (27/12, sa demande) ; refait quand le verdict a fini de se dessiner, sauf s'il a repris la main */
const cfCote = () => { const w = $('workTest'); return !!w.offsetParent && w.getBoundingClientRect().left > $('cfCards').getBoundingClientRect().right - 4; }; /* grand écran (large.css) : le verdict est à droite des questions */
function cfEnd() { const t0 = Date.now(), go = () => { if (pTab === 'test' && curPage === 'prepare' && kbTouch <= t0) if (cfCote()) flSee('#workTest'); else scrollTo({ top: document.documentElement.scrollHeight, behavior: 'smooth' }); }; requestAnimationFrame(go); setTimeout(go, 380); }
var cfRes = { rd: [], or: [], tone: 'orange', hard: new Set() }; /* dernier verdict calculé (renderConfront) */
/* quelle carte est ouverte, lesquelles se voient, où en est la barre du pouce */
function cfSync() {
  const box = $('cfCards'); if (!box || !dataLoaded) return;
  const D = cfDone(), S = cfSeq(), H = cfRes.hard, stop = H.size > 0 && notExecuted();
  if (CF.open === null || (CF.open && CF.open !== 'life' && !S.includes(CF.open))) CF.open = S.find(k => !D[k]) || '';
  const bad = { fx: H.has('fx'), head: H.has('miss') || H.has('self'), loss: H.has('accept') };
  box.querySelectorAll('[data-cq]').forEach(el => {
    const k = el.dataset.cq, on = CF.open === k; el.classList.toggle('open', on); el.classList.toggle('done', !!D[k]); el.classList.toggle('bad', !!bad[k]);
    el.classList.toggle('hide', !(k === 'life' || S.includes(k)) || (stop && !D[k] && !bad[k])); el.querySelector('.cq-h').setAttribute('aria-expanded', on);
  });
  const selfOn = [...$('tSelfP').querySelectorAll('.chip.on')].map(b => selfTx(b));
  setHtml(box.querySelector('[data-cq-t=head]'), cfHead('head', [cfV('tAnsMiss') === 'yes' ? 'Je le prendrais quand même' : cfV('tAnsMiss') === 'no' ? 'Sans ça, je ne le prendrais pas' : '', selfOn.join(', ')].filter(Boolean).join(', ')));
  setHtml(box.querySelector('[data-cq-t=loss]'), cfHead('loss', [cfV('tAccept') === 'yes' ? (cfV('tAcceptAmt') ? `−${cfV('tAcceptAmt')} accepté` : 'Perte acceptée') : cfV('tAccept') === 'no' ? 'Perte refusée' : '', cfV('tPremortem')].filter(Boolean).join(' : ')));
  { const k = sfTk(fxGet('t')); setHtml($('cfTk'), k && k.me ? `Dans le ticket, tu as dit : <b>${esc(sfLbl.me(k.me))}</b>` : ''); }
  $('cfQ2').classList.toggle('hide', cfV('tAnsMiss') !== 'yes' && !H.has('self')); $('cfQ4').classList.toggle('hide', cfV('tAccept') !== 'yes' && !cfV('tPremortem'));
  $('cfLossNext').classList.toggle('hide', !D.loss || CF.open !== 'loss' || !notExecuted()); /* au-dessus du clavier : la barre du pouce se cache pendant la saisie */
  /* le miroir : quand tout ce qui compte est répondu, ou si c'est lui qui a fait tomber le verdict */
  const ready = D.fx && (!cfHeadOn() || D.head) && (!cfFull() || D.loss), mir = !notExecuted() || (ready && (!stop || H.has('honest')));
  $('cfMir').classList.toggle('hide', !mir || !cfV('tInstrument') || !cfV('tDirection')); $('cfHonest').classList.toggle('hide', !cfFull());
  $('workTest').classList.toggle('hide', notExecuted() && !stop && !ready && !cfRes.show);
  fpExcSync(cfRes.exc && !stop && ready); /* le cadre orange */
  CF.cur = CF.open;
}
/* ce qui reste dans la confrontation : nom de la carte suivante, ou '' (barre du pouce, ppSync) */
function cfNextCard() {
  if (!notExecuted() || cfRes.hard.size) return ''; const D = cfDone(), S = cfSeq().filter(k => k !== 'life'), left = S.filter(k => !D[k]); if (!left.length) return cfFull() && CF.open && !cfV('tHonest') ? 'mir' : '';
  const n = CF.open && !D[CF.open] && CF.open !== 'life' ? CF.open : cfNextOf(CF.open || '') || left[0]; return n === CF.open ? (left.find(k => k !== CF.open) || 'mir') : n;
}
$('cfCards').addEventListener('click', e => {
  CF.tap = Date.now(); const t = e.target.closest('[data-cq-t]');
  if (t) { ordVib(8); const k = t.dataset.cqT; if (CF.open === k) { CF.open = ''; cfSync(); } else cfGo(k); ppSoon(); return; }
}, true);
document.addEventListener('click', e => {
  if (e.target.closest('[data-cf-ok],[data-cf-fix]')) {
    const r = cfRead(), F = { ...fxGet('t'), ...fpRdF(r) }; F.seen = F.el.slice();
    if (F.tk && F.tk.n) { const k = F.tk.pl, ln = ['sr', 'flip', 'obl']; if (k && !F.el.includes(k) && !(ln.includes(k) && ln.some(x => F.el.includes(x)))) F.el.push(k); F.tk = { ...F.tk, n: 0 }; } /* son lieu dit dans le ticket s'ajoute à ce que l'appli a lu */
     if (r.tr) { F.tr = r.tr.v; F.trA = 1; } if (e.target.closest('[data-cf-turn]')) { F.tr = 'turn'; delete F.trA; } const fix = !!e.target.closest('[data-cf-fix]'); if (fix) CF.man = true;
    ordVib(8); fxWrite('t', F); fxRender('t'); if (fix) CF.open = 'fx'; else cfAfter('fx', false); FP_OPEN.t = fpEl(F).find(k => !fpOk(F, k)) || ''; if (FP_OPEN.t) fxRender('t'); fxAfter('t', document.querySelector('[data-fxh="t"]')); if (!fix) { if (FP_OPEN.t) fpSee(`[data-fpp=${FP_OPEN.t}]`); else if ($('fxTurn')) fxTurnSee(); else fpSee(F.tr === 'against' && !F.to ? '#fpTo' : '#fpPlay'); } return;
  }
  const et = e.target.closest('[data-fx-et]'); if (et) { ordVib(8); const was = cfDone(); $('scnChips').querySelector(`[data-sc=${et.dataset.fxEt}]`).click(); cfAfter('fx', was.fx); updatePrepareStatus(); fxTurnSee(); return; }
  const g = e.target.closest('[data-cf-go]'); if (g) { ordVib(8); if (g.dataset.cfGo[0] === '=') { prepGoto(g.dataset.cfGo.slice(1)); return; } const [s, k] = g.dataset.cfGo.split('|'); if (s === 'reason') prepGoto('raison écrite'); else if (s === 'test') cfGo(k); else setPTab(s, true); return; }
  if (e.target.closest('[data-cf-skip]')) { ordVib(12); saveTrade({ skip: 'risk' }); return; }
  if (e.target.closest('[data-cf-back]')) { const H = cfRes.hard; cfGo(H.has('fx') ? 'fx' : H.has('miss') || H.has('self') ? 'head' : H.has('accept') ? 'loss' : 'mir'); }
});
/* une carte vient d'être bouclée par la dernière touche : elle se replie, la suivante s'ouvre */
function cfAfter(k, was) { if (!was && cfDone()[k] && CF.open === k) { CF.open = k === 'life' ? '' : cfNextOf(k); CF.jump = CF.open || (cfFull() && !cfNextOf(k) ? 'mir' : 'bas'); } }

/* ---------- toi, dans ce cas : en R, les pires d'abord, trois lignes au plus ---------- */
function cfStats() {
  const done = trades.filter(isClosed), rows = [], add = (l, L) => { const S = fxStat(L); if (S.n >= 3 && Number.isFinite(S.r)) rows.push({ l, ...S }); };
  const F = fxGet('t'), c = fxCalc(F, false), D = done.filter(t => t.tFx).map(t => [t, fxParse(t.tFx), fxCalc(t.tFx, t.source === 'retro')]).filter(x => x[2] && x[2].done), pr = cfV('tProba');
  if (c && c.done) {
    if (!c.v2) add(c.n >= 3 ? '3 éléments ou plus' : c.n ? plur(c.n, 'élément') : 'Aucun élément', D.filter(x => Math.min(3, x[2].n) === Math.min(3, c.n)).map(x => x[0]));
    if (F.w) add(F.w === 'dec' ? 'Niveau décisif' : 'Niveau secondaire', D.filter(x => x[1].w === F.w).map(x => x[0]));
    if (F.tr === 'turn') add(FX_TW[F.et] || 'Retournement', D.filter(x => x[1].tr === 'turn' && fxEt(x[1]) === F.et).map(x => x[0]));
    else if (F.tr) add(fpNiv(F) ? 'Retour vers un niveau' : FX_TRN[F.tr].replace(/^./, x => x.toUpperCase()), D.filter(x => x[1].tr === F.tr && fpNiv(x[1]) === fpNiv(F)).map(x => x[0]));
  }
  if (c && c.v2 && c.done) { const V = D.filter(x => x[1].v === 2); if (FP_PLAY[F.play]) add(FP_PLAY[F.play], V.filter(x => x[1].play === F.play).map(x => x[0])); if (fpD(F, 'sr').n) add(`Support, ${FP_ORD[fpD(F, 'sr').n]} passage`, V.filter(x => (x[1].el || []).includes('sr') && fpD(x[1], 'sr').n === fpD(F, 'sr').n).map(x => x[0])); if (c.vd === 'o') add('Tes exceptions', V.filter(x => x[1].exc).map(x => x[0])); }
  else if (pr) add(`Avantage ${((PROBA[pr] || [])[1] || pr).replace(/^\S+\s/, m => /[a-zà-ÿ]/i.test(m) ? m : '').toLowerCase()}`, done.filter(t => t.tProba === pr));
  const a = acts[0]; if (a && actAge() <= cfgN('fresh')) { const st = isRed(a) ? 'hot' : stTense(a) ? 'tense' : 'calm'; add({ calm: 'Quand tu es calme', tense: 'Quand tu es tendu', hot: 'Quand tu es chaud' }[st], done.filter(t => stateOf(t) === st)); }
  if (riskContext(Date.now(), '').length) add('Juste après une perte ou une frustration', done.filter(t => riskContext(entryTs(t), t.id).length));
  [...$('tSelfP').querySelectorAll('.chip.on')].forEach(b => add(selfTx(b), done.filter(t => (t.tSelf || []).includes(b.dataset.self))));
  if (cfV('tInstrument') && sgn(cfV('tDirection'))) add(`${cfV('tInstrument')}, ${cfV('tDirection') === 'Achat' ? 'à l’achat' : 'à la vente'}`, done.filter(t => String(t.tInstrument || '').toUpperCase() === cfV('tInstrument').toUpperCase() && t.tDirection === cfV('tDirection')));
  if (!rows.length) return '';
  const T = rows.sort((x, y) => x.r - y.r).slice(0, 3), m = Math.max(1, ...T.map(r => Math.abs(r.r)));
  return `<h5>Toi, dans ce cas</h5>${T.map(r => `<div class="cs"><span>${esc(r.l)}<small>${plur(r.n, 'trade')}, ${r.win} % gagnants</small></span><i><u class="${r.r < 0 ? 'neg' : ''}" style="width:${Math.max(3, Math.round(50 * Math.abs(r.r) / m))}%"></u></i><b>${rR(r.r)}</b></div>`).join('')}`;
}

/* ---------- ta leçon devant un setup pareil (24/12, son accord) ----------
   Une seule, tirée de TES mots : la dernière fois au même endroit avec la même réaction du prix ; à défaut, au même endroit. Un trade où une règle a cédé passe avant.
   Rien de pareil = rien d'affiché (jamais une leçon au hasard). Avant, elle ne revenait que dans les situations à risque (sitLesson). */
function cfLesson(F) {
  const nk = L => L.map(k => k === 'hz' ? 'sr' : k), pl = nk(fxPl(F)).filter(k => k !== 'none'), re = fxRe(F); if (!pl.length) return null; let best = null;
  trades.forEach(t => {
    const x = isClosed(t) && idS(t.close && t.close.lesson); if (!x) return; const G = fxParse(t.tFx), same = G ? nk(fxPl(G)).filter(k => pl.includes(k)) : []; if (!same.length) return;
    const r = !!re && !['att', 'comp'].includes(re) && fxRe(G) === re, P = processScore(t), sc = (r ? 4 : 0) + (!P.pending && P.n < 5 ? 2 : 0), q = { t, x, sc, pl: same[0], re: r ? re : '' };
    if (!best || sc > best.sc || sc === best.sc && closedTs(t) > closedTs(best.t)) best = q;
  });
  return best;
}
function cfLessonHtml() {
  const F = fxGet('t'), c = fxCalc(F, false), L = c && c.done && notExecuted() ? cfLesson(F) : null; if (!L) return '';
  return `<div class="cf-les">${hmIc('book')}<div><small>La dernière fois, ${L.re ? `${esc(FX_NM[L.re])} sur ${esc(FX_NM[L.pl])}` : `au même endroit (${esc(FX_NM[L.pl])})`}</small><p>${hmNb(`« ${esc(L.x)} »`)}</p><button type="button" class="linkbtn" data-cf-les="${L.t.id}">Ta leçon du ${new Date(closedTs(L.t)).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })}, ${esc(L.t.tInstrument || '')} ${idArw(sgn(L.t.tDirection))}</button></div></div>`;
}
document.addEventListener('click', e => { const b = e.target.closest('[data-cf-les]'); if (b) { ordVib(8); go('journal'); showT(b.dataset.cfLes); } });

/* ---------- verdict : mêmes règles qu'avant ---------- */
function setCh(id, cls, html) { const el = $(id); if (!el) return; const k = cls + '|' + html; if (el.dataset.k === k) return; el.dataset.k = k; el.className = 'cf-ch' + (cls ? ' ' + cls : ''); el.innerHTML = html; }
var prepLines = []; /* remarques de la fiche (updatePrepareStatus) : dites dans le miroir, au lieu de la barre du pouce */
function renderConfront() {
  const v = cfV, isNew = notExecuted(), pr = v('tProba'), low = ['low', 'casino'].includes(pr), full = cfFull(), head = cfHeadOn();
  const a = acts[0], fresh = actAge() <= cfgN('fresh'), red = isRed(a), ctx = isNew ? riskContext(Date.now(), '') : [];
  const mn = ctx.length ? Math.round((Date.now() - ctx[0].ts) / 60000) : 0, ctxL = [...new Set(ctx.map(c => c.label))].join(' + ');
  const e = num(v('tEntryPlan')), st = num(v('tStop')), tp = num(v('tTarget')), F = fxGet('t'), fq = fxCalc(F, false);
  const rr = isTrailPlan() ? exitPlanOf({ tExitMode: v('tExitMode'), tTrailD: v('tTrailD'), tBeR: v('tBeR'), tTrailAt: v('tTrailAt') }).label.replace(/^\S+\s/, '') : [e, st, tp].every(Number.isFinite) && e !== st ? frN(Math.abs(tp - e) / Math.abs(e - st), 1).replace(',0', '') + ' R' : '';
  const loss = expectedLosses()[0] || num(v('tLoss')) || num(v('tRisk')), q = x => x ? `<b>${esc(x)}</b>` : '<b class="tc-bad">?</b>';
  const selfOn = [...$('tSelfP').querySelectorAll('.chip.on')], negOn = selfOn.filter(b => b.classList.contains('neg'));
  const rd = [], or = [], hard = new Set(), no = (k, t) => { hard.add(k); rd.push([t, k]); }, todo = (t, go) => or.push([t, go]);
  const lk = linkedIds().map(id => analyses.find(x => x.id === id)).filter(Boolean);
  { const iss = etIssue(); if (iss) todo(iss[2], 'read'); }
  if (lk.some(x => anaWarnings(x).some(([t]) => t === 'bad'))) todo('position contraire à ton idée de départ', 'uts');
  if (lk.some(x => x.aNextKind === 'wait' && anaAns(x.id) !== 'ok')) todo('ton idée disait d’attendre : est-ce arrivé ?', 'uts');
  /* le graphique */
  const aQ = v('tAnsQual');
  if (fq && fq.v2) { if (fq.done && fq.vd === 'r') (CF.fp || [{ v: 'x', t: 'Tu n’es nulle part' }]).filter(f => f.v === 'x').forEach(f => no('fx', f.t.toLowerCase())); else if (fq.done && fq.vd === 'o' && !fq.exc) todo('un fait contredit ton plan', 'exc'); else if (fq.done && fq.vd === 'w') todo('je vérifie tes lignes', 'test|fx'); }
  else if (fq && fq.done) { if (aQ !== 'yes') no('fx', `avantage ${{ mid: 'moyen', low: 'faible', casino: 'casino' }[fq.pr] || ''} : ${[!fq.n ? 'aucun élément' : fq.n < 3 ? plur(fq.n, 'élément') + ' seulement' + (fxFig(F) ? ' (figure + cassure = 1)' : '') : '', F.w === 'sec' ? 'niveau secondaire' : '', F.ut && !FX_BIG.slice(0, 4).includes(F.ut) ? `vu en ${F.ut} au plus` : '', F.tr === 'turn' && F.et === 'Anticipation' && ['H3', 'H4'].includes(F.ut) ? 'retournement sur le niveau, il faut W1 ou D1' : '', F.tr === 'against' ? 'contre la tendance' : F.tr === 'range' ? 'en range' : ''].filter(Boolean).join(', ')}`); }
  else if (!fq && aQ === 'no') no('fx', 'setup sous ton seuil de qualité');
  else if (!fq && aQ === 'yes' && pr && pr !== 'high') no('fx', 'qualité et avantage se contredisent');
  if (!aQ && full && !(fq && fq.v2 && fq.done)) todo('le graphique', 'test|fx');
  /* ta tête */
  const aM = v('tAnsMiss');
  setHtml($('cfQ1'), ctx.length ? `Il y a ${mn} min : ${esc(ctxL)}. Sans ça, tu prendrais <b>exactement</b> ce trade ?` : 'Si ta journée commençait maintenant, tu prendrais <b>exactement</b> ce trade ?');
  if (aM === 'no') { setCh('cfChMiss', 'bad', shock('miss', ['Alors ce trade n’est pas le tien : c’est la perte qui veut trader. Ferme la fiche.', 'Tu viens de le dire toi-même : sans ça, tu ne serais pas là. Ce n’est pas un trade, c’est une revanche. Ferme la fiche.', 'Ce n’est pas le marché qui t’appelle, c’est ce que tu as raté. Ferme la fiche avant qu’elle te coûte.'])); no('miss', 'tu ne le prendrais pas sans ce qui vient de se passer'); }
  else if (aM === 'yes' && ctx.length) { const t0 = cfPlanTs(), old = t0 > 0 && ctx.every(c => t0 < c.ts); setCh('cfChMiss', old ? 'ok' : 'warn', hmNb(old ? `Ton plan est écrit depuis ${cfHour(t0)}, avant ça. Tu peux le suivre.` : `${t0 > 0 ? 'Ton plan est né après. ' : ''}S’il tient sur le graphique seul, suis-le.`)); } /* « oui » est une vraie réponse : un fait ou un rappel, jamais un soupçon (28/12) */
  else setCh('cfChMiss', '', '');
  if (!aM && head) todo('ta tête', 'test|head');
  if (negOn.length) { const N = negOn.map(b => selfTx(b)).join(', '); setCh('cfChSelf', 'bad', `${esc(N)} : ${shock('self', ['ce trade n’est pas pour le marché, il est pour toi. Qu’est-ce que tu cherches vraiment à obtenir ?', 'c’est ton émotion qui tient la souris. Qu’est-ce que ce trade est censé réparer ?', 'tu l’as reconnu toi-même. Si tu entres maintenant, tu nourris ce moteur. C’est ce que tu veux ?'])}`); no('self', 'ce qui te pousse : ' + N.toLowerCase()); }
  else { setCh('cfChSelf', '', ''); if (!selfOn.length && head) todo('ce qui te pousse', 'test|head'); }
  /* si ça tourne mal */
  const aP = v('tAnsPlan'), holes = [['entrée', 'tEntryPlan'], ['stop', 'tStop'], ['objectif', 'tTarget'], ['lot', 'tLotPlan'], ['scénario', 'tAnticip']].filter(([, k]) => !v(k) && !(k === 'tTarget' && isTrailPlan())).map(([l]) => l);
  if (aP === 'yes' && holes.length) { setCh('cfChPlan', 'bad', `Il manque : ${esc(holes.join(', '))}. ${shock('plan', ['Oubli, incohérence, ou tu viens de te mentir ?', 'Distraction, ou tu voulais tellement entrer que tu as répondu sans vérifier ?', 'Simple oubli, ou une partie de toi a déjà décidé d’entrer ?'])}`); no('plan', 'plan incomplet : ' + holes.join(', ')); }
  else if (aP === 'no') { setCh('cfChPlan', 'warn', `Il manque encore : ${esc(holes.join(', '))}.`); todo('plan à compléter : ' + holes.join(', '), holes.includes('scénario') && holes.length === 1 ? 'read' : 'levels'); }
  else setCh('cfChPlan', aP === 'yes' ? 'ok' : '', aP === 'yes' ? 'Noté. Tu la retrouveras dans ton bilan, face à ce qui s’est vraiment passé.' : '');
  const aA = v('tAccept'), amt = v('tAcceptAmt'), exp = expectedLosses();
  if (aA === 'no') { setCh('cfChAccept', 'bad', 'Alors ce risque est trop gros pour toi aujourd’hui. Baisse le lot ou passe ton tour.'); no('accept', 'perte au stop refusée'); }
  else if (aA === 'yes') setCh('cfChAccept', 'ok', amt ? `−${esc(amt)} : c’est le prix de ce trade. Si le stop est touché, c’est fini pour ce scénario.` : 'Perte acceptée.');
  else if (!exp.length) setCh('cfChAccept', 'warn', 'Impossible de vérifier : renseigne entrée, stop et lot à l’étape Trade.');
  else if (amt) setCh('cfChAccept', 'bad', 'Ce n’est pas ce que tu risques. Faute de frappe, ou tu allais entrer sans savoir combien tu peux perdre ?');
  else setCh('cfChAccept', '', '');
  if ((!aA || !aP) && full) todo('si ça tourne mal', 'test|loss');
  /* le miroir */
  const reason = v('tReason'); if (reason.length < RAISON_MIN) todo(reason ? `raison trop courte : ${encore(RAISON_MIN - reason.length)}` : 'raison non écrite', 'reason');
  const h = v('tHonest');
  if (h === 'no') { setCh('cfChHonest', 'bad', shock('honest', ['Tu viens de l’admettre : tu te racontes une histoire. Qu’est-ce que tu ne veux pas voir ? Pas de position.', 'Tu le sais déjà, tu viens de l’écrire. Qu’est-ce que tu te caches ? Pas de position.', 'Une partie de toi sait que ce n’est pas honnête. Écoute-la : pas de position.'])); no('honest', 'tu reconnais ne pas être honnête avec toi'); }
  else if (h === 'half') { setCh('cfChHonest', 'warn', 'À moitié, c’est non. Qu’est-ce que tu te caches ? Relis le miroir.'); todo('honnêteté à moitié', 'test|mir'); }
  else setCh('cfChHonest', '', '');
  if (!h && full) todo('le miroir', 'test|mir');
  /* le moment */
  if (ctx.length && low) rd.push(['juste après une perte ou une frustration, avec un avantage faible', 'fx']);
  if (red) rd.push(['état chaud', '']);
  if (isNew && lossPauseLeft() > 0) rd.push([`pause après perte : encore ${lossPauseLeft()} min`, '']);
  if ((!a || !fresh) && sitLive(sitsNow({})).length) todo('ton état, là, maintenant', 'state');
  if (!pr && !(or.some(x => x[1] === 'test|fx'))) todo('le graphique', 'test|fx');

  cfTrack({ fx: !!(fq && fq.done && fq.pr !== 'high' && !fq.exc), miss: aM === 'no', self: negOn.length > 0, accept: aA === 'no', honest: h === 'no' || h === 'half' }, { fx: !!(fq && fq.done && fq.pr === 'high'), miss: aM === 'yes', self: !negOn.length && selfOn.length > 0, accept: aA === 'yes', honest: h === 'yes' });

  /* la phrase : tout remis bout à bout */
  const dirW = v('tDirection') === 'Achat' ? 'acheter' : v('tDirection') === 'Vente' ? 'vendre' : '', N = [], chg = (fxGet('t').chg || []), CN = { fx: 'le graphique', miss: 'ce qui vient de se passer', self: 'ce qui te pousse', accept: 'la perte', honest: 'ta franchise' };
  if (ctx.length) N.push(['bad', `Il y a ${mn} min : ${esc(ctxL)}.`]);
  if (a && fresh && stTense(a)) N.push([red ? 'bad' : 'warn', `Tu es ${red ? 'chaud' : 'tendu'} (relevé ${esc(ago(a.date))}).`]);
  const sel = selfOn.map(b => selfTx(b).toLowerCase()); if (sel.length && !negOn.length) N.push(['', `Ce qui te pousse : ${esc(sel.join(', ').replace('je suis mon plan', 'ton plan'))}.`]);
  lk.forEach(x => { const [tn, s] = paState(x), an = anaAns(x.id); if (tn === 'bad') N.push(['bad', `Ton idée : ${esc(s.toLowerCase())}.`]); else if (!an && isNew) N.push(['warn', 'Tu n’as pas revérifié ton idée.']); });
  if (!lk.length && isNew && !UTS.some(([k]) => (newPUT[k] || {}).trend)) N.push(['warn', 'Aucune tendance lue avant ce trade.']); /* la lecture est dans la fiche elle-même depuis le 24/12 : plus besoin d'une analyse à part */
  if (chg.length) N.push(['warn', `Tu as changé de réponse après un ${fq && fq.v2 ? 'feu orange ou rouge' : 'refus'} (${esc(chg.map(k => CN[k] || k).join(', '))}). Qu’est-ce qui a changé sur le marché ?`]);
  prepLines.forEach(([k, m]) => { if (!/^Séquence à risque|^Pause/.test(m)) N.push([k, esc(m)]); });
  setHtml($('cfMirror'), `<p>Tu t’apprêtes à ${q(dirW)} ${q([v('tLotPlan').replace('.', ','), Number(num(v('tLotPlan'))) > 1 ? 'lots' : 'lot'].filter(Boolean).join(' '))} de ${q(v('tInstrument'))} ${v('tEntryType') === 'Confirmation' ? 'après ton signal' : 'sur un niveau'}${F.tr === 'turn' ? ', pour un retournement' : fpNiv(F) ? ', pour un retour vers un niveau' : ''}. ${Number.isFinite(loss) ? `Tu risques ${q(fmM(+loss.toFixed(loss < 10 ? 2 : 0)) + ' ' + cuS())}` : `Ton risque : ${q('')}`} pour ${isTrailPlan() ? `sortir en ${q(rr)}` : `viser ${q(rr)}`}.</p>${reason.length >= 15 ? `<blockquote>« ${esc(reason)} »<small>Ça tiendrait devant un trader que tu respectes ?</small></blockquote>` : ''}${N.map(([k, t]) => `<p class="cm-n ${k}">${hmNb(t)}</p>`).join('')}`);
  { const s = cfStats(); setHtml($('cfStats'), s); $('cfStats').classList.toggle('hide', !s); }

  const tone = rd.length ? 'red' : or.length ? 'orange' : 'green', L = rd.length ? rd : or.filter(x => x[1] !== 'exc' && !/^test\|(?!mir)/.test(x[1]) && !(x[1] === 'test|mir' && x[0] === 'le miroir')); /* les cartes disent déjà ce qui leur manque */
  /* le reste de la fiche (stop, lot…) : dit ici, plus dans la barre du pouce */
  if (tone !== 'red' && isNew) prepTodo.forEach(l => { if (ppStepOf(l) !== 'test' && !/^relevé|^raison|^niveaux/.test(l)) L.push([ppShort(l) + ' à remplir', '=' + l]); });
  cfRes = { rd, or, tone, hard, show: tone === 'red' };
  const OA = typeof ordAvail === 'function' && ordAvail(), row = ([t, go]) => { const g = tone === 'red' ? (go === 'fx' ? 'test|fx' : go === 'accept' || go === 'plan' ? 'test|loss' : go === 'honest' ? 'test|mir' : go ? 'test|head' : '') : go; return `<${g ? `button type="button" data-cf-go="${esc(g)}"` : 'div'} class="vdt-r">${esc(t).replace(/^./, x => x.toUpperCase())}${g ? hmIc('go') : ''}</${g ? 'button' : 'div'}>`; };
  setHtml($('workTest'), !isNew ? '' : tone === 'green' && !L.length && fq && fq.exc ? fpExcOk() : tone === 'green' && !L.length ? `<div class="vdt ok"><i>${hmIc('plan')}</i><b>Feu vert</b><p>${v('tEntryType') === 'Anticipation' && OA ? 'Passe l’ordre : il attendra ton prix à ta place.' : F.tr === 'turn' && F.tn ? `Attends ton signal, sans le forcer : ${F.tn === 'fig' ? 'une bougie clôturée hors de la figure' : F.tn === 'brk' ? `le dernier ${dirW === 'vendre' ? 'creux' : 'sommet'} cassé` : dirW === 'vendre' ? 'un sommet plus bas' : 'un creux plus haut'}.` : 'Attends ton signal, sans le forcer.'}</p>${fq && fq.v2 ? (F.play === 'court' ? '<p class="vdt-c">Rebond court : tu sors à l’objectif, même si ça continue.</p>' : fpNiv(F) ? '<p class="vdt-c">Tu sors au niveau, même si ça continue.</p>' : '') + fpRows() + cfBefore() : ''}${F.tr === 'turn' && v('tEntryType') === 'Anticipation' ? '<p class="vdt-rp">Rien ne prouve encore le retournement. Si le niveau casse, tu sors.</p>' : ''}${fwLine(fwGoK(), ($('tId').value || 'n') + '|' + v('tInstrument') + v('tDirection') + todayKey())}</div>`
    : tone === 'red' && fq && fq.v2 && hard.has('fx') && hard.size === 1 && rd.length === rd.filter(x => x[1] === 'fx').length ? fpRed()
    : tone === 'red' ? `<div class="vdt bad"><i>${hmIc('stop')}</i><b>Ne prends pas ce trade</b>${L.map(row).join('')}${hard.size ? `<button type="button" class="vdt-go" data-cf-skip>Je ne la prends pas</button><small>Elle reste dans ton Journal, avec les « pas prises ».</small>` : ''}</div>`
    : fq && fq.vd === 'w' && !L.length ? `<div class="vdt wait">${fpRows(['w'])}</div>`
    : L.length ? `<div class="vdt warn"><b>Avant de passer l’ordre</b>${L.map(row).join('')}</div>` : '');
  cfRes.exc = isNew && tone !== 'red' && !!(fq && fq.v2 && fq.done && fq.vd === 'o' && !fq.exc);
  setHtml($('cfLes'), cfLessonHtml()); cfSync();
  /* un refus vient de tomber : on montre le verdict ; sinon la carte suivante */
  const fell = hard.size > (CF.nh || 0) && Date.now() - CF.tap < 1500 && pTab === 'test'; CF.nh = hard.size;
  if (fell) { CF.jump = ''; setTimeout(() => { const z = $('workTest').getBoundingClientRect(), d = z.bottom - (bottomObstacle() - 14); if (d > 0) scrollTo({ top: scrollY + d, behavior: 'smooth' }); }, 60); }
  else if (CF.jump) { const j = CF.jump; CF.jump = ''; if (j === 'bas') cfEnd(); else cfGo(j, false); }
  return tone === 'green';
}
/* feu vert : ce plan existe depuis quand ? Un fait, qui répond à « est-ce ma perte qui parle ? » (28/12 : la peur d'agir est un ennemi aussi) */
const cfPlanTs = () => { const old = trades.find(x => x.id === $('tId').value); return thinkTs(old && old.created ? toTs(old.created) : window.__prepOpenedAt || 0, linkedIds(), cfV('tInstrument')); };
const cfHour = t => (dayOf(t) === todayKey() ? '' : new Date(t).toLocaleDateString('fr-FR', { weekday: 'long' }) + ' ') + new Date(t).toLocaleTimeString('fr-FR', { hour: 'numeric', minute: '2-digit' }).replace(':', ' h ');
function cfBefore() {
  const t0 = cfPlanTs(), now = Date.now(), P = dayPlan(), osr = P && P.obst === 'dare' && P.parade ? `<p class="vdt-c">« ${esc(P.parade)} »</p>` : ''; /* il a écrit ce matin que son piège, c'est de ne pas oser : ses mots, au feu vert */
  if (!(t0 > 0) || now - t0 < 3 * 6e4) return osr;
  const h = dayOf(t0) === todayKey() ? 'à ' + cfHour(t0) : ago(t0), L = trades.filter(t => isClosed(t) && isLossT(t) && now - closedTs(t) <= (Number(settings.recMin) || 120) * 6e4).sort((a, b) => closedTs(b) - closedTs(a))[0], T = trades.filter(t => isExec(t) && dayOf(execTsOf(t)) === todayKey()).sort((a, b) => execTsOf(a) - execTsOf(b))[0];
  return fpRow({ v: 'ok', t: `Plan écrit ${h}`, s: L ? (t0 < closedTs(L) ? 'avant ta dernière perte : elle n’y change rien' : '') : T && t0 < execTsOf(T) ? 'avant ta première position du jour' : '' }) + osr;
}
/* une réponse passée de « non » à « oui » après un refus : gardée dans la fiche et redite dans le miroir (rien n'est bloqué) */
function cfTrack(bad, good) {
  const form = $('tId').value; if (CF.form !== form) { CF.form = form; CF.bad = null; }
  if (CF.bad && Date.now() - CF.tap < 1500) { const L = Object.keys(bad).filter(k => CF.bad[k] && good[k]); if (L.length) { const F = fxGet('t'); F.chg = [...new Set([...(F.chg || []), ...L])]; $('tFx').value = JSON.stringify(F); const h = document.querySelector('[data-fxh="t"]'); if (h) h.dataset.sig = fxSig('t'); saveDraftT(); } }
  const was = CF.bad || {}; CF.bad = {}; Object.keys(bad).forEach(k => { CF.bad[k] = bad[k] || (was[k] && !good[k]); });
}
$('cfLossNext').onclick = () => { if (document.activeElement) document.activeElement.blur(); ordVib(8); const k = cfNextOf('loss'); if (k && k !== 'life') { cfGo(k); return; } CF.open = ''; cfSync(); cfGo('mir'); ppSync(); };
$('tAcceptAmt').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); if (!$('cfQ4').classList.contains('hide')) $('tPremortem').focus(); else e.target.blur(); } });
$('tReason').addEventListener('input', updatePrepareStatus);
$('tConfirm').addEventListener('input', updatePrepareStatus); $('tConfirm').addEventListener('input', renderEtInfo); /* le message signal / niveau suit ce que tu écris, sans bouger le champ */
/* « Suivant » de la barre du pouce : si la carte ouverte n'est pas finie, il montre ce qui manque au lieu d'avancer */
function cfStep(k) {
  const D = cfDone(), o = CF.open;
  if (o && o !== 'life' && !D[o]) { const c = document.querySelector(`#cfCards [data-cq="${o}"]`), z = o === 'head' ? (cfV('tAnsMiss') ? $('cfQ2') : c.querySelector('.cfq')) : o === 'loss' ? (cfV('tAccept') ? $('cfQ4') : c.querySelector('.cfq')) : c.querySelector('.fb') || [...c.querySelectorAll('.fq')].pop(); ordVib([10, 40, 10]); z.scrollIntoView({ block: 'center', behavior: 'smooth' }); ppFlash(z); return; }
  if (k === 'mir') { CF.open = ''; cfSync(); cfGo('mir'); } else cfGo(k); ppSync();
}
