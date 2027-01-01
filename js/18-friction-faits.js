/* ==========================================================================
   38. V2 · FRICTION ADAPTATIVE : fiche express si le contexte est calme, confrontation complète s'il est à risque
   ========================================================================== */
var lastFx = null, fxForce = false, prepViol = [];
function frictionMode(gate) {
  const why = []; let mid = false; /* mid : 2ᵉ position ou heure inhabituelle, rien d'autre = « Ta tête » en plus, pas toute la confrontation (28/12, son accord) */
  if (gate) {
    const sk = sitLive(sitsNow({ tLotPlan: $('tLotPlan').value, tRisk: $('tRisk').value, tEntryPlan: $('tEntryPlan').value, tStop: $('tStop').value, tInstrument: $('tInstrument').value, tDirection: $('tDirection').value })); /* gains préparés : rien de plus (30/12) */
    sk.filter(k => !['rush', 'nth', 'late'].includes(k)).forEach(k => why.push(SIT_DEF[k][1].toLowerCase())); mid = sk.includes('nth') || sk.includes('late');
    if (!sk.includes('loss') && lossPauseLeft() > 0) why.push('perte récente');
    const a = acts[0];
    if (a && actAge() <= cfgN('fresh')) { const k = stateKey(a.level, a.urge); if (k === 'hot' || k === 'tense') why.push('état ' + (k === 'hot' ? 'chaud' : 'tendu')); }
    if (dayStats().n >= 1) mid = true;
    const xi = exposureInfo(num($('tRisk').value));
    if (xi && xi.high) why.push('risque au-dessus de ta médiane');
  }
  const pr = $('tProba').value, v2 = fxGet('t').v === 2; /* un fait qui contredit demande une phrase, pas toute la confrontation */
  if (pr && pr !== 'high' && !v2) why.push(String((PROBA[pr] || [])[1] || pr).replace(/^\S+ /, '').toLowerCase());
  if (fxForce) why.push('choisie par toi');
  const full = why.length > 0; return { full, mid: mid && !full, why };
}
function renderFxUI(fx, gate) {
  const b = $('fxBanner'), p = document.querySelector('[data-pp="test"]');
  if (!b || !p) return;
  if (!gate) { setHtml(b, ''); return; }
  setHtml(b, fx.full && !fxForce && fx.why.every(w => /^avantage/.test(w)) ? '' : fx.full
    ? (W => `<div class="fxb full"><span>${W.length ? `<b>${esc(W.join(', ').replace(/^./, c => c.toUpperCase()))}.</b> Dans ces moments-là, le cerveau se raconte une histoire.` : '<b>Version complète.</b>'}</span>${fxForce ? '<button type="button" class="linkbtn" data-fxforce>Version courte</button>' : ''}</div>`)(fx.why.filter(w => !/^avantage|choisie par toi/.test(w)))
    : `<div class="fxb exp"><span><b>Version courte${fx.mid ? '\u00a0:</b> le graphique, puis ta tête.' : '.</b>'}</span><button type="button" class="linkbtn" data-fxforce>Version complète</button></div>`);
}
document.addEventListener('click', e => { if (!e.target.closest('[data-fxforce]')) return; fxForce = !fxForce; updatePrepareStatus(); if (fxForce) setPTab('test', true); });

/* ---------- risque : plafond fixé à froid, réduction du jour, dérive d'exposition ---------- */
function todayKey() { return dayOf(Date.now()); }
function riskTodayVal() { const rt = settings.riskToday; return rt && rt.date === todayKey() ? num(rt.value) || 0 : 0; }
function riskCapNoExpo() { const d = cfg0('riskDef'), t = riskTodayVal(); return d > 0 && t > 0 ? Math.min(d, t) : d > 0 ? d : t > 0 ? t : 0; }
/* Le cadre du jour. Pas de « reste à dépenser » : un nombre de positions, un montant max par trade, et une ligne d'arrêt
   (le pire cas que tu t'autorises : tes positions × ton droit, ou ta limite de perte si elle est plus basse). */
function dayMaxPos() { const s0 = cfg0('maxPos'), P = typeof dayPlan === 'function' ? dayPlan() : null, p0 = P && P.maxPos ? Number(P.maxPos) : 0; return s0 > 0 && p0 > 0 ? Math.min(s0, p0) : s0 > 0 ? s0 : p0; }
/* « Repartir petit » réduit tout le cadre du jour, pas seulement le risque par trade :
   la perte max du jour baisse dans la même proportion (risque 125 au lieu de 250 → perte max 375 au lieu de 750). */
/* une seule règle : la perte max du jour suit TON RISQUE PAR TRADE dans la même proportion, quelle que soit la raison (repartir petit, droit d'exposition) */
function dayLossCut() { const l = cfg0('loss'), d = cfg0('riskDef'), r = riskCapFree(); return l > 0 && d > 0 && r > 0 && r < d ? r / d : 1; }
function dayLossLim() { const l = cfg0('loss'); return l > 0 ? Math.round(l * dayLossCut() * 100) / 100 : 0; }
/* la ligne d'arrêt de base, puis celle du jour : ses gains de la semaine, du mois ou de l'année peuvent la resserrer (89). Ici, toujours un montant positif : ce que la journée peut perdre au plus.
   Journée gagnante protégée : la ligne passe au-dessus de zéro (`pgDayF`), et la part fermée se retire de la place avec `pgLock`. */
function dayStopLine() { return Math.min(dayBaseLine(), pgCapEur()); }
function dayBaseLine() { const l = dayLossLim(), mp = dayMaxPos(), per = riskCapFree(), w = mp > 0 && per > 0 ? mp * per : 0; return l > 0 && w > 0 ? Math.min(l, w) : l > 0 ? l : w; }
function dayStopSrc() { if (pgCap()) return pgCapWhy(); const l = dayLossLim(), mp = dayMaxPos(), per = riskCapFree(), w = mp > 0 && per > 0 ? mp * per : 0; return w > 0 && (!(l > 0) || w <= l) ? `${mp} position${mp > 1 ? 's' : ''} × ${Math.round(per)} ${cuS()}` : dayLossCut() < 1 ? `ta perte max (${Math.round(cfg0('loss'))} ${cuS()}) ramenée à ton risque du jour` : 'ta limite de perte du jour'; }
function renderTodayCut() {
  const el = $('sTodayCut'); if (!el) return;
  const t = riskTodayVal();
  el.innerHTML = t > 0 ? `<div class="st-now"><b>Aujourd’hui seulement :</b> risque ${Math.round(riskCap() || t)} ${cuS()} max par trade${dayLossCut() < 1 ? ` et perte max ${Math.round(dayLossLim())} ${cuS()}` : ''}${dayStopLine() ? ` · ligne d’arrêt ${dayLineTxt()}` : ''}. Ces réglages restent ta base : ils reviennent demain.</div>` : '';
}
function riskCapFromExpo() { const c = riskCapNoExpo(); let x = 0; try { const X = expoLadder(); x = X ? X.eur : 0; } catch {} return x > 0 && (!(c > 0) || x < c); }
/* jamais plus que ce que la journée peut perdre : un jour resserré par ses gains, un trade ne dépasse pas la ligne */
function riskCap() { const r = riskCapFree(); return r > 0 ? Math.min(r, pgCapEur()) : r; }
function riskCapFree() { const c = riskCapNoExpo(); let x = 0; try { const X = expoLadder(); x = X ? X.eur : 0; } catch {} return c > 0 && x > 0 ? Math.min(c, x) : c > 0 ? c : x; }
function exposureInfo(cur) {
  const ex = trades.filter(t => isExec(t) && execTsOf(t) >= Date.now() - 30 * 864e5).sort((a, b) => execTsOf(a) - execTsOf(b))
    /* risque réellement pris à l'entrée (stop initial, premier lot) ; à défaut, le risque prévu */
    .map(t => { const r = riskReal(t, { entry: t.tEntryFirst || t.tEntryActual, lot: t.tLotFirst || t.tLotActual, stop: stop0(t) || t.tStop }); return r !== null && r > 0 ? r : num(t.snapshot?.fields?.tRisk || t.tRisk); }).filter(x => Number.isFinite(x) && x > 0);
  if (ex.length < 8) return null;
  const base = ex.slice(0, -5).sort((a, b) => a - b), last = ex.slice(-5), m = base.length;
  const med = m % 2 ? base[(m - 1) / 2] : (base[m / 2 - 1] + base[m / 2]) / 2;
  const avg = last.reduce((a, b) => a + b, 0) / last.length, ratio = avg / med;
  let winDays = 0;
  for (let i = 0; i <= 10; i++) {
    const k = new Date(Date.now() - i * 864e5).toLocaleDateString('sv'), cl = trades.filter(t => isClosed(t) && dayOf(closeTsOf(t)) === k);
    if (!cl.length) continue;
    if (cl.reduce((a, t) => a + (Number(t.close.pnl) || 0), 0) > 0) winDays++; else break;
  }
  const r2 = x => +x.toFixed(2);
  return { med: r2(med), last: r2(avg), ratio, drift: ratio >= 1.2, high: Number.isFinite(cur) && cur > med * 1.2 + 1e-9, winDays };
}

