/* ==========================================================================
   LA PORTE D'ENTRÉE DE PRÉPARER : TES IDÉES (23/12, puis 24/12 quand la fiche est devenue unique)
   · une carte = une touche. Tes idées vivantes, dessinées, avec ce que le prix a fait depuis (rdSince) ; toucher la reprend là où tu en étais ;
   · puis UNE question : « Toujours vraie ? ». Si le stop ou l'objectif a déjà été touché, l'appli le dit d'abord ;
   · une idée « j'attends… » demande si c'est arrivé, sauf si l'appli l'a vu arriver (53-attentes.js).
   Réponse gardée dans la fiche : tAnaOk = « <id>|ok ou chg ou no|<date> ». Ce n'est jamais un blocage.
   ========================================================================== */
var bridgeKey = '', bridgeQ = '', bridgeAll = false, bridgeOpen = {};
const PA_OLD = 14 * 864e5;
function linkedIds() { return [...$('tLinks').selectedOptions].map(o => o.value); }
function setLinked(id, on) { const o = [...$('tLinks').options].find(x => x.value === id); if (o) o.selected = on; if (!on && $('tAnaOk').value.startsWith(id + '|')) $('tAnaOk').value = ''; updatePrepareStatus(); saveDraftT(); }
const paTs = a => toTs(a.updated || a.created);
function anaMaxAge() { return { 'Scalping': 3, 'Day trading': 24, 'Swing': 24 * 7 }[$('tMode').value] || 24; }
/* ta réponse à « toujours vraie ? » : '', ok, chg (tu as corrigé la lecture) ou no (ce que tu attendais n'est pas arrivé) */
const anaAns = id => { const [i, v] = $('tAnaOk').value.split('|'); return i === id ? v : ''; };
function anaWarnings(a) {
  const w = [], dir = $('tDirection').value;
  if (stTense(a.aState)) w.push(['warn', `Faite en état ${isRed(a.aState) ? 'chaud' : 'tendu'} (${a.aState.level}/10). Relis-la à froid : c’est ce que tu vois, ou ce que tu voulais voir ?`]);
  if (a.aOppDir && dir && a.aOppDir !== dir) w.push(['bad', `Ton idée prévoyait ${a.aOppDir === 'Achat' ? 'un achat' : 'une vente'}, ta position est ${dir === 'Achat' ? 'un achat' : 'une vente'}. Qu’est-ce qui a changé ?`]);
  const ae = num(a.aOppEntry), pe = num($('tEntryPlan').value), as = num(a.aOppStop);
  if ([ae, pe, as].every(Number.isFinite) && ae !== as && Math.abs(pe - ae) > Math.abs(ae - as)) w.push(['warn', `Ton entrée (${$('tEntryPlan').value}) est à plus d’un stop de ta première idée (${a.aOppEntry}) : c’est encore le même trade ?`]);
  return w;
}
/* ce que le prix a fait depuis : [ton, phrase courte, phrase longue] */
function paState(a) { return paState0(a).map(x => String(x).replace(/(\d) (\d{3})/g, '$1\u00a0$2')); }
function paState0(a) {
  if (a.aNextKind === 'wait' && a.hit) return ['ok', wtHitTxt(a), `Ce que tu attendais est arrivé ${wtWhen(a.hit.at)}.`];
  if (a.aNextKind === 'wait' && a.watch) { const w = wtTxt(a.watch); return ['warn', w, `Je surveille : ${w}. Pas encore arrivé.`]; }
  if (a.aNextKind === 'wait') { const w = String(a.aWaitUntil || a.aWaitWhat || '').trim(); return ['warn', w ? `J’attends : ${w}` : 'Tu avais choisi d’attendre', w ? `Tu attendais : « ${w} ».` : 'Tu avais choisi d’attendre.']; }
  const r = rdSince(a); if (!r) return ['', a.aNextKind === 'opp' ? `Entrée ${a.aOppEntry || '—'}` : 'Lecture gardée, sans niveaux', ''];
  if (!r.st) return ['', a.aNextKind === 'opp' ? 'Niveaux incomplets' : 'Lecture gardée, sans niveaux', ''];
  const at = rdAgo(r.at), n = v => rdNum(v, v), oth = r.hi !== undefined ? ` Depuis, le prix est allé de ${n(r.lo)} à ${n(r.hi)}.` : '';
  if (r.st === 'dead') return ['bad', 'Stop déjà touché', `Ton stop a été touché ${at}. Ce scénario est mort.`];
  if (r.st === 'done') return ['bad', r.in ? 'Objectif déjà atteint' : 'Partie sans toi', `${r.in ? 'Le mouvement est fait' : 'Le prix est parti sans toi'} : objectif atteint ${at}. Entrer maintenant, c’est un autre trade.`];
  if (r.st === 'in') return ['warn', `Entrée touchée ${at}`, `Ton entrée a été touchée ${at}. Le prix est à ${rR(r.r)} : ${r.r > .3 ? 'tu lui cours après ?' : r.r < -.3 ? 'il va déjà contre toi.' : 'il est encore sur ton niveau.'}`];
  return ['ok', `À ${rdPts(r.d, r.px)} de ton entrée`, `Le prix est à ${rdPts(r.d, r.px)} de ton entrée, pas encore touchée.${oth}`];
}
function paRow(a, used) {
  const [tn, s] = paState(a), K = aSeen(a.uts), dead = tn === 'bad', nm = a.aName || String(a.aScenario || a.aReading || '').replace(/^[^:\n]{1,40}:\s*/, '').slice(0, 60);
  return `<button type="button" class="pa-c${dead ? ' off' : ''}" data-pa-pick="${a.id}">${K.length ? ppUtPath(a.uts, K, 86, 48) : `<span class="pa-0">${hmIc('read')}</span>`}
    <span class="pa-b"><b>${esc(a.aInstrument || '—')}${a.aNextKind === 'opp' ? jArw(a.aOppDir) : ''}<small>${esc(ago(a.updated || a.created))}</small></b>${nm ? `<span>${esc(nm.replace(/^\p{Ll}/u, c => c.toUpperCase()))}</span>` : ''}<em class="${tn}">${esc(s)}${used ? `, déjà ${plur(used, 'position')}` : ''}</em></span>${hmIc('go')}</button>`;
}
/* une fiche prête, dans la même liste : elle se rouvre telle quelle */
function paRowT(t) {
  const [tn, s] = paState(idAs(t)), K = aSeen(t.uts), nm = brParse(t.tAnticip, ['main', 'alt', 'inv', 'cond']).main;
  return `<button type="button" class="pa-c${tn === 'bad' ? ' off' : ''}" data-pa-t="${t.id}">${K.length ? ppUtPath(t.uts, K, 86, 48) : `<span class="pa-0">${hmIc('target')}</span>`}
    <span class="pa-b"><b>${esc(t.tInstrument || '—')}${jArw(t.tDirection)}<small>prête</small></b>${nm ? `<span>${esc(nm.slice(0, 60).replace(/^\p{Ll}/u, c => c.toUpperCase()))}</span>` : ''}<em class="${tn}">${esc(s)}</em></span>${hmIc('go')}</button>`;
}
function paLinked(a, exec) {
  const [tn, , long] = paState(a), v = anaAns(a.id), wait = a.aNextKind === 'wait', dead = tn === 'bad', open = !!bridgeOpen[a.id], K = aSeen(a.uts), W = anaWarnings(a);
  const df = UTS.map(([k]) => k).filter(k => { const x = ((a.uts || {})[k] || {}).trend, y = (newPUT[k] || {}).trend; return x && y && x !== y; }), nm = { up: 'hausse', down: 'baisse', range: 'range', unsure: 'incertain' };
  const old = (Date.now() - paTs(a)) / 36e5 > anaMaxAge();
  const auto = v === 'ok' && $('tAnaOk').value.endsWith('|auto'), ask = exec || auto || wait && a.hit && v === 'ok' ? '' : v === 'ok' || v === 'chg' ? `<div class="pa-ok">${hmIc('plan')}<span>${wait ? 'C’est arrivé, dis-tu' : v === 'chg' ? 'Lecture corrigée' : 'Revérifiée'} ${esc(ago($('tAnaOk').value.split('|')[2]))}</span><button type="button" class="linkbtn" data-pa-ans="${a.id}|">Changer</button></div>`
    : v === 'no' ? `<div class="cf-ch bad">Alors il n’y a rien à préparer. Tu l’as déjà décidé : tu attends.</div><button type="button" class="linkbtn" data-pa-ans="${a.id}|">C’est arrivé entre-temps</button>`
    : wait ? `<div class="pa-q"><b>C’est arrivé ?</b><div><button type="button" class="ok" data-pa-ans="${a.id}|ok">Oui, c’est arrivé</button><button type="button" data-pa-ans="${a.id}|no">Pas encore</button></div></div>`
    : dead ? `<div class="pa-q"><div><button type="button" class="ok" data-pa-redo="${a.id}">Refaire mes niveaux</button><button type="button" data-pa-ans="${a.id}|chg">Autre trade, je corrige</button></div></div>`
    : `<div class="pa-q"><b>${old ? 'Elle date. Toujours vraie ?' : 'Toujours vraie ?'}</b><div><button type="button" class="ok" data-pa-ans="${a.id}|ok">Oui, rien n’a changé</button><button type="button" data-pa-ans="${a.id}|chg">Ça a changé</button></div></div>`;
  return `<div class="pa-l${dead ? ' bad' : ''}"><div class="pa-h">${K.length ? ppUtPath(a.uts, K, 86, 48) : ''}<span class="pa-b"><small>Ton idée, gardée ${esc(ago(a.updated || a.created))}</small><b>${esc(a.aName || a.aInstrument || 'Idée')}</b></span><button type="button" class="pa-x" data-aunlink="${a.id}" aria-label="Partir sans cette idée">✕</button></div>
    ${long ? `<p class="${tn}">${hmNb(esc(long))}</p>` : ''}${df.length ? `<p>Depuis, tu lis ${df.map(k => `<b>${k}</b> en ${nm[newPUT[k].trend]} <small>(avant : ${nm[a.uts[k].trend]})</small>`).join(', ')}.</p>` : ''}
    ${W.map(x => `<div class="cf-ch ${x[0]}">${esc(x[1])}</div>`).join('')}${ask}
    <button type="button" class="pa-r" data-aopen="${a.id}" aria-expanded="${open}">${open ? 'Refermer' : 'Relire ce que j’avais écrit'}${hmIc('down')}</button>
    ${open ? `<div class="pa-t">${[['Lecture', a.aReading], ['Scénario', a.aScenario], ['Condition d’entrée', a.aOppCond], ['Ce que j’attends', a.aWaitWhat]].filter(x => String(x[1] || '').trim()).map(([l, x]) => `<div class="esub">${l}</div><div class="rtext">${richText(x)}</div>`).join('') || '<p>Rien d’écrit : seulement les tendances.</p>'}${a.aNextKind === 'opp' ? `<p>Entrée <b>${esc(a.aOppEntry || '—')}</b>, stop <b>${esc(a.aOppStop || '—')}</b>, objectif <b>${esc(a.aOppTarget || '—')}</b></p>` : ''}</div>` : ''}</div>`;
}
function renderBridge() {
  const box = $('anaBridge'); if (!box || !$('tAnaOk')) return;
  const isNew = !$('tId').value, exec = !notExecuted(), ids = linkedIds(), inst = $('tInstrument').value.trim();
  const key = [isNew, ids.join(','), inst, bridgeQ, bridgeAll, $('tDirection').value, $('tEntryPlan').value, $('tMode').value, $('tAnaOk').value, analyses.map(a => a.id + (a.updated || '')).join(), JSON.stringify(bridgeOpen), RD.v, UTS.map(([k]) => newPUT[k].trend).join(), Math.floor(Date.now() / 6e4)].join('|');
  if (key === bridgeKey) return;
  const linked = ids.map(id => analyses.find(a => a.id === id)).filter(Boolean), nUsed = a => trades.filter(t => (t.links || []).includes(a.id)).length;
  let html = '';
  if (linked.length) html = linked.map(a => paLinked(a, exec)).join('');
  else if (isNew && !inst) {
    const now = Date.now(), I = idLive().filter(o => o.a || o.t && o.st === 'prep'), rest = analyses.filter(a => !I.some(o => o.id === a.id)).sort((x, y) => paTs(y) - paTs(x)), qq = bridgeQ.toLowerCase();
    const old = bridgeAll ? rest.filter(a => !qq || [a.aInstrument, a.aName, a.aReading, a.aScenario].join(' ').toLowerCase().includes(qq)).slice(0, 30) : [];
    /* rien en cours : une ligne, pas un bloc vide qui repousse l'instrument */
    if (!I.length && !bridgeAll) html = `<div class="pa-e"><span>Lis d’abord le marché : la position en découle.</span>${rest.length ? '<button type="button" class="linkbtn" data-pa-all>Les anciennes</button>' : ''}</div>`;
    else html = `<div class="pa">${I.length ? `<h4>${I.length > 1 ? 'Tes idées en cours' : 'Ton idée en cours'}</h4><div class="pa-s">${I.slice(0, bridgeAll ? 30 : 4).map(o => o.a ? paRow(o.a, 0) : paRowT(o.t)).join('')}</div>` : ''}
      ${bridgeAll ? `<h4 class="pa-o">Les anciennes</h4>${rest.length > 6 ? `<input id="bridgeQ" placeholder="Chercher…" value="${esc(bridgeQ)}" autocomplete="off">` : ''}${old.length ? `<div class="pa-s">${old.map(a => paRow(a, nUsed(a))).join('')}</div>` : '<p>Aucune ne correspond.</p>'}` : ''}
      ${rest.length || I.length > 4 ? `<div class="pa-f"><button type="button" class="linkbtn" data-pa-all>${bridgeAll ? 'Refermer' : 'Toutes les voir'}</button></div>` : ''}
      <div class="pa-or">ou une nouvelle</div></div>`;
  } else if (inst && !exec) {
    /* fiche commencée sans analyse : on en propose UNE, seulement si elle porte sur le même instrument et vit encore */
    const a = analyses.filter(x => !x.end && String(x.aInstrument || '').toUpperCase() === inst.toUpperCase() && Date.now() - paTs(x) < PA_OLD && paState(x)[0] !== 'bad').sort((x, y) => paTs(y) - paTs(x))[0];
    if (a) html = `<div class="pa"><h4>Tu as déjà lu ce marché</h4><div class="pa-s">${paRow(a, nUsed(a))}</div></div>`;
  }
  const foc = document.activeElement && document.activeElement.id === 'bridgeQ' ? document.activeElement.selectionStart : -1;
  const door = !!box.querySelector('.pa-or,.pa-e') && !!inst;
  bridgeKey = key; box.innerHTML = html;
  /* la porte vient de se refermer (instrument choisi) : on montre ce qui la remplace, sans laisser l'écran au milieu de nulle part */
  if (door && !linked.length && curPage === 'prepare') requestAnimationFrame(() => { const z = html ? box : box.nextElementSibling, d = z.getBoundingClientRect().top - revealTop() - 10; if (d < 0) scrollBy({ top: d, behavior: 'smooth' }); });
  const q = $('bridgeQ'); if (q) { q.oninput = () => { bridgeQ = q.value; renderBridge(); }; if (foc >= 0) { q.focus(); q.setSelectionRange(foc, foc); } }
}
$('anaBridge').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return; const D = b.dataset; ordVib(8);
  if (D.paPick) {
    bridgeAll = false; bridgeQ = '';
    if (!notExecuted()) { setLinked(D.paPick, true); return; }
    positionFromAnalysis(D.paPick, !!$('tId').value || ppDirty());
  } else if (D.paAns !== undefined) {
    const [id, v] = D.paAns.split('|'); $('tAnaOk').value = v ? `${id}|${v}|${new Date().toISOString()}` : ''; updatePrepareStatus(); saveDraftT();
    const w = analyses.find(a => a.id === id); if (w && w.aNextKind === 'wait') { if (v === 'ok') $('tKind').value = ''; else if (v === 'no') $('tKind').value = 'wait'; fuKind(); updatePrepareStatus(); }
    if (v === 'chg') { toast('Corrige tes tendances juste en dessous.'); setTimeout(() => { const z = $('pUtStrip').closest('.ut-strip-wrap').nextElementSibling; z.scrollIntoView({ block: 'center', behavior: 'smooth' }); ppFlash(z); }, 60); }
  } else if (D.paRedo) fuRedo(D.paRedo);
  else if (D.paT) { const t = trades.find(x => x.id === D.paT); if (t) editT(t); }
  else if (D.paAll !== undefined) { bridgeAll = !bridgeAll; bridgeQ = ''; renderBridge(); }
  else if (D.aunlink) { delete bridgeOpen[D.aunlink]; setLinked(D.aunlink, false); }
  else if (D.aopen) { bridgeOpen[D.aopen] = !bridgeOpen[D.aopen]; renderBridge(); }
});
