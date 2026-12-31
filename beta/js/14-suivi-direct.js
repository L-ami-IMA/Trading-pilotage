/* ==========================================================================
   SUIVI EN DIRECT DES POSITIONS OUVERTES
   Même cœur partout (Accueil, fiche) : où est mon stop, ce que je viens de faire.
   Les positions hors app ajoutent le volet comportement : c'est là que l'impulsion a le plus de chances d'être aux commandes.
   ========================================================================== */
/* état du stop : risque ouvert, break even, ou profit verrouillé (en R du risque initial) */
function stopState(t) {
  const d = sgn(t.tDirection), e = num(t.tEntryActual), s = num(t.tStop), s0 = num(stop0(t));
  if (!d || !Number.isFinite(e) || !Number.isFinite(s)) return { k: 'unk', tone: 'warn', label: '⚠ Stop non renseigné' };
  const risk0 = Number.isFinite(s0) && s0 !== e ? Math.abs(e - s0) : NaN, lock = d * (s - e), r = lock / risk0;
  if (Math.abs(lock) <= Math.abs(e) * 1e-9 + 1e-9) return { k: 'be', tone: 'ok', label: '🔒 À break even', r: 0 };
  if (lock > 0) return { k: 'lock', tone: 'ok', label: `🛡 Profit sécurisé${Number.isFinite(r) ? ' ' + rR(r) : ''}`, r };
  return { k: 'open', tone: '', label: `⛔ Risque ouvert${Number.isFinite(r) ? ' ' + rR(r) : ''}`, r };
}
/* break even / stop en gain : uniquement des gestes qui protègent. Éloigner passe par « Stop déplacé » et sa confrontation. */
function secureStopPatch(t, kind, px) {
  const d = sgn(t.tDirection), e = num(t.tEntryActual), cur = num(t.tStop), nowIso = new Date().toISOString();
  const to = kind === 'be' ? String(t.tEntryActual || '').trim() : String(px ?? '').trim(), target = num(to);
  if (!d || !Number.isFinite(e)) return { err: 'Entrée ou direction manquante.' };
  if (!Number.isFinite(target)) return { err: 'Indique le prix de ton nouveau stop.' };
  if (kind === 'lock' && d * (target - e) <= 0) return { err: 'Ce stop n’est pas en gain : il doit être au-delà de ton entrée.' };
  if (Number.isFinite(cur) && Math.abs(target - cur) <= Math.abs(cur) * 1e-9) return { err: 'C’est déjà ton stop actuel.' };
  if (Number.isFinite(cur) && d * (target - cur) < 0) return { err: kind === 'be' ? 'Ton stop protège déjà plus que le break even.' : 'Moins protecteur que ton stop actuel : ce serait l’éloigner. Utilise « Stop déplacé ».' };
  const patch = { tStop: to, tLatent: 'profit', tSecure: kind, stopInit: t.stopInit || t.snapshot?.fields?.tStop || t.tStop, ...stopLogPatch(t, to, nowIso, 'gestion') };
  const st = stopState({ ...t, ...patch });
  return { patch, st, label: `${kind === 'be' ? '🔒 Stop à break even' : '🛡 Stop en gain'} : ${t.tStop || '—'} → ${to}${st.k === 'lock' && Number.isFinite(st.r) ? ` (${sg(st.r)} R sécurisés)` : ''}` };
}
var LV_STATES = [['calm', '😌 Calme', 3, 1, 'ok'], ['tense', '😬 Tendu', 6, 5, 'warn'], ['hot', '🔥 Chaud', 8, 7, 'bad']];
var URGES = [['hold', '🧘 Rien, je laisse travailler', 'pos'], ['cut', '✂️ Couper maintenant', 'neg'], ['widen', '↘ Éloigner le stop', 'neg'], ['add', '➕ Renforcer', 'neg'], ['tp', '🎯 Déplacer mon TP', 'neg']];
function urgeReply(k, t) {
  const plan = t ? planInvalidation(t) : '';
  return {
    hold: ['ok', 'C’est le plan. Ne rien faire, c’est le travail.'],
    cut: ['warn', shock('u-cut', ['Couper hors plan : qu’est-ce qui a changé dans le marché, pas dans ton ventre ? Si rien, laisse ton stop et ton TP travailler.', 'Ton stop est ta limite, ton TP ton objectif. Entre les deux, c’est la peur qui veut sortir. Fait de marché ou émotion ?', 'Si tu n’avais pas ouvert l’appli maintenant, cette position irait au bout toute seule. Laisse-la faire.', 'Dis ce que le graphique a changé depuis ton entrée. Un fait, pas une impression.', 'Tu veux sortir de la position, ou sortir de l’inconfort ? Il passera avant elle.'])],
    widen: ['bad', shock('u-widen', ['Éloigner le stop, c’est accepter de perdre plus que prévu. Le marché a changé, ou c’est toi ?', 'Ton stop a été posé à froid. Qui décide maintenant : ton plan ou ta peur ? Si le scénario a besoin de plus de marge, il est invalidé : clôture.', 'Ce que tu ajoutes au stop, tu l’ajoutes à la perte. Rien d’autre ne change.', 'Si tu n’étais pas dedans, tu entrerais ici avec ce stop ? Alors laisse-le où il est.']) + (plan ? ` Ton invalidation : « ${plan} ».` : '')],
    add: ['bad', shock('u-add', ['Renforcer une position qui ne t’a rien prouvé ? Ton plan en prévoyait-il un, avec son risque ?', 'L’envie de charger, c’est souvent l’ego ou la récupération. Chiffre le risque total avant de toucher quoi que ce soit.', 'Deux entrées sur une idée fausse font deux pertes. La première a-t-elle prouvé quelque chose ?', 'Si le prix va dans ton sens, tu gagnes déjà. S’il va contre toi, pourquoi en remettre ?'])],
    tp: ['warn', 'Rapprocher ton TP par peur, ou l’éloigner par cupidité ? Ton objectif a été fixé à froid : il reste ta référence.']
  }[k] || ['', ''];
}
const selfgList = () => SELFG;
function lastEvt(t) { const e = (t.events || []).filter(x => !/^Saisie|^Fiche|^Préparation/.test(x.label)).slice(-1)[0]; return e ? `${esc(e.label.length > 70 ? e.label.slice(0, 68) + '…' : e.label)} · ${esc(ago(e.date))}` : ''; }
/* « Comportement maintenant » = des relevés datés (t.tMoments).
   Chaque toucher s'ajoute au MOMENT PRÉSENT, enregistré tout de suite ; retoucher une bulle allumée l'annule.
   Après 3 min sans toucher, le moment se ferme : les bulles se remettent à zéro pour le prochain relevé,
   rien du passé n'est pré-sélectionné, et le moment rejoint la frise. */