/* ---------- contrat d'Ulysse : assouplir prend 24 h, durcir est immédiat ---------- */
var LOOSEN = { red: 'up', fresh: 'up', pause: 'down', lossPause: 'down', recMin: 'down', loss: 'upInf', maxPos: 'upInf', streak: 'upInf', riskDef: 'upInf', scaleTol: 'up', pg: 'down' };
var LOOSEN_L = { red: 'Seuil rouge', fresh: 'Relevé valable (min)', pause: 'Pause après relevé rouge (min)', lossPause: 'Pause après une perte (min)', recMin: 'Fenêtre séquence à risque (min)', loss: 'Perte max / jour', maxPos: 'Max positions / jour', streak: 'Stop après N pertes', riskDef: 'Risque par défaut', scaleTol: 'Tolérance renfort prévu (%)', pg: 'Protection des gains' };
/* réglages où 0 ne veut rien dire (une pause ou un seuil ne se désactive pas) : 0 = valeur par défaut, et l'app le dit */
var ZERO_DEF = ['red', 'fresh', 'pause', 'lossPause', 'recMin'];
function scaleTolV(v = settings.scaleTol) { const t = String(v ?? '').trim(); return t === '' ? Number(DEF.scaleTol) : Math.max(0, num(t) || 0); }
/* protection des gains : 0 = éteinte, vraie valeur ; jamais réglée = équilibrée */
function pgLv(v = settings.pg) { const t = String(v ?? '').trim(), n = t === '' ? Number(DEF.pg) : Number(t); return [0, 1, 2, 3].includes(n) ? n : Number(DEF.pg); }
function effV(k, v) { if (k === 'pg') return pgLv(v); if (k === 'scaleTol') return scaleTolV(v); const n = Number(String(v ?? '').replace(',', '.')) || 0; if (LOOSEN[k] === 'upInf') return n > 0 ? n : Infinity; return n || Number(DEF[k]) || 0; }
function isLooser(k, a, b) { const A = effV(k, a), B = effV(k, b); return LOOSEN[k] === 'down' ? B < A : B > A; }
/* Règles à plat : réglages simples, cadres de style (sty|Mode|champ), valeurs du point (pv|INSTRUMENT) */
var STY_F = { dmin: 'durée min', dmax: 'durée max', rmin: 'R min', rmax: 'R max' };
function pvParse(txt) { const m = {}; String(txt || '').split(/[\n;]+/).forEach(l => { const [k, v] = l.split('='); const n = num(v); if (k && k.trim() && Number.isFinite(n)) m[k.trim().toUpperCase()] = String(v).trim(); }); return m; }
function flatRules(s) {
  const o = {}, sty = s.sty || STY_DEF;
  Object.keys(LOOSEN).forEach(k => o[k] = String(s[k] ?? '').trim());
  STY_ORDER.forEach(m => Object.keys(STY_F).forEach(f => o[`sty|${m}|${f}`] = String(sty[m]?.[f] ?? '').trim()));
  Object.entries(pvParse(s.pv)).forEach(([k, v]) => o['pv|' + k] = v);
  ['on', 'stop', 'adds', 'loss'].forEach(k => o['gage|' + k] = s.gage?.[k] ? '1' : '');
  return o;
}
function looserOf(k, a, b) {
  if (LOOSEN[k]) return isLooser(k, a, b);
  const [g, m, f] = k.split('|');
  if (g === 'pv') { if (a === '') return false; if (b === '') return true; return num(b) < num(a); }
  if (g === 'gage') return a === '1' && b !== '1'; /* retirer un gage ou un déclencheur = assouplir */ /* point plus petit ou supprimé = risque sous-estimé ou incalculable */
  if (g === 'sty') {
    const val = x => { const n = f[0] === 'd' ? parseDur(x) : num(x); return Number.isFinite(n) ? n : f.endsWith('min') ? -Infinity : Infinity; };
    return f.endsWith('min') ? val(b) < val(a) : val(b) > val(a); /* cadre élargi = dérive détectée plus tard */
  }
  return false;
}
function setFlat(s, k, v) {
  if (LOOSEN[k]) { s[k] = v; return; }
  const [g, m, f] = k.split('|');
  if (g === 'sty') { const sty = JSON.parse(JSON.stringify(s.sty || STY_DEF)); sty[m] = { ...(sty[m] || {}), [f]: v }; s.sty = sty; return; }
  if (g === 'gage') { s.gage = { ...(s.gage || {}), [m]: v === '1' }; return; }
  if (g === 'pv') { const p = pvParse(s.pv); if (v === '') delete p[m]; else p[m] = v; s.pv = Object.entries(p).map(([x, y]) => `${x}=${y}`).join('\n'); }
}
function labelOf(k) { if (LOOSEN_L[k]) return LOOSEN_L[k]; const [g, m, f] = k.split('|'); return g === 'sty' ? `Cadre ${m} · ${STY_F[f]}` : g === 'pv' ? `Valeur du point ${m}` : g === 'gage' ? (m === 'on' ? 'Gage Stay Focused' : 'Gage · ' + (GAGE_T[m] || m).toLowerCase()) : k; }
/* Ce qui durcit s'applique, ce qui assouplit est remis à l'ancienne valeur dans next et renvoyé dans loose. */
function ulyssesSplit(cur, next) {
  const before = flatRules(cur), after = flatRules(next), loose = {}, tight = [];
  new Set([...Object.keys(before), ...Object.keys(after)]).forEach(k => {
    const a = before[k] ?? '', b = after[k] ?? '';
    if (a === b) return;
    if (looserOf(k, a, b)) loose[k] = b; else tight.push(k);
  });
  Object.keys(loose).forEach(k => setFlat(next, k, before[k] ?? ''));
  return { loose, tight, before };
}
function ulyssesPending(cur, sp, why) {
  const pend = { ...((cur.pending && cur.pending.ch) || {}) };
  sp.tight.forEach(k => delete pend[k]);
  Object.assign(pend, sp.loose);
  if (!Object.keys(pend).length) return null;
  if (!Object.keys(sp.loose).length) return { ...cur.pending, ch: pend };
  return { at: new Date(Date.now() + 24 * 36e5).toISOString(), ch: pend, from: { ...((cur.pending && cur.pending.from) || {}), ...Object.fromEntries(Object.keys(sp.loose).map(k => [k, sp.before[k] ?? ''])) }, why };
}
function fmtSet(k, v) {
  const s = String(v ?? '').trim();
  if (k === 'pg') return pgNm(s).toLowerCase();
  if (k === 'scaleTol') return s === '' ? `défaut (${DEF.scaleTol})` : s;
  if (k.startsWith('sty|')) return s || 'sans limite';
  if (k.startsWith('pv|')) return s || 'supprimée';
  if (k.startsWith('gage|')) return s === '1' ? 'activé' : 'désactivé';
  return s && Number(s) ? s : LOOSEN[k] === 'upInf' ? 'désactivé' : `défaut (${DEF[k]})`;
}
/* une règle ne s'assouplit jamais en pleine séance : ni position ouverte, ni position prise aujourd'hui */
function sessionBusy() { return trades.some(t => isExec(t) && !isClosed(t)) || dayStats().n > 0; }
async function applyPending(fromLoad) {
  const p = settings.pending;
  if (!p || !p.at || !p.ch || toTs(p.at) > Date.now()) return false;
  if (!dataLoaded || sessionBusy()) return false;
  settings = await freshSettings(); if (!settings.pending || toTs(settings.pending.at) > Date.now()) return false;
  const next = { ...settings, pending: null, rulesAt: new Date().toISOString() };
  Object.entries(p.ch).forEach(([k, v]) => setFlat(next, k, v));
  try { await dbPut('meta', { ...next, id: 'settings' }); settings = next; } catch (e) { return false; }
  toast('🔓 Assouplissement appliqué (24 h écoulées, hors séance) : ' + Object.entries(p.ch).map(([k, v]) => `${labelOf(k)} → ${fmtSet(k, v)}`).join(', ') + '.');
  if (!fromLoad) { SET.keep = SET.keep || setDirty(); await loadSettings(); renderSession(); renderHome(); }
  return true;
}
function renderPending() {
  const el = $('sPending'); if (!el) return;
  const p = settings.pending;
  if (!p || !p.ch || !Object.keys(p.ch).length) { el.innerHTML = ''; return; }
  const due = toTs(p.at) <= Date.now();
  el.innerHTML = `<div class="st-pend"><b>${hmIc('wait')}${due ? 'Prêt à s’appliquer' : 'Assouplissement ' + esc(new Date(p.at).toLocaleString('fr-FR', { weekday: 'long', hour: '2-digit', minute: '2-digit' }))}</b>${Object.entries(p.ch).map(([k, v]) => `<div class="st-df"><span>${esc(setLab(k))}</span><b>${esc(fmtSet(k, (p.from || {})[k]))}</b>${hmIc('go')}<b class="n">${esc(fmtSet(k, v))}</b></div>`).join('')}<small>${due ? 'Les 24 h sont passées. ' : ''}Il attend aussi que tu n’aies aucune position ouverte ni prise aujourd’hui.${p.why ? ` Ta raison : « ${esc(p.why)} »` : ''}</small><button type="button" class="hl-do" id="sPendCancel">Annuler, je garde mes règles</button></div>`;
  $('sPendCancel').onclick = async () => {
    try { await patchSettings({ pending: null }); renderPending(); toast('Assouplissement annulé. Décision prise à froid : bravo.'); } catch (e) { toast('Erreur : ' + e.message, true); }
  };
}
/* Réglages : une seule source de vérité, la base. Chaque écriture repart de la version enregistrée (pas de la copie en mémoire),
   pour qu'un ancien onglet ou une ancienne version restée ouverte ne puisse jamais écraser ce que tu as réglé ailleurs. */
