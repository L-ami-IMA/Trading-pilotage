/* ==========================================================================
   RELIRE UNE IDÉE (26/12, sa demande : « pas trop clair au niveau de ma lecture puis scénario… lecture par UT, catastrophique »)
   Une page qui se lit de haut en bas, sans cadre dans un cadre : ma lecture → mon scénario → mes UT → la suite → gérer.
   · Les UT : une rangée à toucher (ou glisser l'image), UNE UT à la fois, son texte d'abord, sa photo en grand. Le même bloc sert à la fiche d'une position (utReadBlocks).
   · Ce qu'on fait le plus (reprendre, préparer) reste sous le pouce ; ranger et supprimer sont en bas, chacun dit ce qu'il fait.
   ========================================================================== */
const AV_I = {
  box: '<rect x="3" y="4" width="18" height="5" rx="1.500"/><path d="M5 9v9.500A1.500 1.500 0 0 0 6.500 20h11a1.500 1.500 0 0 0 1.500-1.500V9M10 13h4"/>',
  bin: '<path d="M4 6.500h16M9 6.500V4h6v2.500M6.500 6.500 7.500 20h9l1-13.500M10.500 10.500v5.500M13.500 10.500v5.500"/>',
  back: '<path d="M4 9h11a5 5 0 0 1 0 10h-4M8 5 4 9l4 4"/>'
};
const avIc = k => `<svg class="hm-ic" viewBox="0 0 24 24" aria-hidden="true">${AV_I[k]}</svg>`;
/* un prix ne se coupe jamais en bout de ligne */
const avNb = h => h.replace(/(\d) (?=\d{3}(?!\d))/g, '$1\u00a0'), avRt = v => avNb(richText(v));
const AV_BR = { main: 'Scénario principal', alt: 'Si ça ne part pas comme prévu', inv: 'Ce qui l’annule', cond: 'Je n’entre que si' };

/* ---------- le scénario en branches : le principal en grand, puis le reste ---------- */
function scnHtml(txt, min = 1) {
  const K = ['main', 'alt', 'inv', 'cond'], b = brParse(txt, K), L = K.filter(k => b[k]); if (L.length < min || !L.length) return min > 1 ? null : '';
  /* le prix à retenir de chaque branche : l'arrivée du scénario, le seuil d'une annulation */
  const lvl = (v, last) => { const x = (v.match(/\d{1,3}(?:[  ]\d{3})+(?:[.,]\d+)?|\d{3,6}(?:[.,]\d+)?|\d+[.,]\d+/g) || []); return x.length ? last ? '→ ' + x[x.length - 1] : x[0] : ''; };
  return `<div class="av-b">${L.map(k => { const p = lvl(b[k], k === 'main' || k === 'alt'); return `<div class="${k}"><small>${AV_BR[k]}${p ? `<b>${esc(p)}</b>` : ''}</small><p>${avNb(esc(b[k]))}</p></div>`; }).join('')}</div>${richText(b.extra.join('\n'))}`;
}

