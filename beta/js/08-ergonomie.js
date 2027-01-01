/* ==========================================================================
   12. INITIALISATION
   ========================================================================== */
/* ==========================================================================
   13. ERGONOMIE : retour liste, helpers, coller une capture, brouillon auto
   ========================================================================== */
function upsert(arr, rec) { dataRev++; /* ce qui est calculé sur les fiches se recalcule */ const i = arr.findIndex(x => x.id === rec.id); i < 0 ? arr.push(rec) : (arr[i] = rec); }
let ignorePop = 0, curPage = 'home';
function navPush(st) { try { history.pushState(st, ''); } catch {} }
/* RETOUR LÀ D'OÙ L'ON VIENT (01/01) : une fiche ou une idée ouverte depuis l'Accueil, Évolution ou Préparer y ramène, à la même hauteur, en UN retour (« ‹ », « Retour » ou le téléphone).
   Avant, on tombait sur la liste du Journal, et il fallait deux retours. Ouverte depuis sa liste : rien ne change. */
let navFrom = null; const navY = {};
function navLeave(to) { navY[curPage] = scrollY; navFrom = { page: curPage, to, at: Date.now() }; }
function navDetail(page, k, id) {
  const st = history.state, f = navFrom; navFrom = null;
  if (st && st.detail && st.detail.k === k && st.detail.id === id) return; /* la même fiche redessinée : pas un pas de plus */
  if (f && f.to === page && f.page !== page && Date.now() - f.at < 200 && !ignorePop && st && st.page === page && !st.detail) { try { history.replaceState({ page, detail: { k, id }, from: f.page }, ''); return; } catch { } }
  navPush({ page, detail: { k, id } });
}
const navBackTo = () => (history.state && history.state.detail && history.state.from) || '';
function navBack(d) { if (navBackTo()) { ordVib(8); history.back(); } else closeDetail(d); }
/* ---------- Bilan guidé : la question en cours en avant, les réponses repliées, le verdict qui se construit en direct ---------- */
var BQ = [['cPlan', 'Plan respecté'], ['cPrEntry', 'Fierté', ['cPrEntry', 'cPrFlow', 'cPrSecure', 'cPrExit', 'cPrRisk']], ['cRedo', 'Je referais'], ['cRead', 'Lecture'], ['cAnticip', 'Anticipation'], ['cConfirm', 'Confirmation'], ['cExec', 'Exécution']];
/* grilles de fierté : la ligne à remplir est mise en avant ; une ligne répondue se replie (toucher = la rouvrir) */
function pgridSync(root = document) {
  root.querySelectorAll('.pgrid').forEach(g => {
    const rows = [...g.querySelectorAll('.prow')]; let curSet = false;
    rows.forEach(r => {
      const inp = r.querySelector('input,select'), done = !!(inp && inp.value) && r.querySelector('.seg .on');
      const open = r.classList.contains('pr-open');
      r.classList.toggle('pr-done', !!done && !open);
      const cur = !done && !curSet; if (cur) curSet = true;
      r.classList.toggle('pr-cur', cur);
    });
  });
}
document.addEventListener('click', e => {
  const r = e.target.closest('.prow'); if (!r) return;
  if (r.classList.contains('pr-done') && !e.target.closest('button:not(.on)')) { r.classList.add('pr-open'); r.classList.remove('pr-done'); e.preventDefault(); e.stopPropagation(); return; }
  if (e.target.closest('.seg button')) setTimeout(() => { r.classList.remove('pr-open'); pgridSync(r.closest('.pgrid').parentElement); }, 0);
}, true);
function bilanGuide(d, t) {
  const panel = d.querySelector('.tpanel[data-p="bilan"]'); if (!panel || !$('cPlan')) return;
  bilanShort(d, t);
  if (!$('bLive')) panel.querySelector('.sec-title').insertAdjacentHTML('afterend', '<div id="bLive" class="blive"></div>');
  const items = BQ.map(([id, lab, ids]) => { const el = $(id), blk = el && el.closest('.full'); if (blk) blk.classList.add('bq'); return { id, lab, ids: ids || [id], blk }; }).filter(x => x.blk);
  items.forEach(x => { if (!x.blk.querySelector('.bq-sum')) x.blk.insertAdjacentHTML('afterbegin', '<button type="button" class="bq-sum"></button>'); });
  foldify(['cCompare', 'cDeviation', 'cNote'], [], null);
  const txt = id => { const el = $(id); if (!el || !el.value) return ''; const b = d.querySelector(`.seg[data-for="${id}"] [data-v="${el.value}"]`); return b ? b.textContent.trim() : (el.options[el.selectedIndex]?.text || el.value); };
  const PR = { good: '👍', mid: '😐', bad: '👎' };
  let lastCur = null;
  const refresh = (scroll) => {
    let cur = null;
    items.forEach(x => {
      const done = x.ids.every(i => $(i) && $(i).value);
      if (!done && !cur) cur = x;
      x.blk.classList.toggle('bq-done', done && !x.blk.classList.contains('bq-open'));
      x.blk.classList.toggle('bq-cur', x === cur);
      x.blk.classList.toggle('bq-next', !done && x !== cur);
      { const vals = x.ids.map(i => $(i)?.value || ''), tn = vals.map(v => ({ good: 'ok', mid: 'warn', bad: 'bad' }[v] || TONES[v] || '')); x.blk.querySelector('.bq-sum').dataset.tone = tn.includes('bad') ? 'bad' : tn.includes('warn') ? 'warn' : ''; }
      x.blk.querySelector('.bq-sum').innerHTML = `<span>${x.lab}</span><b>${x.ids.length > 1 ? x.ids.map(i => PR[$(i).value] || '·').join(' ') : esc(txt(x.id))}</b><i>modifier</i>`;
      if (x.id === 'cPlan' && $('cPlan').dataset.auto === 'no') x.blk.querySelector('.bq-sum span').innerHTML = `${x.lab}<small class="bq-why">🤖 ${$('cPlan').value === 'yes' ? 'contraire aux données : sera signalé' : 'sortie avant ton suiveur'}</small>`;
    });
    /* le verdict en direct : discipline (règles) × décision (verdicts) */
    const close = { ...(t.close || {}), plan: $('cPlan').value, redo: $('cRedo').value, read: $('cRead').value, anticip: $('cAnticip').value, confirm: $('cConfirm').value, exec: $('cExec').value };
    const tt = { ...t, close }, P = processScore(tt), D = decisionScore(tt), nDone = items.filter(x => x.ids.every(i => $(i).value)).length;
    const k = P.pending || D.pending ? null : P.n === 5 ? (D.n >= 4 ? 'both' : 'tech') : (D.n >= 4 ? 'behav' : 'none'), Q = k ? QUAD[k] : null;
    $('bLive').innerHTML = `<div class="qgrid" aria-hidden="true">${['both', 'tech', 'behav', 'none'].map(q => `<i class="${q === k ? 'on t-' + Q[0] : ''}"></i>`).join('')}</div>
      <div><b>${Q ? esc(Q[2]) : 'Ton verdict se construit…'}</b><small>${Q ? esc(Q[3]) : `${nDone}/${items.length} réponses`}</small>
      <div class="rscores"><span class="tc-${P.tone || 'x'}">Discipline <b>${P.n}/5</b></span><span class="tc-${D.tone || 'x'}">Décision <b>${D.pending ? '—' : fmt5(D.n)}</b></span></div>
      <div class="bl-dots">${items.map(x => `<i class="${x.ids.every(i => $(i).value) ? 'ok' : x === cur ? 'cur' : ''}"></i>`).join('')}</div></div>`;
    if (scroll) setTimeout(bqReveal, 140);
    lastCur = cur;
  };
  /* la question à remplir maintenant : ligne de fierté en cours, sinon la question guidée en cours, sinon les notes */
  const bqReveal = () => {
    const c = items.find(x => !x.ids.every(i => $(i) && $(i).value));
    if (c && c.blk.closest('details:not([open])')) { if ($('cPlan').value) revealEl($('cLesson').closest('.full')); return; } /* le reste est facultatif : on n'y pousse pas */
    const q = c ? (c.blk.querySelector('.prow.pr-cur .seg') || c.blk.querySelector('.seg, .pgrid') || c.blk) : d.querySelector('.tpanel[data-p="notes"]');
    revealEl(q);
  };
  d._bqReveal = bqReveal;
  const s4 = [...d.querySelectorAll('[data-ts="s4"]')];
  s4.forEach(p => {
    p.addEventListener('click', e => {
      const sm = e.target.closest('.bq-sum'); if (sm) { const b = sm.closest('.bq'); b.classList.add('bq-open'); b.classList.remove('bq-done'); return; }
      if (e.target.closest('.seg [data-v], .pgrid button')) setTimeout(() => { items.forEach(x => { if (x.ids.every(i => $(i).value)) x.blk.classList.remove('bq-open'); }); refresh(true); }, 60);
    });
    p.addEventListener('change', () => setTimeout(() => refresh(false), 30));
  });
  refresh(false);
}
function hideDetailUI(d) {
  if (d.id === 'tDetail' && !d.classList.contains('hide')) fdKeep(true); /* des réponses pas enregistrées : gardées (89) */
  d.classList.add('hide');
  $(d.id === 'aDetail' ? 'aListCard' : 'jListCard').classList.remove('hide');
  $(d.id === 'aDetail' ? 'analyses' : 'journal').classList.remove('detail-open');
  $('bilanStickyBar').classList.add('hide');
}
function closeDetail(d) {
  const wasOpen = !d.classList.contains('hide');
  hideDetailUI(d);
  if (!wasOpen || !history.state?.detail) return;
  if (history.state.from) { try { history.replaceState({ page: history.state.page }, ''); } catch { } return; } /* ouverte d'ailleurs : pas de liste derrière elle dans l'historique */
  ignorePop++; history.back();
}
addEventListener('popstate', e => {
  if (ignorePop > 0) { ignorePop--; return; }
  if (LU.solo) { luNoteEnd(true); return; } /* la feuille pour écrire à côté d'une photo */
  if (EG.on) { egClose(true); return; } /* le scénario, face au graphique */
  if (document.querySelector('.nvs')) { nvClose(true); return; }
  if (document.querySelector('.nxs')) { nxClose(true); return; }
  if (document.querySelector('.or-sheet.on')) { ordClose(true); return; }
  if (document.querySelector('.cv.on')) { chartClose(true); return; }
  const ie = document.querySelector('.ie');
  if (ie) { ie._back(); return; }
  const lb = document.querySelector('.lb');
  if (lb) { lb._close(true); return; }
  const st = e.state || { page: 'home' };
  hideDetailUI($('tDetail'));
  hideDetailUI($('aDetail'));
  go(st.page || 'home', true);
  if (!st.detail && navY[st.page] > 0 && ['home', 'evolution', 'activation'].includes(st.page)) { const y = navY[st.page]; window.scrollTo(0, y); requestAnimationFrame(() => window.scrollTo(0, y)); }
  if (st.detail) (st.detail.k === 'a' ? showA : showT)(st.detail.id, true);
});
const TONES = { adjust: 'warn', thought: 'ok', mixed: 'warn', impulse: 'bad', ok: 'ok', yes: 'ok', given: 'ok', partial: 'warn', early: 'warn', late: 'warn', skipped: 'warn', notgiven: 'warn', ko: 'bad', no: 'bad', level: 'bad', plan: 'bad', calm: 'ok', tense: 'warn', hot: 'bad', good: 'ok', mid: 'warn', bad: 'bad', half: 'warn', be: 'ok', lock: 'ok', part: 'ok', gain: 'ok', gave: 'warn', lost: 'bad' };
function tintSelects() {
  ['cRead', 'cAnticip', 'cConfirm', 'cExec', 'cPlan', 'cEmo'].forEach(i => {
    const el = $(i);
    if (!el) return;
    const f = () => { el.dataset.tone = TONES[el.value] || ''; };
    el.addEventListener('change', f);
    f();
  });
}
function itemCls(t) {
  if (!isClosed(t)) return 't-open';
  /* la bordure dit si c'était bien fait, pas si c'était gagnant : une perte propre est verte, un gain hors règles est rouge */
  const P = processScore(t);
  return P.pending ? 't-pend' : P.n === 5 ? 't-win' : P.n >= 3 ? 't-mid' : 't-loss';
}
/* les 5 points de discipline, lisibles d'un coup d'œil */
var PROC_SH = ['Préparée', 'Stop', 'Lot', 'Renforts', 'Plan'];
/* étiquette de la position : le croisement process × résultat, ce qui compte vraiment */
function procTagHtml(t) {
  if (!isClosed(t)) return '';
  const P = processScore(t), Q = quadOf(t);
  if (P.tag) return `<span class="badge ${P.tag[0]}">${P.tag[1]}</span>`;
  if (Q) return `<span class="badge ${Q.q[0]}" title="${esc(Q.q[3])}">${Q.q[1]} ${Q.q[2]}</span>`;
  return P.pending ? '<span class="badge">Bilan à faire</span>' : '';
}
let saveBilanFn = null;
var detailMode = 'read', setModeFn = null;
$('bilanStickyClose').onclick = () => { const b = document.querySelector('#tDetail [data-tgo="s3"]') || document.querySelector('#tDetail #tTabs [data-tab="s3"]'); b && b.click(); };
$('bilanStickySave').onclick = () => { if (detailMode === 'read' && setModeFn) { const t = trades.find(x => x.id === window.__curTid); if (t && !isExec(t) && !isClosed(t)) { ordVib(8); editT(t); return; } /* pas encore prise : il n'y a pas de bilan à faire (01/01) */ setModeFn('edit', t && isExec(t) && !isClosed(t) ? 's2' : undefined); } else if (saveBilanFn) saveBilanFn(); };
$('bilanStickyBack').onclick = () => navBack($('tDetail'));

