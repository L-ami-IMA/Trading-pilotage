/* ==========================================================================
   45. RÉGLAGES (refaits le 24/12, à sa demande : « plus visuel, plus ergo, plus pratique », sans rien perdre)
   · En haut : les deux gestes utiles (sauvegarder, cTrader), puis SA journée dessinée (positions permises, ligne d'arrêt), qui bouge pendant qu'il règle.
   · Dessous : une ligne par sujet, avec sa valeur du moment ; toucher = l'ouvrir, une seule à la fois.
   · Rien à chercher en bas d'un long formulaire : dès qu'une valeur change, la barre du pouce dit ce qui change et quand, avec Annuler / Enregistrer.
   · Contrat d'Ulysse INCHANGÉ (ulyssesSplit / ulyssesPending) : plus strict = tout de suite, plus souple = 24 h, hors séance, avec une vraie phrase.
     La raison n'est demandée que dans ce cas, dans une feuille, avec « Garder ma règle ».
   · Enregistrer garde TOUT le reste des réglages (avant : couleurs des UT, sortie par défaut et options de suiveur étaient effacées).
   ========================================================================== */
var SET = { open: '', keep: false, why: null };
const SET_F = { red: 'sRed', fresh: 'sFresh', pause: 'sPause', loss: 'sLoss', maxPos: 'sMaxPos', favs: 'sFavs', pv: 'sPv', recMin: 'sRecMin', lossPause: 'sLossPause', riskFavs: 'sRiskFavs', streak: 'sStreak', riskDef: 'sRiskDef', scaleTol: 'sScaleTol', pg: 'sPg' };
const SET_G = { on: 'sGageOn', stop: 'sGageStop', adds: 'sGageAdds', loss: 'sGageLoss' }, SET_N = { pg: 'Protection des gains', maxPos: 'Positions par jour', loss: 'Perte max par jour', streak: 'Stop après pertes', riskDef: 'Risque par trade', scaleTol: 'Écart d’un renfort', red: 'Seuil rouge', fresh: 'Relevé valable', pause: 'Pause après rouge', lossPause: 'Pause après une perte', recMin: 'Séquence à risque', favs: 'Favoris', riskFavs: 'Montants rapides', pvOk: 'Valeurs vérifiées', styNotif: 'Avertissement', showMoney: 'Montants', firstName: 'Prénom', acctBase: 'Capital', acctType: 'Challenge', pv: 'Instruments' };
const setLab = k => SET_N[k] || labelOf(k);
Object.assign(HM_I, {
  ruler: '<path d="M3 8.500h18v7H3zM7 8.500v3M11 8.500v4M15 8.500v3M19 8.500v4"/>', coin: '<circle cx="12" cy="12" r="8.500"/><path d="M14.500 9.200c-3-1.700-5.500-.3-5.500 2.800s2.500 4.500 5.500 2.800M7.500 11h5M7.500 13h4"/>',
  frame: '<path d="M4 8V4.500h3.500M16.500 4.500H20V8M20 16v3.500h-3.500M7.500 19.500H4V16M8 12h8"/>', lock: '<rect x="5" y="10.500" width="14" height="10" rx="2.500"/><path d="M8 10.500V7.500a4 4 0 0 1 8 0v3"/>',
  bank: '<path d="M3 9.500 12 4l9 5.500M5 10v8M10 10v8M14 10v8M19 10v8M3 20.500h18"/>', eye: '<path d="M2 12s3.500-6.500 10-6.500S22 12 22 12s-3.500 6.500-10 6.500S2 12 2 12Z"/><circle cx="12" cy="12" r="2.800"/>',
  save: '<path d="M12 3.500v11M7.500 10.500l4.500 4.500 4.500-4.500M4 16.500v4h16v-4"/>', star: '<path d="m12 3.500 2.600 5.400 5.900.8-4.300 4.100 1.050 5.900L12 16.900l-5.250 2.800 1.050-5.900L3.500 9.700l5.900-.8Z"/>', up: '<path d="m5 15 7-7 7 7"/>'
});

