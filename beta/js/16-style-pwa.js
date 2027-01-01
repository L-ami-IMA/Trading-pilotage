/* ==========================================================================
   36. CADRE DE STYLE : un scalp reste un scalp, un swing reste un swing
   ========================================================================== */
const STY_DEF = {
  'Scalping': { dmin: '', dmax: '1h', rmin: '0.8', rmax: '2.5' },
  'Day trading': { dmin: '30m', dmax: '12h', rmin: '1.2', rmax: '5' },
  'Swing': { dmin: '12h', dmax: '', rmin: '2', rmax: '' }
};
const STY_KEY = { 'Scalping': 'S', 'Day trading': 'D', 'Swing': 'W' };
const STY_ORDER = ['Scalping', 'Day trading', 'Swing'];
const STY_SHORT = { 'Scalping': 'scalp', 'Day trading': 'day trade', 'Swing': 'swing' };
const STY_TAG = { 'Scalping': 'Scalp', 'Day trading': 'Day', 'Swing': 'Swing' };
function parseDur(s) {
  s = String(s ?? '').trim().toLowerCase().replace(',', '.').replace(/\s+/g, '');
  if (!s) return NaN;
  if (/^\d+(\.\d+)?$/.test(s)) return Number(s);
  let m = s.match(/^(\d+(?:\.\d+)?)h(\d+)?(?:m(?:in)?)?$/);
  if (m) return Number(m[1]) * 60 + (Number(m[2]) || 0);
  m = s.match(/^(\d+(?:\.\d+)?)(m|mn|min|j|d|jour|jours|s|sem|w)$/);
  if (!m) return NaN;
  return Number(m[1]) * { m: 1, mn: 1, min: 1, j: 1440, d: 1440, jour: 1440, jours: 1440, s: 10080, sem: 10080, w: 10080 }[m[2]];
}
function fmtDur(min) {
  if (!Number.isFinite(min)) return '—';
  min = Math.max(0, Math.round(min));
  if (min < 60) return min + ' min';
  if (min < 1440) { const h = Math.floor(min / 60), r = min % 60; return h + ' h' + (r ? ' ' + String(r).padStart(2, '0') : ''); }
  const d = Math.floor(min / 1440), h = Math.round((min % 1440) / 60);
  return d + ' j' + (h ? ' ' + h + ' h' : '');
}
function styCfg(mode) {
  const o = (settings.sty || STY_DEF)[mode] || STY_DEF[mode];
  if (!o) return null;
  return { dmin: parseDur(o.dmin), dmax: parseDur(o.dmax), rmin: num(o.rmin), rmax: num(o.rmax) };
}
function styFrameTxt(mode) {
  const c = styCfg(mode), n = x => String(x).replace('.', ',');
  if (!c) return '';
  const d = Number.isFinite(c.dmin) && Number.isFinite(c.dmax) ? `${fmtDur(c.dmin)} à ${fmtDur(c.dmax)}` : Number.isFinite(c.dmax) ? `≤ ${fmtDur(c.dmax)}` : Number.isFinite(c.dmin) ? `≥ ${fmtDur(c.dmin)}` : 'durée libre';
  const r = Number.isFinite(c.rmin) && Number.isFinite(c.rmax) ? `${n(c.rmin)}–${n(c.rmax)} R` : Number.isFinite(c.rmax) ? `≤ ${n(c.rmax)} R` : Number.isFinite(c.rmin) ? `≥ ${n(c.rmin)} R` : '';
  return d + (r ? ' · ' + r : '');
}
function styFits(mode, dur) { const c = styCfg(mode); return !!c && (!Number.isFinite(c.dmin) || dur >= c.dmin) && (!Number.isFinite(c.dmax) || dur <= c.dmax); }
function styOfDur(dur, prefer) {
  if (prefer && styFits(prefer, dur)) return prefer;
  return STY_ORDER.find(m => styFits(m, dur)) || (dur < (styCfg('Day trading').dmin || 0) ? 'Scalping' : 'Swing');
}
function styOfR(r) { return STY_ORDER.find(m => { const c = styCfg(m); return (!Number.isFinite(c.rmin) || r >= c.rmin) && (!Number.isFinite(c.rmax) || r <= c.rmax); }); }
const toLocalInput = v => { const ts = toTs(v); return v && Number.isFinite(ts) && ts > 0 ? new Date(ts - new Date(ts).getTimezoneOffset() * 6e4).toISOString().slice(0, 16) : ''; };