var settingsBC = null; try { settingsBC = new BroadcastChannel(IS_BETA ? 'trading-settings-beta' : 'trading-settings'); settingsBC.onmessage = () => syncSettingsFromDb(); } catch {}
async function freshSettings() { try { const st = await dbGet('meta', 'settings'); if (st) return { ...DEF, ...st }; } catch {} return settings; }
/* une écriture à la fois : deux en même temps partaient de la même version, et la seconde effaçait la première */
let psQ = Promise.resolve();
function patchSettings(patch) { const r = psQ.then(() => patchSettings0(patch)); psQ = r.catch(() => { }); return r; }
async function patchSettings0(patch) {
  const base = await freshSettings();
  const next = { ...base, ...(typeof patch === 'function' ? patch(base) : patch), sUpd: new Date().toISOString() };
  await dbPut('meta', { ...next, id: 'settings' });
  settings = next;
  try { settingsBC && settingsBC.postMessage('settings'); } catch {}
}



/* ---------- Après un enregistrement : où tu atterris ----------
   Règle unique : une NOUVELLE saisie terminée te ramène à l'Accueil, sur l'élément que tu viens de créer
   (mis en évidence), là où « À faire » te montre la suite. Une MODIFICATION te ramène à la fiche que tu modifiais. */
function goHomeTo(id) {
  go('home'); hmOpenFor(id);
  setTimeout(() => {
    const el = id && $('home').querySelector(`[data-open-t="${id}"],[data-open-a="${id}"],[data-lv="${id}"],[data-id="${id}"],[data-cold="${id}"]`);
    if (!el || !el.offsetParent) return;
    el.scrollIntoView({ block: 'center', behavior: 'smooth' });
    el.classList.add('hflash'); setTimeout(() => el.classList.remove('hflash'), 1800);
  }, 180);
}
/* ---------- Questionnaires : la question suivante vient se poser juste au-dessus de la barre du bas ----------
   Après une réponse à choix unique, si la question suivante (ou la sous-question qui vient d'apparaître) est cachée
   par la barre d'enregistrement / la navigation, on la remonte juste ce qu'il faut. Jamais plus haut. */
function bottomObstacle() {
  const vv = window.visualViewport, vb = vv ? vv.offsetTop + vv.height : innerHeight;
  let top = vb;
  document.querySelectorAll('nav, .sticky-bar, .pdock, .xnav').forEach(el => {
    if (!el.offsetParent && getComputedStyle(el).position !== 'fixed') return;
    const cs = getComputedStyle(el); if (cs.position !== 'fixed' && cs.position !== 'sticky') return;
    const r = el.getBoundingClientRect(); if (!r.height || r.top < vb * 0.5 || r.top >= vb) return;
    top = Math.min(top, r.top);
  });
  return top;
}
/* haut utile de l'écran : barres collées + carte « verdict en direct » du bilan quand elle est collée */
function revealTop() {
  let t = typeof kbTop === 'function' ? kbTop() : 0;
  document.querySelectorAll('.blive').forEach(el => { const cs = getComputedStyle(el), r = el.getBoundingClientRect(); if (el.offsetParent && cs.position === 'sticky' && r.top <= parseFloat(cs.top) + 2 && r.bottom > t) t = r.bottom; });
  return t;
}
/* place une question (intitulé + réponses) dans la zone visible : remonte si cachée sous la barre du bas,
   redescend si cachée sous les barres du haut ; ne bouge pas si elle est déjà visible */
function revealEl(nx, smooth = true) {
  if (!nx || !nx.offsetParent) return;
  const lab = nx.previousElementSibling && nx.previousElementSibling.matches('label, .emq-q, .cfq-q') ? nx.previousElementSibling : null;
  const r = nx.getBoundingClientRect(), top = Math.min(r.top, lab ? lab.getBoundingClientRect().top : r.top), bottom = Math.min(r.bottom, top + 160);
  const lo = revealTop() + 8, hi = bottomObstacle() - 12;
  let d = 0;
  if (bottom > hi) d = Math.min(bottom - hi, top - lo);   /* juste au-dessus de la barre, jamais l'intitulé sous les barres du haut */
  else if (top < lo) d = top - lo;                         /* trop haut : on redescend juste assez */
  if (Math.abs(d) > 4) { window.__revealAt = Date.now(); scrollTo({ top: scrollY + d, behavior: smooth ? 'smooth' : 'auto' }); }
}
var QN_SEL = '.seg, .eseg, .chips, .cfq, input:not([type=hidden]):not([type=range]):not([type=file]):not(.hide), textarea:not(.hide)';
function revealNextQ(btn) {
  if (!btn || !btn.isConnected) return;
  const grp = btn.closest('.seg, .eseg'); if (!grp) return;
  const root = grp.closest('.tpanel, .xpanel, .epanel, .page') || document.body;
  /* question suivante = le prochain élément à remplir après le groupe auquel on vient de répondre (sous-question incluse) */
  const nx = [...root.querySelectorAll(QN_SEL)].find(el => el.offsetParent && !grp.contains(el) && !el.contains(grp) && (grp.compareDocumentPosition(el) & Node.DOCUMENT_POSITION_FOLLOWING) && !el.closest('.cfq.done'));
  if (!nx) return;
  if (nx.getBoundingClientRect().top > bottomObstacle() + 260) return;  /* loin sous la barre : il y a autre chose à lire avant */
  revealEl(nx);
}
document.addEventListener('click', e => {
  const b = e.target.closest('.eseg button, .seg button'); if (!b) return;
  if (b.closest('#tTabs,#pTabs,#aTabs,#eTabs,#rTabs,.jrow,.xseg,.qgrid,.blive,.ask,.lb,.bq,#cfCards,#cfMir')) return;
  if (document.activeElement && document.activeElement.matches && document.activeElement.matches('input,textarea') && document.activeElement !== document.body) return;
  if (b.closest('#prepPos :is([data-for=tDirection],[data-for=tExitMode],[data-for=tMode])')) return; /* étape Trade : 77-suite.js, un seul moteur par écran */
  const t0 = Date.now(); setTimeout(() => { if (kbTouch > t0 || b.isConnected && !b.classList.contains('on')) return; revealNextQ(b); }, 220);
});



/* ==========================================================================
   LES FAITS DU GRAPHIQUE : l'avantage se calcule, il ne se déclare pas.
   + Ton temps de vie : un trade qui pollue coûte sur tous les tableaux.
   ========================================================================== */
