/* ==========================================================================
   CONFRONTATION (refonte du 23/12) : une carte ouverte à la fois, du plus objectif au plus intime.
   1. LE GRAPHIQUE    ce que l'appli voit sur tes traits, tu confirmes ou tu corriges (33-lecture-graphique.js)
   2. TON TEMPS DE VIE   ce trade va-t-il t'encombrer la tête ? (jamais bloquant)
   3. TA TÊTE         sans ce qui vient de se passer, le prendrais-tu ? qu'est-ce qui te pousse ?
   4. SI ÇA TOURNE MAL   combien, et pourquoi
   5. LE MIROIR       tout remis bout à bout, tes chiffres dans le même cas, puis « franchement ? »
   Version courte (contexte calme, avantage fort) : 1, 2, 5. Le verdict tombe au premier refus : inutile de répondre à la suite.
   Les RÈGLES de blocage n'ont pas changé (rd = refus, or = incomplet, feu vert = ni l'un ni l'autre).
   ========================================================================== */
var CF = { open: null, cur: '', skip: false, bad: null, form: null, man: false, tap: 0, was: '' };
function cfReset() { Object.assign(CF, { open: null, cur: '', skip: false, bad: null, man: false, was: '', nh: 0 }); }
const CF_N = { fx: 'Le graphique', life: 'Ton temps de vie', head: 'Ta tête', loss: 'Si ça tourne mal', mir: 'Le miroir' };
const cfV = k => $(k).value.trim();
/* OÙ tu es (neuf lieux, tous lus sur le prix), puis ce que le prix y FAIT : numéro du passage + réaction. Aucun indicateur. */
const FX_PLC = ['sr', 'hz', 'obl', 'canal', 'tri', 'zone', 'ext', 'psy', 'gap'];
const FX_RT = [['att', 'Il arrive', 'pas de réaction'], ['rej', 'Il rejette', ''], ['cas', 'Il casse', ''], ['ret', 'Il casse et revient', ''], ['faux', 'Fausse cassure', ''], ['comp', 'Il se resserre', '']], FX_PT = [['1', '1ᵉʳ'], ['2', '2ᵉ'], ['3', '3ᵉ'], ['4', '4ᵉ et +']];
const FX_LB = { sr: ['Support ou résistance', 'touché 2 fois ou plus'], hz: ['Niveau', 'peu ou pas touché'], obl: ['Oblique', 'ligne de tendance'], canal: ['Canal', 'un des bords'], tri: ['Triangle', 'un des bords'], zone: ['Zone de départ', 'd’un grand mouvement'], ext: ['Plus haut ou plus bas', 'hier, semaine'], psy: ['Prix rond', ''], gap: ['Gap', 'trou de cotation'], ind: ['Autre', ''] };
const FX_NM = { sr: 'S/R', hz: 'niveau', obl: 'oblique', canal: 'canal', tri: 'triangle', zone: 'zone de départ', ext: 'plus haut / plus bas', psy: 'prix rond', gap: 'gap', ind: 'autre', p3: '3ᵉ passage', rej: 'rejet', cas: 'cassure', ret: 'cassure puis retour', faux: 'fausse cassure', none: 'rien' };
const FX_TRN = { with: 'avec la tendance', range: 'en range', against: 'contre la tendance' };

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
  const n = c && c.done ? { casino: 1, low: 2, mid: 3, high: 4 }[c.pr] : 0; if (!n) return '';
  return `<span class="fs f${n}">${[1, 2, 3, 4].map(i => `<i class="${i <= n ? 'on' : ''}"></i>`).join('')}<b>${{ 1: 'Casino', 2: 'Faible', 3: 'Moyenne', 4: 'Forte' }[n]}</b></span>`;
}
const fxShort = F => (F.el || []).map(k => FX_NM[k] + (k === 'sr' && Number(F.srN) > 1 ? ' ×' + F.srN : '')).join(', ');