/* Hauteur réelle de la pile collée en haut : en-tête + nav (écran large) ou bandeau de session (mobile, s'il est affiché).
   Les barres de bulles se collent juste dessous : plus de vide quand le bandeau est masqué (Accueil). */
/* Zones de texte : grandissent avec le contenu (plus besoin de tirer le coin) */
function autoGrow(el) {
  if (!el || el.tagName !== 'TEXTAREA' || !el.offsetParent) return;
  /* le PARENT garde sa hauteur pendant la mesure : la zone peut redescendre à sa vraie taille (elle se rétracte quand tu effaces)
     sans que le document raccourcisse un instant (la page ne saute pas) */
  const y = scrollY, p = el.parentElement, pm = p ? p.style.minHeight : '';
  if (p) p.style.minHeight = p.offsetHeight + 'px';
  /* dans une rangée ou une colonne flex, la zone est étirée par son parent : mesurée ainsi, elle gagnait 2 px à chaque lettre (26/12). On la mesure détachée. */
  const as = el.style.alignSelf, fx = el.style.flex, col = p && /column/.test(getComputedStyle(p).flexDirection); el.style.alignSelf = 'flex-start'; if (col) { el.style.flex = 'none'; el.style.width = '100%'; }
  el.style.height = 'auto';
  const h = el.matches('.br-in:not([data-k=main])') ? Math.max(31, el.scrollHeight) : Math.max(52, el.scrollHeight + 2); /* « Alternative », « Invalidation » : une ligne, sinon la carte grandissait à la première lettre et « Suivant » passait sous le clavier */
  el.style.height = h + 'px'; el.style.alignSelf = as; if (col) { el.style.flex = fx; el.style.width = ''; }
  if (p) p.style.minHeight = pm;
  if (scrollY !== y) scrollTo(0, y);
}
const growAll = () => document.querySelectorAll('.page.active textarea, #tDetail textarea, #aDetail textarea').forEach(autoGrow);
document.addEventListener('input', e => autoGrow(e.target));
function setStack() {
  const hh = getComputedStyle($('hdr')).position === 'fixed' ? 0 /* tablette couchée : l'en-tête est dans la colonne des écrans, rien au-dessus du contenu */ : $('hdr').offsetHeight, nav = $('nav'), sb = $('sessionBar');
  const navH = getComputedStyle(nav).position === 'sticky' ? nav.offsetHeight : 0;
  const sbH = !sb.classList.contains('hide') && getComputedStyle(sb).position === 'sticky' ? sb.offsetHeight : 0;
  const r = document.documentElement.style;
  for (const [k, v] of [['--hh', hh + 'px'], ['--subtop', (hh + navH + sbH) + 'px']]) if (r.getPropertyValue(k) !== v) r.setProperty(k, v); /* réécrire la même valeur recalculait tout l'écran (31/12) */
}
const stackRO = new ResizeObserver(setStack);
['hdr', 'nav', 'sessionBar'].forEach(id => stackRO.observe($(id)));
addEventListener('resize', setStack);
setStack();
$('headerActBadge').onclick = () => go('activation');
setInterval(updateHeaderBadge, 60000);