var FX_EL = [['sr', '🧱 Support / résistance'], ['flip', '🔄 Cassé puis retesté'], ['range', '↔ Range'], ['hz', '➖ Niveau'], ['obl', '📈 Oblique'], ['canal', '📐 Canal'], ['tri', '🔺 Triangle ou biseau'], ['zone', '🟦 Zone de départ'], ['ext', '⛰ Plus haut / plus bas'], ['psy', '💯 Prix rond'], ['gap', '🕳 Gap'], ['p3', '③ 3ᵉ passage'], ['rej', '↩ Rejet'], ['cas', '💥 Cassure'], ['ret', '🔄 Cassure puis retour'], ['faux', '🪤 Fausse cassure'], ['ind', '➕ Autre']]; /* ind : anciennes fiches seulement */
/* ce que FAIT le prix : numéro du passage (F.ps) et réaction (F.re). Pour l'avantage, seuls comptent, comme avant, le 3ᵉ passage et UNE réaction faite (rejet, cassure, retour, fausse cassure) */
var FX_RE = ['rej', 'cas', 'ret', 'faux'];
const fxPs = F => F.ps || ((F.el || []).includes('p3') ? '3' : ''), fxRe = F => F.re || (F.el || []).find(k => FX_RE.includes(k)) || '', fxPl = F => (F.el || []).filter(k => k !== 'p3' && !FX_RE.includes(k));
function fxMove(F) { const ps = fxPs(F), re = fxRe(F), pl = fxPl(F); if (!pl.length || pl.includes('none')) { delete F.ps; delete F.re; delete F.ex; F.el = pl; return F; } F.ps = ps; F.re = re; if (!['att', 'comp'].includes(re)) delete F.ex; F.el = [...pl, ...(ps === '3' ? ['p3'] : []), ...(FX_RE.includes(re) ? [re] : [])]; return F; }
/* icônes dessinées comme sur un graphique (lignes = niveaux, tracé blanc = le prix) */
var FX_ICON = (() => {
  const w = (b) => `<svg class="fxsvg" viewBox="0 0 28 22" fill="none" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${b}</svg>`, P = '#e8eef7';
  return {
    sr: w(`<line x1="2" y1="4" x2="26" y2="4" stroke="#ff7a8a" stroke-width="2.2"/><line x1="2" y1="18" x2="26" y2="18" stroke="#5fd48a" stroke-width="2.2"/><polyline points="3,15 7,6.5 11,15.5 15,6.5 19,15.5 23,7.5 26,11" stroke="${P}" stroke-width="1.6"/>`),
    hz: w(`<line x1="2" y1="12" x2="26" y2="12" stroke="#e8c36a" stroke-width="2.2"/><polyline points="2,4 6,12 10,5 14,12 18,3.5 22,8 26,2.5" stroke="${P}" stroke-width="1.5"/>`),
    cas: w(`<line x1="2" y1="11" x2="26" y2="11" stroke="#ff7a8a" stroke-width="2"/><polyline points="2,19 7,14 10,16.5 14,5 18,11 22,6 26,2" stroke="${P}" stroke-width="1.6"/><circle cx="18" cy="11" r="2.6" fill="#5fd48a" stroke="#0b111c" stroke-width="1"/>`),
    p3: w(`<line x1="2" y1="19" x2="26" y2="7" stroke="#6fb2ff" stroke-width="2"/><polyline points="2,13 5,17.5 9,8 14,13 18,3.5 23,8.5 26,4" stroke="${P}" stroke-width="1.5"/><circle cx="5" cy="17.5" r="1.8" fill="#8fb8e8" stroke="none"/><circle cx="14" cy="13" r="1.8" fill="#8fb8e8" stroke="none"/><circle cx="23" cy="8.5" r="2.8" fill="#f0b44a" stroke="#0b111c" stroke-width="1"/>`),
    canal: w(`<line x1="2" y1="12" x2="26" y2="2.5" stroke="#6fb2ff" stroke-width="2"/><line x1="2" y1="20" x2="26" y2="10.5" stroke="#6fb2ff" stroke-width="2"/><polyline points="3,18 7.5,11.5 11.5,15.5 16,8 20,11.5 25,5" stroke="${P}" stroke-width="1.6"/>`),
    tri: w(`<line x1="2" y1="2.5" x2="25" y2="10" stroke="#f0b44a" stroke-width="2"/><line x1="2" y1="19.5" x2="25" y2="12" stroke="#f0b44a" stroke-width="2"/><polyline points="3,17.5 7,4.5 11.5,15.5 15.5,7 19.5,13 22.5,10" stroke="${P}" stroke-width="1.6"/>`),
    psy: w(`<line x1="2" y1="14" x2="26" y2="14" stroke="#c9a2ff" stroke-width="2" stroke-dasharray="3 2.5"/><text x="2" y="9" font-size="8.5" font-weight="800" fill="#c9a2ff" stroke="none" font-family="system-ui,sans-serif">.000</text><polyline points="14,20 17.5,14.5 20,17.5 23,9 26,6" stroke="${P}" stroke-width="1.6"/>`),
    ind: w(`<line x1="2" y1="11" x2="26" y2="11" stroke="#5c6b82" stroke-width="1.2" stroke-dasharray="2 2"/><path d="M2 13 C6 3, 9 3, 13 11 S20 20, 26 7" stroke="#4fd1c5" stroke-width="2"/><circle cx="26" cy="7" r="1.8" fill="#4fd1c5" stroke="none"/>`),
    obl: w(`<line x1="2" y1="20" x2="26" y2="6" stroke="#6fb2ff" stroke-width="2.2"/><polyline points="2,9 7,16.5 11,7 17,10.8 21,2.5 26,5" stroke="${P}" stroke-width="1.5"/>`),
    zone: w(`<rect x="2" y="13" width="24" height="6" rx="1.5" fill="#6fb2ff" fill-opacity=".35" stroke="#6fb2ff" stroke-width="1.4"/><polyline points="3,17 6,14.5 9,17 17,3.5 20,8 25,13" stroke="${P}" stroke-width="1.6"/>`),
    ext: w(`<line x1="2" y1="4.500" x2="26" y2="4.500" stroke="#e8c36a" stroke-width="1.8" stroke-dasharray="3 2.5"/><polyline points="2,17 7,11 9,13 13,4.500 18,14 21,10.500 26,6.500" stroke="${P}" stroke-width="1.6"/><circle cx="13" cy="4.500" r="2.300" fill="#e8c36a" stroke="none"/>`),
    gap: w(`<rect x="2" y="8" width="24" height="6.500" fill="#8a97ab" fill-opacity=".28" stroke="none"/><polyline points="2,20 6,16 9,18 12,14.800" stroke="${P}" stroke-width="1.6"/><polyline points="16,7.700 19,3.500 22,6 26,2" stroke="${P}" stroke-width="1.6"/>`),
    att: w(`<line x1="2" y1="16" x2="26" y2="16" stroke="#e8c36a" stroke-width="2.2"/><polyline points="3,3 8,8 11,5.500 18,13" stroke="${P}" stroke-width="1.7"/><circle cx="18" cy="13" r="2.200" fill="${P}" stroke="none"/>`),
    rej: w(`<line x1="2" y1="17" x2="26" y2="17" stroke="#e8c36a" stroke-width="2.2"/><polyline points="3,4 12,16 24,4" stroke="${P}" stroke-width="1.7"/><polyline points="19,3.500 24.500,3.500 24.500,9" stroke="${P}" stroke-width="1.7"/>`),
    ret: w(`<line x1="2" y1="13" x2="26" y2="13" stroke="#ff7a8a" stroke-width="2"/><polyline points="2,20 8,14.500 13,4 18,12.300 25,3" stroke="${P}" stroke-width="1.7"/><circle cx="18" cy="12.300" r="2.400" fill="#5fd48a" stroke="#0b111c" stroke-width="1"/>`),
    faux: w(`<line x1="2" y1="9" x2="26" y2="9" stroke="#ff7a8a" stroke-width="2"/><polyline points="2,18 8,12 13,3.500 18,12 26,19.500" stroke="${P}" stroke-width="1.7"/><circle cx="13" cy="3.500" r="2.200" fill="#ff7a8a" stroke="none"/>`),
    comp: w(`<line x1="2" y1="5" x2="26" y2="5" stroke="#e8c36a" stroke-width="2.2"/><polyline points="3,19 7,6 11,15.500 15,6 18.500,12 21.500,6 25,8.500" stroke="${P}" stroke-width="1.6"/>`),
    trend: w(`<polyline points="2,18 8,12 12,15 19,7 26,3" stroke="#5fd48a" stroke-width="2.2"/><polyline points="20.5,3 26,3 26,8.5" stroke="#5fd48a" stroke-width="2.2"/>`),
    sig: w(`<line x1="9" y1="3" x2="9" y2="19" stroke="#8a97ab" stroke-width="1.4"/><rect x="6" y="9" width="6" height="7" rx="1" fill="#ff7a8a" stroke="none"/><line x1="18" y1="2" x2="18" y2="20" stroke="#8a97ab" stroke-width="1.4"/><rect x="15" y="5" width="6" height="11" rx="1" fill="#5fd48a" stroke="none"/>`),
    none: w(`<circle cx="14" cy="11" r="7.5" stroke="#ff7a8a" stroke-width="2"/><line x1="8.7" y1="16.3" x2="19.3" y2="5.7" stroke="#ff7a8a" stroke-width="2"/>`)
  };
})();
var FX_RK = [...FX_EL.filter(x => !['ind', 'gap', 'ext', 'hz'].includes(x[0])), ['trend', '📈 Tendance'], ['sig', '✅ Signal']];
var FX_UT = ['W1', 'D1', 'H3', 'H1', 'M15', 'M5'];
var FX_POL = [
  ['q', 'Bon trade ou trade de pollution ?', [['good', '🌿 Bon trade', 0], ['pol', '🗑 Pollution', 1], ['dk', '🤷 Je ne sais pas', 1]], 'Un vrai bon trade ne se discute pas : « je ne sais pas » compte comme pollution.'],
  ['t', 'Cette position va-t-elle me laisser serein, ou me voler mon temps ?', [['calm', '🧘 Stop et objectif posés, je ferme l’écran', 0], ['some', '🕐 Un œil de temps en temps', 0], ['watch', '👀 Je vais la surveiller sans arrêt', 1]]],
  ['s', 'Si elle touche mon stop, je passe quand même une bonne soirée ?', [['ok', '👍 Oui', 0], ['rum', '😣 Non, je vais ruminer', 1]]],
  ['r', 'Si je la laisse passer, demain à froid je serai…', [['frust', '😤 Frustré : c’était mon trade', 0], ['flat', '😐 Ni chaud, ni froid : je suis mon plan', 0], ['relief', '😮‍💨 Soulagé', 1]]]];