var MOMENT_MS = 3 * 6e4;
const curMoment = t => { const m = (t.tMoments || []).at(-1); return m && Date.now() - toTs(m.last || m.at) < MOMENT_MS ? m : null; };
const sgLbl = k => (selfgList().find(x => x[0] === k) || [k, k])[1];
const urLbl = k => (URGES.find(x => x[0] === k) || [k, k])[1];
const moTone = m => m.st === 'hot' || (m.u || []).some(k => k !== 'hold') ? 'bad' : m.st === 'tense' ? 'warn' : m.st === 'calm' || (m.u || []).includes('hold') ? 'ok' : '';
/* icônes au trait du relevé ; les libellés d'origine (avec leur dessin) restent dans l'historique des fiches */
const MO_I = {
  calm: '<circle cx="12" cy="12" r="8.5"/><path d="M8 10.300c.6-.8 1.700-.8 2.300 0M13.700 10.300c.6-.8 1.700-.8 2.300 0M8.500 14c1.800 2.200 5.200 2.200 7 0"/>',
  tense: '<circle cx="12" cy="12" r="8.5"/><path d="M8.800 9.800v.4M15.200 9.800v.4M8.500 15.200l1.750-1.400 1.750 1.400 1.750-1.400 1.750 1.400"/>',
  hot: '<path d="M12 21.500c-4 0-6.700-2.700-6.700-6.400 0-4.600 4.200-6.100 4.700-12.100 3.700 2 5 4.700 4.900 7.300.9-.5 1.500-1.300 1.700-2.300 1.500 1.800 2.100 4.100 2.100 7.100 0 3.700-2.700 6.400-6.700 6.400Z"/>',
  greed: '<circle cx="12" cy="12" r="8.5"/><path d="M15.300 8.700a4.300 4.300 0 1 0 0 6.600M6.800 10.900h6M6.800 13.100h5.500"/>',
  ego: '<path d="M5.500 18.500 4 8l4.500 3.500L12 5l3.500 6.500L20 8l-1.500 10.500Z"/>',
  fear: '<path d="m3 7 6 6 4-4 8 9M15 18h6v-6"/>',
  hope: '<path d="M2.500 18.500h19M6.500 18.500a5.500 5.500 0 0 1 11 0M12 4.500V8M4.200 10l2.300 2M19.800 10l-2.300 2"/>',
  stubborn: '<path d="M3.500 5h17v14h-17ZM3.500 9.700h17M3.500 14.300h17M12 5v4.700M8 9.700v4.600M16 9.700v4.600M12 14.300V19"/>',
  panic: '<path d="M13.500 2.500 5 13.500h6l-1.500 8 9-11.500h-6Z"/>',
  impatience: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7v5l3.500 2"/>',
  discipline: '<path d="M12 3 5 5.800v5.700c0 4.500 3 7.600 7 9.500 4-1.900 7-5 7-9.500V5.800ZM8.800 11.800l2.300 2.300 4.100-4.300"/>',
  cool: '<path d="M12 3v18M4.200 7.500l15.600 9M19.800 7.500l-15.600 9M9.500 4.500 12 7l2.500-2.500M9.500 19.500 12 17l2.500 2.500"/>',
  patience: '<path d="M6.500 2.500h11M6.500 21.500h11M7.500 2.500c0 5 9 5.500 9 9.500s-9 4.500-9 9.500M16.500 2.500c0 5-9 5.500-9 9.500s9 4.500 9 9.500"/>',
  hold: '<circle cx="12" cy="12" r="8.5"/><path d="M9.700 8.800v6.400M14.300 8.800v6.400"/>',
  cut: '<circle cx="6" cy="6.500" r="2.700"/><circle cx="6" cy="17.500" r="2.700"/><path d="M8.300 8 20.500 17M8.300 16 20.500 7"/>',
  widen: '<path d="M4 4.500h16M12 8.500v11M7.500 15l4.500 4.500 4.500-4.500"/>',
  add: '<path d="M12 5v14M5 12h14"/>',
  tp: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4"/><path d="M12 1.500v4M12 18.500v4M1.500 12h4M18.500 12h4"/>',
  pulse: '<path d="M2.500 12.500h4.500l2.500-7 4.500 13 2.500-6h5"/>'
};
const moIc = k => `<svg class="hm-ic" viewBox="0 0 24 24" aria-hidden="true">${MO_I[k] || ''}</svg>`;
const moTxt = l => String(l).replace(/^[^\wÀ-ÿ]+/, '');
const moHead = (t, l, opt = '') => `<summary>${moIc('pulse')}<b>${l}</b>${opt && !(t.tMoments || []).length ? `<small>${opt}</small>` : ''}${momentStrip({ tMoments: (t.tMoments || []).slice(-5) })}${(n => n > 2 ? `<small aria-label="${n} relevés">${n}</small>` : n ? `<small>${plur(n, 'relevé')}</small>` : '')((t.tMoments || []).length)}${hmIc('down')}</summary>`;
function momentTxt(m) { const S = LV_STATES.find(x => x[0] === m.st); return [S ? moTxt(S[1]) : '', ...(m.d || []).map(k => moTxt(sgLbl(k))), ...(m.u || []).map(k => 'envie : ' + moTxt(urLbl(k)).toLowerCase())].filter(Boolean).join(', ') || '—'; }
function momentStrip(t) {
  const M = (t.tMoments || []).slice(-14); if (!M.length) return '';
  return `<span class="mo-strip" title="tes relevés pendant la position">${M.map(m => `<i class="${moTone(m)}"></i>`).join('')}</span>`;
}
const moTop = (t, cm) => !cm ? 'Touche ce qui est vrai : c’est noté aussitôt' : moDone(t, cm) ? '<b>Relevé complet</b>, il se referme seul' : `<b>Relevé en cours</b>, il se ferme dans ${Math.max(1, Math.ceil((MOMENT_MS - (Date.now() - toTs(cm.last || cm.at))) / 6e4))} min`;
function livePsyHtml(t) {
  const cm = curMoment(t), M = t.tMoments || [], past = (cm ? M.slice(0, -1) : M).slice().reverse();
  const b = (act, k, l, tn, on) => `<button type="button" class="mo-b ${tn}${on ? ' on' : ''}" data-lv-act="${act}" data-v="${k}" aria-pressed="${!!on}">${moIc(k)}<span>${esc(moTxt(l).replace('mon TP', 'mon\u00a0TP'))}</span></button>`;
  const has = (arr, k) => !!cm && (arr || []).includes(k), D = selfgList(), dr = (k, l, c) => b('drive', k, l, c === 'pos' ? 'ok' : 'warn', has(cm && cm.d, k)), ms = k => `<div class="lv-msg" data-mo="${k}"></div>`;
  const row = m => `<div class="mo-row ${moTone(m)}"><span>${esc(ago(m.at))}</span><b>${esc(momentTxt(m))}</b></div>`;
  /* la réponse s'écrit sous la rangée touchée : rien ne bouge au-dessus du doigt */
  return `<div class="mo">
    <p class="mo-top${cm ? ' live' : ''}">${moTop(t, cm)}</p>
    <div class="mo-g st">${LV_STATES.map(([k, l, , , tn]) => b('state', k, l, tn, !!cm && cm.st === k)).join('')}</div>${ms('state')}
    <h4>Ce qui me pilote</h4>
    <div class="mo-g dr">${D.filter(x => x[2] !== 'pos').map(x => dr(...x)).join('')}</div>
    <div class="mo-g dp">${D.filter(x => x[2] === 'pos').map(x => dr(...x)).join('')}</div>${ms('drive')}
    <h4>J’ai envie de</h4>
    <div class="mo-g ur">${URGES.map(([k, l, c]) => b('urge', k, l, c === 'pos' ? 'ok' : 'bad', has(cm && cm.u, k))).join('')}</div>${ms('urge')}
    ${past.length ? `<div class="mo-tl"><h4>Avant</h4>${past.slice(0, 3).map(row).join('')}${past.length > 3 ? `<details class="mo-more"><summary>${past.length - 3 > 1 ? `Les ${past.length - 3} plus anciens` : 'Le plus ancien'}</summary>${past.slice(3).map(row).join('')}</details>` : ''}</div>` : ''}
  </div>`;
}
/* ce qu'un toucher change dans le moment présent (ou en ouvre un) ; garde aussi les champs historiques pour les statistiques */
function momentPatch(t0, kind, k) {
  const nowIso = new Date().toISOString(), M = (t0.tMoments || []).map(m => ({ ...m, d: [...(m.d || [])], u: [...(m.u || [])] }));
  let cm = M.at(-1); if (!cm || Date.now() - toTs(cm.last || cm.at) >= MOMENT_MS) { cm = { at: nowIso, st: '', d: [], u: [] }; M.push(cm); }
  cm.last = nowIso;
  const patch = { tMoments: M }; let label, undo = false, act = null;
  if (kind === 'state') {
    undo = cm.st === k; cm.st = undo ? '' : k;
    const S = LV_STATES.find(x => x[0] === k);
    label = undo ? `État retiré du relevé : ${S[1]}` : `État pendant la position : ${S[1]}`;
    if (!undo) { patch.tLiveState = { k, at: nowIso }; act = [S[2], S[3]]; }
  } else if (kind === 'drive') {
    undo = cm.d.includes(k); cm.d = undo ? cm.d.filter(x => x !== k) : [...cm.d, k];
    const all = new Set(t0.tSelfG || []); if (undo) { if (!M.some(m => m !== cm && (m.d || []).includes(k))) all.delete(k); } else all.add(k);
    patch.tSelfG = [...all];
    label = undo ? `Retiré du relevé : ${sgLbl(k)}` : `Ce qui me pilote : ${sgLbl(k)}`;
  } else {
    undo = cm.u.includes(k); cm.u = undo ? cm.u.filter(x => x !== k) : [...cm.u, k];
    const U = [...(t0.tUrges || [])];
    if (undo) { const i = U.map(x => x.k).lastIndexOf(k); if (i >= 0 && toTs(U[i].at) >= toTs(cm.at) - 1000) U.splice(i, 1); } else U.push({ at: nowIso, k });
    patch.tUrges = U;
    label = undo ? `Envie retirée du relevé : ${urLbl(k)}` : `Envie : ${urLbl(k)}`;
  }
  if (!cm.st && !cm.d.length && !cm.u.length) { M.pop(); }  /* relevé vidé : il disparaît */
  return { patch, ev: { date: nowIso, label }, undo, act };
}
/* LE BOUTON S'ALLUME SOUS LE DOIGT (31/12, « ça se met en gris, ça attend un moment et passe en vert »). Avant : enregistrer, refaire TOUS les écrans, puis allumer.
   Et deux touchers rapprochés partaient de la même fiche : seul le dernier restait. Maintenant, dans l'ordre :
   1. la fiche en mémoire et le bouton, tout de suite ; 2. l'écriture, une à la fois, qui ramasse les touchers arrivés entre-temps ; 3. les autres écrans, une fois le doigt au repos.
   Écriture refusée = la fiche revient à ce qui est vraiment enregistré, et l'appli le dit : jamais un bouton vert pour rien. */