function fxHtml(p) {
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
      <div class="fb"><button type="button" class="go" data-cf-ok>C’est bien ça</button><button type="button" data-cf-fix>Corriger</button></div>`;
  } else {
    const Q = [
      [() => q('Où es-tu ?', [...FX_PLC, ...(el.includes('ind') ? ['ind'] : [])].map(elTile).join(''), 'g3', 'plusieurs possibles') + fxSrRow(F) + (pl.length && !none ? '' : `<button type="button" data-fxel="none" class="f0${none ? ' on' : ''}">Nulle part, au milieu</button>`), () => pl.length],
      ...(none ? [] : [[() => q('Que fait le prix ?', FX_PT.map(([v, l]) => `<button type="button" data-fxk="ps" data-fxv="${v}" class="ft sm${ps === v ? ' on' : ''}"><b>${l}</b></button>`).join(''), 'g4', 'le combientième passage sur ce niveau') + `<div class="fg g3">${FX_RT.map(([v, l, sb]) => `<button type="button" data-fxk="re" data-fxv="${v}" class="ft elt re${re === v ? ' on' : ''}"><span class="fxi">${FX_ICON[v]}</span><b>${l}</b>${sb ? `<small>${sb}</small>` : ''}</button>`).join('')}</div>` + fxExpect(p, F, ps, re, exec, rd), () => (ps && re) || (F.w && F.ut)]]),
      ...(none ? [] : [[() => q('Quel poids a ce niveau ?', FX_UT.map(u => `<button type="button" data-fxk="ut" data-fxv="${u}" class="ft sm${F.ut === u ? ' on' : ''}"><b>${u}</b></button>`).join(''), 'g6', 'la plus grande UT où il se voit') + `<div class="fg g2">${tile('w', 'dec', 'Décisif', 'grande UT, déjà testé')}${tile('w', 'sec', 'Secondaire', 'petite UT, ou peu testé')}</div>`, () => F.w && F.ut]]),
      [() => q('Par rapport à la grande tendance, tu es…', tile('tr', 'with', 'Avec elle') + tile('tr', 'range', 'En range') + tile('tr', 'against', 'Contre elle', '', 1), 'g3') + (rd && rd.tr ? `<p class="fn${F.tr && F.tr !== rd.tr.v ? ' warn' : ''}">${F.tr && F.tr !== rd.tr.v ? `À l’étape Marché, tu lis ${rd.tr.ut} en ${{ up: 'hausse', down: 'baisse', range: 'range' }[rd.tr.t]}. Laquelle de tes deux réponses est fausse ?` : `D’après ta lecture ${rd.tr.ut}.`}</p>` : ''), () => F.tr],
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
/* quatre duels : la question en cours en grand, les réponses données en lignes qu'on peut rouvrir */
const FX_LQ = { q: ['Ce trade, c’est…', [['good', 'Un bon trade'], ['dk', 'Je ne sais pas', 1], ['pol', 'De la pollution', 1]]], t: ['Pendant qu’il vit, je…', [['calm', 'Ferme l’écran'], ['watch', 'Le surveille sans arrêt', 1]]], s: ['S’il touche mon stop, ma soirée…', [['ok', 'Reste bonne'], ['rum', 'Est gâchée', 1]]], r: ['Si je le laisse passer, demain je serai…', [['frust', 'Frustré'], ['relief', 'Soulagé', 1]]] };
function fxLife(p, F, exec) {
  const ks = Object.keys(FX_LQ).filter(k => !exec || k !== 'r'), cur = ks.find(k => !F[k]), pn = fxPolN(F);
  const h = ks.map(k => {
    const [l, O] = FX_LQ[k], on = O.find(o => o[0] === F[k]);
    if (on) return `<button type="button" class="fr" data-fxk="${k}" data-fxv="${on[0]}"><span>${l.replace(/…$/, '')}</span><b class="${on[2] ? 'bad' : 'ok'}">${on[1].toLowerCase()}</b></button>`;
    return k === cur ? `<div class="fq"><h5>${l}</h5><div class="fg g${O.length}">${O.map(o => `<button type="button" data-fxk="${k}" data-fxv="${o[0]}" class="ft big"><b>${o[1]}</b></button>`).join('')}</div></div>` : '';
  }).join('');
  const all = !cur, end = pn ? `<div class="fu bad"><p><b>${pn} signa${pn > 1 ? 'ux' : 'l'} de pollution.</b> ${exec ? '' : 'Ce trade te coûtera du temps de vie, même gagnant.'}</p>${exec ? '' : '<button type="button" data-fx-skip>Je ne la prends pas</button>'}</div>` : '';
  return { h: h + end + (exec ? fxPolMirror() : cur && !CF.skip ? '<button type="button" class="cq-s" data-cf-pass>Passer, ce n’est pas obligatoire</button>' : ''), s: all ? (pn ? `${pn} signa${pn > 1 ? 'ux' : 'l'} de pollution` : 'Bon pour ta tête : stop et objectif posés, puis loin de l’écran') : pn ? `${pn} signa${pn > 1 ? 'ux' : 'l'} de pollution` : '', dots: `<span class="fd">${ks.map(k => { const o = FX_LQ[k][1].find(x => x[0] === F[k]); return `<i class="${!o ? '' : o[2] ? 'bad' : 'ok'}"></i>`; }).join('')}</span>` };
}
/* après coup : cite tes raisons, une par ligne */
function fxReasons(F) {
  const rs = F.rs || [], rsN = fxRsN(F);
  return `<div class="fxrs"><div class="fxrs-h"><span><b>Cite tes raisons</b>, de tête, une par ligne</span> <span class="fxrs-n ${rsN >= 2 ? 'ok' : 'bad'}" data-fxrsn>${rsN}</span></div>
    ${[0, 1, 2].map(i => { const r = rs[i] || {}, show = i === 0 || String((rs[i - 1] || {}).txt || '').trim().length >= 3 || r.txt; return `<div class="fx-r${show ? '' : ' hide'}" data-fxrow="${i}"><div class="fx-rk">${FX_RK.filter(([k]) => ['trend', 'sig'].includes(k) || (F.el || []).includes(k) || rs.some(x => x && x.k === k)).map(([k]) => `<button type="button" data-fxri="${i}" data-fxrk="${k}" class="${r.k === k ? 'on' : ''}"><span class="fxi sm">${FX_ICON[k]}</span> ${({ trend: 'Tendance', sig: 'Signal' }[k] || FX_NM[k]).replace(/^./, x => x.toUpperCase())}</button>`).join('')}</div><input data-fxrt="${i}" value="${esc(r.txt || '')}" placeholder="${i ? 'Une autre ?' : 'Ma raison n°1'}" autocomplete="off"></div>`; }).join('')}
    <div class="fq"><h5>Mon invalidation, au moment de cliquer</h5><input data-fxinv value="${esc(F.inv || '')}" placeholder="Un prix ou une phrase (vide = aucune)" autocomplete="off"></div></div>`;
}

/* ---------- les cartes ---------- */
const cfHead = (k, s, right) => `<i class="cq-i"></i><span><b>${CF_N[k]}</b><small>${esc(s || '')}</small></span>${right || ''}${hmIc('down')}`;
function cfCard(k, s, body, right) { return `<div class="cq" data-cq="${k}"><button type="button" class="cq-h" data-cq-t="${k}">${cfHead(k, s, right)}</button><div class="cq-b">${body}</div></div>`; }
function cfDone() {
  const F = fxGet('t'), c = fxCalc(F, false);
  return { fx: !!(c && c.done), life: FX_POL.every(([k]) => F[k]) || CF.skip, head: !!cfV('tAnsMiss') && !!$('tSelfP').querySelector('.chip.on'), loss: !!cfV('tAccept') && cfV('tPremortem').length >= 10 };
}
const cfFull = () => !lastFx || lastFx.full;
const cfSeq = () => cfFull() ? ['fx', 'life', 'head', 'loss'] : ['fx', 'life'];
const cfNextOf = k => { const D = cfDone(), S = cfSeq(), i = S.indexOf(k); return S.slice(i + 1).find(x => !D[x]) || S.find(x => !D[x]) || ''; };
/* carte où se règle un point manquant */
const cfCardOf = l => /réponse 1/.test(l) ? 'head' : /réponse [35]/.test(l) ? 'loss' : /honnêteté/.test(l) ? 'mir' : 'fx';
function cfGo(k, open) {
  if (k !== 'mir' && open !== false) CF.open = k; cfSync();
  requestAnimationFrame(() => { const el = k === 'mir' ? $('cfMir') : document.querySelector(`#cfCards [data-cq="${k}"]`); if (!el || !el.offsetParent) return; const t = $('pTabs').getBoundingClientRect(), y = el.getBoundingClientRect().top - (t.top + t.height) - 6; if (Math.abs(y) > 4) scrollTo({ top: scrollY + y, behavior: 'smooth' }); });
}
var cfRes = { rd: [], or: [], tone: 'orange', hard: new Set() }; /* dernier verdict calculé (renderConfront) */
/* quelle carte est ouverte, lesquelles se voient, où en est la barre du pouce */
function cfSync() {
  const box = $('cfCards'); if (!box || !dataLoaded) return;
  const D = cfDone(), S = cfSeq(), H = cfRes.hard, stop = H.size > 0 && notExecuted();
  if (CF.open === null || (CF.open && !S.includes(CF.open))) CF.open = S.find(k => !D[k]) || '';
  const bad = { fx: H.has('fx'), head: H.has('miss') || H.has('self'), loss: H.has('accept') };
  box.querySelectorAll('[data-cq]').forEach(el => {
    const k = el.dataset.cq, on = CF.open === k; el.classList.toggle('open', on); el.classList.toggle('done', !!D[k]); el.classList.toggle('bad', !!bad[k]);
    el.classList.toggle('hide', !S.includes(k) || (stop && !D[k] && !bad[k])); el.querySelector('.cq-h').setAttribute('aria-expanded', on);
  });
  const selfOn = [...$('tSelfP').querySelectorAll('.chip.on')].map(b => b.textContent.replace(/^\S+\s/, ''));
  setHtml(box.querySelector('[data-cq-t=head]'), cfHead('head', [cfV('tAnsMiss') === 'yes' ? 'Je le prendrais quand même' : cfV('tAnsMiss') === 'no' ? 'Sans ça, je ne le prendrais pas' : '', selfOn.join(', ')].filter(Boolean).join(', ')));
  setHtml(box.querySelector('[data-cq-t=loss]'), cfHead('loss', [cfV('tAccept') === 'yes' ? (cfV('tAcceptAmt') ? `−${cfV('tAcceptAmt')} accepté` : 'Perte acceptée') : cfV('tAccept') === 'no' ? 'Perte refusée' : '', cfV('tPremortem')].filter(Boolean).join(' : ')));
  $('cfQ2').classList.toggle('hide', cfV('tAnsMiss') !== 'yes' && !H.has('self')); $('cfQ4').classList.toggle('hide', cfV('tAccept') !== 'yes' && !cfV('tPremortem'));
  $('cfLossNext').classList.toggle('hide', !D.loss || CF.open !== 'loss' || !notExecuted()); /* au-dessus du clavier : la barre du pouce se cache pendant la saisie */
  /* le miroir : quand tout ce qui compte est répondu, ou si c'est lui qui a fait tomber le verdict */
  const ready = D.fx && (!cfFull() || (D.head && D.loss)), mir = !notExecuted() || (ready && (!stop || H.has('honest')));
  $('cfMir').classList.toggle('hide', !mir || !cfV('tInstrument') || !cfV('tDirection')); $('cfHonest').classList.toggle('hide', !cfFull());
  $('workTest').classList.toggle('hide', notExecuted() && !stop && !ready && !cfRes.show);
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
  if (e.target.closest('[data-cf-pass]')) { ordVib(8); CF.skip = true; CF.open = cfNextOf('life'); cfSync(); if (CF.open) cfGo(CF.open); else cfGo('mir'); ppSoon(); }
}, true);
document.addEventListener('click', e => {
  if (e.target.closest('[data-cf-ok],[data-cf-fix]')) {
    const r = cfRead(), F = { ...fxGet('t'), ...r.F, seen: r.F.el.slice() }; if (r.tr) { F.tr = r.tr.v; F.trA = 1; } const fix = !!e.target.closest('[data-cf-fix]'); if (fix) CF.man = true;
    ordVib(8); fxWrite('t', F); fxRender('t'); if (fix) CF.open = 'fx'; else cfAfter('fx', false); fxAfter('t', document.querySelector('[data-fxh="t"]')); return;
  }
  const g = e.target.closest('[data-cf-go]'); if (g) { ordVib(8); if (g.dataset.cfGo[0] === '=') { prepGoto(g.dataset.cfGo.slice(1)); return; } const [s, k] = g.dataset.cfGo.split('|'); if (s === 'reason') prepGoto('raison écrite'); else if (s === 'test') cfGo(k); else setPTab(s, true); return; }
  if (e.target.closest('[data-cf-skip]')) { ordVib(12); saveTrade({ skip: 'risk' }); return; }
  if (e.target.closest('[data-cf-back]')) { const H = cfRes.hard; cfGo(H.has('fx') ? 'fx' : H.has('miss') || H.has('self') ? 'head' : H.has('accept') ? 'loss' : 'mir'); }
});
/* une carte vient d'être bouclée par la dernière touche : elle se replie, la suivante s'ouvre */
function cfAfter(k, was) { if (!was && cfDone()[k] && CF.open === k) { CF.open = cfNextOf(k); CF.jump = CF.open || 'mir'; } }

