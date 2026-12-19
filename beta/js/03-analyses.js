/* ==========================================================================
   7. MODULE ANALYSES
   ========================================================================== */
$('aFiles').onchange = async e => {
  const first = !newA.some(x => x && x.data);
  newA.push(...await processImages(e.target.files));
  renderUploadPreview('aPreview', newA);
  e.target.value = '';
  /* première capture du scénario futur : on propose tout de suite de tracer le chemin attendu */
  if (first && newA[0]?.data && await editImg(newA[0])) renderUploadPreview('aPreview', newA);
};

function clearA() {
  $('aId').value = '';
  AF.forEach(k => $(k).value = '');
  $('aType').value = 'Multi-UT';
  newUT = emptyUT();
  if (utOpen) [...utOpen].forEach(x => x.startsWith('a:') && utOpen.delete(x));
  renderAllUT();
  resetPairs('ana');
  setATab('uts');
  clearTimeout(aDraftT);
  if (db) dbDel('meta', 'draftA').catch(() => {});
  $('aDate').value = now();
  syncNext();
  syncSeg();
  newA = [];
  renderUploadPreview('aPreview', newA);
  $('aHeading').textContent = 'Nouvelle analyse de marché';
}

function newAnalysis() {
  const inProgress = !$('aId').value && (['aInstrument', 'aReading', 'aScenario', 'aNote'].some(k => $(k).value.trim()) || UTS.some(([k]) => utHas(newUT[k])));
  if (inProgress) toast('Brouillon en cours repris.'); else clearA();
  go('prepare');
  setPrepTab('ana');
}

async function saveAnalysis() {
  $('aUT').value = utLabel(newUT) || $('aUT').value;
  $('aBias').value = biasOf(newUT) || $('aBias').value;
  const id = $('aId').value || crypto.randomUUID();
  const old = analyses.find(a => a.id === id);
  const record = { ...(old || {}), id };
  AF.forEach(k => record[k] = $(k).value);
  record.uts = finalizeUT(newUT);
  record.images = newA.slice();
  record.created = old?.created || new Date().toISOString();
  record.updated = new Date().toISOString();
  record.link = old?.link || '';
  /* état au moment de l’analyse (relevé valable seulement), gardé tel quel aux mises à jour */
  record.aState = old?.aState || (acts[0] && actAge() <= cfgN('fresh') ? { level: acts[0].level, urge: acts[0].urge } : null);
  record.updates = [...(old?.updates || []), { date: record.updated, label: old ? 'Mise à jour' : 'Création', kind: record.aNextKind || '' }];

  try {
    await dbPut('analyses', record);
    upsert(analyses, record);
    clearA();
    hideDetailUI($('aDetail'));
    renderAll();
    toast('Analyse enregistrée.');
    if (old) { go('analyses'); showA(id); } else goHomeTo(id);
  } catch (err) {
    toast('Erreur sauvegarde analyse : ' + err.message, true);
  }
}

$('saveA').onclick = saveAnalysis;
$('aSearch').oninput = renderAnalyses;
$('aPeriod').onchange = renderAnalyses;
$('aSuiteF').onchange = renderAnalyses;
$('aFiltBtn').onclick = () => $('aFilt').classList.toggle('hide');
$('aFiltReset').onclick = () => { $('aSearch').value = ''; $('aPeriod').value = ''; renderAnalyses(); };