document.addEventListener('keydown', e => {
  if (e.key === 'Enter' && e.target.matches('.item[role=button], #headerActBadge')) e.target.click();
});

document.addEventListener('paste', async e => {
  const files = [...(e.clipboardData?.files || [])].filter(f => f.type.startsWith('image/'));
  if (!files.length) return;
  const onP = $('prepare').classList.contains('active'), onT = onP;
  if (!onT) return;
  e.preventDefault();
  newT.push(...await processImages(files, 'before'));
  renderUploadPreview('tPreview', newT, ['before', 'during', 'after']);
  toast(plur(files.length, 'capture') + (files.length > 1 ? ' collées.' : ' collée.'));
});

let rz, rzW = innerWidth;
addEventListener('resize', () => {
  if (innerWidth === rzW) return; /* hauteur seule : barre d'adresse ou clavier, rien à redessiner */
  rzW = innerWidth;
  clearTimeout(rz);
  rz = setTimeout(() => { const ae = document.activeElement; if (ae && /^(INPUT|TEXTAREA|SELECT)$/.test(ae.tagName)) return; if ($('evolution').classList.contains('active')) renderEvolution(); }, 150);
});

let dTimer, dGoT = null;
/* brouillon : écrit 0,6 s après la dernière frappe, ou tout de suite si l'appli passe derrière (avant le 24/12, la dernière phrase se perdait) */
const draftFlush = () => { if (dGoT) { clearTimeout(dTimer); dGoT(); } if (typeof ordDraftFlush === 'function') ordDraftFlush(); };
document.addEventListener('visibilitychange', () => { if (document.hidden) draftFlush(); });
addEventListener('pagehide', () => draftFlush());
const saveDraftT = () => {
  if ($('tId').value) return;
  clearTimeout(dTimer);
  dTimer = setTimeout(dGoT = () => {
    dGoT = null; if (!db || $('tId').value) return;
    const d = { id: 'draftT' };
    TF.forEach(k => d[k] = $(k).value);
    ['tNoMiss', 'tQuality', 'tPlan'].forEach(k => d[k] = $(k).checked);
    d.utsN = Object.fromEntries(UTS.map(([k]) => [k, newPUT[k].images.map(r => ({ ...r }))])); /* image + annotations, pas seulement la note */
    d.imgsT = newT.map(r => ({ ...r }));
    d.trendsP = Object.fromEntries(UTS.map(([k]) => [k, newPUT[k].trend]));
    d.selfP = [...$('tSelfP').querySelectorAll('.on')].map(b => b.dataset.self);
    d.links = [...$('tLinks').selectedOptions].map(o => o.value);
    dbPut('meta', d).catch(() => {});
  }, 600);
};
$('prepare').addEventListener('input', saveDraftT);
$('prepare').addEventListener('change', saveDraftT);

