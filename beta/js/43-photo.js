/* ==========================================================================
   LA PHOTO DU GRAPHIQUE (24/12, son accord : « Oui »)
   Une capture = une photo de SON graphique, avec ses traits, rangée toute seule au bon endroit. Plus de détour par la galerie du téléphone.
   · UN TOUCHER (26/12, sa demande) : l'appareil photo de chaque ligne d'UT, à côté du « + », prend la photo sans quitter la fiche (phOne) ; elle devient sa miniature.
   · « Cadrer moi-même » (idée en cours, journal) : le graphique s'ouvre au bon endroit, il cadre, « Garder », il revient (phOpen → phKeep).
   · « Photo de mes UT » : d'un coup, toutes les UT où il a tracé quelque chose (phAll).
   · Sur le graphique : l'appareil photo range dans l'idée en cours sur cet instrument, ou dans une position ; il choisit une fois (phCam).
   Ce qu'il voit est ce qu'il garde : même dessin (cvDraw), sur un autre canevas, sans bouton, sans proposition de « Second regard », sans compte à rebours.
   La galerie reste à côté (image d'IG…), et seule si cTrader n'est pas branché. Chaque photo garde { inst, ut, t } : « Graphique » la rouvre en vrai.
   ========================================================================== */
CV_I.cam = '<path d="M4.500 7.500h3l1.700-2.500h5.600l1.700 2.500h3A1.500 1.500 0 0 1 21 9v9a1.500 1.500 0 0 1-1.500 1.500h-15A1.500 1.500 0 0 1 3 18V9a1.500 1.500 0 0 1 1.500-1.500z"/><circle cx="12" cy="13" r="3.700"/>';
CV_I.img = '<rect x="3.500" y="4.500" width="17" height="15" rx="2.500"/><circle cx="8.700" cy="9.500" r="1.700"/><path d="m4 17 5-4.500 3.500 3 3-2.500 4.500 4"/>';
/* deux dessins qui ne se confondent plus : un appareil photo plein de bougies = photo du graphique ; une image et une flèche qui entre = importer */
CV_I.snap = '<path d="M4.500 6.500h2.800L9 4h6l1.700 2.500h2.800A2 2 0 0 1 21.500 8.500v9.500a2 2 0 0 1-2 2h-15a2 2 0 0 1-2-2V8.500a2 2 0 0 1 2-2z"/><path d="M8.800 9v8.500M15.200 8v8.500"/><rect x="7.300" y="11" width="3" height="4.500" rx=".6" fill="currentColor"/><rect x="13.700" y="9.700" width="3" height="4.500" rx=".6" fill="currentColor"/>';
CV_I.imp = '<path d="M13 4.500H6A2.500 2.500 0 0 0 3.500 7v10.500A2.500 2.500 0 0 0 6 20h11a2.500 2.500 0 0 0 2.500-2.500V12"/><path d="m4 17.500 4.500-4.500 3 3 2.500-2.200 5 4.200"/><path d="M18.500 2.500v6.500M15.800 6.500l2.700 2.700 2.700-2.700"/>';
CV_I.draw = '<path d="M3 17.500 8 12l3 2.500 4-5"/><path d="M3 21h18" opacity=".55"/><path d="m14.500 10.500.4-2.600 5.200-5.200a1.300 1.300 0 0 1 1.900 0l.1.100a1.300 1.300 0 0 1 0 1.900l-5.200 5.200z"/>';
var PHO = { one: new Set(), q: Promise.resolve(), mode: null, all: null, mark: null, busy: false, pend: null, last: null, fiche: null };
const phUp = s => String(s || '').trim().toUpperCase();
const phInstOf = () => String($('tInstrument')?.value || '').trim();
const phCan = inst => !!(phUp(inst) && ctReady());
const phSrc = () => newPUT;