const MO = { p: {}, busy: false, t: 0, msg: null, act: Promise.resolve(), shut: {}, done: {}, on: {}, touch: 0 };
const moHas = (t, e) => (t.events || []).some(x => x.date === e.date && x.label === e.label), moAdd = (id, q) => { const n = MO.p[id]; MO.p[id] = n ? { patch: { ...q.patch, ...n.patch }, evs: [...q.evs, ...n.evs] } : q; };
function momentTap(t0, kind, k, msg) {
  const { patch, ev, undo, act } = momentPatch(t0, kind, k), q = MO.p[t0.id], u = { ...t0, ...patch, events: [...(t0.events || []), ev], updated: ev.date };
  MO.p[t0.id] = { patch: { ...(q ? q.patch : {}), ...patch }, evs: [...(q ? q.evs : []), ev] }; upsert(trades, u);
  try { navigator.vibrate?.(12); } catch (e) { /* pas de vibreur : sans importance */ }
  MO.msg = undo || !msg ? null : { id: u.id, k: kind, tone: msg[0], html: msg[1] }; moShow(u); moSay(); momentSave(); moLater(u.id);
  if (act) MO.act = MO.act.then(() => new Promise(r => setTimeout(r, 60))).then(() => quickAct(...act, true)).then(moSay).catch(() => { });
}
/* LE VOLET SE REFERME SEUL (31/12, 12 h 19, « quand j'ai fini, ça ne ferme pas ») : il l'annonçait sans jamais le faire.
   · Les trois questions répondues = fini : il se referme après le temps de lire la réponse (4 s au moins, plus si elle est longue), compté depuis le dernier toucher. Une fois par relevé complété : rouvert exprès, il reste ouvert.
   · Sinon, 3 min après le dernier toucher, comme il le dit. Ouvert sans rien toucher : il reste ouvert.
   · Jamais doigt posé, ni sous un graphique. Refermé (par lui ou seul), un redessin de l'écran ne le rouvre pas (`MO.shut`). */