async function restoreDraft() {
  const d = await dbGet('meta', 'draftT');
  if (d && h3Mig(d)) dbPut('meta', d).catch(() => {});
  if (!d || !((d.links || []).length || d.tInstrument || d.tWaitWhat || d.tContext || d.tReason || d.tStop || (d.imgsT || []).length || Object.values(d.utsN || {}).some(v => (v || []).some(r => r && (r.data || r.note))))) return;
  TF.forEach(k => $(k).value = d[k] ?? '');
  ['tNoMiss', 'tQuality', 'tPlan'].forEach(k => $(k).checked = !!d[k]);
  if (d.trendsP) UTS.forEach(([k]) => { newPUT[k].trend = d.trendsP[k] || ''; });
  const row = n => n && typeof n === 'object' ? n : { note: n || '' };
  if (d.utsN) UTS.forEach(([k]) => { const v = d.utsN[k]; newPUT[k].images = (Array.isArray(v) ? v : v ? [v] : []).map(row); });
  if (Array.isArray(d.imgsT)) { newT = d.imgsT; renderUploadPreview('tPreview', newT); }
  renderAllPUT();
  $('tSelfP').innerHTML = selfChips(d.selfP || [], true);
  if (Array.isArray(d.links)) { [...$('tLinks').options].forEach(o => { o.selected = d.links.includes(o.value); }); }
  $('tActivationRange').value = d.tActivation || 5;
  $('tUrgeRange').value = d.tUrge || 2;
  updatePrepareStatus();
  fuKind(); toast('Ton idée en cours t’attend dans Préparer.');
}