/* ---------- le dessin ---------- */
/* S absent = exactement l'écran. Sinon { inst, ut, sym, bars, w, h, bw, frame } : une vue jamais affichée. L'état du graphique est rendu intact. */
function phShot(S) {
  const K = ['on', 'inst', 'ut', 'sym', 'bars', 'more', 'loading', 'live', 'last', 'off', 'bw', 'ym', 'yAuto', 'yMap', 'cross', 'sel', 'selEdge', 'ed', 'pendA', 'triS', 'tool', 'w', 'h', 'dpr', 'cv', 'ctx', 'tagQ', 'fut', 'pastC', 'vel', 'names', 'endMode', 'lenMode', 'shotT', 'shotLv', 'shotDots'], was = {}, wasO = {};
  K.forEach(k => { was[k] = CV[k]; }); ['sheet', 'posFit', 'fit', 'pickFit', 'grips', 'drag'].forEach(k => { wasO[k] = OR[k]; });
  const w = S ? S.w : CV.w, h = S ? S.h : CV.h, dpr = Math.min(2, 1400 / Math.max(w, h)), cv = document.createElement('canvas'); cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
  const now = S && S.at || Date.now(), inst = S ? S.inst : CV.inst, ut = S ? S.ut : CV.ut; let data;
  try {
    Object.assign(CV, S ? { inst, ut, sym: S.sym, bars: S.bars, bw: S.bw, off: 0, ym: null, last: S.at ? NaN : S.bars[S.bars.length - 1].c, shotT: S.at || 0, shotLv: S.lv || null, shotDots: S.dots || null } : {}, { on: true, w, h, dpr, cv, ctx: cv.getContext('2d'), cross: null, sel: null, selEdge: null, ed: null, pendA: null, triS: null, tool: null, vel: 0, live: false, loading: true, more: true });
    CV.shot = S ? 2 : 1; OR.sheet = null; OR.drag = null; if (S) OR.posFit = null;
    if (S && S.frame) S.frame(); cvDraw();
    const old = S && S.at ? '' : phOld(CV.bars, ut, now), x = CV.ctx; x.setTransform(dpr, 0, 0, dpr, 0, 0); x.setLineDash([]); x.textAlign = 'left'; x.textBaseline = 'middle'; x.lineJoin = 'round'; x.lineWidth = 4; x.strokeStyle = CV_COL.bg;
    [[`${inst}  ${ut}`, 'bold 15px', '#edf4fc', 16], [`${S && S.sub || ''}${phWhen(now)}`, '600 12px', '#9dafc5', 34], ...(old ? [[old, '600 12px', '#f0b45a', 51]] : [])].forEach(([t, f, c, y]) => { x.font = f + ' system-ui,sans-serif'; x.strokeText(t, 8, y); x.fillStyle = c; x.fillText(t, 8, y); });
    data = cv.toDataURL('image/jpeg', .85);
  } finally { CV.shot = false; Object.assign(CV, was); Object.assign(OR, wasO); }
  if (CV.on) cvDirty();
  return { id: crypto.randomUUID(), date: new Date(now).toISOString(), name: `${inst} ${ut}, ${phWhen(now)}`, data, note: '', phase: '', cv: { inst, ut, t: now } };
}
/* le marché ne cote plus (maintenance du broker, week-end, soir) : la photo le dit, avec l'heure de sa dernière bougie */
function phOld(B, ut, now) {
  const b = B && B[B.length - 1], P = cvPer(ut); if (!b || P > 4 * 36e5 || now - (b.t + P) < P + 6e5) return '';
  const d = new Date(b.t); return `Ne cote plus : dernière bougie ${d.toDateString() === new Date(now).toDateString() ? 'à ' + phWhen(b.t).split(' à ')[1] : phWhen(b.t)}`;
}
const phWhen = t => { const d = new Date(t); return `${d.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })} à ${d.getHours()} h ${String(d.getMinutes()).padStart(2, '0')}`; };
/* niveaux de la fiche, dessinés pendant la photo d'un scénario ou d'une position (jamais en double avec une position ouverte, déjà dessinée) */
const phLines = () => CV.shotLv ? CV.shotLv : PHO.mode && PHO.mode.lv && phUp(PHO.mode.inst) === phUp(CV.inst) ? PHO.mode.lv : [];
/* photo d'un scénario ou d'une autre position, ou de toutes les UT : les lignes de la position ouverte du moment n'ont rien à y faire */
const phSolo = () => CV.shot === 2 || !!(PHO.mode && PHO.mode.lv.length);
/* entrée et sortie posées sur leur bougie (photos automatiques) */
function phDots(x, y) {
  if (!CV.shotDots) return; const PW = cvPW(), H = cvPH();
  CV.shotDots.forEach(d => { const xx = cvX(cvIdxT(d.t)), yy = y(d.p); if (!(xx > 4 && xx < PW - 4 && yy > 4 && yy < H - 4)) return; x.save(); x.fillStyle = d.col; x.strokeStyle = '#fff'; x.lineWidth = 1.5; x.beginPath(); if (d.d) { x.moveTo(xx, yy); x.lineTo(xx - 8, yy + d.d * 14); x.lineTo(xx + 8, yy + d.d * 14); x.closePath(); } else x.arc(xx, yy, 6, 0, 7); x.fill(); x.stroke(); x.restore(); });
}
/* trait vertical « ta photo » quand on rouvre le graphique depuis une image */
function phMark(x, PW, PH0) {
  const m = PHO.mark; if (!m || CV.shot || phUp(m.inst) !== phUp(CV.inst) || !CV.bars.length) return; const xx = Math.round(cvX(cvIdxT(m.t))) + .5; if (xx < 0 || xx > PW) return;
  x.save(); x.strokeStyle = '#8fc3ff'; x.lineWidth = 1.5; x.setLineDash([3, 5]); x.beginPath(); x.moveTo(xx, 0); x.lineTo(xx, PH0); x.stroke(); x.setLineDash([]);
  x.font = 'bold 12px system-ui,sans-serif'; x.textBaseline = 'middle'; const t = 'Ta photo', w = x.measureText(t).width + 16, x0 = Math.max(4, Math.min(PW - w - 4, xx - w / 2)); x.fillStyle = '#1d3a5f'; cvRR(x, x0, 52, w, 24, 8); x.fill(); x.fillStyle = '#dbeaff'; x.textAlign = 'left'; x.fillText(t, x0 + 8, 64.5); x.restore();
}