function renderAnalyses() {
  syncSeg();
  const q = $('aSearch').value.toLowerCase().trim(), su = $('aSuiteF').value, per = Number($('aPeriod').value) || 0;
  { const nf = (q ? 1 : 0) + (per ? 1 : 0); $('aFiltBtn').textContent = '⚙︎ Filtres' + (nf ? ' · ' + nf : ''); $('aFiltBtn').classList.toggle('on', !!nf); }
  const arr = analyses
    .filter(a => !q || [a.aName, a.aInstrument, a.aUT, a.aType, a.aReading, a.aScenario, a.aNote, ...Object.values(a.uts || {}).map(u => u.note)].some(x => String(x || '').toLowerCase().includes(q)))
    .filter(a => !su || (su === 'none' ? !a.aNextKind : a.aNextKind === su))
    .filter(a => !per || toTs(a.aDate || a.created) >= Date.now() - per * 864e5)
    .sort((a, b) => toTs(b.aDate || b.created) - toTs(a.aDate || a.created));
  $('aCount').textContent = analyses.length ? `${plur(arr.length, 'analyse')} sur ${analyses.length}` : '';

  /* une carte = un verdict (la suite donnée), l'alignement des UT, puis ce que le marché en a dit ; regroupées par jour */
  let lastAD = null;
  const byADay = {}; arr.forEach(a => { const k = dayOf(toTs(a.aDate || a.created)); const B = byADay[k] || (byADay[k] = { n: 0, opp: 0 }); B.n++; if (a.aNextKind === 'opp') B.opp++; });
  const aDayHead = a => { const k = dayOf(toTs(a.aDate || a.created)); if (k === lastAD) return ''; lastAD = k; const B = byADay[k], lab = k ? new Date(k + 'T12:00').toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' }) : 'Sans date';
    return `<div class="dayh"><b>${esc(lab.charAt(0).toUpperCase() + lab.slice(1))}</b><span>${B.n} analyse${B.n > 1 ? 's' : ''}${B.opp ? ` · <b class="tc-ok">${B.opp} opportunité${B.opp > 1 ? 's' : ''}</b>` : ''}</span></div>`; };
  $('aList').innerHTML = arr.map(a => {
    const im = (a.images || []).find(x => x && x.data), dir = a.aOppDir === 'Vente' ? '▼ ' : a.aOppDir === 'Achat' ? '▲ ' : '';
    const pill = a.aNextKind === 'opp' ? `<span class="ai-v ok">🟢 ${dir}Opportunité</span>` : a.aNextKind === 'wait' ? '<span class="ai-v warn">🟠 En attente</span>' : '<span class="ai-v">⚪ Sans suite</span>';
    const ps = posOf(a), done = ps.filter(isClosed), rated = done.filter(t => ['ok', 'partial', 'ko'].includes(t.close?.read)), ok = rated.filter(t => t.close.read === 'ok').length;
    const rs = done.map(rReal).filter(v => v !== null), sumR = rs.reduce((x, y) => x + y, 0), sc = done.filter(t => !processScore(t).pending), conf = sc.filter(t => processScore(t).n === 5).length;
    const out = ps.length ? `<div class="ai-out"><span>➜ ${ps.length} position${ps.length > 1 ? 's' : ''}${ps.length > done.length ? ` <small>(${ps.length - done.length} en cours)</small>` : ''}</span>${rated.length ? `<span class="${ok / rated.length >= 0.67 ? 'tc-ok' : ok ? 'tc-warn' : 'tc-bad'}">${ok ? '✓' : '✗'} scénario ${ok} sur ${rated.length}</span>` : ''}${sc.length ? `<span class="${conf === sc.length ? 'tc-ok' : 'tc-bad'}">règles ${conf} sur ${sc.length}</span>` : ''}${rs.length ? `<b class="${sumR < -0.005 ? 'tc-bad' : sumR > 0.005 && conf === sc.length ? 'tc-ok' : ''}">${rR(sumR)}</b>` : ''}</div>` : '';
    return `${aDayHead(a)}
    <div class="item aitem ai2" tabindex="0" role="button" data-a="${a.id}">
      ${im ? `<img class="ai-th" src="${im.data}" alt="" loading="lazy">` : '<div class="ai-th ai-none">🧭</div>'}
      <div class="ai-b">
        <div class="ai-top"><div style="min-width:0"><b class="ai-t">${esc(anaTitle(a))}</b><small>${esc(fmtWhen(a.aDate || a.created))}${a.aType ? ' · ' + esc(a.aType) : ''}</small></div>${pill}</div>
        ${utAlignBar(a.uts)}
        ${out}
      </div>
    </div>`;
  }).join('') || (analyses.length ? '<div class="empty">Aucune analyse ne correspond à ce filtre.</div>' : '<div class="empty big"><i>🔎</i><b>Aucune analyse pour l’instant</b><span>Tout part de la lecture du marché : une analyse finit en opportunité ou en attente.</span><button type="button" onclick="newAnalysis()">Faire ma première analyse</button></div>');

  document.querySelectorAll('[data-a]').forEach(el => {
    el.onclick = () => showA(el.dataset.a);
  });
}