/* ---------- lecture par UT ---------- */
const UTV_T = { up: ['▲', 'Hausse'], down: ['▼', 'Baisse'], range: ['↔', 'Range'], unsure: ['?', 'Incertain'] };
function utReadBlocks(uts, gal) {
  const u = uts || {}, U = UTS.filter(([k]) => u[k] && (u[k].trend || rowsOf(u[k]).some(rowFilled))); if (!U.length) return '';
  const rich = k => rowsOf(u[k]).some(rowFilled), first = (U.find(([k]) => rich(k)) || U[0])[0];
  return `<div class="utv"><div class="utv-t" role="tablist">${U.map(([k]) => { const t = u[k].trend || '', pic = rowsOf(u[k]).some(r => r.data); return `<button type="button" role="tab" data-utv="${k}" class="${t || 'none'}${k === first ? ' on' : ''}" aria-selected="${k === first}" aria-label="${k}, ${t ? UTV_T[t][1] : 'sans tendance'}${pic ? ', avec photo' : ''}"><i>${t ? UTV_T[t][0] : '·'}</i><b>${k}</b>${pic ? '<u></u>' : ''}</button>`; }).join('')}</div>
    ${U.map(([k, l]) => {
      const t = u[k].trend || '', rows = rowsOf(u[k]).filter(rowFilled), words = rows.filter(r => !r.data), pics = rows.filter(r => r.data), N = words.map(r => utSplitNote(r.note)), T = x => avRt(x.replace(/ · /g, '\n')), tags = [...new Set(N.flatMap(n => n.tags))];
      const body = `${N.filter(n => n.text).map(n => `<div class="utv-x">${T(n.text)}</div>`).join('')}${tags.length ? `<div class="utv-g">${tags.map(x => `<span>${esc(x)}</span>`).join('')}</div>` : ''}${pics.map(r => { gal.push({ data: r.data, name: r.name, note: r.note, cv: r.cv, label: `${l} · ${k}` }); const n = utSplitNote(r.note || ''); return `${n.text ? `<div class="utv-x">${T(n.text)}</div>` : ''}${n.tags.length ? `<div class="utv-g">${n.tags.map(x => `<span>${esc(x)}</span>`).join('')}</div>` : ''}<img src="${r.data}" alt="Photo ${k}" data-gz="${gal.length - 1}">`; }).join('')}`;
      return `<div class="utv-p${k === first ? ' on' : ''}" data-utvp="${k}"><h4 class="${t || 'none'}"><b>${k}</b><span>${t ? `${UTV_T[t][0]} ${UTV_T[t][1]}` : 'sans tendance'}</span></h4>${body || '<p class="utv-0">Tendance notée, sans photo ni texte.</p>'}</div>`;
    }).join('')}</div>`;
}
function utvGo(box, k, dir) {
  box.querySelectorAll('[data-utv]').forEach(b => { const on = b.dataset.utv === k; b.classList.toggle('on', on); b.setAttribute('aria-selected', on); });
  box.querySelectorAll('[data-utvp]').forEach(p => { const on = p.dataset.utvp === k; p.classList.toggle('on', on); if (on) p.style.setProperty('--dx', (dir || 0) * 26 + 'px'); });
}
document.addEventListener('click', e => { const b = e.target.closest('[data-utv]'); if (!b) return; ordVib(8); const L = [...b.parentElement.children]; utvGo(b.closest('.utv'), b.dataset.utv, Math.sign(L.indexOf(b) - L.findIndex(x => x.classList.contains('on')))); });
/* glisser l'UT affichée : la suivante, plus petite ; la précédente, plus grande */
{ let q = null;
  document.addEventListener('touchstart', e => { const p = e.touches.length === 1 && e.target.closest('.utv-p'); q = p ? { p, x: e.touches[0].clientX, y: e.touches[0].clientY } : null; }, { passive: true });
  document.addEventListener('touchend', e => { if (!q) return; const { p, x, y } = q, t = e.changedTouches[0], dx = t.clientX - x; q = null; if (Math.abs(dx) < 48 || Math.abs(dx) < 1.6 * Math.abs(t.clientY - y)) return; const box = p.closest('.utv'), L = [...box.querySelectorAll('[data-utv]')], n = L[L.findIndex(b => b.dataset.utv === p.dataset.utvp) + (dx < 0 ? 1 : -1)]; if (n) { ordVib(8); utvGo(box, n.dataset.utv, dx < 0 ? 1 : -1); } }, { passive: true });
}

/* ---------- la suite : ses niveaux ou ce qu'il attend, puis les positions nées de l'idée ---------- */
function avNext(a, born) {
  const out = [], mt = (l, v, sub, tn) => String(v || '').trim() ? mtile(l, esc(v), sub || '', tn || '') : '', tx = (l, v, c) => richText(v) ? `<div class="av-n${c ? ' ' + c : ''}"><small>${l}</small><div class="rtext">${avRt(v)}</div></div>` : '';
  if (a.aNextKind === 'opp') {
    const rr = rrCalc({ dir: a.aOppDir, entry: a.aOppEntry, stop: a.aOppStop, target: a.aOppTarget }), lad = planRuler({ d: sgn(a.aOppDir), e: num(a.aOppEntry), sl: num(a.aOppStop), tp: num(a.aOppTarget), f: v => pxTxt(v) });
    const T = (lad ? '' : mt('Ratio', Number.isFinite(rr.planned) ? fmM(rr.planned) + ' R' : '', 'à l’objectif')) + mt('Lot', a.aOppLot) + mt('Risque max', a.aOppRisk) + mt('Perte au stop', a.aOppLoss) + mt('Gain visé', a.aOppGain);
    out.push(`${lad || `<div class="av-px">${[['Stop', a.aOppStop], ['Entrée', a.aOppEntry], ['Objectif', a.aOppTarget]].filter(x => x[1]).map(([l, v]) => `<span><small>${l}</small><b>${esc(pxTxt(v))}</b></span>`).join('')}</div>`}${T ? `<div class="mtiles">${T}</div>` : ''}`);
    /* la condition est déjà une branche du scénario quand elle vient de la fiche */
    if (!brParse(a.aScenario, ['main', 'alt', 'inv', 'cond']).cond) out.push(tx('Je n’entre que si', a.aOppCond));
    if (a.rd && RC_L[a.rd.r]) out.push(`<p class="av-s">${RC_L[a.rd.r].replace(/^./, c => c.toUpperCase())}, ${esc(wtWhen(a.rd.at))}.</p>`);
  } else if (a.aNextKind === 'wait') {
    out.push(a.hit || a.watch ? `<p class="av-w ${a.hit ? 'ok' : 'warn'}">${hmIc('wait')}<b>${a.hit ? esc(wtHitTxt(a)) : (born ? '' : 'Je surveille : ') + esc(wtTxt(a.watch))}</b></p>` : '', tx('Ce que j’attends, ou ne comprends pas encore', a.aWaitWhat), tx('Jusqu’où j’attends', a.aWaitUntil), tx('Ce qui lèverait le doute', a.aWaitScenario));
  } else out.push('<p class="av-s">Lecture gardée, sans niveaux.</p>');
  return out.join('');
}