/* o : valeurs vivantes du formulaire (bilan) qui remplacent celles du trade */
function styleCheck(t, o = {}) {
  const sf = t.snapshot?.fields || {}, S = v => String(v ?? '').trim();
  const decl = S(sf.tMode) || S(t.tMode), now = S(o.mode ?? t.tMode);
  const exec = !!S(o.entry ?? t.tEntryActual), closed = o.closed ?? isClosed(t);
  const res = { mode: decl, cfg: null, msgs: [], level: '', dir: '', tag: '', open: exec && !closed, exec, closed };
  if (!decl) { res.msgs.push(['hint', 'Mode non choisi (scalp, day, swing) : aucun contrôle de dérive possible sur ce trade.']); return res; }
  const c = res.cfg = styCfg(decl);
  if (!c) return res;
  const push = (tone, txt) => res.msgs.push([tone, txt]);
  /* requalification */
  if (exec && S(sf.tMode) && now && now !== S(sf.tMode)) {
    res.relabel = now;
    push('bad', `Mode changé après la photographie : ${decl} → ${now}. Le contrôle reste sur ${decl} : requalifier un trade en cours, c’est souvent justifier une position qui ne fait plus ce qui était prévu.`);
  }
  /* R prévu et R du TP actuel */
  const d = t.tDirection === 'Achat' ? 1 : t.tDirection === 'Vente' ? -1 : 0;
  const e0 = num(sf.tEntryPlan || t.tEntryPlan), s0 = num(stop0(t) || t.tStop), tp0 = num(tp0Of(t));
  const risk = Number.isFinite(e0) && Number.isFinite(s0) && e0 !== s0 ? Math.abs(e0 - s0) : NaN;
  res.rPlan = risk > 0 && Number.isFinite(tp0) ? Math.abs(tp0 - e0) / risk : NaN;
  const tpNow = num(o.target ?? t.tTarget);
  res.rNow = risk > 0 && Number.isFinite(tpNow) ? Math.abs(tpNow - e0) / risk : NaN;
  const nxt = STY_ORDER[STY_ORDER.indexOf(decl) + 1], prv = STY_ORDER[STY_ORDER.indexOf(decl) - 1];
  if (Number.isFinite(res.rPlan)) {
    if (Number.isFinite(c.rmax) && res.rPlan > c.rmax + 1e-9) push('warn', `R prévu ${fmM(res.rPlan)} pour un ${STY_SHORT[decl]} (cadre ≤ ${c.rmax} R) : c’est un objectif de ${STY_SHORT[styOfR(res.rPlan) || nxt] || 'style plus long'}.`);
    else if (Number.isFinite(c.rmin) && res.rPlan < c.rmin - 1e-9) push('warn', `R prévu ${fmM(res.rPlan)} pour un ${STY_SHORT[decl]} (cadre ≥ ${c.rmin} R) : objectif de ${STY_SHORT[styOfR(res.rPlan) || prv] || 'style plus court'}.`);
  }
  if (Number.isFinite(res.rNow) && Number.isFinite(tp0) && Math.abs(tpNow - tp0) > risk * 0.02) {
    if (Number.isFinite(c.rmax) && res.rNow > c.rmax && !(res.rPlan > c.rmax)) { push('bad', `TP repoussé à ${frN(res.rNow, 2)} R (cadre ${decl.toLowerCase()} ≤ ${c.rmax} R) : ton ${STY_SHORT[decl]} est en train de devenir un ${STY_SHORT[nxt] || 'trade plus long'}.`); res.dir = res.dir || 'up'; }
    else if (Number.isFinite(c.rmin) && res.rNow < c.rmin && !(res.rPlan < c.rmin)) { push('warn', `TP rapproché à ${frN(res.rNow, 2)} R (cadre ${decl.toLowerCase()} ≥ ${c.rmin} R) : ça ressemble à un ${STY_SHORT[prv] || 'trade plus court'}. Peur de rendre ?`); res.dir = res.dir || 'down'; }
  }
  /* durée */
  const inTs = toTs(o.execAt ?? t.tExecAt);
  const outRaw = o.exitAt ?? t.tExitAt;
  /* sortie inconnue : ni l'heure d'entrée (anciennes saisies), ni l'heure de saisie (approximative) ne la remplacent */
  const noExit = closed && !S(outRaw) && o.closedAt === undefined && (t.closedApprox || toTs(t.closedAt) === toTs(t.tExecAt));
  const outTs = !closed ? Date.now() : noExit ? NaN : toTs(S(outRaw) ? outRaw : (o.closedAt ?? t.closedAt));
  res.approx = closed && !S(outRaw);
  if (!exec) return finish(res);
  if (!S(o.execAt ?? t.tExecAt) || !Number.isFinite(inTs) || inTs <= 0) { push('hint', 'Heure d’entrée inconnue : renseigne-la (onglet Prise de position) pour contrôler la durée.'); return finish(res); }
  if (!Number.isFinite(outTs) || outTs < inTs) { push('hint', 'Heure de sortie inconnue ou antérieure à l’entrée : renseigne-la pour contrôler la durée.'); return finish(res); }
  const dur = res.dur = (outTs - inTs) / 6e4;
  res.ratio = Number.isFinite(c.dmax) && c.dmax > 0 ? dur / c.dmax : NaN;
  res.real = styOfDur(dur, decl);
  const rr = rrCalc({ dir: t.tDirection, entry: o.entry ?? t.tEntryActual ?? e0, stop: stop0(t) || t.tStop, target: tp0Of(t), exit: o.exit ?? t.tExitActual });
  const how = (o.how ?? t.exitm?.how) || '';
  const byPlan = ['sl', 'tp', 'time'].includes(how) || /sortie au (stop|TP)|perte au-delà/.test(rr.note);
  res.rReal = rr.real;
  const ap = res.approx ? ' (heure de sortie non renseignée : basé sur la saisie du bilan)' : '';
  if (res.open) {
    if (res.ratio >= 1) { res.dir = 'up'; push('bad', `Ouverte depuis ${fmtDur(dur)} : au-delà du cadre ${decl.toLowerCase()} (≤ ${fmtDur(c.dmax)}). Ton ${STY_SHORT[decl]} devient un ${STY_SHORT[nxt] || 'trade plus long'}. Ne change pas l’étiquette : reviens à ton invalidation et applique ta sortie.`); }
    else if (res.ratio >= 0.75) push('warn', `${fmtDur(dur)} sur ${fmtDur(c.dmax)} : fin du cadre ${decl.toLowerCase()} dans ${fmtDur(c.dmax - dur)}. Décide maintenant ce que tu fais à l’échéance, pas sous la pression.`);
    else if (Number.isFinite(c.dmin) && dur < c.dmin) push('hint', `Ouverte depuis ${fmtDur(dur)}. Un ${STY_SHORT[decl]} se joue sur au moins ${fmtDur(c.dmin)} : pas de sortie manuelle prématurée sans signal écrit dans ton plan.`);
    else push('ok', `Ouverte depuis ${fmtDur(dur)} : dans le cadre ${decl.toLowerCase()}.`);
  } else {
    if (Number.isFinite(c.dmax) && dur > c.dmax) {
      res.dir = 'up';
      push('bad', `Tenue ${fmtDur(dur)} pour un ${STY_SHORT[decl]} (cadre ≤ ${fmtDur(c.dmax)})${ap} : ${STY_SHORT[decl]} transformé en ${STY_SHORT[res.real]}.${rr.real < 0 ? ' Et en perte : refus de couper, espoir d’un retour ?' : rr.real > 0 ? ' Le gain ne valide pas la dérive : ce n’était pas le plan.' : ''}`);
    } else if (Number.isFinite(c.dmin) && dur < c.dmin) {
      if (byPlan) push('ok', `Clôturée en ${fmtDur(dur)}, mais ${how === 'time' ? 'à l’heure prévue' : `par ton ${/stop|sl/i.test(how + rr.note) ? 'stop' : 'TP'}`} : c’est le plan, pas une dérive.`);
      else { res.dir = 'down'; push('bad', `Clôturée en ${fmtDur(dur)} pour un ${STY_SHORT[decl]} (cadre ≥ ${fmtDur(c.dmin)})${ap} : sortie manuelle en ${STY_SHORT[res.real]}.${Number.isFinite(rr.real) && rr.real > 0 && Number.isFinite(c.rmin) && rr.real < c.rmin ? ` ${fmtR(rr.real)} encaissé, sous le cadre (${c.rmin} R) : peur de rendre, manque de patience ?` : ' Peur, impatience ? Ce n’était pas le plan.'}`); }
    } else push('ok', `Durée ${fmtDur(dur)}${ap} : dans le cadre ${decl.toLowerCase()}.`);
  }
  return finish(res);
  function finish(r) {
    const rk = { bad: 3, warn: 2, ok: 1, hint: 0 };
    r.level = r.msgs.reduce((a, [tn]) => rk[tn] > rk[a] ? tn : a, 'hint');
    if (r.level === 'hint') r.level = '';
    if (r.dir && r.real && r.real !== decl) r.tag = `${r.dir === 'up' ? '⤴' : '⤵'} ${STY_TAG[decl]} → ${STY_TAG[r.real]}`;
    else if (r.dir) r.tag = `${r.dir === 'up' ? '⤴' : '⤵'} ${STY_TAG[decl]} dérivé`;
    else if (r.relabel) r.tag = `🔀 ${STY_TAG[decl]} → ${STY_TAG[r.relabel]}`;
    r.drift = !!(r.dir || r.relabel);
    return r;
  }
}
function styleBoxHtml(t, o = {}, title = '⏱ Cadre de style') {
  const r = styleCheck(t, o);
  if (!r.mode) return `<div class="sty"><div class="sty-h"><b>${title}</b><span class="badge">mode non choisi</span></div><ul><li class="hint">${esc(r.msgs[0][1])}</li></ul></div>`;
  const bar = r.open && Number.isFinite(r.ratio) ? (() => { const tn = r.ratio >= 1 ? 'bad' : r.ratio >= 0.75 ? 'warn' : ''; const w = Math.min(100, r.ratio * 100 / 1.25); return `<div class="sty-bar ${tn}"><i style="width:${frN(w, 1)}%"></i><u style="left:80%"></u></div><div class="sty-leg"><span>${fmtDur(r.dur)}</span><span>limite ${fmtDur(r.cfg.dmax)}</span></div>`; })() : '';
  return `<div class="sty ${r.level}"><div class="sty-h"><b>${title} · ${esc(r.mode)}</b><span class="hint" style="margin:0;font-size:12px">${esc(styFrameTxt(r.mode))}</span></div>${r.tag ? `<span class="badge ${r.level === 'bad' ? 'bad' : 'warn'}" style="margin-top:6px">${esc(r.tag)}</span>` : ''}${bar}<ul>${r.msgs.map(([tn, m]) => `<li class="${tn}">${esc(m)}</li>`).join('')}</ul></div>`;
}
function styleBadge(t) {
  const r = styleCheck(t);
  if (!r.mode) return '';
  if (r.open && Number.isFinite(r.dur)) {
    const tn = r.ratio >= 1 ? 'bad' : r.ratio >= 0.75 ? 'warn' : 'ok';
    return `<span class="badge ${tn}" title="Durée / cadre ${esc(r.mode)}">⏱ ${fmtDur(r.dur)}${Number.isFinite(r.cfg.dmax) ? ' / ' + fmtDur(r.cfg.dmax) : ''}</span>`;
  }
  return r.tag ? `<span class="badge ${r.level === 'bad' ? 'bad' : 'warn'}">${esc(r.tag)}</span>` : '';
}