function fxParse(s) { if (s && typeof s === 'object') return s; try { return JSON.parse(s || '{}') || {}; } catch { return {}; } }
function fxGet(p) { return fxParse($(p + 'Fx')?.value); }
function fxRsN(F) { return new Set((F.rs || []).filter(r => r && r.k && String(r.txt || '').trim().length >= 3).map(r => r.k)).size; }
/* niveaux S/R en plus : chacun compte s'il vient d'H1 ou plus, ou d'une UT différente des autres niveaux */
const FX_BIG = ['W1', 'D1', 'H3', 'H4', 'H1'];
function fxSrX(F) {
  const nS = (F.el || []).includes('sr') ? Math.max(1, Number(F.srN) || 1) : 0, U = Array.isArray(F.srU) ? F.srU : [];
  const seen = new Set(F.ut ? [F.ut] : []), st = [];
  for (let i = 0; i < Math.max(0, nS - 1); i++) { const u = U[i]; if (!u) { st.push('pend'); continue; } const ok = FX_BIG.includes(u) || !seen.has(u); seen.add(u); st.push(ok ? 'ok' : 'same'); }
  return { st, ok: st.filter(x => x === 'ok').length, pend: st.filter(x => x === 'pend').length };
}
/* tes résultats tranchent : si tes trades à plusieurs S/R ne font pas mieux que ceux à un seul, le bonus est suspendu */
let fxSrCalMemo = null;
function fxSrCal() {
  const T = typeof trades !== 'undefined' && Array.isArray(trades) ? trades : [], key = (() => { let h = T.length; for (const t of T) { const x = String(t.close?.pnl ?? '') + '|' + (t.tExitActual || '') + '|' + (t.tFx || ''); for (let k = 0; k < x.length; k++) h = (h * 31 + x.charCodeAt(k)) | 0; } return h; })();
  if (fxSrCalMemo && fxSrCalMemo.key === key) return fxSrCalMemo;
  const A = [], B = [];
  for (const t of T) { if (!t.tFx || !isClosed(t)) continue; const F = fxParse(t.tFx); if (!(F.el || []).includes('sr')) continue; const r = rReal(t); if (!Number.isFinite(r)) continue; ((Number(F.srN) || 1) > 1 ? B : A).push(r); }
  const avg = L => L.length ? L.reduce((a, b) => a + b, 0) / L.length : NaN, NEED = 10;
  const res = { key, a: A.length, b: B.length, ra: avg(A), rb: avg(B), need: NEED };
  res.state = A.length < NEED || B.length < NEED ? 'wait' : res.rb > res.ra ? 'on' : 'off';
  return (fxSrCalMemo = res);
}
/* RETOURNEMENT (27/12, 12 h 12, ses règles, son « oui ») : « Elle se retourne » ne retire ni n'ajoute rien (« Contre elle » retire 1, donc jamais le feu vert).
   Le type d'entrée, déjà dit à l'étape Scénario, change ce qu'on demande. Toujours : niveau décisif, 3 éléments.
   · Sur le niveau : le prix n'a rien prouvé, donc un niveau W1 ou D1, et un rappel avant l'ordre.
   · Après un signal : H3 suffit ; il dit quel signal (F.tn), et l'ordre attend qu'il soit là, comme toujours. */