const moDone = (t, m) => !!(m && m.st && (m.d || []).length && (m.u || []).length) && MO.done[t.id] !== m.last;
const moOpen = t => { const m = curMoment(t); return !!m && MO.shut[t.id] !== m.at; };
const MO_D = 'details.lv-psy,details.mg-mo-d', moId = D => (D.closest('[data-lv]') || D.querySelector('[data-lv]') || { dataset: {} }).dataset.lv;
function moTick() {
  if (document.hidden || CV.on || OR.hold || hmDown || MO.down) return;
  document.querySelectorAll(MO_D).forEach(D => {
    if (!D.open || D._shut) return; const m = D.querySelector('.mo'), id = moId(D), t = id && trades.find(x => x.id === id); if (!m || !t || !m.offsetParent) return;
    const cm = curMoment(t); if (!cm) { if (MO.on[id]) moShut(D, t); return; } MO.on[id] = 1;
    const say = MO.msg && MO.msg.id === id ? MO.msg.html.length : 0;
    if (moDone(t, cm) && Date.now() - Math.max(toTs(cm.last), MO.touch) >= Math.max(4000, 2500 + say * 60)) { MO.done[id] = cm.last; moShut(D, t); return; }
    liveSet(m.querySelector('.mo-top'), moTop(t, cm));
  });
}
function moShut(D, t) {
  const m = D.querySelector('.mo'), cm = curMoment(t), lim = revealTop() + 8, r = D.getBoundingClientRect(), hors = r.bottom < lim || r.top > innerHeight; MO.shut[t.id] = cm ? cm.at : ''; delete MO.on[t.id]; D._shut = true;
  const fin = () => {
    D._shut = false; if (MO.msg && MO.msg.id === t.id) MO.msg = null; const ref = hors && r.bottom < lim ? document.elementFromPoint(innerWidth / 2, innerHeight / 2) : null, y0 = ref && ref.getBoundingClientRect().top;
    D.open = false; const now = trades.find(x => x.id === t.id); if (now) moShow(now); if (!D.isConnected) return;
    if (ref) { const d = ref.getBoundingClientRect().top - y0; if (Math.abs(d) > 1) scrollBy(0, d); } /* il est plus bas dans la page : ce qu'il lit ne bouge pas */
    else if (!hors) { const y = D.getBoundingClientRect().top; if (y < lim) scrollBy({ top: y - lim, behavior: 'smooth' }); } /* son titre reste sous ses yeux */
  };
  if (hors || meStill()) { fin(); return; }
  m.style.overflow = 'hidden'; const A = m.animate([{ height: m.offsetHeight + 'px', opacity: 1 }, { height: '0px', opacity: 0 }], { duration: 260, easing: 'ease-in-out' }); A.onfinish = A.oncancel = () => { m.style.overflow = ''; fin(); };
}
setInterval(moTick, 1000);
/* ouvert de sa main : un relevé fini ailleurs (Accueil, puis fiche) ne le referme pas sous ses yeux */
document.addEventListener('click', e => { const s = e.target.closest && e.target.closest('summary'), D = s && s.parentElement; if (D && D.matches(MO_D) && !D.open) delete MO.on[moId(D)]; }, true);
['pointerdown', 'pointerup', 'pointercancel'].forEach(n => document.addEventListener(n, e => { MO.down = n === 'pointerdown' ? !!(e.target.closest && e.target.closest(MO_D)) : false; if (MO.down || n !== 'pointerdown') MO.touch = Date.now(); }, { capture: true, passive: true }));
document.addEventListener('toggle', e => { const D = e.target; if (!D.matches || !D.matches(MO_D) || !D.isConnected) return; const id = moId(D), t = trades.find(x => x.id === id), cm = t && curMoment(t); if (D.open) delete MO.shut[id]; else if (cm) MO.shut[id] = cm.at; }, true);
async function momentSave() {
  if (MO.busy) return; MO.busy = true;
  try {
    for (let id; (id = Object.keys(MO.p)[0]);) {
      const q = MO.p[id], cur = trades.find(x => x.id === id); delete MO.p[id]; if (!cur) continue;
      const miss = q.evs.filter(e => !moHas(cur, e)), rec = miss.length ? { ...cur, ...q.patch, events: [...(cur.events || []), ...miss], updated: new Date().toISOString() } : cur; if (rec !== cur) upsert(trades, rec);
      try { await dbPut('trades', rec); } catch (err) {
        delete MO.p[id]; if (MO.msg && MO.msg.id === id) MO.msg = null; const old = await dbGet('trades', id).catch(() => null); if (old) { upsert(trades, old); moShow(old); } moSay(); toast('Pas enregistré : ' + err.message, true); continue;
      }
      const now = trades.find(x => x.id === id); if (now && q.evs.some(e => !moHas(now, e))) moAdd(id, q); /* une synchro cTrader a remis la fiche d'avant pendant l'écriture : ces touchers sont reposés dessus */
    }
  } finally { MO.busy = false; }
}
/* le volet seul, valeurs changées sur place (`livePatch`, 26) */
function moShow(t) {
  document.querySelectorAll(`[data-lv="${CSS.escape(t.id)}"] .mo`).forEach(m => {
    m.querySelectorAll('.lv-msg').forEach(x => { if (x.firstChild) x.innerHTML = ''; });
    const D = m.closest('details'), put = (el, h) => { if (!el) return; const T = document.createElement('template'); T.innerHTML = h.trim(); const n = T.content.firstElementChild; if (liveSame(el, n)) livePatch(el, n); else el.replaceWith(n); };
    if (D && D.classList.contains('lv-psy')) put(D.querySelector(':scope>summary'), moHead(t, 'Comportement maintenant')); put(m, livePsyHtml(t));
  });
}
const moSay = () => { const M = MO.msg; if (M) document.querySelectorAll(`[data-lv="${CSS.escape(M.id)}"]`).forEach(c => { if (c.querySelector('.mo')) lvMsg(c, M.tone, M.html, M.k); }); };
function moLater(id) {
  clearTimeout(MO.t); MO.t = setTimeout(() => {
    if (MO.busy || hmDown || OR.hold) { moLater(id); return; }
    renderAll(); const t = trades.find(x => x.id === id); if (t) moShow(t); moSay(); if (window.__lvAfter) window.__lvAfter(id);
  }, 900);
}
const isLiveT = t => !!String(t.tEntryActual || '').trim() && !isClosed(t);
/* gestes de la fiche : allumés selon l'état réel de la position */
function cpChipsHtml(t) {
  const st = stopState(t), part = Number(t.tPart) > 0 || t.tSecure === 'part';
  const LK = typeof opLinked === 'function' && opLinked(t);
  const c0 = (k, cls, on, l) => `<button type="button" class="chip ${cls}${on ? ' on' : ''}" data-cp="${k}">${l}${on ? ' ✓' : ''}</button>`;
  const c = c0;
  if (LK) return `<button type="button" class="chip" data-graph-t="${t.id}">📈 Graph</button>` + c('be', 'pos', st.k === 'be', '🔒 Break even') + c('stop', '', false, '↕ Stop / TP') + c('add', 'neg', false, '➕ Noter un renfort');
  return c('be', 'pos', st.k === 'be', '🔒 Break even') + c('lock', 'pos', st.k === 'lock', '🛡 Stop en gain') + (c('part', 'pos', part, `✂️ Partiel${Number(t.tPart) > 1 ? ' ×' + t.tPart : ''}`)) + c('stop', '', false, '↕ Stop déplacé') + c('add', 'neg', false, '➕ Renfort');
}
const latFmt = (t, v) => { const n = Number(String(v).replace(',', '.')), rk = riskR1(t); return !Number.isFinite(n) ? String(v) : rk ? rR(n / rk) : (n > 0 ? '+' : '') + n; };
function latHistHtml(t) {
  const H = (t.events || []).map(e => /^Latent : ([+-]?[\d.]+)/.exec(e.label || '')).filter(Boolean).map(m => m[1]).slice(-5);
  return H.length > 1 ? 'Évolution : ' + H.map(v => `<b>${esc(latFmt(t, v))}</b>`).join(' → ') : '';
}
/* 1 R = le risque initial (stop d'origine), même si le stop a été remonté depuis */
const riskR1 = t => t ? riskReal(t, { stop: t.stopInit || t.snapshot?.fields?.tStop || t.tStop }) : null;
/* gain latent noté : en R si le risque est connu (le montant reste dans la fiche) */
function latNowTxt(t) {
  const v = Number(String(t.tLatNow ?? '').replace(',', '.')); if (String(t.tLatNow ?? '').trim() === '' || !Number.isFinite(v)) return '';
  const rk = riskR1(t), val = rk ? rR(v / rk) : (v > 0 ? '+' : '') + v;
  return `💰 latent ${val}${t.tLatNowAt ? ' · ' + ago(t.tLatNowAt) : ''}`;
}
document.addEventListener('input', e => {
  if (e.target.id !== 'cLatNow') return;
  { const v = Number(e.target.value.replace(',', '.')), pk = $('cPeak'), t1 = trades.find(x => x.id === window.__curTid);
    if (pk && Number.isFinite(v) && v > 0 && (!Number(pk.value) || v > Number(pk.value))) { pk.value = String(v); if ($('cLatent')) $('cLatent').value = 'profit'; }
    if ($('cPeakShow') && t1) $('cPeakShow').innerHTML = pk && pk.value ? `Pic : <b>${esc(latFmt(t1, pk.value))}</b>` : 'Pic : —'; }
  const t = trades.find(x => x.id === window.__curTid), v = Number(e.target.value.replace(',', '.')), rk = riskR1(t);
  if ($('cLatNowR')) $('cLatNowR').textContent = e.target.value.trim() !== '' && Number.isFinite(v) && rk ? '≈ ' + rR(v / rk) : '';
});
function liveCardHtml(t, psy, compact, psyOpen) {
  const LK = typeof opLinked === 'function' && opLinked(t); /* ouverte chez cTrader : les gestes agissent là-bas, jamais une simple note qui ferait croire à une sortie */
  const st = stopState(t), since = (Date.now() - execTsOf(t)) / 6e4, le = lastEvt(t);
  const px = (l, v, cls = '') => `<span class="lv-px ${cls}"><small>${l}</small><b>${esc(pxTxt(v))}</b></span>`;
  return `<div class="lv-card${compact ? ' compact' : ''} lvs-${st.k}" data-lv="${t.id}">
    <div class="lv-head"><div><b>${esc(t.tInstrument || '—')}</b> ${dirPill(t.tDirection)}</div><span class="badge ${st.tone}">${st.label}</span></div>
    <small class="hint lv-meta">${[since >= 0 ? '⏱ depuis ' + esc(fmtDur(since)) : '', latNowTxt(t), t.tMode ? esc(t.tMode) : '', t.tPrep === 'impulse' ? '⚡ entrée impulsive' : t.tPrep === 'mixed' ? '🫀 entrée au feeling' : ''].filter(Boolean).join(' · ')}</small>
    ${typeof opTag === 'function' ? opTag(t) : ''}
    ${posRuler(t) ? `<div class="lv-ruler" data-lvr="${t.id}">${typeof opRuler === 'function' ? opRuler(t) : posRuler(t)}</div>` : ''}
    ${exPosLine(mlOfT(t))}<div class="lv-pxs">${px('Stop', t.tStop, st.k === 'open' || st.k === 'unk' ? 'sl' : 'sl ok')}${px('Entrée', t.tEntryActual, 'ent')}${trailOf(t) ? `<span class="lv-px tp"><small>Sortie</small><b>${esc(exitPlanOf(t).label)}</b></span>` : px('Objectif', t.tTarget, 'tp')}${t.tLotActual ? `<span class="lv-px"><small>Lot</small><b>${LK && Number(t.ct.closedLots) > 0 ? `${ctLots(num(t.tLotActual) - t.ct.closedLots).replace('.', ',')} sur ` : ''}${esc(String(t.tLotActual).replace('.', ','))}</b></span>` : ''}</div>
    ${LK && !trailOf(t) ? (x => x ? `<div class="lv-trail">🪜 <b>${x.h}</b>. ${x.s}</div>` : '')(trTxt(String(t.ct.posId))) : ''}
    ${trailOf(t) && t.ct && typeof CT !== 'undefined' && CT && (CT.orPil || {})[t.ct.posId] ? `<div class="lv-trail">🤖 ${esc(exitPlanOf(t).label)} : l’appli pose le break even et active le suiveur pour toi tant qu’elle est ouverte. Ne coupe pas à la main.</div>` : ''}
    ${trailOf(t) && !(t.ct && typeof CT !== 'undefined' && CT && (CT.orPil || {})[t.ct.posId]) ? (() => { const P = exitPlanOf(t); if (LK && (OR.pos[String(t.ct.posId)] || {}).trailingStopLoss) return '<div class="lv-trail">🪜 Suiveur actif chez cTrader. Laisse-le faire, ne coupe pas à la main.</div>'; if (LK) return `<div class="lv-trail">${esc(P.label)} : personne ne l’applique pour l’instant. <button type="button" class="small-btn" data-lv-act="pilot">🤖 Appliquer mon plan</button></div>`; return `<div class="lv-trail">${P.mode === 'betrail' ? `🔒 Break-even programmé à <b>+${frR(P.be)}</b> · 🪜 à <b>+${frR(P.act)}</b> : active le suiveur dans cTrader.` : P.dist > 1 ? `🪜 À <b>+${frR(P.act)}</b> : active le suiveur (${frR(P.dist)}) dans cTrader.` : '🪜 Ton suiveur 1 R est actif dans cTrader.'} Ensuite laisse-le faire, ne coupe pas à la main.</div>`; })() : ''}
    ${fwHoldHtml(t)}
    <div class="lv-acts${LK ? ' lk' : ''}">${LK
      ? `<button type="button" class="chip graph" data-graph-t="${t.id}">📈 Graph</button>
      <button type="button" class="chip pos${st.k === 'be' ? ' on' : ''}" data-lv-act="be">🔒 Break even${st.k === 'be' ? ' ✓' : ''}</button>
      <button type="button" class="chip" data-lv-act="stop">↕ Stop / TP</button>`
      : `${typeof ctReady === 'function' && ctReady() ? `<button type="button" class="chip graph" data-graph-t="${t.id}">📈 Graph</button>` : ''}
      <button type="button" class="chip pos${st.k === 'be' ? ' on' : ''}" data-lv-act="be">🔒 Break even${st.k === 'be' ? ' ✓' : ''}</button>
      <button type="button" class="chip pos${st.k === 'lock' ? ' on' : ''}" data-lv-act="lock">🛡 Stop en gain${st.k === 'lock' ? ' ✓' : ''}</button>
      <button type="button" class="chip pos${Number(t.tPart) > 0 || t.tSecure === 'part' ? ' on' : ''}" data-lv-act="part">✂️ Partiel${Number(t.tPart) > 0 || t.tSecure === 'part' ? ' ✓' : ''}${Number(t.tPart) > 1 ? ' ×' + t.tPart : ''}</button>
      <button type="button" class="chip" data-lv-act="stop">↕ Stop</button>
      <button type="button" class="chip neg" data-lv-act="add">➕ Renfort</button>`}
    </div>
    <div class="lv-lock hide"><input inputmode="decimal" autocomplete="off" placeholder="Nouveau stop, au-delà de ${esc(t.tEntryActual || 'l’entrée')}"><button type="button" class="small-btn btn-green" data-lv-act="lockgo">Valider</button><button type="button" class="ghost small-btn" data-lv-act="lockx">✕</button></div>
    ${psy ? `<details class="lv-psy"${psyOpen || moOpen(t) ? ' open' : ''}>${moHead(t, 'Comportement maintenant')}${livePsyHtml(t)}</details>` : '<div class="lv-msg"></div>'}
    <small class="hint lv-last">${le ? 'Dernier geste : ' + le : 'Aucun geste noté pour l’instant.'}</small>
    ${LK ? opCloseHtml(t) : ''}
    ${xcHtml(t)}
  </div>`;
}
async function liveSave(t0, patch, label, more = []) {
  const nowIso = new Date().toISOString();
  const updated = { ...t0, ...patch, events: [...(t0.events || []), { date: nowIso, label }, ...more], updated: nowIso };
  try { await dbPut('trades', updated); upsert(trades, updated); } catch (err) { toast('Erreur : ' + err.message, true); return null; }
  try { navigator.vibrate?.(12); } catch (e) { /* pas de vibreur : sans importance */ }
  renderAll();
  /* la fiche ouverte n'est pas re-rendue par renderAll : on rafraîchit son bloc « comportement maintenant » pour que la sélection se voie */
  document.querySelectorAll(`#tDetail [data-lv="${updated.id}"]`).forEach(el => { if (!el.classList.contains('lv-card')) el.innerHTML = livePsyHtml(updated); });
  if (window.__lvAfter) window.__lvAfter(updated.id);
  return updated;
}
function lvMsg(card, tone, html, k) { card.querySelectorAll('.lv-msg').forEach(x => { x.innerHTML = ''; }); const m = (k && card.querySelector(`.lv-msg[data-mo="${k}"]`)) || card.querySelector('.lv-msg'); if (m) m.innerHTML = html ? `<div class="cf-ch ${tone}">${html}</div>` : ''; }
function openLiveIn(id, tab, cp) { window.__mgFrom = document.querySelector('.page.active')?.id || ''; go('journal'); showT(id, false, 'edit', tab); if (cp) setTimeout(() => document.querySelector(`#tDetail [data-cp="${cp}"]`)?.click(), 80); }
document.addEventListener('click', async e => {
  const b = e.target.closest('[data-lv-act]'); if (!b) return;
  const card = b.closest('[data-lv]'), t0 = card && trades.find(x => x.id === card.dataset.lv); if (!t0) return;
  const a = b.dataset.lvAct, lockBox = card.querySelector('.lv-lock');
  if (a === 'open') return openLiveIn(t0.id, 's2');
  if (a === 'pilot') { try { await ordC(); if (!OR.pos[t0.ct.posId]) await ordReconcile(); await ordPosAct('pilot', String(t0.ct.posId)); renderAll(); } catch (er) { toast(ordHuman(er), true); } return; }
  if (a === 'close') return openLiveIn(t0.id, 's3');
  if (a === 'stop' && opLinked(t0)) { opEditStop(t0.ct.posId); return; }
  if (a === 'stop' || a === 'add') return openLiveIn(t0.id, 's2', a);
  if (a === 'lock') { if (!lockBox) return openLiveIn(t0.id, 's2', 'lock'); lockBox.classList.toggle('hide'); lockBox.querySelector('input').focus(); return; }
  if (a === 'lockx') { lockBox.classList.add('hide'); return; }
  if (a === 'be' || a === 'lockgo') {
    const r = secureStopPatch(t0, a === 'be' ? 'be' : 'lock', a === 'lockgo' ? lockBox.querySelector('input').value : null);
    if (r.err) { toast(r.err, true); return; }
    /* position passée depuis l'appli (ou reliée) : le stop est d'abord modifié chez cTrader, puis noté */
    const atBroker = typeof ordAmendFromFiche === 'function' ? await ordAmendFromFiche(t0, r.patch.tStop) : null;
    if (atBroker === false) return;
    if (atBroker) r.label += ' · posé chez cTrader';
    if (await liveSave(t0, r.patch, r.label)) toast(r.st.k === 'lock' ? `${atBroker ? '🛡 Stop en gain posé chez cTrader' : 'Profit verrouillé'} : ${r.st.label.replace('🛡 Profit sécurisé ', '')}. Le reste est du bonus.` : (atBroker ? '🔒 Break even posé chez cTrader' : 'Break even noté') + ' : cette position ne peut plus te coûter.');
    return;
  }
  if (a === 'part') {
    const sec = ['be', 'lock'].includes(t0.tSecure) ? t0.tSecure : 'part';
    if (await liveSave(t0, { tSecure: sec, tLatent: 'profit', tPart: (Number(t0.tPart) || 0) + 1 }, '✂️ Profit sécurisé en partie')) toast('Sécurisation partielle notée.');
    return;
  }
  if (a === 'state' || a === 'drive' || a === 'urge') {
    const v = b.dataset.v, R = a === 'urge' ? urgeReply(v, t0) : a === 'state' && v === 'hot' ? ['bad', 'État chaud noté. Aucune décision tant que tu es là-dedans : ton stop et ton TP travaillent pour toi.'] : null;
    momentTap(t0, a, v, R && [R[0], esc(R[1])]);
    return;
  }
});