/* alerte en direct : approche (75 %) puis dépassement de la durée du style */
async function styleTick() {
  if (!db) return;
  for (const t of trades.filter(x => !isClosed(x) && String(x.tEntryActual || '').trim())) {
    const r = styleCheck(t);
    if (!r.mode || !Number.isFinite(r.ratio)) continue;
    const al = t.styleAl || {}, lvl = r.ratio >= 1 ? 'over' : r.ratio >= 0.75 ? 'warn' : '';
    if (!lvl || al[lvl] || (lvl === 'warn' && al.over)) continue;
    const name = `${t.tInstrument || 'Position'} (${STY_SHORT[r.mode]})`;
    const msg = lvl === 'over' ? `⛔ ${name} : ${fmtDur(r.dur)}, au-delà du cadre ${fmtDur(r.cfg.dmax)}. Il devient un ${STY_SHORT[STY_ORDER[STY_ORDER.indexOf(r.mode) + 1]] || 'trade plus long'} : applique ta sortie.` : `⏳ ${name} : ${fmtDur(r.dur)} sur ${fmtDur(r.cfg.dmax)}. Prépare ta décision de sortie.`;
    toast(msg, lvl === 'over');
    try { navigator.vibrate?.(lvl === 'over' ? [200, 100, 200] : 150); } catch {}
    if (settings.styNotif && 'Notification' in window && Notification.permission === 'granted') { const title = lvl === 'over' ? 'Dérive de style' : 'Fin du cadre proche', nopt = { body: msg, tag: 'sty-' + t.id + lvl, icon: 'cran-192.png', badge: 'cran-192.png', vibrate: [200, 100, 200] };
      try { const reg = 'serviceWorker' in navigator ? await navigator.serviceWorker.getRegistration() : null; if (reg) await reg.showNotification(title, nopt); else new Notification(title, nopt); } catch {} }
    const t1 = trades.find(x => x.id === t.id); if (!t1) continue; /* relue : elle a pu changer pendant la notification */
    t1.styleAl = { ...(t1.styleAl || {}), [lvl]: new Date().toISOString() };
    if (lvl === 'over') t1.events = [...(t1.events || []), { date: new Date().toISOString(), label: `Dérive de style : ${r.mode} au-delà de ${fmtDur(r.cfg.dmax)}` }];
    try { await dbPut('trades', t1); } catch {}
  }
  if (typeof drawStyleFn === 'function' && !$('tDetail').classList.contains('hide')) drawStyleFn();
  document.querySelectorAll('[data-stylive]').forEach(el => { const t = trades.find(x => x.id === el.dataset.stylive); if (t) el.outerHTML = `<span data-stylive="${t.id}">${styleBadge(t)}</span>`; });
}
var drawStyleFn = null;