const FX_TURN = { Anticipation: ['W1', 'D1'], Confirmation: ['W1', 'D1', 'H3', 'H4'] };
const fxEt = F => F.et || { early: 'Anticipation', level: 'Anticipation', signal: 'Confirmation', late: 'Confirmation' }[F.ent] || ''; /* noté après coup : « sur le niveau » ou « au signal » */
/* 3ᵉ signal, « Figure cassée » (27/12, 13 h 11, son « oui ») : triangle, canal ou oblique, une bougie clôturée dehors. Le plus précoce, donc la figure et sa cassure ne comptent que pour UN élément : sinon le même triangle remplissait les conditions tout seul. */
const fxFig = F => F.tr === 'turn' && F.et === 'Confirmation' && F.tn === 'fig' && ['tri', 'canal', 'obl'].some(k => (F.el || []).includes(k)) && ['cas', 'ret'].some(k => (F.el || []).includes(k)) ? 1 : 0;
const FX_TS = { brk: 'dernier sommet cassé (ou creux)', hl: 'creux plus haut (ou sommet plus bas)', fig: 'figure cassée' };
function fxCalc(F0, exec) {
  const F = fxParse(F0), el = F.el; if (F.v === 2) return fpCalc(F, exec || F.ent !== undefined || Array.isArray(F.rs)); /* depuis le 27/12 : 72-faits-plan.js */
  if (!Array.isArray(el) || !el.length) return null;
  exec = exec || F.ent !== undefined || Array.isArray(F.rs);
  const none = el.includes('none'), SX = fxSrX(F), srOff = SX.st.length > 0 && fxSrCal().state === 'off';
  const n = none ? 0 : el.length + (srOff ? 0 : SX.ok) - fxFig(F);
  const need = none ? ['tr'] : ['w', 'ut', 'tr']; if (exec) need.push('ent'); else if (F.tr === 'turn') { need.push('et'); if (F.et === 'Confirmation') need.push('tn'); }
  const rs = exec ? fxRsN(F) : null;
  if (need.some(k => !F[k])) return { n, rs, done: false, miss: need.filter(k => !F[k]) };
  let pts = Math.min(n, 3) + (F.w === 'dec' ? 1 : 0) + (['W1', 'D1', 'H3', 'H4'].includes(F.ut) ? 1 : 0) + (F.tr === 'with' ? 1 : F.tr === 'against' ? -1 : 0) + (exec && (F.ent === 'late' || F.ent === 'early') ? -1 : 0);
  if (none) pts = Math.min(pts, 0);
  let pr = pts >= 5 ? 'high' : pts === 4 ? 'mid' : pts >= 2 ? 'low' : 'casino';
  if (F.tr === 'turn' && pr === 'high' && !(FX_TURN[fxEt(F)] || []).includes(F.ut)) pr = 'mid';
  if (exec && rs <= 1 && (pr === 'high' || pr === 'mid')) pr = 'low';
  return { n, pts, pr, rs, done: true };
}
function fxPolN(F0) { const F = fxParse(F0); return FX_POL.filter(([k, , o]) => o.some(([v, , b]) => b && F[k] === v)).length; }
function fxSumTxt(t) {
  const F = fxParse(t.tFx); if (F.v === 2) return fpSumTxt(t, F); const c = fxCalc(F, t.source === 'retro'); if (!c) return '';
  const el = (F.el || []).includes('none') ? 'aucun élément' : `${c.n} élément${c.n > 1 ? 's' : ''} (${(F.el || []).map(k => (FX_EL.find(x => x[0] === k) || [, k])[1].replace(/^\S+\s/, '') + (k === 'sr' && Number(F.srN) > 1 ? ' ×' + F.srN : '')).join(', ')})${F.ps && F.ps !== '3' ? ` · ${F.ps === '1' ? '1ᵉʳ' : F.ps === '4' ? '4ᵉ (ou plus)' : F.ps + 'ᵉ'} passage` : ''}`;
  return `🔍 ${el}${F.w ? ' · niveau ' + (F.w === 'dec' ? 'décisif' : 'secondaire') : ''}${F.ut ? ' ' + F.ut : ''}${F.tr === 'turn' ? ' · retournement' + ({ Anticipation: ' sur le niveau', Confirmation: F.tn ? ', ' + FX_TS[F.tn] : ' après un signal' }[fxEt(F)] || '') : F.tr ? ' · ' + ({ with: 'avec', range: 'en range', against: 'contre' }[F.tr]) + ' la tendance' : ''}${F.ent === 'late' ? ' · entrée en retard' : F.ent === 'early' ? ' · entrée trop tôt' : ''}${c.rs !== null && c.rs !== undefined ? ` · ${c.rs} raison${c.rs > 1 ? 's' : ''} distincte${c.rs > 1 ? 's' : ''}` : ''}`;
}
/* tes chiffres dans la même configuration */
function fxStat(L) { const R = L.map(rReal).filter(Number.isFinite); return { n: L.length, win: L.length ? Math.round(100 * L.filter(isWinT).length / L.length) : 0, r: R.length ? R.reduce((a, b) => a + b, 0) / R.length : NaN }; }
function fxPolMirror() {
  const L = trades.filter(t => isClosed(t) && t.tFx && t.exitm && t.exitm.pol), P = L.filter(t => fxPolN(t.tFx) > 0);
  if (P.length < 3) return '';
  const pc = Math.round(100 * P.filter(t => t.exitm.pol === 'yes').length / P.length);
  return `<div class="fx-pm">📊 Quand tu le sentais comme ça : <b>${pc} %</b> t’ont vraiment pollué</div>`;
}
function fxSrRow(F) {
  const X = fxSrX(F); if (!X.st.length) return '';
  const U = Array.isArray(F.srU) ? F.srU : [], C = fxSrCal();
  const lines = X.st.map((st, i) => `<div class="fxsu g6 ${st}"><div class="fxsu-h"><b>S/R n°${i + 2}</b><span>${st === 'ok' ? 'compte' : st === 'same' ? 'même petite UT : ne compte pas' : 'vient de quelle UT ?'}</span></div><div class="fxq">${FX_UT.map(u => `<button type="button" data-fxsru="${i}" data-fxv="${u}" class="fxt sm${U[i] === u ? ' on' : ''}"><b>${u}</b></button>`).join('')}</div></div>`).join('');
  const f = v => Number.isFinite(v) ? (v >= 0 ? '+' : '') + String(+v.toFixed(2)).replace('.', ',') + ' R' : '—';
  const cal = C.state === 'off' ? `<div class="fxsu-cal bad">📊 Tes trades à plusieurs S/R ne font pas mieux que ceux à un seul (${f(C.rb)} contre ${f(C.ra)} en moyenne) : <b>bonus confluence suspendu</b>.</div>`
    : C.state === 'on' ? `<div class="fxsu-cal ok">📊 Tes confluences paient : ${f(C.rb)} contre ${f(C.ra)} avec un seul S/R. Bonus actif.</div>`
    : ''; /* pas encore assez de trades pour juger : rien à dire */
  return `<div class="fxsrw"><div class="fxl">D’où vient chaque S/R en plus ? <span class="hint">compte s’il vient d’H1 ou plus, ou d’une autre UT</span></div>${lines}${cal}</div>`;
}
function fxWrite(p, F) {
  if (p === 't') { const et = $('tEntryType').value; if (F.tr === 'turn' && et) F.et = et; else delete F.et; if (F.et !== 'Confirmation') delete F.tn; } if (F.tr !== 'against') delete F.to;
  $(p + 'Fx').value = JSON.stringify(F);
  const c = fxCalc(F, p !== 't'); if (c && c.done) $(p + 'Proba').value = c.pr; else if (c) $(p + 'Proba').value = '';
}
function fxRender(p) { const h = document.querySelector(`[data-fxh="${p}"]`); if (!h) return; h.innerHTML = fxHtml(p); h.dataset.sig = fxSig(p); }
/* pour une fiche en préparation, le rendu dépend aussi de ce que l'appli lit sur le graphique */
const fxSig = p => $(p + 'Fx').value + (p === 't' && dataLoaded ? '|' + cfRead().key : '');
function fxSync(p) { if (typeof FX_EL === 'undefined' || !FX_EL) return; const h = document.querySelector(`[data-fxh="${p}"]`); if (!h) return; if (p === 't' && dataLoaded) { const F = fxGet('t'); if (cfAutoTr(F)) fxWrite('t', F); } if (h.dataset.sig === undefined || h.dataset.sig !== fxSig(p)) fxRender(p); }
function fxAfter(p, h) { if (p === 't') updatePrepareStatus(); h.dispatchEvent(new Event('input', { bubbles: true })); }
document.addEventListener('click', async e => {
  const h = e.target.closest('[data-fxh]'); if (!h) return;
  const p = h.dataset.fxh, F = fxGet(p);
  if (e.target.closest('[data-fx-skip]')) { if (p === 't') await saveTrade({ skip: 'risk' }); return; }
  if (p === 't' && F.v !== 2 && notExecuted() && (F.el || []).length) Object.assign(F, fpMig(F)); if (!(F.el || []).length && !F.v) F.v = 2;
  const el = e.target.closest('[data-fxel]'), kv = e.target.closest('[data-fxk]'), rk = e.target.closest('[data-fxrk]');
  if (kv && FX_LQ[kv.dataset.fxk]) { if (Date.now() - (CF.lq || 0) < 240) return; CF.lq = Date.now(); } /* les réponses suivantes arrivent à la même place : un double toucher ne répond pas à deux questions */
  const srm = e.target.closest('[data-fxsrm]');
  const sru = e.target.closest('[data-fxsru]');
  if (sru) { const i = +sru.dataset.fxsru, U = Array.isArray(F.srU) ? [...F.srU] : []; U[i] = U[i] === sru.dataset.fxv ? '' : sru.dataset.fxv; F.srU = U; }
  else if (srm) { const n = Math.max(1, Number(F.srN) || 1) - 1; if (n >= 1) { F.srN = n; if (Array.isArray(F.srU)) F.srU = F.srU.slice(0, n - 1); } else { F.el = (F.el || []).filter(x => x !== 'sr'); delete F.srN; delete F.srU; } }
  else if (el && el.dataset.fxel === 'sr' && (F.el || []).includes('sr')) { F.srN = Math.min(5, Math.max(1, Number(F.srN) || 1) + 1); }
  else if (el) { const k = el.dataset.fxel, cur = F.el || []; F.el = k === 'none' ? (cur.includes('none') ? [] : ['none']) : (cur.includes(k) ? cur.filter(x => x !== k) : [...cur.filter(x => x !== 'none'), k]); if (k === 'sr') { F.srN = 1; delete F.srU; } if (k === 'none') { delete F.srN; delete F.srU; } }
  else if (kv) { const k = kv.dataset.fxk, v = kv.dataset.fxv; F[k] = (k === 'ps' ? fxPs(F) : k === 're' ? fxRe(F) : F[k]) === v ? '' : v; if (k === 'tr') delete F.trA; if (k === 'to' && F.to === 'niv' && !F.play && fpLive(F).some(x => FP_CAS.includes(x))) F.play = 'cas'; /* un retour vers un niveau part d'une cassure : une question de moins */ if (k === 'ps' || k === 're') { F.el = (F.el || []).filter(x => k === 'ps' ? x !== 'p3' : !FX_RE.includes(x)); fxMove(F); } }
  else if (rk) { const i = +rk.dataset.fxri, rs = [...(F.rs || [])]; rs[i] = { ...(rs[i] || {}), k: rs[i]?.k === rk.dataset.fxrk ? '' : rk.dataset.fxrk }; F.rs = rs; }
  else return;
  if (el || srm) fxMove(F);
  if (p === 't') { /* une carte à la fois : bouclée par cette touche, elle se replie et la suivante s'ouvre */
    const was = cfDone(), k = CF.open; cfAutoTr(F); if (F.el && F.el.length) F.seen = fpRd(cfRead()).map(x => x.k).filter((x, i, L) => F.el.includes(x) && L.indexOf(x) === i); ordVib(8); fxWrite(p, F); fxRender(p); if (el || !was[k]) cfAfter(k, el ? true : was[k]); fxAfter(p, h); if (kv && ['tr', 'tn', 'to'].includes(kv.dataset.fxk) && CF.open === 'fx') { if ($('fxTurn') && kv.dataset.fxk === 'tr') fxTurnSee(); else fpSee(F.tr === 'against' && !F.to ? '#fpTo' : '#fpPlay'); } return;
  }
  const y = h.getBoundingClientRect().top;
  fxWrite(p, F); fxRender(p); fxAfter(p, h);
  const d = h.getBoundingClientRect().top - y; if (Math.abs(d) > 2) window.scrollBy(0, d);
});
document.addEventListener('input', e => {
  const h = e.target.closest?.('[data-fxh]'); if (!h || e.target === h) return;
  const p = h.dataset.fxh, F = fxGet(p), rt = e.target.closest('[data-fxrt]');
  if (rt) { const i = +rt.dataset.fxrt, rs = [...(F.rs || [])]; rs[i] = { ...(rs[i] || {}), txt: rt.value }; F.rs = rs; }
  else if (e.target.matches('[data-fxinv]')) F.inv = e.target.value;
  else return;
  fxWrite(p, F); h.dataset.sig = fxSig(p);
  const n = h.querySelector('[data-fxrsn]'); if (n) { const k = fxRsN(F); n.textContent = k; n.className = 'fxrs-n ' + (k >= 2 ? 'ok' : 'bad'); }
  { const o = h.querySelector('h4 .fs'), x = fxForce4(fxCalc(F, p !== 't')); if (o && x) o.outerHTML = x; }
  if (rt) { const nx = h.querySelector(`[data-fxrow="${+rt.dataset.fxrt + 1}"]`); if (nx && rt.value.trim().length >= 3) nx.classList.remove('hide'); }
  if (p === 't') updatePrepareStatus();
});
/* « fxSync('t'); » : appel de démarrage, déplacé dans 99-demarrage.js */
/* Évolution : ce que tes faits et ton temps de vie t'apprennent */
function fxTurnSync() { if (!notExecuted()) return; const F = fxGet('t'); if (F.tr === 'turn' && (F.et || '') !== $('tEntryType').value) fxWrite('t', F); } /* il change « sur le niveau » / « après un signal » : la règle suit aussitôt */
function fxStatsHtml() {
  const done = trades.filter(t => isClosed(t) && t.tFx).map(t => [t, fxCalc(t.tFx, t.source === 'retro')]).filter(x => x[1] && x[1].done);
  const since = Date.now() - 30 * 864e5, saved = skipped.filter(t => t.skip && toTs(t.skip.at) >= since && fxPolN(t.tFx) > 0).length;
  const pol = trades.filter(t => isClosed(t) && t.exitm && t.exitm.pol), polY = pol.filter(t => t.exitm.pol === 'yes');
  if (!done.length && !saved && !pol.length) return '';
  const row = (l, L) => { const S = fxStat(L); return S.n ? `<div class="fx-m"><span>${l}</span><b class="${S.r >= 0.1 ? 'ok' : S.r < -0.1 ? 'bad' : ''}">${S.win} % · ${Number.isFinite(S.r) ? rR(S.r) : '—'}</b><small>${plur(S.n, 'position')}</small></div>` : ''; };
  const old = done.filter(x => !x[1].v2);
  return `<div class="esub">🔍 Tes faits du graphique</div>${fpStatsHtml(row)}${[0, 1, 2, 3].map(n => row(n === 3 ? '3 éléments ou plus' : n === 0 ? 'Aucun élément' : n + ' élément' + (n > 1 ? 's' : ''), old.filter(x => Math.min(3, x[1].n) === n).map(x => x[0]))).join('')}
    ${row('Niveau décisif', done.filter(x => fxParse(x[0].tFx).w === 'dec').map(x => x[0]))}${row('Niveau secondaire', done.filter(x => fxParse(x[0].tFx).w === 'sec').map(x => x[0]))}${[['Anticipation', '', 'Retournement, sur le niveau'], ...Object.keys(FX_TS).map(k => ['Confirmation', k, 'Retournement, ' + FX_TS[k]]), ['Confirmation', '', 'Retournement, après un signal']].map(([et, tn, l]) => row(l, done.filter(x => { const G = fxParse(x[0].tFx); return G.tr === 'turn' && fxEt(G) === et && (G.tn || '') === tn; }).map(x => x[0]))).join('')}${row('Contre la tendance', done.filter(x => { const G = fxParse(x[0].tFx); return G.tr === 'against' && !fpNiv(G); }).map(x => x[0]))}
    <div class="esub">🌿 Ton temps de vie</div><div class="fx-m"><span>Positions de pollution pas prises (30 j)</span><b class="ok">${saved}</b><small>du temps de vie rendu</small></div>
    ${pol.length ? `<div class="fx-m"><span>Positions qui t’ont pollué</span><b class="${polY.length ? 'bad' : 'ok'}">${polY.length}/${pol.length}</b><small>${polY.length ? rR(polY.map(rReal).filter(Number.isFinite).reduce((a, b) => a + b, 0) / Math.max(1, polY.length)) + ' en moyenne' : ''}</small></div>` : ''}${fxPolMirror()}`;
}