/* ---------- ranger ---------- */
/* où : { sc:'p', ut } une UT de l'idée en cours ; { sc, scen:1 } le scénario ; { t:id, ph } une position du journal. Rend de quoi annuler. */
async function phAdd(to, imgs) {
  if (!imgs.length) return null;
  if (to.t) {
    const notes = L => PHO.fiche && PHO.fiche.id === to.t ? PHO.fiche.notes(L) : L || []; /* notes tapées dans la fiche ouverte, pas encore enregistrées */
    const put = async fn => { const t0 = trades.find(t => t.id === to.t); if (!t0) throw new Error('position introuvable'); const u = fn(t0); await dbPut('trades', u); upsert(trades, u); if (PHO.fiche && PHO.fiche.id === to.t) PHO.fiche.draw(); };
    imgs.forEach(i => { i.phase = to.ph; }); const ids = new Set(imgs.map(i => i.id)), n = imgs.length;
    await put(t0 => ({ ...t0, images: [...notes(t0.images), ...imgs], events: [...(t0.events || []), { date: new Date().toISOString(), label: n + ' capture(s) ajoutée(s)' }], updated: new Date().toISOString() }));
    return () => put(t0 => ({ ...t0, images: notes(t0.images).filter(i => !ids.has(i.id)), updated: new Date().toISOString() }));
  }
  const { sc } = to, save = () => { markPTabs(); saveDraftT(); };
  if (to.scen) {
    imgs.forEach(i => { i.phase = i.phase || 'before'; }); const ids = new Set(imgs.map(i => i.id)), draw = () => { renderUploadPreview('tPreview', newT, ['before', 'during', 'after']); save(); };
    newT.push(...imgs); draw();
    return () => { const L = newT; for (let i = L.length - 1; i >= 0; i--) if (ids.has(L[i].id)) L.splice(i, 1); draw(); };
  }
  const src = phSrc(sc), k = to.ut, was = src[k].images.map(r => ({ ...r })), draw = () => { renderPUT(k); save(); };
  /* « Photo de mes UT » refaite : la nouvelle prend la place de l'ancienne et garde sa note ; une photo annotée n'est jamais remplacée */
  const old = to.auto && src[k].images.find(r => r.cv && r.cv.auto && !(r.marks || []).length);
  if (old) Object.assign(old, imgs[0], { note: old.note || '' }); else addImagesToRows(src[k].images, imgs);
  draw(); return () => { src[k].images = was; draw(); };
}
const phName = to => to.t ? to.name || 'ta position' : to.scen ? 'ton idée, scénario' : `ton idée, ${to.ut}`;
function phToast(msg, undo, redo) { /* redo : « Changer » (retire la photo et repose la question) au lieu d'« Annuler » */
  toast(msg); const t = $('toastBox').lastElementChild; if (!t || !undo) return; const b = document.createElement('button'); b.type = 'button'; b.className = 't-act'; b.textContent = redo ? 'Changer' : 'Annuler';
  b.onclick = async () => { t.remove(); try { await undo(); if (redo && CV.on && !PHO.mode) redo(); else toast('Photo retirée.'); } catch (e) { toast('Pas retirée : ' + e.message, true); } }; t.insertBefore(b, t.querySelector('.t-x'));
}
function phFlash() { navigator.vibrate?.(18); const f = document.createElement('i'); f.className = 'ph-flash'; (CV.on ? $('cvWrap') : document.body).appendChild(f); setTimeout(() => f.remove(), 380); }
function phGallery(to) { pickFiles(async files => { const imgs = await processImages(files, to.t ? to.ph : ''); if (!imgs.length) return; try { const undo = await phAdd(to, imgs), n = imgs.length; const wasC = PHO.mode; if (wasC) chartClose(); if (to.scen && n === 1) { phThen(!!wasC, () => phDraw(imgs[0], undo)); return; } phToast(n > 1 ? `${n} images ajoutées.` : 'Image ajoutée.', undo); } catch (e) { toast('Image non enregistrée : ' + e.message, true); } }); }