/* ---------- Bulles d'instrument ---------- */
/* tes favoris d'abord, puis les instruments que tu trades vraiment (les plus récents) : la bulle utile est toujours sous le pouce */
function favList() {
  const own = String(settings.favs || '').trim(), split = v => v.split(/[\n;,]+/).map(x => x.trim()).filter(Boolean);
  const rec = [...trades, ...skipped].map(t => [t.created || t.tDate, t.tInstrument]).concat(analyses.map(a => [a.created || a.aDate, a.aInstrument]))
    .sort((x, y) => toTs(y[0]) - toTs(x[0])).map(x => String(x[1] || '').trim()).filter(Boolean);
  const all = [...new Map([...(own ? split(own) : []), ...rec, ...(own ? [] : split('DAX, DJ, NASDAQ, BTC'))].map(x => [x.toUpperCase(), x])).values()];
  return all.slice(0, own ? Math.max(split(own).length, 8) : 6);
}
function fillInst(cid, iid) {
  const el = $(cid), cur = $(iid).value.trim(), favs = favList();
  const list = cur && !favs.some(f => f.toUpperCase() === cur.toUpperCase()) ? [...favs, cur] : favs;
  const key = list.join('|');
  if (el.dataset.k === key) return;
  el.dataset.k = key;
  el.innerHTML = list.map(x => `<button type="button" class="chip" data-v="${esc(x)}">${esc(x)}</button>`).join('') + `<button type="button" class="chip chip-add" data-other="${iid}" title="Autre instrument">＋</button>`;
}
document.addEventListener('click', async e => {
  const b = e.target.closest('[data-other]');
  if (!b) return;
  const id = b.dataset.other, val = await askInline('Autre instrument', 'Nom de l’instrument (ex. NASDAQ, XAUUSD).', 'Instrument');
  if (!val || !val.trim()) return;
  $(id).value = val.trim().toUpperCase();
  $(id).dispatchEvent(new Event('input', { bubbles: true }));
  syncSeg();
});