/* ---------- Accueil : les situations en cartes (un chiffre, deux barres), le détail à un tap ---------- */
var sitDetK = null;
function sitCostVal(k) {
  const since = Date.now() - 30 * 864e5, L = trades.filter(t => isClosed(t) && closedTs(t) >= since && sitsOfTrade(t).includes(k)).map(rReal).filter(Number.isFinite);
  return { n: L.length, sum: L.reduce((a, b) => a + b, 0) };
}
function sitCardsHtml(keys) {
  const cards = keys.map(k => {
    const D = SIT_DEF[k], m = sitMirror(k), c = sitCostVal(k);
    let big = '', sub = '';
    if (c.n >= 2 && c.sum <= -0.5) { big = `<b class="sc-big bad">${rR(c.sum)}</b>`; sub = 'coût sur 30 jours'; }
    else if (m && Number.isFinite(m.r)) { big = `<b class="sc-big ${m.r < 0 ? 'bad' : 'neu'}">${rR(m.r)}</b>`; sub = m.r > 0 ? `en moyenne ici · ${plur(m.n, 'position')} · gain de chance` : `en moyenne ici · ${plur(m.n, 'position')}`; }
    else { big = `<b class="sc-big mute">${D[0]}</b>`; sub = 'pas encore assez de positions'; }
    let bars = '';
    if (m && Number.isFinite(m.r) && Number.isFinite(m.r0)) {
      const mx = Math.max(Math.abs(m.r), Math.abs(m.r0), 0.1), w = v => Math.max(6, Math.round(100 * Math.abs(v) / mx));
      bars = `<div class="sc-bars"><div><span>ici</span><i class="${m.r < 0 ? 'bad' : 'neu'}" style="width:${w(m.r)}%"></i><em>${rS(m.r)}</em></div><div><span>sinon</span><i class="${m.r0 < 0 ? 'bad' : 'ok'}" style="width:${w(m.r0)}%"></i><em>${rS(m.r0)}</em></div></div>`;
    }
    return `<button type="button" class="sc-card${sitDetK === k ? ' on' : ''}" data-sitd="${k}"><span class="sc-h">${D[0]} ${esc(D[1])}</span>${big}<small>${sub}</small>${bars}</button>`;
  }).join('');
  const k = keys.includes(sitDetK) ? sitDetK : null;
  const det = k ? `<div class="sc-det"><b>${SIT_DEF[k][0]} ${esc(SIT_DEF[k][1])}</b><span>${esc(sitSay(k))}</span>${sitMirrorTxt(k) ? `<span>${sitMirrorTxt(k)}</span>` : ''}</div>` : '';
  return `<div class="sc-grid${keys.length === 1 ? ' one' : ''}">${cards}</div>${det}${k ? '' : '<div class="sc-hint">Touche une carte pour le détail</div>'}`;
}
document.addEventListener('click', e => {
  const c = e.target.closest('[data-sitd]'); if (!c) return;
  sitDetK = sitDetK === c.dataset.sitd ? null : c.dataset.sitd;
  const box = c.closest('[data-sitcards]'); if (box) box.innerHTML = sitCardsHtml(box.dataset.sitkeys ? box.dataset.sitkeys.split(',') : sitsNow({}));
});
/* ce qui a cassé, en mots (Journal, Accueil) */
var PROC_BROKE = ['Pas préparée', 'Stop éloigné', 'Lot plus gros que prévu', 'Renfort hors règle', 'Plan non respecté'];