/* après avoir fermé le graphique : attendre que son « retour » soit rendu, sinon l'écran suivant serait refermé avec lui */
function phThen(closed, fn) { if (!closed) { fn(); return; } let ok = false; const go = () => { if (ok) return; ok = true; removeEventListener('popstate', go); setTimeout(fn, 0); }; addEventListener('popstate', go); setTimeout(go, 450); }
/* la photo du scénario s'ouvre aussitôt pour y dessiner ; sans rien tracer, elle est gardée telle quelle */
async function phDraw(im, undo) {
  let ok = false; try { ok = await editImg(im); } catch (e) { toast('Dessin non enregistré : ' + e.message, true); }
  renderUploadPreview('tPreview', newT, ['before', 'during', 'after']); markPTabs(); saveDraftT(); phToast(ok ? 'Ton scénario est rangé dans ton idée.' : 'Photo rangée dans ton idée, scénario.', undo);
}

/* ---------- « Photo » dans une fiche : le graphique s'ouvre, il cadre, il garde, il revient ---------- */
function phOpen(to, o = {}) {
  const inst = o.inst || phInstOf(to.sc) || (o.free && ctReady() ? CV.inst || (typeof favList === 'function' ? favList()[0] : '') || 'DAX' : ''); if (!phCan(inst)) { phGallery(to); return; }
  const lv = (o.lv || []).map(([p, col, lab]) => ({ p: ordNum(p), col, lab })).filter(l => l.p > 0); navigator.vibrate?.(8);
  PHO.mark = null; PHO.mode = { to: { ...to }, inst, lv, goal: o.goal || null, free: !!o.free && !phInstOf(to.sc) };
  if (lv.length) OR.posFit = { inst: phUp(inst), v: lv.map(l => l.p) };
  chartOpen(); cvSet(inst, o.ut || to.ut || CV.ut); CV.off = 0; CV.ym = null; CV.sel = null; CV.tool = null; cvDrChrome(); cvChrome(); cvDirty();
}
const PH_UT = { 'Scalping': 'M5', 'Day trading': 'M15', 'Swing': 'H1' };
function phOpenScen(sc) {
  const v = k => $(k)?.value, L = [v('tEntryPlan'), v('tStop'), v('tTarget')];
  phOpen({ sc, scen: 1 }, { free: 1, ut: PH_UT[v('tMode')] || '', lv: [[L[0], ORC.e, 'Entrée'], [L[1], ORC.sl, 'Stop'], [L[2], ORC.tp, 'Objectif']] });
}
function phOpenTrade(t) {
  const ex = isExec(t), cl = isClosed(t), to = { t: t.id, ph: !ex ? 'before' : cl ? 'after' : 'during' }, t0 = ex ? execTsOf(t) : Date.now(), t1 = cl ? closeTsOf(t) : Date.now(), w = innerWidth - CV_AX;
  /* la plus petite UT où l'entrée ET la sortie tiennent dans l'écran, sans remonter trop loin dans l'historique */
  const ut = !ex ? PH_UT[t.tMode] : CV_UT6.slice().reverse().find(u => (t1 - t0) / cvPer(u) < w / cvBwFor(u) * .6 && (Date.now() - t0) / cvPer(u) < CV_N * .9) || 'D1';
  const live = !cl && t.ct && OR.pos[String(t.ct.posId)], lv = live ? [] : [[ex ? t.tEntryActual : t.tEntryPlan, ORC.e, 'Entrée'], [stop0(t) || t.tStop, ORC.sl, 'Stop'], [t.tTarget, ORC.tp, 'Objectif'], ...(cl ? [[t.tExitActual, '#e6edf7', 'Sortie']] : [])];
  phOpen(to, { inst: String(t.tInstrument || '').trim(), ut, lv, goal: cl ? { t: t1, pad: .22 } : null });
}
/* la barre du mode photo : dit toujours où la photo ira ; changer d'UT change la case, jamais le reste */
function phBar() {
  const b = $('cvPhB'), k = $('cvKeep'), m = PHO.mode; if (!b || !k) return;
  CV.el.classList.toggle('ph', !!m); if (m && !m.free) $('cvIb').disabled = true;
  if (m && !m.to.t && !m.to.scen) m.to.ut = utNear(CV.ut); /* une photo en 4H se range en H3, M10 en M15, M2 en M5 */
  const h = m ? `<span>Pour <b>${esc(phName(m.to))}</b></span><button type="button" data-phg>${cvIc('imp')}Importer</button>` : ''; { const t = m && m.to.scen ? 'Dessiner dessus' : 'Garder', kb = k.querySelector('b'); if (kb.textContent !== t) kb.textContent = t; } if (b.dataset.h !== h) { b.dataset.h = h; b.innerHTML = h; }
  k.disabled = !CV.bars.length; const c = $('cvCam'); if (c) c.disabled = !CV.bars.length;
  /* vue de départ : la sortie d'une position clôturée, ou le moment d'une photo rouverte */
  const g = m ? m.goal : PHO.mark && !PHO.mark.fit ? { t: PHO.mark.t, pad: .3 } : null;
  if (g && CV.bars.length && CV.bars.inst === CV.inst && CV.bars.ut === CV.ut) { if (m) m.goal = null; else PHO.mark.fit = true; const vis = cvPW() / CV.bw, i = cvIdxT(g.t), back = CV.bars.length - 1 - i; if (back > vis * (1 - g.pad) - CV_RM) { CV.off = back - vis * g.pad; cvClamp(); cvDirty(); } }
}
function phInstSet(v) { const el = $('tInstrument'); el.value = v; el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true })); }
async function phKeep() {
  const m = PHO.mode; if (!m || PHO.busy || !CV.bars.length) return; PHO.busy = true;
  try {
    const im = phShot(); phFlash(); if (!m.to.t && !m.to.scen) { m.to.ut = utNear(im.cv.ut); [...utOpen].filter(x => x.startsWith(m.to.sc + ':')).forEach(x => { utOpen.delete(x); const k = x.split(':')[1]; renderPUT(k); }); utOpen.add(`${m.to.sc}:${m.to.ut}`); }
    if (m.free) phInstSet(im.cv.inst);
    const undo = await phAdd(m.to, [im]); setTimeout(() => { const c = PHO.mode === m; if (c) chartClose(); PHO.busy = false; if (m.to.scen) phThen(c, () => phDraw(im, undo)); else phToast(`Photo rangée dans ${phName(m.to)}.`, undo); }, 260);
  } catch (e) { PHO.busy = false; toast('Photo non enregistrée : ' + e.message, true); }
}