/* ---------- toi, dans ce cas : en R, les pires d'abord, trois lignes au plus ---------- */
function cfStats() {
  const done = trades.filter(isClosed), rows = [], add = (l, L) => { const S = fxStat(L); if (S.n >= 3 && Number.isFinite(S.r)) rows.push({ l, ...S }); };
  const F = fxGet('t'), c = fxCalc(F, false), D = done.filter(t => t.tFx).map(t => [t, fxParse(t.tFx), fxCalc(t.tFx, t.source === 'retro')]).filter(x => x[2] && x[2].done), pr = cfV('tProba');
  if (c && c.done) {
    add(c.n >= 3 ? '3 éléments ou plus' : c.n ? plur(c.n, 'élément') : 'Aucun élément', D.filter(x => Math.min(3, x[2].n) === Math.min(3, c.n)).map(x => x[0]));
    if (F.w) add(F.w === 'dec' ? 'Niveau décisif' : 'Niveau secondaire', D.filter(x => x[1].w === F.w).map(x => x[0]));
    if (F.tr) add(FX_TRN[F.tr].replace(/^./, x => x.toUpperCase()), D.filter(x => x[1].tr === F.tr).map(x => x[0]));
  }
  if (pr) add(`Avantage ${((PROBA[pr] || [])[1] || pr).replace(/^\S+\s/, m => /[a-zà-ÿ]/i.test(m) ? m : '').toLowerCase()}`, done.filter(t => t.tProba === pr));
  const a = acts[0]; if (a && actAge() <= cfgN('fresh')) { const st = isRed(a) ? 'hot' : stTense(a) ? 'tense' : 'calm'; add({ calm: 'Quand tu es calme', tense: 'Quand tu es tendu', hot: 'Quand tu es chaud' }[st], done.filter(t => stateOf(t) === st)); }
  if (riskContext(Date.now(), '').length) add('Juste après une perte ou une frustration', done.filter(t => riskContext(entryTs(t), t.id).length));
  [...$('tSelfP').querySelectorAll('.chip.on')].forEach(b => add(b.textContent.replace(/^\S+\s/, ''), done.filter(t => (t.tSelf || []).includes(b.dataset.self))));
  if (cfV('tInstrument') && sgn(cfV('tDirection'))) add(`${cfV('tInstrument')}, ${cfV('tDirection') === 'Achat' ? 'à l’achat' : 'à la vente'}`, done.filter(t => String(t.tInstrument || '').toUpperCase() === cfV('tInstrument').toUpperCase() && t.tDirection === cfV('tDirection')));
  if (!rows.length) return '';
  const T = rows.sort((x, y) => x.r - y.r).slice(0, 3), m = Math.max(1, ...T.map(r => Math.abs(r.r)));
  return `<h5>Toi, dans ce cas</h5>${T.map(r => `<div class="cs"><span>${esc(r.l)}<small>${plur(r.n, 'trade')}, ${r.win} % gagnants</small></span><i><u class="${r.r < 0 ? 'neg' : ''}" style="width:${Math.max(3, Math.round(50 * Math.abs(r.r) / m))}%"></u></i><b>${rR(r.r)}</b></div>`).join('')}`;
}