/* ---------- Ton exposition : combien tu exposes (en % du capital de départ), et si ça paie ---------- */
function expoHtml(done) {
  const base = num(settings.acctBase); if (!(base > 0)) return '<div class="esub">📏 Ton exposition</div><p class="hint">Renseigne ton capital de départ dans Réglages pour voir ton exposition en % du compte.</p>';
  const L0 = done.map(t => ({ t, e: 100 * riskAtEntry(t) / base, r: rReal(t), p: Number(t.close?.pnl) })).filter(x => x.e > 0 && Number.isFinite(x.r)).sort((a, b) => a.e - b.e);
  /* une exposition aberrante (plus de 3 % sur un seul trade, ou 15 fois ton habitude) vient presque toujours d'une saisie : stop, lot ou valeur du point.
     On la met de côté pour ne pas fausser l'échelle ni les moyennes, et on te la montre pour que tu la corriges. */
  const med0 = L0.length ? L0[Math.floor(L0.length / 2)].e : 0, odd = L0.filter(x => x.e > 3 || (med0 > 0 && x.e > 15 * med0)), L = L0.filter(x => !odd.includes(x));
  const oddHtml = odd.length ? `<div class="sit-later ready" style="margin:6px 0 8px"><b>⚠️ ${plur(odd.length, 'position')} à vérifier, mise${odd.length > 1 ? 's' : ''} de côté</b><span>Exposition impossible : ${odd.map(x => `<button type="button" class="linkbtn" style="margin:0" data-odd-t="${x.t.id}">${esc(x.t.tInstrument || '—')} · ${esc(new Date(execTsOf(x.t)).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' }))} · ${x.e.toFixed(1).replace('.', ',')} %</button>`).join(', ')}. Vérifie le stop, le lot ou la valeur du point.</span></div>` : '';
  const dLim = settings.acctType === '1step' ? 3 : 5, f2 = v => v.toFixed(2).replace('.', ',') + '\u00a0%', f1 = v => (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v).toFixed(2).replace('.', ',') + ' %';
  /* la pire journée, face à la limite FTMO */
  const byD = {}; done.forEach(t => { const k = dayOf(closedTs(t)), p = Number(t.close?.pnl); if (Number.isFinite(p)) byD[k] = (byD[k] || 0) + p; });
  const worstD = Object.entries(byD).sort((a, b) => a[1] - b[1])[0], wPct = worstD ? 100 * worstD[1] / base : 0;
  const ownL = cfg0('loss') > 0 ? 100 * cfg0('loss') / base : null, refL = ownL || dLim, wE = worstD ? -worstD[1] : 0;
  const dayCard = worstD && wPct < 0 ? `<div class="xs-pr" style="margin:4px 0 4px"><span>📉 Ta pire journée</span><div class="sh-bar"><i class="${-wPct >= refL * 0.8 ? 'bad' : 'ok'}" style="width:${Math.min(100, Math.round(100 * -wPct / refL))}%"></i></div><b class="${-wPct >= refL * 0.8 ? 'tc-bad' : ''}">${f1(wPct)}</b></div><p class="hint" style="margin:0 0 8px">${Math.round(wE)} ${cuS()} perdus le ${esc(new Date(worstD[0] + 'T12:00').toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' }))} (positions clôturées). Barre pleine = ${ownL ? `<b>ta</b> perte max des Réglages (${Math.round(cfg0('loss'))} ${cuS()}, soit ${f2(ownL)})` : `la limite FTMO (${dLim} %)`}. Limite FTMO\u00a0: ${dLim} % = ${Math.round(base * dLim / 100).toLocaleString('fr-FR')} ${cuS()}.</p>`.replace(/ ([:%€$£])/g, '\u00a0$1') : ''; /* jamais un « % » ni un « : » seul en début de ligne */
  if (L.length < 6) return `<div class="esub">📏 Ton exposition</div>${oddHtml}${dayCard}<p class="hint">Il faut au moins 6 positions clôturées avec un stop pour comparer tes niveaux d’exposition (${L.length}/6).</p>`;
  const n = L.length, med = L[Math.floor(n / 2)].e, lim = num(settings.riskDef) > 0 ? 100 * num(settings.riskDef) / base : null;
  const c1 = L[Math.floor(n / 3)].e, c2 = L[Math.floor(2 * n / 3)].e;
  const T = [['🟢', 'Faible', L.filter(x => x.e < c1)], ['🟡', 'Moyenne', L.filter(x => x.e >= c1 && x.e < c2)], ['🔴', 'Élevée', L.filter(x => x.e >= c2)]].filter(x => x[2].length);
  const st = A => { const w = A.filter(x => x.r > 0.02).length, R = A.reduce((a, x) => a + x.r, 0) / A.length, P = A.reduce((a, x) => a + (Number.isFinite(x.p) ? x.p : 0), 0); return { w: Math.round(100 * w / A.length), R, P: 100 * P / base, lo: A[0].e, hi: A[A.length - 1].e, ok: A.filter(x => processScore(x.t).n === 5).length, ev: A.filter(x => !processScore(x.t).pending).length, mE: A.reduce((a2, x) => a2 + x.e, 0) / A.length }; };
  /* corrélation de Spearman (sur les rangs : robuste aux trades extrêmes) */
  /* rangs moyens pour les ex aequo : sinon des expositions identiques fabriquent une corrélation qui n'existe pas */
  const rank = arr => { const ix = arr.map((v, i) => [v, i]).sort((a, b) => a[0] - b[0]), rk = Array(arr.length); for (let k = 0; k < ix.length;) { let j = k; while (j + 1 < ix.length && Math.abs(ix[j + 1][0] - ix[k][0]) < 1e-9) j++; for (let m = k; m <= j; m++) rk[ix[m][1]] = (k + j) / 2; k = j + 1; } return rk; };
  const rx = rank(L.map(x => x.e)), ry = rank(L.map(x => x.r)), mx = (n - 1) / 2;
  let sxy = 0, sxx = 0, syy = 0; for (let i = 0; i < n; i++) { sxy += (rx[i] - mx) * (ry[i] - mx); sxx += (rx[i] - mx) ** 2; syy += (ry[i] - mx) ** 2; }
  const rho = sxx && syy ? sxy / Math.sqrt(sxx * syy) : 0, enough = n >= 10, flat = L[n - 1].e / L[0].e < 1.25; /* mise quasi constante : rien à comparer */
  const verdict = flat ? ['ok', `<b>Ta mise est constante</b> (autour de ${f2(med)})\u00a0: aucun lien taille / résultat à chercher, c’est exactement ce qu’on veut.`] : !enough ? ['', `Encore ${plur(10 - n, 'position')} avant de pouvoir dire s’il y a un lien entre ta taille et ton résultat.`]
    : rho <= -0.3 ? ['bad', '<b>Plus tu t’exposes, moins tu gagnes.</b> Tes grosses positions sont tes moins bonnes : la taille vient sans doute de l’émotion, pas de la qualité du setup.']
    : rho >= 0.3 ? ['ok', '<b>Plus tu t’exposes, mieux ça se passe.</b> Tu sembles grossir sur tes meilleurs setups. Garde-le sous tes limites.']
    : ['', '<b>Aucun lien net entre ta taille et ton résultat.</b> Ta mise ne dit rien de la qualité de ta position : autant la garder constante.'];
  /* nuage de points : exposition (horizontal) contre résultat en R (vertical) */
  const W = 340, H = 170, Lm = 30, Rm = 10, Tp = 10, B = 24, eMax = Math.max(...L.map(x => x.e), lim || 0) * 1.12, rMin = Math.min(-1.2, ...L.map(x => x.r)), rMax = Math.max(1.2, ...L.map(x => x.r));
  const X = e => Lm + e / eMax * (W - Lm - Rm), Y = r => Tp + (rMax - r) / (rMax - rMin) * (H - Tp - B);
  const svg = `<svg class="pcv" viewBox="0 0 ${W} ${H}" role="img" aria-label="Exposition contre résultat">
    <line x1="${Lm}" x2="${W - Rm}" y1="${Y(0)}" y2="${Y(0)}" stroke="#5c6b82" stroke-dasharray="3 3"/><text x="${Lm - 4}" y="${Y(0) + 4}" text-anchor="end" class="pcv-a">0 R</text>
    <text x="${Lm - 4}" y="${Y(rMax) + 8}" text-anchor="end" class="pcv-a">${rMax.toFixed(1).replace('.', ',')}</text><text x="${Lm - 4}" y="${Y(rMin)}" text-anchor="end" class="pcv-a">${rMin.toFixed(1).replace('.', ',').replace('-', '−')}</text>
    ${lim ? `<line x1="${X(lim)}" x2="${X(lim)}" y1="${Tp}" y2="${H - B}" stroke="#e0a640" stroke-dasharray="4 3"/><text x="${X(lim) > W - 70 ? X(lim) - 4 : X(lim) + 4}" y="${Tp + 9}" text-anchor="${X(lim) > W - 70 ? 'end' : 'start'}" class="pcv-z" fill="#f0c060">ta limite</text>` : ''}
    ${L.map(x => `<circle cx="${X(x.e).toFixed(1)}" cy="${Y(x.r).toFixed(1)}" r="4" fill="${x.r > 0.02 ? (processScore(x.t).n === 5 ? '#4fbf7a' : '#9aa6b8') : '#e0606f'}" opacity=".85"/>`).join('')}
    ${[0.25, 0.5, 0.75].map(k => `<text x="${X(eMax * k).toFixed(1)}" y="${H - 6}" text-anchor="middle" class="pcv-a">${f2(eMax * k)}</text>`).join('')}<text x="${Lm}" y="${H - 6}" class="pcv-a">0</text></svg>`;
  /* par instrument */
  const ins = {}; L.forEach(x => { const k = String(x.t.tInstrument || '—').toUpperCase(); (ins[k] = ins[k] || []).push(x); });
  const insRows = Object.entries(ins).filter(([, A]) => A.length >= 2).map(([k, A]) => [k, st(A), A.length]).sort((a, b) => b[1].mE - a[1].mE);
  const over = lim ? L.filter(x => x.e > lim * 1.05).length : 0;
  return `<div class="esub">📏 Ton exposition · en % des ${Math.round(base / 1000)} k de départ</div>
    <div class="sh-grid">
      <div class="sh-t"><small>Exposition habituelle</small><b>${f2(med)}</b><span>par position (médiane)${lim ? ` · ta limite des Réglages\u00a0: ${f2(lim)}` : ''}</span></div>
      <div class="sh-t ${over ? 'bad' : 'ok'}"><small>Au-dessus de ta limite</small><b class="${over ? 'tc-bad' : 'tc-ok'}">${lim ? `${over || 'Aucune'} sur ${n}` : '—'}</b><span>${lim ? `position${over > 1 ? 's' : ''} trop exposée${over > 1 ? 's' : ''}` : 'renseigne ton risque par trade'}</span></div>
    </div>
    ${oddHtml}${dayCard}
    <div class="pcv-msg ${verdict[0] ? 'tc-' + verdict[0] : ''}" style="color:inherit">${verdict[1]}</div>
    ${flat ? '' : `${svg}
    <div class="pc-leg"><span><i class="pcv-dot" style="background:#4fbf7a"></i>gagné dans les règles</span><span><i class="pcv-dot" style="background:#9aa6b8"></i>gagné hors règles</span><span><i class="pcv-dot" style="background:#e0606f"></i>perdu</span></div>`}
    <div class="ss-grid${flat ? ' hide' : ''}" style="grid-template-columns:repeat(${T.length},minmax(0,1fr));margin-top:8px">${T.map(([ic, l, A]) => { const S = st(A); const ab = lim && S.mE > lim * 1.05; return `<div class="ss-c${ab ? ' bad' : ''}"><span class="ss-h" style="min-height:0">${ic} ${l}</span><small>${f2(S.lo)} à ${f2(S.hi)}${ab ? '<br><b class="tc-bad">au-dessus de ta limite</b>' : ''}</small><b class="${S.R < -0.05 ? 'tc-bad' : S.R > 0.05 && !ab ? 'tc-ok' : ''}" style="font-size:20px">${rR(S.R)}</b><small>par position · ${S.w} % gagnantes</small><span class="ss-r"><b class="${S.P < 0 ? 'tc-bad' : ''}">${f1(S.P)}</b> du compte · ${plur(A.length, 'position')}</span>${S.ev ? `<span class="ss-r"><b class="${S.ok / S.ev < 0.5 ? 'tc-bad' : S.ok === S.ev ? 'tc-ok' : ''}">${S.ok} sur ${S.ev}</b> dans tes règles</span>` : ''}</div>`; }).join('')}</div>
    ${insRows.length ? `<div class="esub">Par instrument</div><div class="xs-prs">${insRows.map(([k, S, nn]) => `<div class="xs-pr" style="grid-template-columns:70px 1fr 120px"><span><b>${esc(k)}</b></span><span style="font-size:12.5px;color:var(--muted)">${flat ? '' : `exposé ${f2(S.mE)} en moyenne · `}${plur(nn, 'position')}</span><b class="${S.R < -0.05 ? 'tc-bad' : S.R > 0.05 ? 'tc-ok' : ''}">${rR(S.R)} · ${S.w} % gagnantes</b></div>`).join('')}</div>` : ''}
    <p class="hint" style="margin:6px 0 0">Exposition = ce que tu perds si le stop d’entrée est touché, divisé par ton capital de départ.${flat ? '' : ' Les 3 niveaux sont calculés sur tes propres positions (un tiers chacun).'}</p>`;
}
document.addEventListener('click', e => { const b = e.target.closest('[data-odd-t]'); if (b) { e.stopPropagation(); go('journal'); showT(b.dataset.oddT); } });