/* ---------- la page ---------- */
function showA(id, fromPop) {
  const a = analyses.find(x => x.id === id); if (!a) return;
  const d = $('aDetail'); d.classList.remove('hide'); $('aListCard').classList.add('hide'); $('analyses').classList.add('detail-open');
  if (!fromPop) navDetail('analyses', 'a', id); window.scrollTo(0, 0);
  const gal = [], ps = posOf(a), f = a.f || {}, S = v => String(v ?? '').trim(), nm = anaTitle(a), K = aSeen(a.uts), alive = !a.end && !ps.length;
  const born = ps.some(t => isExec(t) || isClosed(t)); /* elle a donné une position : ni « C'est arrivé », ni « Préparer maintenant » (01/01) */
  const st = born && !a.end ? ['', ps.length > 1 ? `Devenue ${ps.length} positions` : 'Devenue une position'] : a.end ? ['', a.end.k === 'inv' ? 'Invalidée' : a.end.k === 'beta' ? 'Déjà tradée dans la bêta' : 'Rangée'] : a.hit ? ['ok', 'C’est arrivé'] : a.aNextKind === 'opp' ? ['ok', 'Niveaux posés'] : a.aNextKind === 'wait' ? ['warn', 'J’attends'] : ['', 'Lecture seule'];
  const now = alive && a.aNextKind ? paState(a) : null, upd = a.updated && a.created && a.updated.slice(0, 16) !== a.created.slice(0, 16);
  const sec = (k, t, h) => h ? `<section class="av-c" data-av="${k}"><h3>${t}</h3>${h}</section>` : '';
  /* les mots d'abord (le principal en grand), puis la photo du scénario */
  const fut = (a.images || []).filter(x => x && x.data), pic = im => { gal.push({ data: im.data, name: im.name, note: im.note, cv: im.cv, label: 'Mon scénario' }); return `<img src="${im.data}" alt="Mon scénario" loading="lazy" data-gz="${gal.length - 1}">${S(im.note) ? `<p class="av-cap">${esc(im.note)}</p>` : ''}`; };
  const scn = (scnHtml(a.aScenario) || richText(a.aScenario)) + fut.map(pic).join('') + (richText(f.tReason) ? `<div class="av-n"><small>Pourquoi elle mérite ton capital</small><div class="rtext">${avRt(f.tReason)}</div></div>` : '');
  const read = (richText(a.aReading) ? `<div class="rtext">${avRt(a.aReading)}</div>` : '') + (richText(a.aNote) ? `<div class="av-n"><small>Notes</small><div class="rtext">${avRt(a.aNote)}</div></div>` : '');
  const ups = a.updates || [], pos = ps.length ? `${anaMarketHtml(a)}<div class="js-l">${ps.map(t => isExec(t) || isClosed(t) ? jRow(t, new Set()) : jReadyRow({ t, say: paState(idAs(t)) })).join('')}</div>` : '';
  const go1 = born ? 'Préparer une autre position' : a.aNextKind === 'opp' && !a.rd && !a.end ? 'Préparer la position' : a.hit && !a.end ? 'Préparer maintenant' : 'Reprendre cette idée', gr = ctReady() && idList().some(o => o.id === id && o.inst);
  d.innerHTML = `<div class="av">
    <button type="button" class="av-back" id="closeAD">${avIc('back')}${navBackTo() ? 'Retour' : 'Idées'}</button>
    <div class="av-h"><h2>${esc(nm)}</h2>
      <div class="av-m">${a.aInstrument && a.aInstrument !== nm ? `<b>${esc(a.aInstrument)}</b>` : ''}${dirPill(a.aOppDir)}<span class="${st[0]}">${st[1]}</span>${S(f.tMode) ? `<span>${esc(f.tMode)}</span>` : ''}</div>
      <small>${esc(fmtDate(a.aDate || a.created))}${upd ? ', reprise ' + esc(ago(a.updated)) : ''}</small>
      ${now && now[1] ? `<p class="av-now ${now[0]}">${esc(now[1])}</p>` : ''}
      ${K.length ? silHtml(a.uts, K) : ''}${utAlignBar(a.uts)}</div>
    ${sec('read', 'Ma lecture', read || (scn || a.aNextKind === 'opp' ? '' : '<p class="av-s">Rien d’écrit.</p>'))}
    ${sec('scn', 'Mon scénario', scn)}
    ${sec('uts', 'Mes unités de temps', utReadBlocks(a.uts, gal))}
    ${sec('next', a.aNextKind === 'wait' ? born ? 'Ce que j’attendais' : 'Ce que j’attends' : a.aNextKind === 'opp' ? 'Mes niveaux' : 'La suite', avNext(a, born))}
    ${sec('pos', ps.length > 1 ? `Les ${ps.length} positions qui en sont nées` : 'La position qui en est née', pos)}
    ${ups.length > 1 ? `<details class="av-c av-u"><summary>${ups.length} mises à jour${hmIc('down')}</summary>${ups.slice().reverse().map(u => `<p><b>${esc(u.label)}</b>${u.kind === 'opp' ? ', avec niveaux' : u.kind === 'wait' ? ', en attente' : ''}<small>${new Date(u.date).toLocaleString('fr-FR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</small></p>`).join('')}</details>` : ''}
    <section class="av-c av-gr" data-av="manage"><h3>Gérer</h3>
      ${a.end ? `<button type="button" id="backA">${avIc('back')}<span><b>Remettre dans tes idées</b><small>Elle revient sur l’Accueil</small></span></button>` : ps.length ? '' : `<button type="button" id="endA">${avIc('box')}<span><b>Ranger</b><small>Elle quitte l’Accueil et reste ici, dans le Journal</small></span></button>`}
      <button type="button" id="deleteA" class="del">${avIc('bin')}<span><b>Supprimer</b><small>L’idée et ses photos, pour de bon</small></span></button>
      <div id="aDeleteConfirm"></div></section>
    <div class="a-dock">${gr ? `<button type="button" class="g" id="aGraph">${cvIc('chart')}<small>Graphique</small></button>` : ''}<button type="button" class="m" id="editA">${go1}${hmIc('go')}</button></div></div>`;
  d.querySelectorAll('[data-gz]').forEach(el => el.onclick = () => openLightbox(gal, Number(el.dataset.gz)));
  d.querySelectorAll('.jr[data-t]').forEach(el => el.onclick = e => { e.stopPropagation(); go('journal'); showT(el.dataset.t); });
  d.querySelectorAll('.xc').forEach(x => x.addEventListener('click', async e => { const n = dataRev; await xcHandler(e); if (dataRev !== n && !d.classList.contains('hide')) showA(id, true); })); /* « Pas prise » d'ici : le bouton ne faisait rien */
  $('closeAD').onclick = () => navBack(d); $('editA').onclick = () => { ordVib(10); positionFromAnalysis(a.id); }; $('aGraph')?.addEventListener('click', () => { ordVib(8); idGraph(a.id); });
  $('endA')?.addEventListener('click', async () => { await idEndAsk(a.id); showA(a.id, true); }); $('backA')?.addEventListener('click', async () => { ordVib(10); await idEnd(a.id, true); toast('Idée remise.'); showA(a.id, true); });
  $('deleteA').onclick = () => {
    ordVib(20); const c = $('aDeleteConfirm'); c.innerHTML = `<p>Supprimer cette idée pour de bon ?${ps.length ? ps.length > 1 ? ' Les fiches de ses positions restent.' : ' La fiche de la position reste.' : ''}</p><div><button type="button" id="cancelDelA">Garder</button><button type="button" class="yes" id="confirmDelA">Supprimer</button></div>`; c.scrollIntoView({ block: 'center', behavior: 'smooth' });
    $('cancelDelA').onclick = () => { c.innerHTML = ''; };
    $('confirmDelA').onclick = async () => { try { await dbDel('analyses', id); } catch (e) { toast('Pas supprimée : ' + e.message, true); return; } closeDetail(d); await refresh(); toast('Idée supprimée.'); };
  };
}