$('stickyGuardStatus').onclick = () => { const m = (prepViol.length ? prepViol : prepMissing)[0]; if (m) prepGoto(m); else { setPTab('go', true); if (!$('stickyGuardStatus').classList.contains('ok')) requestAnimationFrame(goWhy); } };
$('pdMissing').onclick = e => { const b = e.target.closest('[data-gotol]'); if (b) prepGoto(b.dataset.gotol); };
$('tCheckNotes').onclick = () => $('tCheckNotes').classList.toggle('open');

$('tAddBtn').onclick = () => ctReady() ? phOpenScen('p') : phGallery({ sc: 'p', scen: 1 });

/* ==========================================================================
   32. LECTURE AGRÉABLE : helpers visuels (échelle de prix, UT, texte riche)
   ========================================================================== */
const fmtR = v => rR(v); /* un seul format de R dans toute l'app : +1,5 R · −1 R · 0 R */
const pctTxt = v => Number.isFinite(v) ? Math.round(v) + '\u00a0%' : '—';
function fmtDate(s) {
  const ts = toTs(s);
  return ts ? new Date(ts).toLocaleString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' }) : '—';
}
function dirPill(d) { return d === 'Achat' ? '<span class="dpill buy">▲ Achat</span>' : d === 'Vente' ? '<span class="dpill sell">▼ Vente</span>' : ''; }
function mtile(l, v, sub = '', tone = '') { return `<div class="mt ${tone}"><small>${l}</small><b>${v}</b>${sub ? `<span>${sub}</span>` : ''}</div>`; }
const STARTERS = {
  'tendance': ['📈', ''], 'tendance grandes ut': ['📈', ''], 'niveaux clés': ['🎯', ''], 'niveau clé': ['🎯', ''], 'niveau clé (support/résistance)': ['🎯', ''],
  'structure': ['🏗', ''], 'ce qui me manque': ['❓', 'warn'], 'scénario principal': ['🧭', 'ok'], 'alternative': ['🔀', 'warn'], 'invalidation': ['⛔', 'bad'],
  'je n’entre que si': ['🔑', 'ok'], "je n'entre que si": ['🔑', 'ok'], 'réaction attendue au niveau': ['↩', ''], 'mouvement attendu depuis ce niveau': ['🧭', 'ok'],
  'mouvement attendu après le signal': ['🧭', 'ok'], 'signal attendu (clôture, rejet, cassure)': ['📡', ''], 'confirmation attendue (clôture, rejet, cassure)': ['📡', ''],
  'anticipation': ['🔮', 'warn'], 'sortie anticipée si': ['🚪', 'warn'], 'pourquoi ce niveau mérite du capital': ['💎', 'ok'], 'aucune': ['∅', '']
};
/* Texte saisi → paragraphes lisibles ; les amorces connues (« Invalidation : … ») deviennent des encadrés colorés. Amorces vides ignorées. */
function richText(s) {
  const out = [];
  String(s || '').split('\n').forEach(l => {
    const L = l.trim();
    if (!L) return;
    const m = L.match(/^([A-Za-zÀ-ÿ’'][^:]{1,48}?)\s*:\s*(.*)$/);
    if (m) {
      const key = m[1].trim().toLowerCase(), st = STARTERS[key], rest = m[2].trim();
      if (st) { if (rest) out.push(`<div class="callout ${st[1]}"><span>${st[0]}</span><div><b>${esc(m[1].trim())}</b><br>${esc(rest)}</div></div>`); return; }
      if (!rest) return;
      if (m[1].length <= 30) { out.push(`<p><b>${esc(m[1].trim())} :</b> ${esc(rest)}</p>`); return; }
    }
    out.push(`<p>${esc(L)}</p>`);
  });
  return out.join('');
}
/* lecture (journal, fiche) : même grille compacte que la saisie : barre d'alignement, une ligne par UT, le détail au toucher */
function utStrip(uts) {
  const u = uts || {}, used = UTS.filter(([k]) => (u[k] && u[k].trend) || rowsOf(u[k]).some(rowFilled));
  if (!used.length) return '';
  return `<div class="ut-seg" style="margin:4px 0 6px">${used.map(([k]) => `<span class="t-${(u[k] && u[k].trend) || 'none'}"><i></i><small>${k}</small></span>`).join('')}</div>`;
}
function galHtml(list, gal, label) {
  const imgs = (list || []).filter(x => x && x.data);
  if (!imgs.length) return '';
  return `<div class="gal">${imgs.map(im => {
    gal.push({ data: im.data, name: im.name, note: im.note, cv: im.cv, label: label(im) });
    return `<figure data-gz="${gal.length - 1}"><img src="${im.data}" alt="" loading="lazy">${String(im.note || '').trim() ? `<figcaption>${esc(im.note)}</figcaption>` : ''}</figure>`;
  }).join('')}</div>`;
}
/* Échelle de prix verticale : TP, entrée, stop, sortie… à leur vraie place */
function ladderSvg(levels, opts = {}) {
  const L = levels.filter(l => Number.isFinite(l.px));
  if (L.length < 2) return '';
  const W = 360, H = Math.max(150, L.length * 26 + 36), top = 18, bot = H - 18, X1 = 122, X2 = 268;
  let mn = Math.min(...L.map(l => l.px)), mx = Math.max(...L.map(l => l.px));
  if (mx === mn) { mx += Math.abs(mx) * 0.001 || 1; mn -= Math.abs(mn) * 0.001 || 1; }
  const pad = (mx - mn) * 0.06; mn -= pad; mx += pad;
  const y = px => top + (mx - px) / (mx - mn) * (bot - top);
  const it = L.map(l => ({ ...l, y: y(l.px) })).sort((a, b) => a.y - b.y);
  const gap = 17;
  it.forEach((x, i) => { x.ly = i ? Math.max(x.y, it[i - 1].ly + gap) : Math.max(x.y, top); });
  const over = it[it.length - 1].ly - bot;
  if (over > 0) { it[it.length - 1].ly -= over; for (let i = it.length - 2; i >= 0; i--) it[i].ly = Math.min(it[i].ly, it[i + 1].ly - gap); }
  const zone = (a, b, col) => Number.isFinite(a) && Number.isFinite(b) && a !== b ? `<rect x="${X1}" y="${Math.min(y(a), y(b)).toFixed(1)}" width="${X2 - X1}" height="${Math.abs(y(a) - y(b)).toFixed(1)}" fill="${col}" opacity=".14"/>` : '';
  const lines = it.map(x => `<line x1="${X1}" x2="${X2}" y1="${x.y.toFixed(1)}" y2="${x.y.toFixed(1)}" stroke="${x.c}" stroke-width="${x.strong ? 2.6 : 1.6}"${x.dash ? ' stroke-dasharray="5 4"' : ''}/>` +
    (x.dot ? `<circle cx="${(X1 + X2) / 2}" cy="${x.y.toFixed(1)}" r="5" fill="${x.c}" stroke="#0b1626" stroke-width="2"/>` : '') +
    `<path d="M${X1 - 6} ${x.ly.toFixed(1)} L${X1} ${x.y.toFixed(1)} M${X2} ${x.y.toFixed(1)} L${X2 + 6} ${x.ly.toFixed(1)}" stroke="${x.c}" opacity=".55" fill="none"/>` +
    `<text x="${X1 - 10}" y="${(x.ly + 4).toFixed(1)}" text-anchor="end" fill="${x.c}" font-size="12" font-weight="${x.strong ? 700 : 500}">${esc(x.label)}</text>` +
    `<text x="${X2 + 10}" y="${(x.ly + 4).toFixed(1)}" fill="#edf4fc" font-size="12" font-weight="600">${esc(pxTxt(x.raw ?? x.px))}</text>`).join('');
  return `<svg class="ladder" viewBox="0 0 ${W} ${H}" role="img" aria-label="Échelle de prix" font-family="system-ui,sans-serif">${zone(opts.entry, opts.tp, '#3bc78b')}${zone(opts.entry, opts.stop, '#e6535b')}${lines}</svg>`;
}
function posLadder(t) {
  const sf = t.snapshot?.fields || {}, em = t.exitm || {};
  const s = v => String(v ?? '').trim();
  const tp0 = s(tp0Of(t)), tp1 = s(t.tTarget), e0 = s(sf.tEntryPlan) || s(t.tEntryPlan), e1 = s(t.tEntryActual), s0 = s(stop0(t)) || s(t.tStop), s1 = s(t.tStop);
  const L = [], add = (label, raw, c, o = {}) => { const px = num(raw); if (Number.isFinite(px)) L.push({ label, raw: s(raw), px, c, ...o }); };
  add('Objectif', tp0, '#3bc78b', { strong: 1 });
  if (tp1 && tp1 !== tp0) add('Objectif final', tp1, '#3bc78b', { dash: 1 });
  if (e1 && e0 && e1 !== e0) { add('Entrée prévue', e0, '#4b9af5', { dash: 1 }); add('Entrée réelle', e1, '#4b9af5', { strong: 1 }); }
  else add('Entrée', e1 || e0, '#4b9af5', { strong: 1 });
  const moved = s1 && s0 && s1 !== s0;
  if (t.stopLn && s(sf.tStop) && num(sf.tStop) !== num(s0)) add('Stop prévu', sf.tStop, '#e6535b', { dash: 1 }); /* sur ligne : celui de la fiche n'a jamais été en place */
  add(moved ? 'Stop initial' : 'Stop', s0, '#e6535b', { strong: 1 });
  if (moved) add('Stop final', s1, '#f0a13b', { dash: 1 });
  if (em.part === 'yes') add('Sortie partielle', em.partPrice, '#6dd5ed', { dot: 1 });
  if (em.trail === 'yes' && em.trailHit === 'yes') add('Stop suiveur', em.trailPrice, '#c4a1ff', { dot: 1 });
  add('Sortie', t.tExitActual, '#f2c14e', { strong: 1, dot: 1 });
  add(pxAfterLabel(em.how === 'tp' ? 'T' : em.how === 'sl' ? 'S' : 'M', t.tDirection, true), em.how === 'tp' ? em.pxT : em.how === 'sl' ? em.pxS : em.pxM, '#9dafc5', { dash: 1 });
  return ladderSvg(L, { entry: num(e1 || e0), tp: num(tp0), stop: num(s0) });
}
/* « cvl » et jamais « cv » : « cv » est le graphique plein écran, caché quand il est fermé ; il cachait aussi ces chiffres (sa capture du 25/12, 23 h 30) */
/* prise sans fiche : aucun plan écrit avant, donc jamais « conforme » ; on montre ses niveaux de départ et ce qu'ils sont devenus */
function levelsHtml(t) {
  const s = v => String(v ?? '').trim(), e = s(t.tEntryFirst || t.tEntryActual), a = t.auto && !s(t.stopInit) ? '' : s(stop0(t)), b = s(t.tStop), g0 = s(tp0Of(t)), g1 = s(t.tTarget), end = isClosed(t) ? 'À la fin' : 'Maintenant', same = (x, y) => num(x) === num(y);
  const ch = (tone, txt) => `<span class="dchip ${tone}">${txt}</span>`, v = (k, x) => `<span class="cvl"><small>${k}</small>${esc(x)}</span>`;
  const row = (l, x, y, chip, none) => `<div class="cmprow${y ? '' : ' one'}"><span class="cl">${l}</span>${v('À l’entrée', x ? pxTxt(x) : none)}${y ? `<span class="ca">→</span>${v(end, pxTxt(y))}` : ''}<span>${chip}</span></div>`;
  const wid = stopWidened(t), mv = a && b && !same(a, b);
  return `<p class="cmpno">Prise sans fiche : pas de plan écrit avant, donc rien à comparer.</p><div class="cmp">${row('Entrée', e, '', '', '—')}${row('Stop', a, mv || !a ? b : '', wid ? ch('bad', 'éloigné') : mv ? ch('ok', 'rapproché') : a ? ch('ok', 'pas bougé') : b ? '' : ch('bad', 'aucun'), b ? 'pas vu' : 'aucun')}${row('Objectif', g0, g0 && g1 && !same(g0, g1) ? g1 : '', g0 && g1 && !same(g0, g1) ? ch('warn', 'déplacé') : '', 'aucun')}${Number(t.tAdds) > 0 ? `<div class="cmprow one"><span class="cl">Renforts</span><span class="cvl">${esc(t.tAdds)}</span><span>${ch('warn', 'renforcée')}</span></div>` : ''}</div>`;
}
function planVsRealHtml(t) {
  if (t.source === 'retro') return levelsHtml(t);
  const f = t.snapshot?.fields || {}, s = v => String(v ?? '').trim();
  const pv = pvMap()[s(f.tInstrument || t.tInstrument).toUpperCase()];
  const ea = num(f.tEntryPlan), er = num(t.tEntryActual), es = num(stop0(t)), er0 = num(t.tEntryFirst || t.tEntryActual);
  const R = [];
  const row = (l, a, b, chip) => { R.push({ ok: !chip || /dchip (ok|)"/.test(chip), html: `<div class="cmprow"><span class="cl">${l}</span><span class="cvl"><small>Prévu</small>${esc(a || '—')}</span><span class="ca">→</span><span class="cvl"><small>Réel</small>${esc(b || '—')}</span><span>${chip || ''}</span></div>` }); return ''; };
  const ch = (tone, txt) => `<span class="dchip ${tone}">${esc(txt)}</span>`, px = v => s(v) ? pxTxt(v) : '', fr = v => s(v).replace('.', ',');
  const moved = s(f.tStop) && s(t.tStop) && s(f.tStop) !== s(t.tStop);
  /* entrée sur ligne : le stop part de la vraie entrée, on compare des DISTANCES. Avant (28/12) : vraie entrée et stop de la fiche mélangés, risque bien trop grand */
  /* entrée plus loin du prix prévu que ton stop : un écart, pas « conforme » */
  const Dp = Math.abs(ea - num(f.tStop)), Dr = Math.abs(er0 - es), lnCh = !t.stopLn ? '' : stopWidened(t) ? ch('bad', 'éloigné') : num(t.tStop) !== es ? ch('ok', 'rapproché') : !(Dp > 0) || !(Dr > 0) ? ch('ok', 'tenu') : Dr > Dp * 1.05 ? ch('bad', 'plus large') : Dr < Dp * 0.95 ? ch('ok', 'plus serré') : ch('ok', 'même écart');
  const lotOver = lotOverPlan(t, f.tLotPlan);
  const realRisk = pv && Number.isFinite(er) && Number.isFinite(es) && Number(t.tLotActual) > 0 ? Math.abs(er - es) * Number(t.tLotActual) * pv : NaN;
  const riskOver = Number.isFinite(realRisk) && Number(f.tRisk) > 0 && realRisk > Number(f.tRisk) * 1.05;
  const slip = Number.isFinite(ea) && Number.isFinite(er0) ? er0 - ea : NaN;
  const _ = '<div class="cmp">' +
    (t.tEntryFirst ? row('PRU', px(t.tEntryFirst), px(t.tEntryActual), ch('warn', `${plur(t.tAdds || 1, 'renfort')}`)) : '') +
    row('Entrée', px(f.tEntryPlan), px(t.tEntryFirst || t.tEntryActual), Number.isFinite(slip) ? ch(slip === 0 ? 'ok' : Dp > 0 && Math.abs(slip) > Dp ? 'warn' : '', slip === 0 ? 'pile' : (slip > 0 ? '+' : '') + slip.toFixed(Math.min(5, decOf(t.tEntryActual)))) : '') +
    row('Stop', px(f.tStop), px(t.tStop), lnCh || (moved ? (stopWidened(t) ? ch('bad', 'éloigné') : ch('ok', 'rapproché')) : s(t.tStop) ? ch('ok', 'tenu') : ch('bad', 'aucun'))) +
    row('Objectif', px(f.tTarget), px(t.tTarget), s(f.tTarget) && s(t.tTarget) && s(f.tTarget) !== s(t.tTarget) ? ch('warn', 'modifié') : '') +
    row('Lot', fr(f.tLotPlan), fr(t.tLotActual), lotOver ? ch('bad', '> plan') : Number(t.tLotActual) > 0 && Number(f.tLotPlan) > 0 ? ch('ok', 'conforme') : '') +
    row('Risque', Number(f.tRisk) > 0 ? opEur(Number(f.tRisk)) : '', Number.isFinite(realRisk) ? opEur(realRisk) : '', riskOver ? ch('bad', '> plan') : Number.isFinite(realRisk) && Number(f.tRisk) > 0 ? ch('ok', 'dans le plan') : '') +
    (Number(t.tAdds) > 0 ? row('Renforts', '0', t.tAdds, ch('warn', 'renforcée')) : '') + '</div>',
    bad = R.filter(x => !x.ok), good = R.filter(x => x.ok);
  if (!R.length) return '';
  const all = good.map(x => x.html).join(''); if (!bad.length && good.length) return `<details class="dt cmpok ok"><summary><span><b>${good.length}/${R.length}</b> conformes au plan</span></summary><div class="cmp">${all}</div></details>`; /* tout est conforme : une seule ligne, qui s'ouvre */
  const head = `<div class="cmpsum ${bad.length ? (bad.length > 1 ? 'bad' : 'warn') : 'ok'}"><b>${good.length}/${R.length}</b> conformes au plan${bad.length ? ` · ${bad.length} écart${bad.length > 1 ? 's' : ''}` : ''}</div>`;
  return head + (bad.length ? `<div class="cmp">${bad.map(x => x.html).join('')}</div>` : '') + (good.length ? `<details class="dt cmpok"><summary>Lignes conformes (${good.length})</summary><div class="cmp">${all}</div></details>` : '');
}