/* ---------- l'appareil photo du graphique ---------- */
/* Une seule fiche depuis le 24/12 au soir : la photo va dans l'idée en cours, ou en commence une ; une position ouverte ou une fiche prête restent proposées à côté.
   Il choisit une fois ; les photos suivantes du même instrument vont au même endroit jusqu'à la fermeture du graphique. « Changer » repose la question. */
function phDest(c = CV) {
  const I = phUp(c.inst), L = [], mine = $('tId').value, x = phUp(phInstOf());
  if (!x || x === I) L.push({ k: 'p', sc: 'p', ut: utNear(c.ut), lab: x ? 'Ton idée en cours' : 'Nouvelle idée', sub: `${c.inst}, ${utNear(c.ut)}`, neu: !x });
  trades.filter(t => phUp(t.tInstrument) === I && isExec(t) && !isClosed(t)).slice(0, 2).forEach(t => L.push({ k: t.id, t: t.id, ph: 'during', lab: 'Position ouverte', sub: `${t.tDirection || ''} à ${pxTxt(t.tEntryActual)}`.trim(), name: 'ta position ouverte' }));
  trades.filter(t => phUp(t.tInstrument) === I && !isExec(t) && !isClosed(t) && t.id !== mine).slice(0, 2).forEach(t => L.push({ k: t.id, t: t.id, ph: 'before', lab: 'Fiche prête', sub: `entrée ${pxTxt(t.tEntryPlan)}`, name: 'ta fiche prête' }));
  return L;
}
async function phCam() {
  if (PHO.busy || PHO.mode || PHO.pend || !CV.bars.length) return; PHO.busy = true;
  try { const L = phDest(), im = phShot(), I = phUp(CV.inst), d = PHO.last && PHO.last.I === I ? L.find(x => x.k === PHO.last.k) : L.length === 1 && !L[0].neu ? L[0] : null; phFlash(); if (d) await phPut(im, d); else phAsk(im, L); }
  catch (e) { toast('Photo non enregistrée : ' + e.message, true); } finally { PHO.busy = false; }
}
/* range la photo ; une fiche encore vide prend l'instrument du graphique (et le rend si la photo est retirée et que rien d'autre n'a été écrit) */
async function phPut(im, d) {
  const el = d.neu && $('tInstrument'), set = v => { el.value = v; el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true })); };
  if (el) set(im.cv.inst); const undo = await phAdd(d, [im]); PHO.last = { I: phUp(im.cv.inst), k: d.k };
  phToast(`${d.neu ? `Idée ${im.cv.inst} commencée, photo` : 'Photo'} rangée dans ${phName(d)}.`, async () => { await undo(); PHO.last = null; if (el) { const v = el.value; el.value = ''; const vide = !ppDirty(); el.value = v; if (vide) set(''); } }, () => phAsk(im, phDest(im.cv)));
}
function phAsk(im, L) {
  const s = $('cvPhS'); PHO.pend = { im, L }; const I = phUp(im.cv.inst);
  /* une fiche commencée sur un autre instrument n'est pas proposée : le dire, sinon on la cherche */
  const cur = phInstOf(), ail = cur && phUp(cur) !== I ? `Ton idée en cours est sur ${esc(cur)}.` : '';
  s.innerHTML = `<div class="ph-t"><img src="${im.data}" alt=""><div><b>Où la ranger ?</b><small>${esc(im.name)}</small></div><button type="button" class="ph-x" data-phto="x" aria-label="Jeter la photo">${cvIc('x')}</button></div>
    ${L.map((d, i) => `<button type="button" data-phto="${i}"><b>${esc(d.lab)}</b><small>${esc(d.sub)}</small></button>`).join('')}${ail ? `<p>${ail}</p>` : ''}<button type="button" class="ph-dl" data-phto="dl"><b>Enregistrer dans le téléphone</b></button>`;
  s.classList.remove('hide');
}
function phAskEnd() { PHO.pend = null; const s = $('cvPhS'); if (s) { s.classList.add('hide'); s.innerHTML = ''; } }
async function phTo(k) {
  const W = PHO.pend; if (!W) return; navigator.vibrate?.(8); if (k === 'x') { phAskEnd(); return; }
  if (k === 'dl') { const a = document.createElement('a'); a.href = W.im.data; a.download = W.im.name.replace(/[^\p{L}\d]+/gu, '-') + '.jpg'; document.body.appendChild(a); a.click(); a.remove(); phAskEnd(); return; }
  const d = W.L[Number(k)]; if (!d) return; phAskEnd();
  try { await phPut(W.im, d); } catch (e) { toast('Photo non enregistrée : ' + e.message, true); }
}
function phInit() {
  const c = document.createElement('button'); c.type = 'button'; c.id = 'cvCam'; c.className = 'cv-cam'; c.setAttribute('aria-label', 'Photo du graphique'); c.innerHTML = cvIc('cam'); $('cvWrap').appendChild(c); c.addEventListener('click', phCam);
  const b = document.createElement('div'); b.id = 'cvPhB'; b.className = 'cv-phb'; CV.el.insertBefore(b, CV.el.querySelector('.cv-top')); b.addEventListener('click', e => { if (e.target.closest('[data-phg]') && PHO.mode) phGallery({ ...PHO.mode.to }); });
  const k = document.createElement('button'); k.type = 'button'; k.id = 'cvKeep'; k.className = 'cv-keep'; k.innerHTML = `${cvIc('cam')}<b>Garder</b>`; CV.el.querySelector('.cv-go:not(.cv-trc)').appendChild(k); k.addEventListener('click', phKeep);
  const s = document.createElement('div'); s.id = 'cvPhS'; s.className = 'cv-phs hide'; CV.el.appendChild(s); s.addEventListener('click', e => { const q = e.target.closest('[data-phto]'); if (q) phTo(q.dataset.phto); });
}
function phReset() { PHO.mode = null; PHO.mark = null; PHO.last = null; phAskEnd(); if (CV.el) phBar(); }