/* ---------- lire les champs, comparer à ce qui est enregistré ---------- */
function setRead() {
  const n = { ...settings, id: 'settings', pending: settings.pending || null };
  Object.entries(SET_F).forEach(([k, id]) => { n[k] = $(id).value.trim(); });
  n.pvOk = $('sPvOk').checked; n.styNotif = $('sStyNotif').checked; n.showMoney = $('sMoney').checked; n.firstName = $('sName').value.trim();
  n.sty = Object.fromEntries(Object.entries(STY_KEY).map(([m, c]) => [m, Object.fromEntries(['dmin', 'dmax', 'rmin', 'rmax'].map(f => [f, $(`sty_${c}_${f}`).value.trim()]))]));
  n.acctBase = String(Math.round(num($('sAcctBase').value)) || '').replace('NaN', ''); n.acctType = $('sAcctType').value || '2step';
  n.gage = Object.fromEntries(Object.entries(SET_G).map(([k, id]) => [k, $(id).checked]));
  return n;
}
function setDiff() {
  if (!dataLoaded) return { n: null, tight: [], loose: {}, free: [], N: 0 };
  const n = setRead(), m = JSON.parse(JSON.stringify(n)), sp = ulyssesSplit(settings, m), S = v => typeof v === 'boolean' || v === undefined ? String(!!v) : String(v ?? '').trim();
  const free = ['favs', 'riskFavs', 'firstName', 'acctBase', 'acctType'].filter(k => String(settings[k] ?? '').trim() !== n[k]).concat(['pvOk', 'styNotif', 'showMoney'].filter(k => S(!!settings[k]) !== S(n[k])));
  return { n, tight: sp.tight, loose: sp.loose, before: sp.before, free, N: sp.tight.length + Object.keys(sp.loose).length + free.length };
}
const setDirty = () => { try { return setDiff().N > 0; } catch { return false; } };
/* remet les champs à ce qui est enregistré ; pendant une saisie, une relecture de la base ne les écrase pas (SET.keep) */
function setFill() {
  Object.entries(SET_F).forEach(([k, id]) => { $(id).value = settings[k] ?? ''; });
  $('sPvOk').checked = !!settings.pvOk; $('sStyNotif').checked = !!settings.styNotif; $('sMoney').checked = !!settings.showMoney; $('sName').value = settings.firstName || '';
  const sty = settings.sty || STY_DEF; Object.entries(STY_KEY).forEach(([m, c]) => ['dmin', 'dmax', 'rmin', 'rmax'].forEach(f => { $(`sty_${c}_${f}`).value = sty[m]?.[f] ?? ''; }));
  $('sAcctBase').value = settings.acctBase || ''; $('sAcctType').value = settings.acctType || '2step';
  Object.entries(SET_G).forEach(([k, id]) => { $(id).checked = !!(settings.gage || {})[k]; }); renderPvTable();
}