/* ---------- ta leçon devant un setup pareil (24/12, son accord) ----------
   Une seule, tirée de TES mots : la dernière fois au même endroit avec la même réaction du prix ; à défaut, au même endroit. Un trade où une règle a cédé passe avant.
   Rien de pareil = rien d'affiché (jamais une leçon au hasard). Avant, elle ne revenait que dans les situations à risque (sitLesson). */
function cfLesson(F) {
  const pl = fxPl(F).filter(k => k !== 'none'), re = fxRe(F); if (!pl.length) return null; let best = null;
  trades.forEach(t => {
    const x = isClosed(t) && idS(t.close && t.close.lesson); if (!x) return; const G = fxParse(t.tFx), same = G ? fxPl(G).filter(k => pl.includes(k)) : []; if (!same.length) return;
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
  const v = cfV, isNew = notExecuted(), pr = v('tProba'), low = ['low', 'casino'].includes(pr), full = cfFull();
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
  if (fq && fq.done) { if (aQ !== 'yes') no('fx', `avantage ${{ mid: 'moyen', low: 'faible', casino: 'casino' }[fq.pr] || ''} : ${[!fq.n ? 'aucun élément' : fq.n < 3 ? plur(fq.n, 'élément') + ' seulement' : '', F.w === 'sec' ? 'niveau secondaire' : '', F.ut && !FX_BIG.slice(0, 4).includes(F.ut) ? `vu en ${F.ut} au plus` : '', F.tr === 'against' ? 'contre la tendance' : F.tr === 'range' ? 'en range' : ''].filter(Boolean).join(', ')}`); }
  else if (!fq && aQ === 'no') no('fx', 'setup sous ton seuil de qualité');
  else if (!fq && aQ === 'yes' && pr && pr !== 'high') no('fx', 'qualité et avantage se contredisent');
  if (!aQ && full) todo('le graphique', 'test|fx');
  /* ta tête */
  const aM = v('tAnsMiss');
  setHtml($('cfQ1'), ctx.length ? `Il y a ${mn} min : ${esc(ctxL)}. Sans ça, tu prendrais <b>exactement</b> ce trade ?` : 'Si ta journée commençait maintenant, sans perte ni occasion ratée, tu prendrais <b>exactement</b> ce trade ?');
  if (aM === 'no') { setCh('cfChMiss', 'bad', shock('miss', ['Alors ce trade n’est pas le tien : c’est la perte qui veut trader. Ferme la fiche.', 'Tu viens de le dire toi-même : sans ça, tu ne serais pas là. Ce n’est pas un trade, c’est une revanche. Ferme la fiche.', 'Ce n’est pas le marché qui t’appelle, c’est ce que tu as raté. Ferme la fiche avant qu’elle te coûte.'])); no('miss', 'tu ne le prendrais pas sans ce qui vient de se passer'); }
  else if (aM === 'yes' && ctx.length) setCh('cfChMiss', 'warn', 'C’est exactement ce que répond quelqu’un qui veut se refaire. Tu es sûr ?');
  else setCh('cfChMiss', '', '');
  if (!aM && full) todo('ta tête', 'test|head');
  if (negOn.length) { const N = negOn.map(b => b.textContent.replace(/^\S+\s/, '')).join(', '); setCh('cfChSelf', 'bad', `${esc(N)} : ${shock('self', ['ce trade n’est pas pour le marché, il est pour toi. Qu’est-ce que tu cherches vraiment à obtenir ?', 'c’est ton émotion qui tient la souris. Qu’est-ce que ce trade est censé réparer ?', 'tu l’as reconnu toi-même. Si tu entres maintenant, tu nourris ce moteur. C’est ce que tu veux ?'])}`); no('self', 'ce qui te pousse : ' + N.toLowerCase()); }
  else { setCh('cfChSelf', '', ''); if (!selfOn.length && full) todo('ce qui te pousse', 'test|head'); }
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
  const reason = v('tReason'); if (reason.length < 15) todo('raison non écrite', 'reason');
  const h = v('tHonest');
  if (h === 'no') { setCh('cfChHonest', 'bad', shock('honest', ['Tu viens de l’admettre : tu te racontes une histoire. Qu’est-ce que tu ne veux pas voir ? Pas de position.', 'Tu le sais déjà, tu viens de l’écrire. Qu’est-ce que tu te caches ? Pas de position.', 'Une partie de toi sait que ce n’est pas honnête. Écoute-la : pas de position.'])); no('honest', 'tu reconnais ne pas être honnête avec toi'); }
  else if (h === 'half') { setCh('cfChHonest', 'warn', 'À moitié, c’est non. Qu’est-ce que tu te caches ? Relis le miroir.'); todo('honnêteté à moitié', 'test|mir'); }
  else setCh('cfChHonest', '', '');
  if (!h && full) todo('le miroir', 'test|mir');
  /* le moment */
  if (ctx.length && low) rd.push(['juste après une perte ou une frustration, avec un avantage faible', 'fx']);
  if (red) rd.push(['état chaud', '']);
  if (isNew && lossPauseLeft() > 0) rd.push([`pause après perte : encore ${lossPauseLeft()} min`, '']);
  if ((!a || !fresh) && sitsNow({}).length) todo('ton état, là, maintenant', 'state');
  if (!pr && !(or.some(x => x[1] === 'test|fx'))) todo('le graphique', 'test|fx');

  cfTrack({ fx: !!(fq && fq.done && fq.pr !== 'high'), miss: aM === 'no', self: negOn.length > 0, accept: aA === 'no', honest: h === 'no' || h === 'half' }, { fx: !!(fq && fq.done && fq.pr === 'high'), miss: aM === 'yes', self: !negOn.length && selfOn.length > 0, accept: aA === 'yes', honest: h === 'yes' });

  /* la phrase : tout remis bout à bout */
  const dirW = v('tDirection') === 'Achat' ? 'acheter' : v('tDirection') === 'Vente' ? 'vendre' : '', N = [], chg = (fxGet('t').chg || []), CN = { fx: 'le graphique', miss: 'ce qui vient de se passer', self: 'ce qui te pousse', accept: 'la perte', honest: 'ta franchise' };
  if (ctx.length) N.push(['bad', `Il y a ${mn} min : ${esc(ctxL)}.`]);
  if (a && fresh && stTense(a)) N.push([red ? 'bad' : 'warn', `Tu es ${red ? 'chaud' : 'tendu'} (relevé ${esc(ago(a.date))}).`]);
  const sel = selfOn.map(b => b.textContent.replace(/^\S+\s/, '').toLowerCase()); if (sel.length && !negOn.length) N.push(['', `Ce qui te pousse : ${esc(sel.join(', ').replace('je suis mon plan', 'ton plan'))}.`]);
  lk.forEach(x => { const [tn, s] = paState(x), an = anaAns(x.id); if (tn === 'bad') N.push(['bad', `Ton idée : ${esc(s.toLowerCase())}.`]); else if (!an && isNew) N.push(['warn', 'Tu n’as pas revérifié ton idée.']); });
  if (!lk.length && isNew && !UTS.some(([k]) => (newPUT[k] || {}).trend)) N.push(['warn', 'Aucune tendance lue avant ce trade.']); /* la lecture est dans la fiche elle-même depuis le 24/12 : plus besoin d'une analyse à part */
  if (chg.length) N.push(['warn', `Tu as changé d’avis après un refus (${esc(chg.map(k => CN[k] || k).join(', '))}). Qu’est-ce qui a changé sur le marché ?`]);
  prepLines.forEach(([k, m]) => { if (!/^Séquence à risque|^Pause/.test(m)) N.push([k, esc(m)]); });
  setHtml($('cfMirror'), `<p>Tu t’apprêtes à ${q(dirW)} ${q([v('tLotPlan').replace('.', ','), Number(num(v('tLotPlan'))) > 1 ? 'lots' : 'lot'].filter(Boolean).join(' '))} de ${q(v('tInstrument'))} ${v('tEntryType') === 'Confirmation' ? 'après ton signal' : 'sur un niveau'}. ${Number.isFinite(loss) ? `Tu risques ${q(fmM(+loss.toFixed(loss < 10 ? 2 : 0)) + ' €')}` : `Ton risque : ${q('')}`} pour ${isTrailPlan() ? `sortir en ${q(rr)}` : `viser ${q(rr)}`}.</p>${reason.length >= 15 ? `<blockquote>« ${esc(reason)} »<small>Ça tiendrait devant un trader que tu respectes ?</small></blockquote>` : ''}${N.map(([k, t]) => `<p class="cm-n ${k}">${hmNb(t)}</p>`).join('')}`);
  { const s = cfStats(); setHtml($('cfStats'), s); $('cfStats').classList.toggle('hide', !s); }

  const tone = rd.length ? 'red' : or.length ? 'orange' : 'green', L = rd.length ? rd : or.filter(x => !/^test\|(?!mir)/.test(x[1]) && !(x[1] === 'test|mir' && x[0] === 'le miroir')); /* les cartes disent déjà ce qui leur manque */
  /* le reste de la fiche (stop, lot…) : dit ici, plus dans la barre du pouce */
  if (tone !== 'red' && isNew) prepTodo.forEach(l => { if (ppStepOf(l) !== 'test' && !/^relevé|^raison|^niveaux/.test(l)) L.push([ppShort(l) + ' à remplir', '=' + l]); });
  cfRes = { rd, or, tone, hard, show: tone === 'red' };
  const OA = typeof ordAvail === 'function' && ordAvail(), row = ([t, go]) => { const g = tone === 'red' ? (go === 'fx' ? 'test|fx' : go === 'accept' || go === 'plan' ? 'test|loss' : go === 'honest' ? 'test|mir' : go ? 'test|head' : '') : go; return `<${g ? `button type="button" data-cf-go="${esc(g)}"` : 'div'} class="vdt-r">${esc(t).replace(/^./, x => x.toUpperCase())}${g ? hmIc('go') : ''}</${g ? 'button' : 'div'}>`; };
  setHtml($('workTest'), !isNew ? '' : tone === 'green' && !L.length ? `<div class="vdt ok"><i>${hmIc('plan')}</i><b>Feu vert</b><p>${v('tEntryType') === 'Anticipation' && OA ? 'Passe l’ordre : il attendra ton prix à ta place.' : 'Attends ton signal, sans le forcer.'}</p>${fwLine(fwGoK(), ($('tId').value || 'n') + '|' + v('tInstrument') + v('tDirection') + todayKey())}</div>`
    : tone === 'red' ? `<div class="vdt bad"><i>${hmIc('stop')}</i><b>Ne prends pas ce trade</b>${L.map(row).join('')}${hard.size ? `<button type="button" class="vdt-go" data-cf-skip>Je ne la prends pas</button><small>Elle reste dans ton Journal, avec les « pas prises ».</small>` : ''}</div>`
    : L.length ? `<div class="vdt warn"><b>Avant de passer l’ordre</b>${L.map(row).join('')}</div>` : '');
  setHtml($('cfLes'), cfLessonHtml()); cfSync();
  /* un refus vient de tomber : on montre le verdict ; sinon la carte suivante */
  const fell = hard.size > (CF.nh || 0) && Date.now() - CF.tap < 1500 && pTab === 'test'; CF.nh = hard.size;
  if (fell) { CF.jump = ''; setTimeout(() => { const z = $('workTest').getBoundingClientRect(), d = z.bottom - (bottomObstacle() - 14); if (d > 0) scrollTo({ top: scrollY + d, behavior: 'smooth' }); }, 60); }
  else if (CF.jump) { const j = CF.jump; CF.jump = ''; cfGo(j, false); }
  return tone === 'green';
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
$('tConfirm').addEventListener('input', renderEtInfo); /* le message signal / niveau suit ce que tu écris, sans bouger le champ */
/* « Suivant » de la barre du pouce : si la carte ouverte n'est pas finie, il montre ce qui manque au lieu d'avancer */
function cfStep(k) {
  const D = cfDone(), o = CF.open;
  if (o && o !== 'life' && !D[o]) { const c = document.querySelector(`#cfCards [data-cq="${o}"]`), z = o === 'head' ? (cfV('tAnsMiss') ? $('cfQ2') : c.querySelector('.cfq')) : o === 'loss' ? (cfV('tAccept') ? $('cfQ4') : c.querySelector('.cfq')) : c.querySelector('.fb') || [...c.querySelectorAll('.fq')].pop(); ordVib([10, 40, 10]); z.scrollIntoView({ block: 'center', behavior: 'smooth' }); ppFlash(z); return; }
  if (o === 'life' && !D.life) CF.skip = true;
  if (k === 'mir') { CF.open = ''; cfSync(); cfGo('mir'); } else cfGo(k); ppSync();
}