/* ---------- toutes ses UT d'un coup ---------- */
/* les UT où il a tracé ; rien de tracé = celles dont il a donné la tendance */
function phUts(sc) { const D = rdDraws(phInstOf(sc)) || [], T = UTS.map(([k]) => k), L = T.filter(k => D.some(d => utNear(d.ut) === k)); return L.length ? L : T.filter(k => phSrc(sc)[k].trend); }
/* bougies fermées + celle en cours, refaite depuis une petite UT (l'historique cTrader ne la donne pas : en W1 il manquerait la semaine) */
async function phBars(inst, ut, M) {
  const go = async () => {
    const c = await rdConn(), sym = M.sym || (M.sym = await cvSymbol(c, inst)); if (!sym) throw new Error('instrument inconnu');
    const get = async u => M[u] || (M[u] = await cvFetch(c, sym, u, Date.now() + 6e4, u === 'M5' ? 350 : 400));
    const B = (await get(ut)).slice(), P = cvPer(ut), end = B.length ? B[B.length - 1].t + P : 0, u = { W1: 'H1', D1: 'H1', H3: 'M5', H1: 'M5', M15: 'M5' }[ut];
    if (u && end && Date.now() > end) { const F = (await get(u)).filter(b => b.t >= end); if (F.length) B.push({ t: Math.max(end, Math.floor((F[0].t - end) / P) * P + end), o: F[0].o, h: Math.max(...F.map(b => b.h)), l: Math.min(...F.map(b => b.l)), c: F[F.length - 1].c }); }
    return B;
  };
  try { return await go(); } catch (e) { if (!e.lost) throw e; return go(); } finally { rdIdle(2e4); }
}
/* cadrage : toute la figure de cette UT dans l'image, sans écraser les bougies */
function phFrame(ut) {
  const own = cvDrList().filter(d => d.ut === ut), B = CV.bars, n = B.length, PW = cvPW(), i0 = Math.min(n - 40, ...own.map(d => cvIdxT(Math.min(d.a.t, d.b ? d.b.t : Infinity, d.c ? d.c.t : Infinity))).filter(Number.isFinite));
  CV.bw = Math.max(2.2, Math.min(cvBwFor(ut), PW / (n - 1 - Math.max(0, i0) + CV_RM + 6)));
  const V = B.slice(Math.max(0, Math.floor(cvIdx(0)))); let lo = Math.min(...V.map(b => b.l)), hi = Math.max(...V.map(b => b.h)); const s = hi - lo || 1, a = lo - .6 * s, z = hi + .6 * s;
  for (const e of own.flatMap(d => cvEdges(d))) for (const p of [lnAt(e, V[0].t, CV.inst), lnAt(e, Date.now(), CV.inst)]) if (p > a && p < z) { lo = Math.min(lo, p); hi = Math.max(hi, p); }
  CV.ym = { mid: (lo + hi) / 2, span: (hi - lo) * 1.16 };
}
/* une UT, un toucher : la photo se fait sans ouvrir le graphique. Plusieurs lignes touchées d'affilée = l'une après l'autre. */
function phOne(k) {
  const inst = phInstOf('p'); if (PHO.one.has(k)) return; ordVib(10); PHO.one.add(k); phRow(k);
  PHO.q = PHO.q.then(async () => {
    try {
      await cvDrLoad(); const M = {}, bars = await phBars(inst, k, M); if (phUp(phInstOf('p')) !== phUp(inst)) return; if (bars.length < 10) throw new Error('pas de bougies');
      const im = phShot({ inst: phKey(inst), ut: k, sym: M.sym, bars: Object.assign(bars, { inst, ut: k }), w: 412, h: 560, bw: cvBwFor(k), frame: () => phFrame(k) }); im.cv.auto = 1;
      const undo = await phAdd({ sc: 'p', ut: k, auto: 1 }, [im]); PHO.one.delete(k); phRow(k, true); phToast(`Photo ${k} rangée.`, undo);
    } catch (e) { console.warn('photo', k, e); toast(`Pas de photo ${k} : cTrader n’a pas donné les bougies. Réessaie, ou ouvre le + pour cadrer ou importer.`, true); } finally { PHO.one.delete(k); phRow(k); }
  });
}
/* le bouton de la ligne : appareil (à prendre), puis la photo elle-même (à voir, à annoter) */
function phRow(k, fresh) {
  const b = document.querySelector(`[data-utcam="${k}"]`); if (!b) return; const L = newPUT[k].images.filter(r => r.data), r = L[L.length - 1], w = PHO.one.has(k), ct = ctReady();
  const h = w ? '<i class="ut-spin"></i>' : r ? `<img src="${r.data}" alt="">${L.length > 1 ? `<u>${L.length}</u>` : ''}` : cvIc(ct ? 'snap' : 'imp');
  if (b._h !== h) { b._h = h; b.innerHTML = h; } b.classList.toggle('has', !!r && !w); b.classList.toggle('busy', w); if (fresh) { b.classList.remove('pop'); void b.offsetWidth; b.classList.add('pop'); }
  b.setAttribute('aria-label', r ? `Voir la photo ${k}` : ct ? `Photo du graphique ${k}` : `Importer une image ${k}`);
}
document.addEventListener('click', e => {
  const b = e.target.closest('[data-utcam]'); if (!b) return; const k = b.dataset.utcam, L = newPUT[k].images.filter(r => r.data); if (PHO.one.has(k)) return;
  if (L.length) { ordVib(8); const G = galleryItems('p'); openLightbox(G, Math.max(0, G.findIndex(x => x.ref === L[L.length - 1]))); return; }
  if (!ctReady()) { phGallery({ sc: 'p', ut: k }); return; } if (phAskInst()) return; phOne(k);
});
function phAskInst() { if (phInstOf('p')) return false; ordVib(20); toast('Choisis d’abord l’instrument.', true); prepGoto('instrument'); return true; }
function phCadre(k) { if (phAskInst()) return; phOpen({ sc: 'p', ut: k }); }
async function phAll(sc) {
  const inst = phInstOf(sc); if (PHO.all || !phCan(inst)) return; await cvDrLoad(); const L = phUts(sc); if (!L.length) return;
  const got = [], ko = [], M = {}; navigator.vibrate?.(8); PHO.all = { sc, i: 0, n: L.length, ut: L[0] }; phAllSync(sc);
  try {
    for (const ut of L) {
      PHO.all.i++; PHO.all.ut = ut; phAllSync(sc);
      try { const bars = await phBars(inst, ut, M); if (phUp(phInstOf(sc)) !== phUp(inst)) { toast('Instrument changé : photos abandonnées.', true); return; } if (bars.length < 10) throw new Error('pas de bougies'); const im = phShot({ inst: phKey(inst), ut, sym: M.sym, bars: Object.assign(bars, { inst, ut }), w: 412, h: 560, bw: cvBwFor(ut), frame: () => phFrame(ut) }); im.cv.auto = 1; got.push([ut, im]); } catch (e) { console.warn('photo', ut, e); ko.push(ut); }
    }
    const U = []; for (const [ut, im] of got) U.push(await phAdd({ sc, ut, auto: 1 }, [im]));
    if (got.length) { phFlash(); phToast(`${got.length > 1 ? got.length + ' photos rangées' : 'Photo rangée'} : ${got.map(x => x[0]).join(', ')}.${ko.length ? ` ${ko.join(', ')} : pas de bougies reçues.` : ''}`, async () => { for (const u of U.reverse()) await u(); }); }
    else toast('Pas de photo : cTrader n’a pas donné les bougies. Réessaie, ou passe par la galerie.', true);
  } finally { PHO.all = null; phAllSync(sc); }
}
/* le nom exact sous lequel ses traits sont rangés (« dax » et « DAX ») */
const phKey = inst => Object.keys(CV.drAll || {}).find(k => phUp(k) === phUp(inst)) || inst;
function phAllSync(sc) {
  const al = $('pUtAlign'); if (!al) return; let b = $(sc + 'PhAll');
  if (!b) { b = document.createElement('button'); b.type = 'button'; b.id = sc + 'PhAll'; b.className = 'ph-all'; b.onclick = () => phAll(sc); (utBlk('p', 'M5') || al).after(b); } /* sous les lignes : au-dessus, il les poussait vers le bas au moment où il touchait */
  const w = PHO.all && PHO.all.sc === sc ? PHO.all : null, can = phCan(phInstOf(sc)), L = can ? phUts(sc) : []; b.classList.toggle('hide', !w && !L.length); b.disabled = !!w; b.classList.toggle('busy', !!w);
  const again = L.length && L.every(k => phSrc(sc)[k].images.some(r => r.cv && r.cv.auto));
  const h = w ? `${cvIc('snap')}<b>Photo ${w.i} sur ${w.n}</b><small>${w.ut}</small>`   : `${cvIc('snap')}<b>${again ? 'Refaire les photos' : L.length > 1 ? `Photo de mes ${L.length} UT` : 'Photo de mon UT'}</b><small>${L.join('  ')}</small>`; if (b.dataset.h !== h) { b.dataset.h = h; b.innerHTML = h; }
}