/* ---------- l'écran ---------- */
const setEur = v => `${Math.round(v).toLocaleString('fr-FR')}\u00a0${cuS()}`;
/* la journée type, dessinée : une case par position permise, et le trait rouge là où elle s'arrête */
function setDrawHtml(n) {
  const mp = Math.round(num(n.maxPos)) || 0, r = num(n.riskDef) || 0, l = num(n.loss) || 0, w = mp * r, stop = l > 0 && w > 0 ? Math.min(l, w) : l > 0 ? l : w, cells = mp > 0 ? Math.min(mp, 12) : 6, at = w > 0 && l > 0 && l < w ? l / w * 100 : 0;
  const t = mp > 0 ? `${mp} position${mp > 1 ? 's' : ''} au plus` : 'Positions sans limite', s = stop > 0 ? `Ta journée s’arrête à −${setEur(stop)}` : 'Aucune ligne d’arrêt en argent';
  const td = dayStopLine(), cut = pgDayF() !== null ? `<small class="st-td ok">Aujourd’hui, à ${dayLineTxt()}\u00a0: elle est montée avec tes gains</small>` : pgCap() ? `<small class="st-td">Aujourd’hui, à −${setEur(td)}\u00a0: ${pgCapWhy()}</small>` : td > 0 && stop > 0 && Math.round(td) < Math.round(stop) ? `<small class="st-td">Aujourd’hui, à −${setEur(td)}\u00a0: ton droit est de ${setEur(riskCap())} par trade</small>` : ''; /* l'Accueil montre celle-là : les deux chiffres se contredisaient (01/01) */
  return `<b>${t}</b><div class="st-bar${mp > 0 ? '' : ' open'}">${Array.from({ length: cells }, (_, i) => `<i class="${at && i / cells * 100 >= at - .01 ? 'off' : ''}"></i>`).join('')}${at ? `<u style="left:${at.toFixed(1)}%"></u>` : ''}</div><small>${s}${mp > 0 && r > 0 ? `<em>${mp} × ${setEur(r)}</em>` : ''}</small>${cut}`;
}
function setSums(n) {
  const L = [], add = (k, ic, tn, t, s) => L.push([k, ic, tn, t, s]), Z = v => num(v) > 0, sty = (m, x) => x.dmax ? `${m} ${String(x.dmax).replace(/(\d)\s*h/, '$1 h').replace(/(\d)\s*m$/, '$1 min').replace(/(\d)\s*j/, '$1 j').replace(/(\d)\s*sem/, '$1 sem')}` : `${m} libre`, G = n.gage, gn = ['stop', 'adds', 'loss'].filter(k => G[k]).length;
  const fav = String(n.favs || '').split(',').map(x => x.trim()).filter(Boolean), pv = pvParse(n.pv), miss = fav.filter(x => !(num(pv[x.toUpperCase()]) > 0)), bad = pvAudit().some(a => a.bad), sy = hmSync(), d = bkAge();
  add('lim', 'ring', '', 'Limites du jour', [Z(n.maxPos) ? plur(Math.round(num(n.maxPos)), 'position') : 'positions libres', Z(n.loss) ? '−' + setEur(num(n.loss)) : 'perte libre', Z(n.streak) ? `stop après ${plur(Math.round(num(n.streak)), 'perte')}` : 'pas de stop sur série'].join(', '));
  add('pg', 'shield', '', 'Gains protégés', pgLv(n.pg) ? `${pgNm(n.pg)} : jour, semaine, mois, année` : 'protection éteinte');
  add('risk', 'coin', '', 'Risque', Z(n.riskDef) ? `${setEur(num(n.riskDef))} par trade` : 'pas fixé');
  add('etat', 'temp', '', 'État et pauses', `rouge dès ${num(n.red) || DEF.red}, pause ${num(n.pause) || DEF.pause} min`);
  add('sty', 'frame', '', 'Cadre par style', [sty('scalp', n.sty['Scalping']), sty('day', n.sty['Day trading']), sty('swing', n.sty['Swing'])].join(', '));
  add('gage', 'lock', '', 'Gage', G.on ? gn ? plur(gn, 'déclencheur') : 'activé, aucun déclencheur' : 'coupé');
  add('inst', 'chart', miss.length || bad || !n.pvOk ? 'amber' : 'green', 'Instruments', miss.length ? `valeur du point à remplir : ${esc(miss.join(', '))}` : bad ? 'une valeur du point semble fausse' : !n.pvOk ? 'valeurs à vérifier' : esc(fav.join(', ')) || 'aucun favori');
  add('ct', 'link', !sy ? 'amber' : sy[0] === 'bad' ? 'amber' : 'green', 'cTrader', !sy ? 'pas branché' : `compte ${esc(CT.acc)}${CT.live ? ', réel' : ', démo'}${CT.ordOn === false ? ', sans ordres' : ''}`);
  add('acct', 'bank', 'green', 'Compte FTMO', n.acctBase ? `${Number(n.acctBase).toLocaleString('fr-FR')}, ${n.acctType === '1step' ? '1 étape' : '2 étapes'}` : 'capital à remplir');
  add('aff', 'eye', 'green', 'Affichage et alertes', `${n.showMoney ? 'montants visibles' : 'R seulement'}, ${n.styNotif ? 'alertes allumées' : 'alertes coupées'}`);
  add('sav', 'save', d === null || d >= 7 ? 'amber' : 'green', 'Sauvegarde et appli', d === null ? 'aucune sauvegarde encore' : `${d < 1 ? 'aujourd’hui' : `il y a ${Math.floor(d)} j`}${storeSafe === false ? ', stockage non protégé' : ''}`);
  { const z = zrSum(); add('rz', 'flag', ...z); }
  return L;
}
HM_I.ring = '<circle cx="12" cy="12" r="8.500" stroke-dasharray="14.800 3" transform="rotate(-85 12 12)"/>';
/* quelles lignes contiennent un changement pas encore enregistré */
const SET_L = { pg: ['pg'], lim: ['maxPos', 'loss', 'streak'], risk: ['riskDef', 'riskFavs', 'scaleTol'], etat: ['red', 'pause', 'lossPause', 'recMin', 'fresh'], sty: ['sty|'], gage: ['gage|'], inst: ['favs', 'pv|', 'pvOk'], acct: ['acctBase', 'acctType'], aff: ['showMoney', 'styNotif', 'firstName'] };
function setSync() {
  if (!dataLoaded) return; const D = setDiff(), n = D.n, K = [...D.tight, ...Object.keys(D.loose), ...D.free];
  const put = (el, h) => { if (el && el._h !== h) { el._h = h; el.innerHTML = h; } };
  setSums(n).forEach(([k, ic, tn, t, s]) => {
    const el = $('set-' + k), on = SET.open === k, ch = (SET_L[k] || []).some(p => K.some(x => p.endsWith('|') ? x.startsWith(p) : x === p));
    el.className = `hl ${tn}${on ? ' open' : ''}${ch ? ' ch' : ''}`; el.querySelector('.hl-w').inert = !on; const h = el.querySelector('.hl-h'); h.setAttribute('aria-expanded', on);
    put(h, `<span class="hl-i">${hmIc(ic)}</span><span class="hl-t"><b>${t}</b><small>${s}</small></span>${hmIc('down')}`);
  });
  put($('setDraw'), setDrawHtml(n)); put($('setPg'), pgSetHtml(n.pg)); zrDraw();
  const d = bkAge(), bt = d === null || d >= 7 ? 'bad' : d >= 3 ? 'warn' : 'ok', sy = hmSync();
  put($('setBk'), `<i class="${bt}"></i>${d === null ? 'Jamais sauvegardé' : d < 1 ? 'Sauvegardé aujourd’hui' : `Sauvegardé il y a ${Math.floor(d)} j`}`);
  put($('setCtS'), `<i class="${sy ? sy[0] : 'warn'}"></i>${sy ? esc(sy[1]) : 'cTrader pas branché'}`); put($('setCt').querySelector('b'), sy ? 'Synchroniser' : 'Brancher');
  const st = $('setGage'); st.classList.toggle('off', !n.gage.on);
  document.querySelectorAll('#setAcct button').forEach(b => b.classList.toggle('on', b.dataset.v === n.acctType));
  const base = num(n.acctBase); put($('setAcctN'), base > 0 ? `Perte du jour autorisée par FTMO : <b>${setEur(base * (n.acctType === '1step' ? .03 : .05))}</b>.` : '');
  /* la barre du pouce : seulement quand quelque chose attend */
  const show = curPage === 'backup' && D.N > 0, dk = $('setDock'), Q = (L, c, t) => L.length ? `<p class="${c}"><b>${t}</b> ${L.join(', ')}</p>` : '', v = k => `${esc(setLab(k))} ${esc(fmtSet(k, D.before[k]))} → ${esc(fmtSet(k, k in D.loose ? D.loose[k] : flatRules(n)[k]))}`;
  put($('setWhat'), Q(D.tight.map(v), 'ok', 'Tout de suite :') + Q(Object.keys(D.loose).map(v), 'wait', 'Demain :') + Q(D.free.map(k => esc(setLab(k))), '', 'Tout de suite :'));
  dk.classList.toggle('hide', !show); document.body.classList.toggle('dock-on', show || ['prepareStickyBar', 'actDock'].some(i => !$(i).classList.contains('hide'))); fitDock();
  $('gearBtn').classList.toggle('todo', D.N > 0);
}
function setGo(k, top) {
  SET.open = k || ''; setSync(); const el = $('set-' + k);
  if (el && top !== false) setTimeout(() => { const y = (k === 'lim' || k === 'risk' ? $('setDraw') : el).getBoundingClientRect().top + scrollY - (parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--hh')) || 56) - 10; window.scrollTo({ top: Math.max(0, y), behavior: 'smooth' }); }, 260);
}

/* ---------- gestes ---------- */
/* limites et risque : on garde le dessin de la journée à l'écran pendant le réglage */
const setStep = (id, v) => id === 'sLoss' ? (v >= 200 ? 50 : 10) : id === 'sRiskDef' ? (v >= 1000 ? 50 : v >= 200 ? 25 : v >= 50 ? 10 : 5) : id === 'sScaleTol' ? .05 : id === 'sRecMin' ? 15 : ['sPause', 'sLossPause', 'sFresh'].includes(id) ? 5 : 1;
$('backup').addEventListener('click', e => {
  const q = s => e.target.closest(s); let b;
  if ((b = q('[data-setl]'))) { ordVib(8); const k = b.dataset.setl; document.activeElement?.blur(); if (SET.open === k && b.id !== 'setDraw') { SET.open = ''; setSync(); } else setGo(k); return; }
  if (q('#setCt')) { ordVib(8); if (ctReady()) ctSyncNow(true).then(setSync, setSync); else setGo('ct'); setTimeout(setSync, 60); return; }
  if ((b = q('[data-rs]'))) {
    const i = b.closest('.rs').querySelector('input'), key = Object.keys(SET_F).find(k => SET_F[k] === i.id), dir = +b.dataset.rs, cur = i.value.trim() === '' ? Number(LOOSEN[key] === 'upInf' ? 0 : DEF[key]) || 0 : num(i.value) || 0, st = setStep(i.id, dir < 0 ? cur - .001 : cur), mn = Number(i.min) || 0, mx = i.max ? Number(i.max) : Infinity;
    const v = Math.min(mx, Math.max(mn, dir > 0 ? Math.floor(cur / st + 1e-6) * st + st : Math.ceil(cur / st - 1e-6) * st - st)); if (v === cur) { ordVib([20, 30, 20]); return; }
    i.value = String(+v.toFixed(2)); ordVib(8); i.classList.remove('pop'); void i.offsetWidth; i.classList.add('pop'); setSync(); return;
  }
  if ((b = q('[data-pg-v]'))) { ordVib(8); $('sPg').value = b.dataset.pgV; setSync(); return; }
  if ((b = q('#setAcct button'))) { $('sAcctType').value = b.dataset.v; ordVib(8); setSync(); }
});
$('backup').addEventListener('input', () => setSync());
$('backup').addEventListener('change', e => { if (e.target.type === 'checkbox') ordVib(8); setSync(); });
$('setUndo').onclick = () => { ordVib(8); setFill(); renderPvAudit(); setSync(); toast('Rien n’a changé : tes réglages sont comme avant.'); };
$('saveSettings').onclick = () => {
  const D = setDiff(), bad = Object.values(D.n.sty).flatMap(o => [o.dmin, o.dmax]).filter(x => x && !Number.isFinite(parseDur(x)));
  if (bad.length) { setGo('sty'); toast(`Durée illisible : « ${bad[0]} ». Exemples : 45m, 1h30, 12h, 2j.`, true); return; }
  if (Object.keys(D.loose).length) setAsk(D); else setSave('');
};
/* assouplir : une feuille, la différence écrite, une vraie phrase ; la sortie facile est de garder sa règle */
function setAsk(D) {
  if (document.querySelector('.nxs')) return; const at = new Date(Date.now() + 864e5), K = Object.keys(D.loose);
  const el = document.createElement('div'); el.className = 'nxs st-ask'; el.setAttribute('data-noswipe', '');
  el.innerHTML = `<div class="nx-scrim" data-st-x></div><div class="nx-p" role="dialog" aria-modal="true" aria-label="Assouplir une règle"><div class="nx-h"><b>${K.length > 1 ? `Tu assouplis ${K.length} règles` : 'Tu assouplis une règle'}</b><button type="button" class="or-x" data-st-x aria-label="Fermer">${cvIc('x')}</button></div>
    ${K.map(k => `<div class="st-df"><span>${esc(setLab(k))}</span><b>${esc(fmtSet(k, D.before[k]))}</b>${hmIc('go')}<b class="n">${esc(fmtSet(k, D.loose[k]))}</b></div>`).join('')}
    <p>Effet ${at.toLocaleDateString('fr-FR', { weekday: 'long' })} à ${at.getHours()} h ${String(at.getMinutes()).padStart(2, '0')}, une fois tes positions fermées et sans position prise ce jour-là. D’ici là, ta règle tient.</p>
    <label class="nx-f"><small>Pourquoi ? Une vraie phrase, que tu reliras demain.</small><textarea id="sWhy" data-min="15" rows="2" placeholder="Ex. : mon compte a grossi de 20 %, mon risque de 0,5 % vaut 120 ${cuS()} maintenant.">${esc(SET.why || '')}</textarea></label>
    <button type="button" class="nx-go" data-st-keep>Garder ma règle</button><button type="button" class="st-lo" data-st-ok disabled>Demander pour demain</button></div>`;
  document.body.appendChild(el); requestAnimationFrame(() => el.classList.add('on')); navPush({ ...(history.state || { page: curPage }), nx: 1 });
  const ta = el.querySelector('#sWhy'), ok = el.querySelector('[data-st-ok]'), draw = () => { SET.why = ta.value; ok.disabled = ta.value.trim().length < 15; }; ta.addEventListener('input', draw); draw();
  el.addEventListener('click', e => {
    if (e.target.closest('[data-st-x]')) { nxClose(); return; }
    if (e.target.closest('[data-st-keep]')) { ordVib(12); setBack(K); SET.why = ''; nxClose(); if (setDirty()) setSave(''); else { setSync(); toast('Ta règle ne bouge pas.'); } return; }
    if (e.target.closest('[data-st-ok]') && !ok.disabled) { const why = ta.value.trim(); nxClose(); setSave(why); }
  });
}
/* remet seulement ces règles-là dans les champs */
function setBack(K) {
  const f = flatRules(settings), n = setRead(); K.forEach(k => setFlat(n, k, f[k] ?? ''));
  Object.entries(SET_F).forEach(([k, id]) => { $(id).value = n[k] ?? ''; }); Object.entries(STY_KEY).forEach(([m, c]) => ['dmin', 'dmax', 'rmin', 'rmax'].forEach(x => { $(`sty_${c}_${x}`).value = n.sty[m]?.[x] ?? ''; })); Object.entries(SET_G).forEach(([k, id]) => { $(id).checked = !!n.gage[k]; }); renderPvTable();
}
async function setSave(why) {
  if (SET.busy) return; SET.busy = true; $('saveSettings').disabled = true;
  try {
    settings = await freshSettings(); /* tes champs l'emportent, tout le reste repart de la version enregistrée */
    const n = setRead(), zeroed = ZERO_DEF.filter(k => n[k] !== '' && num(n[k]) === 0); zeroed.forEach(k => n[k] = ''); /* une pause ou un seuil à 0 ne veut rien dire : valeur par défaut, et c'est dit */
    const sp = ulyssesSplit(settings, n), K = Object.keys(sp.loose); if (K.length && why.length < 15) { SET.busy = false; $('saveSettings').disabled = false; setAsk(setDiff()); return; }
    n.pending = ulyssesPending(settings, sp, why); n.rulesAt = sp.tight.length ? new Date().toISOString() : settings.rulesAt || '';
    if (K.length) n.settingsLog = [...(n.settingsLog || []), { at: new Date().toISOString(), loosen: sp.loose, why }].slice(-50);
    if (n.styNotif && 'Notification' in window && Notification.permission === 'default') { try { await Notification.requestPermission(); } catch {} }
    await dbPut('meta', n); settings = { ...DEF, ...n }; SET.why = ''; SET.keep = false; await loadSettings();
    renderInstChips(); renderSession(); renderQA(); updatePrepareStatus(); renderAll(); setSync(); ordVib([20, 40, 20]);
    const z = zeroed.length ? ` 0 n’est pas accepté pour ${zeroed.map(k => setLab(k).toLowerCase()).join(', ')} : valeur par défaut gardée.` : '';
    toast(K.length ? `Demandé pour demain. D’ici là, ta règle tient.${z}` : `Réglages enregistrés.${z}`, !!zeroed.length); if (K.length) window.scrollTo({ top: 0, behavior: 'smooth' });
  } catch (err) { toast('Erreur : ' + err.message, true); } finally { SET.busy = false; $('saveSettings').disabled = false; }
}
/* il quitte l'écran avec des changements en attente : rien n'est perdu, et c'est dit */
function setLeave() {
  if (!setDirty()) return; toast('Réglages changés, pas encore enregistrés.'); const t = $('toastBox').lastElementChild; if (!t) return;
  const b = document.createElement('button'); b.type = 'button'; b.className = 't-act'; b.textContent = 'Y revenir'; b.onclick = () => { t.remove(); go('backup'); }; t.insertBefore(b, t.querySelector('.t-x'));
}
new ResizeObserver(fitDock).observe($('setDock'));