/* Scénario en fourche : principal (vert), alternative (orange), invalidation (rouge), condition (bleu) */
function scenarioFork(txt) {
  const KIND = { 'scénario principal': ['main', 'Scénario principal'], 'alternative': ['alt', 'Alternative'], 'invalidation': ['inv', 'Invalidation'], 'je n’entre que si': ['cond', 'Je n’entre que si'], "je n'entre que si": ['cond', 'Je n’entre que si'] };
  const br = [], rest = [];
  String(txt || '').split('\n').forEach(l => {
    const L = l.trim(), m = L.match(/^([A-Za-zÀ-ÿ’'][^:]{1,48}?)\s*:\s*(.*)$/), k = m && KIND[m[1].trim().toLowerCase()];
    if (k) { if (m[2].trim()) br.push([k, m[2].trim()]); } else if (L) rest.push(L);
  });
  if (br.length < 2) return null;
  const lvl = (v, last) => { const x = (v.match(/\b\d{1,6}(?:[.,]\d+)?\b/g) || []).filter(n => n.length >= 3 || /[.,]/.test(n)); return x.length ? (last ? '→ ' + x[x.length - 1] : x[0]) : ''; };
  return `<div class="fork">${br.map(([[c, l], v]) => { const p = lvl(v, c === 'main' || c === 'alt'); return `<div class="fk ${c}"><b>${l}${p ? `<span class="lvl">${esc(p)}</span>` : ''}</b>${esc(v)}</div>`; }).join('')}</div>` + richText(rest.join('\n'));
}
/* Retour du marché : ce que sont devenues les positions issues de l'analyse */
function anaMarketHtml(a) {
  const ps = posOf(a), done = ps.filter(isClosed);
  if (!ps.length) return '';
  if (!done.length) return `<div class="rmkt">➜ ${ps.length} position${ps.length > 1 ? 's' : ''} issue${ps.length > 1 ? 's' : ''} de cette analyse, pas encore clôturée${ps.length > 1 ? 's' : ''}.</div>`;
  const rs = done.map(rReal).filter(v => v !== null), sumR = rs.reduce((x, y) => x + y, 0);
  const rated = done.filter(t => ['ok', 'partial', 'ko'].includes(t.close?.read)), ok = rated.filter(t => t.close.read === 'ok').length;
  const wins = done.filter(t => Number(t.close.pnl) > 0).length;
  const head = rated.length ? `Scénario validé par <b>${ok}/${rated.length}</b> position${rated.length > 1 ? 's' : ''}` : `<b>${wins}/${done.length}</b> position${done.length > 1 ? 's' : ''} gagnante${wins > 1 ? 's' : ''}`;
  const sc = done.filter(t => !processScore(t).pending), conf = sc.filter(t => processScore(t).n === 5).length;
  const tone = rated.length ? (ok / rated.length >= .67 ? 'ok' : ok ? 'warn' : 'bad') : '';
  return `<div class="rmkt ${tone}">${head}${sc.length ? ` · <b class="${conf === sc.length ? 'tc-ok' : 'tc-bad'}">${conf}/${sc.length} conformes</b>` : ''}${rs.length ? ` · ${fmtR(sumR)} au total` : ''}${ps.length > done.length ? ` · ${ps.length - done.length} en cours` : ''}</div>`;
}
function showA(id, fromPop) {
  const a = analyses.find(x => x.id === id);
  if (!a) return;
  const d = $('aDetail');
  d.classList.remove('hide');
  $(d.id === 'aDetail' ? 'aListCard' : 'jListCard').classList.add('hide');
  $(d.id === 'aDetail' ? 'analyses' : 'journal').classList.add('detail-open');
  if (!fromPop) navPush({ page: d.id === 'aDetail' ? 'analyses' : 'journal', detail: { k: d.id === 'aDetail' ? 'a' : 't', id } });
  window.scrollTo(0, 0);
  const gal = [];
  const nPos = posOf(a).length;
  const suite = a.aNextKind === 'opp' ? '<span class="badge ok">🟢 Opportunité</span>' : a.aNextKind === 'wait' ? '<span class="badge warn">🟠 En attente</span>' : '<span class="badge">⚪ Sans suite</span>';
  const readHtml = [
    ['aReading', '🔭 Synthèse : ce que disent les UT ensemble'],
    ['aScenario', '🧭 Scénario principal, alternative, invalidation'],
    ['aNote', '📝 Bilan / notes']
  ].map(([k, l]) => { const h = (k === 'aScenario' && scenarioFork(a[k])) || richText(a[k]); return h ? `<div class="rblock"><small>${l.replace(/^\S+\s/, '')}</small><div class="rtext">${h}</div></div>` : ''; }).join('');
  const fut = (a.images || []).filter(x => x && x.data);
  let heroImg = '';
  if (fut.length) { gal.push({ data: fut[0].data, name: fut[0].name, note: fut[0].note, label: 'Scénario futur' }); heroImg = `<img class="rh-img" src="${fut[0].data}" alt="Mon scénario futur" data-gz="${gal.length - 1}">${String(fut[0].note || '').trim() ? `<small class="hint" style="display:block;margin-top:6px">${esc(fut[0].note)}</small>` : ''}`; }
  const futHtml = galHtml(fut.slice(1), gal, () => 'Scénario futur');
  const utHtml = utReadBlocks(a.uts, gal);
  d.innerHTML = `
    <div class="row" style="justify-content:flex-end;margin-top:0">
      <button type="button" class="ghost small-btn" id="closeAD">← Retour à la liste</button>
    </div>
    <div class="rhero ${a.aNextKind === 'opp' ? 's-ok' : a.aNextKind === 'wait' ? 's-warn' : ''}">
      <div class="rh-inst">${esc(anaTitle(a))}</div>
      <div class="rh-meta">${a.aInstrument && a.aInstrument !== anaTitle(a) ? `<span class="badge">${esc(a.aInstrument)}</span>` : ''}${a.aBias ? `<span class="badge">Biais ${esc(a.aBias)}</span>` : ''}${suite}${nPos ? `<span class="badge">➜ ${plur(nPos, 'position')}</span>` : ''}</div>
      <small class="hint" style="display:block;margin:8px 0 12px">${esc(fmtDate(a.aDate || a.created))}${a.updated && a.created && a.updated.slice(0, 16) !== a.created.slice(0, 16) ? ' · mise à jour ' + esc(ago(a.updated)) : ''}</small>
      ${utStrip(a.uts)}${utAlignBar(a.uts)}
      ${heroImg}
      ${anaMarketHtml(a)}
    </div>
    <div class="tabbar" id="aTabs">
      <button type="button" data-tab="read">🧭 Lecture</button>
      <button type="button" data-tab="uts">🔭 UT en détail</button>
      <button type="button" data-tab="next">➜ Suite</button>
      <button type="button" data-tab="manage">⚙️ Gérer</button>
    </div>
    <div class="tpanel" data-p="read"><h3 class="sec-title">🧭 Ma lecture</h3>
      ${readHtml || '<div class="empty">Aucune synthèse écrite.</div>'}
      ${futHtml ? `<div class="rsub">Autres captures du scénario</div>${futHtml}` : ''}
    </div>
    <div class="tpanel" data-p="uts"><h3 class="sec-title">🔭 Lecture par unité de temps</h3>${utHtml || '<div class="empty">Aucune lecture par UT.</div>'}</div>
    <div class="tpanel" data-p="next"><h3 class="sec-title">➜ Suite donnée</h3>${nextHtml(a)}</div>
    <div class="tpanel" data-p="manage"><h3 class="sec-title">⚙️ Gérer</h3>
      <div class="actions"><button type="button" id="editA">✏️ Mettre à jour</button><button type="button" id="deleteA" class="danger">Supprimer</button></div>
      <div id="aDeleteConfirm"></div>
    </div>
  `;
  d.querySelectorAll('[data-gz]').forEach(el => el.onclick = () => openLightbox(gal, Number(el.dataset.gz)));

  $('closeAD').onclick = () => closeDetail(d);
  const setATabD = (tab, scroll) => {
    d.querySelectorAll('#aTabs [data-tab]').forEach(b => b.classList.toggle('on', b.dataset.tab === tab));
    if (scroll) scrollToPanel(d.querySelector(`.tpanel[data-p="${tab}"]`), d.querySelector('.tabbar'));
  };
  $('aTabs').onclick = e => { const b = e.target.closest('[data-tab]'); if (b) setATabD(b.dataset.tab, true); };
  setATabD('read');
  const okA = { next: !!a.aNextKind, uts: UTS.some(([k]) => rowsOf((a.uts || {})[k]).some(rowFilled)), read: !!String(a.aReading || '').trim() || (a.images || []).length > 0 };
  d.querySelectorAll('#aTabs [data-tab]').forEach(b => b.classList.toggle('done', !!okA[b.dataset.tab]));
  $('aToPos')?.addEventListener('click', () => positionFromAnalysis(a.id));
  $('aUpd')?.addEventListener('click', () => $('editA').click());
  d.querySelectorAll('[data-pos]').forEach(el => el.onclick = () => { go('journal'); showT(el.dataset.pos); });

  $('editA').onclick = () => {
    $('aId').value = a.id;
    AF.forEach(k => $(k).value = a[k] || '');
    syncNext();
    syncSeg();
    newA = (a.images || []).map(i => ({ ...i }));
    renderUploadPreview('aPreview', newA);
    if (utOpen) [...utOpen].forEach(x => x.startsWith('a:') && utOpen.delete(x));
    newUT = cloneUT(a.uts);
    renderAllUT();
    refreshPairs('ana', true);
    $('aHeading').textContent = 'Modifier une analyse';
    setATab('uts');
    go('prepare');
    setPrepTab('ana');
  };

  $('deleteA').onclick = () => {
    $('aDeleteConfirm').innerHTML = `
      <div class="confirm-box">
        <p>Supprimer définitivement cette analyse et ses captures ?</p>
        <div class="actions" style="margin-top:6px">
          <button type="button" class="danger small-btn" id="confirmDelA">Oui, supprimer</button>
          <button type="button" class="ghost small-btn" id="cancelDelA">Annuler</button>
        </div>
      </div>
    `;
    $('cancelDelA').onclick = () => $('aDeleteConfirm').innerHTML = '';
    $('confirmDelA').onclick = async () => {
      await dbDel('analyses', id);
      closeDetail(d);
      await refresh();
      toast('Analyse supprimée.');
    };
  };

}