/* ---------- les boutons des fiches ---------- */
/* derrière le « + » : cadrer soi-même sur le graphique, ou importer ; chacun son nom, plus deux icônes à deviner */
function phTool(k, cb) {
  const ct = ctReady(), g = cb.parentElement.querySelector('[data-phgal]'); cb.classList.toggle('hide', !ct);
  if (!g._h) { g._h = 1; g.innerHTML = `${cvIc('imp')}<span>Importer une image</span>`; cb.innerHTML = `${cvIc('chart')}<span>Cadrer moi-même</span>`; }
}
function phSync() {
  const ct = ctReady(), a = $('tAddBtn'), g = $('tAddGal'); phAllSync('p');
  { const h = ct ? `${cvIc('draw')}<span><b>Dessiner mon scénario</b><small>Sur ton graphique, dans l’UT que tu veux</small></span>` : `${cvIc('imp')}<span><b>Importer une image</b><small>Puis dessine dessus. Branche cTrader pour partir de ton graphique</small></span>`; if (a._h !== h) { a._h = h; a.innerHTML = h; } }
  if (!g._h) { g._h = 1; g.innerHTML = `${cvIc('imp')}<small>Importer</small>`; } g.classList.toggle('hide', !ct);
  if (PHO.p !== ct) { PHO.p = ct; try { utSyncAll('p'); } catch { } }
}
let phT = 0; const phSoon = () => { clearTimeout(phT); phT = setTimeout(phSync, 60); };
['input', 'change', 'click'].forEach(n => $('prepare').addEventListener(n, phSoon));
document.addEventListener('click', e => { const g = e.target.closest('[data-phgal]'); if (!g) return; const [sc, k] = g.dataset.phgal.split(':'); phGallery(k ? { sc, ut: k } : { sc, scen: 1 }); });
/* une photo rouvre le vrai graphique, au moment où elle a été prise */
const phOpenable = it => { const c = it && (it.cv || it.ref && it.ref.cv); return c && phCan(c.inst) ? c : null; };
function phReopen(c) {
  const go = () => { chartOpen(); PHO.mark = { inst: c.inst, t: c.t, fit: false }; cvSet(c.inst, c.ut); CV.off = 0; CV.ym = null; CV.sel = null; cvDrChrome(); cvChrome(); cvDirty(); };
  let done = false; const once = () => { if (done) return; done = true; removeEventListener('popstate', once); setTimeout(go, 0); }; addEventListener('popstate', once); setTimeout(once, 450); /* la visionneuse rend d'abord son « retour » */
}
