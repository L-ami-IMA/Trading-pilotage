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
  clearTimeout(aDraftT); dGoA = null;
  if (db) dbDel('meta', 'draftA').catch(() => {});
  $('aDate').value = now();
  syncNext();
  syncSeg();
  newA = [];
  renderUploadPreview('aPreview', newA);
  $('aHeading').textContent = 'Nouvelle analyse';
}

/* rouvrir une analyse pour la modifier */
function aEdit(a) {
  if (!a) return;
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
  const suite = a.aNextKind === 'opp' ? '<span class="badge ok">Opportunité</span>' : a.aNextKind === 'wait' ? '<span class="badge warn">En attente</span>' : '<span class="badge">Sans suite</span>';
  const readHtml = [
    ['aReading', '🔭 Synthèse : ce que disent les UT ensemble'],
    ['aScenario', '🧭 Scénario principal, alternative, invalidation'],
    ['aNote', '📝 Bilan / notes']
  ].map(([k, l]) => { const h = (k === 'aScenario' && scenarioFork(a[k])) || richText(a[k]); return h ? `<div class="rblock"><small>${l.replace(/^\S+\s/, '')}</small><div class="rtext">${h}</div></div>` : ''; }).join('');
  const fut = (a.images || []).filter(x => x && x.data);
  let heroImg = '';
  if (fut.length) { gal.push({ data: fut[0].data, name: fut[0].name, note: fut[0].note, cv: fut[0].cv, label: 'Scénario futur' }); heroImg = `<img class="rh-img" src="${fut[0].data}" alt="Mon scénario futur" data-gz="${gal.length - 1}">${String(fut[0].note || '').trim() ? `<small class="hint" style="display:block;margin-top:6px">${esc(fut[0].note)}</small>` : ''}`; }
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
      ${aSeen(a.uts).length ? ppUtPath(a.uts, aSeen(a.uts)) : ''}${utAlignBar(a.uts)}
      ${heroImg}
      ${anaMarketHtml(a)}
    </div>
    <div class="tabbar" id="aTabs">
      <button type="button" data-tab="read">Lecture</button>
      <button type="button" data-tab="uts">UT en détail</button>
      <button type="button" data-tab="next">Suite</button>
      <button type="button" data-tab="manage">Gérer</button>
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

  $('editA').onclick = () => aEdit(a);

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