/* ---------- PWA : installation et fonctionnement hors ligne ---------- */
let pwaPrompt = null;
const pwaStandalone = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
function pwaSync() {
  $('pwaInstall').classList.toggle('hide', !pwaPrompt);
  $('pwaState').textContent = pwaStandalone() ? 'Installée : tu l’utilises depuis son icône.'
    : pwaPrompt ? 'Installe l’appli pour l’ouvrir depuis une icône, en plein écran, même sans réseau.'
    : 'Pour installer : menu ⋮ de Chrome → « Installer l’application » (ou « Ajouter à l’écran d’accueil »).';
}
addEventListener('beforeinstallprompt', e => { e.preventDefault(); pwaPrompt = e; pwaSync(); });
addEventListener('appinstalled', () => { pwaPrompt = null; pwaSync(); toast('Application installée : retrouve-la sur ton écran d’accueil.'); });
$('pwaInstall').onclick = async () => { if (!pwaPrompt) return; pwaPrompt.prompt(); try { await pwaPrompt.userChoice; } catch {} pwaPrompt = null; pwaSync(); };
pwaSync();
let pwaTop = true; try { pwaTop = window.self === window.top; } catch { pwaTop = false; }
if ('serviceWorker' in navigator && location.protocol !== 'file:' && pwaTop) {
  addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(err => console.warn('Service worker :', err)));
}
setInterval(styleTick, 30000);
document.addEventListener('visibilitychange', () => { if (!document.hidden) styleTick(); });
/* retour sur l'app, ou réglage changé dans un autre onglet : on relit la base avant de faire quoi que ce soit */
async function syncSettingsFromDb() {
  if (!dataLoaded) return;
  const st = await freshSettings(); if (JSON.stringify(st) === JSON.stringify(settings)) return;
  SET.keep = setDirty(); settings = st; try { await loadSettings(); renderInstChips?.(); renderSession(); renderHome(); } catch {}
}
document.addEventListener('visibilitychange', () => { if (!document.hidden) syncSettingsFromDb(); });
