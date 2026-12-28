/* ==========================================================================
   67. TON COMPTE FTMO (26/12, son « Ok. Puis objectif FTMO ») : où j'en suis entre la limite et l'objectif.
   · Évolution → Résultats, jamais sur l'Accueil : en %, sans compte à rebours, pour ne pas pousser vers l'argent.
   · UN dessin, le même que pour une position : rouge = la limite (−10 %), bleu = le départ, vert = l'objectif, point blanc = toi.
   · Le solde vient de cTrader (2121), les jours et les plus hauts soldes de ses transactions (2133). Lus à part, sur une connexion à eux, et seulement quand cet écran est ouvert :
     JAMAIS dans `ctSync`. La ligne d'arrêt, la clé et les photos attendent la fin de la synchro ; un historique de plusieurs semaines les retardait toutes (vu par les essais, 26/12).
   · Règles lues sur ftmo.com le 26/12/2026. 2 étapes : perte totale fixe, 10 % sous le capital de départ ; objectif 10 % puis 5 % ; 4 jours où une position est OUVERTE.
     1 étape : la limite monte avec le plus haut solde de fin de journée ; objectif 10 % ; pas de jours. Positions ouvertes et frais comptent dans la perte totale. Journée = heure de Prague.
   · Il dit lui-même quelle étape (`CT.ftStep`, par compte) : l'appli ne peut pas le savoir. Rien n'est bloqué, aucun ordre n'est touché.
   ========================================================================== */
const FT_S = { '2step': { 1: ['Étape 1', 10, 4], 2: ['Étape 2', 5, 4], f: ['Compte FTMO', 0, 0], t: ['Essai gratuit', 5, 2] }, '1step': { 1: ['Challenge', 10, 0], f: ['Compte FTMO', 0, 0], t: ['Essai gratuit', 5, 0] } };
const FT_MAX = 10;
var FT = { pick: false, busy: false, err: '', try: 0 };
const ftDayF = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Prague', year: 'numeric', month: '2-digit', day: '2-digit' }), ftDay = ts => ftDayF.format(new Date(Number(ts)));
const ftPc = (v, s = true) => { const a = Math.abs(v), t = (a < 10 ? a.toFixed(1) : String(+a.toFixed(1))).replace('.', ','); return `${/^0(,0)?$/.test(t) ? '' : !s ? '' : v > 0 ? '+' : '−'}${t.replace(/,0$/, '')} %`; };

/* ---------- lire le compte ---------- */
const ftSeen = () => curPage === 'evolution' && !document.hidden && !!$('eTabs').querySelector('.on[data-etab=stats]');
/* l'écran est là et les chiffres ont plus de 2 min, ou une synchro est passée depuis */
function ftLook(force) {
  if (FT.busy || !ctReady() || !navigator.onLine || WIN.off || !(force || ftSeen())) return; const F = CT.ftmo, now = Date.now();
  if (!force && (now - FT.try < 30e3 || F && F.full && now - F.at < 12e4 && !(toTs(CT.lastSync) > F.at))) return;
  FT.busy = true; FT.err = ''; FT.try = now; ftRender();
  (async () => { let c; try { c = await ctSession(); await ftScan(c); } catch (e) { FT.err = ctHuman(e); } finally { try { c && c.close(); } catch { } FT.busy = false; ftRender(); } })();
}
/* une transaction → le jour où sa position s'est ouverte, et le solde laissé par une clôture */
function ftTake(F, d) {
  if (!ctOk(d)) return; const ts = Number(d.executionTimestamp), c = d.closePositionDetail; if (!(ts > 0)) return;
  if (!c) { const id = String(d.positionId); if (!(F.op[id] <= ts)) F.op[id] = ts; return; }
  const b = ctMoney(c.balance, c.moneyDigits ?? d.moneyDigits), k = ftDay(ts); if (b > 0 && !(F.eb[k] && F.eb[k][0] > ts)) F.eb[k] = [ts, b];
}
async function ftScan(c) {
  const acc = Number(CT.acc), T = (await c.send(OR_PT.TRADER, { ctidTraderAccountId: acc }, 10000)).trader; if (!T || !(Number(T.balance) >= 0) || Number(CT.acc) !== acc) return;
  const o = CT.ftmo || {}, F = { ...o, op: { ...(o.op || {}) }, eb: { ...(o.eb || {}) }, bal: ctMoney(T.balance, T.moneyDigits), at: Date.now(), reg: Number(T.registrationTimestamp) || o.reg || 0 };
  Object.values(CT.deals || {}).forEach(d => ftTake(F, d));
  { /* la première fois : semaine par semaine, jusqu'à l'ouverture du compte ; ensuite, seulement depuis la dernière lecture */
    const W = 7 * 864e5, end = o.full ? o.cov - 864e5 : Math.max(F.reg, F.at - 60 * W); let ok = true, vides = 0;
    for (let to = F.at; ok && to > end && (o.full || F.reg || vides < 8); to -= W) {
      let hi = to, n = 0;
      for (let g = 0; g < 20; g++) {
        let r; try { r = await c.send(CT_PT.DEALS, { ctidTraderAccountId: acc, fromTimestamp: Math.floor(Math.max(end, to - W)), toTimestamp: Math.floor(hi), maxRows: 500 }); } catch { ok = false; break; }
        const L = r.deal || []; L.forEach(d => ftTake(F, d)); n += L.length; if (!r.hasMore || !L.length) break; hi = Math.min(...L.map(d => d.executionTimestamp)) - 1;
      }
      vides = n ? 0 : vides + 1;
    }
    if (ok) { F.full = true; F.cov = F.at; } /* coupé au milieu : la première fois, les jours ne sont pas affichés ; ensuite, on repart de la dernière lecture complète */
  }
  if (Number(CT.acc) !== acc) return; /* compte changé pendant la lecture : ces chiffres ne sont pas les siens */
  await ctSave({ ftmo: F });
}

/* ---------- où j'en suis ---------- */
function ftCalc() {
  const F = CT && CT.ftmo, base = num(settings.acctBase), ty = settings.acctType === '1step' ? '1step' : '2step', S = FT_S[ty][CT && CT.ftStep]; if (!F || !(F.bal >= 0) || !(base > 0)) return null;
  const today = ftDay(Date.now()), p = v => 100 * (v - base) / base;
  const top = ty === '1step' ? Math.max(base, ...Object.entries(F.eb).filter(([k]) => k < today).map(([, v]) => v[1])) : base, floor = top - base * FT_MAX / 100;
  let ex = 0, open = 0, unk = 0; try { const E = exNow(); ex = E.eur; open = E.n; unk = trades.filter(t => isExec(t) && !isClosed(t)).map(mlOfT).filter(m => !(m.sl > 0) || (!Number.isFinite(m.risk) && exOpen(m))).length; } catch { }
  const worst = F.bal - ex, line = arBaseLine(), marge = Math.max(0, worst - floor);
  return { S, ty, base, bal: F.bal, pct: p(F.bal), lo: p(floor), worst: p(worst), ex, open, unk, marge: 100 * marge / base, eur: marge, j: line > 0 ? Math.floor(marge / line + 1e-6) : null, line, days: F.full ? new Set(Object.values(F.op).map(ftDay)).size : null, at: F.at, tgt: S ? S[1] : 0, min: S ? S[2] : 0, odd: F.bal / base < .6 || F.bal / base > 1.8 };
}
/* une phrase : la limite d'abord, l'objectif ensuite. Jamais « encore tant à gagner ». */
function ftSay(C) {
  const near = C.j !== null ? C.j : C.marge / .75, hit = C.tgt && C.pct >= C.tgt - 1e-9, md = C.min && C.days !== null ? Math.max(0, C.min - C.days) : 0;
  if (C.pct <= C.lo + 1e-9) return ['bad', 'La limite de perte totale est touchée', 'Vérifie ton espace FTMO avant de reprendre une position.'];
  if (near < 1) return ['bad', 'Une seule mauvaise journée peut finir ce compte', `Ta ligne d’arrêt (${Math.round(C.line)} ${cuS()}) est plus grande que la marge qui reste.`];
  if (hit && C.open) return ['ok', 'Objectif atteint, une fois tout fermé', 'FTMO le valide quand il n’y a plus aucune position ouverte.'];
  if (hit && md) return ['ok', 'Objectif atteint', `Il manque ${plur(md, 'jour')} : FTMO compte les jours où une position est ouverte.`];
  if (hit) return ['ok', 'Objectif atteint', 'Plus rien à prouver sur ce compte. Vérifie ton espace FTMO avant tout nouvel ordre.'];
  if (near < 4 || C.marge < 3) return ['warn', 'La marge se réduit', 'Petit, ou rien : ce compte se protège d’abord.'];
  return ['', C.pct < -2 ? 'Tu as encore de la marge' : 'Loin de la limite', C.tgt && CT.ftStep !== 't' ? 'FTMO ne fixe pas de date : rien ne presse.' : ''];
}
function ftRail(C) {
  const hi = Math.max(C.tgt || FT_MAX, C.pct), lo = Math.min(C.lo, C.pct), x = v => Math.max(0, Math.min(100, 100 * (v - lo) / (hi - lo))), X = x(C.pct), Z = x(0), w = x(C.worst), f = v => v.toFixed(1), end = C.tgt ? `<span class="ok"><b>${ftPc(C.tgt)}</b>objectif</span>` : '<span></span>';
  return `<div class="ft-r" role="img" aria-label="Compte à ${ftPc(C.pct)}. Limite ${ftPc(C.lo)}${C.tgt ? `, objectif ${ftPc(C.tgt)}` : ''}."><div class="ft-v" style="--x:${f(X)}%"><b>${ftPc(C.pct)}</b></div>
    <div class="ft-t${C.tgt ? '' : ' nt'}"><i class="l" style="width:${f(Z)}%"></i><i class="g" style="left:${f(Z)}%"></i>${C.ex > 0 && X - w > .4 ? `<i class="w" style="left:${f(w)}%;width:${f(X - w)}%"></i>` : ''}<i class="z" style="left:${f(Z)}%"></i><u style="left:${f(X)}%"></u></div>
    <div class="ft-e"><span class="bad"><b>${ftPc(C.lo)}</b>limite</span><span class="d" style="left:${f(Z)}%">départ</span>${end}</div></div>`;
}
function ftPickHtml() {
  const L = FT_S[settings.acctType === '1step' ? '1step' : '2step'], on = CT.ftStep;
  return `<div class="ft-p" role="group" aria-label="Où en est ce compte">${Object.entries(L).map(([k, [n, g]]) => `<button type="button" data-ft="${k}" class="${on === k ? 'on' : ''}" aria-pressed="${on === k}"><b>${n}</b><small>${g ? `objectif ${g} %` : 'pas d’objectif'}</small></button>`).join('')}</div>`;
}
function ftHtml() {
  if (typeof CT === 'undefined' || !ctReady()) return '';
  const sec = (b, r = '') => evSec('Ton compte FTMO', b, r), C = ftCalc();
  if (!(num(settings.acctBase) > 0)) return sec(`<div class="ev-c ftm"><h4>Quel est ton capital de départ ?</h4><p>Il sert à placer la limite et l’objectif.</p><button type="button" class="ew-go" data-ft-set>Le remplir</button></div>`);
  if (!C) return sec(`<div class="ev-c ftm"><h4>${FT.busy ? 'Lecture de ton compte…' : 'Ton compte n’est pas encore lu'}</h4><p>${FT.busy ? 'La première fois, quelques secondes.' : esc(FT.err || 'Il faut une connexion à cTrader.')}</p>${FT.busy ? '' : '<button type="button" class="ew-go" data-ft-sync>Lire maintenant</button>'}</div>`);
  if (C.odd) return sec(`<div class="ev-c ftm"><h4>Ton capital de départ est à vérifier</h4><p>cTrader dit ${fmE(C.bal)}, tes Réglages ${fmE(C.base)}.</p><button type="button" class="ew-go" data-ft-set>Le corriger</button></div>`);
  if (!C.S) return sec(`<div class="ev-c ftm"><h4>Où en est ce compte ?</h4><p>cTrader ne le dit pas. Une seule fois, modifiable ici.</p>${ftPickHtml()}</div>`);
  const [k, h, s] = ftSay(C), md = C.min, d = C.days, at = new Date(C.at), old = Date.now() - C.at > 864e5;
  const T = [`<div${md ? '' : ' class="w"'}><small>Marge avant la limite</small><b class="${k === 'bad' ? 'bad' : k === 'warn' ? 'warn' : ''}">${ftPc(C.marge, false)}</b><span>${[C.j !== null ? (C.j < 1 ? 'moins d’une journée' : C.j > 20 ? 'plus de 20 journées' : plur(C.j, 'journée')) + ' à ta ligne d’arrêt' : '', money() ? fmE(C.eur) : ''].filter(Boolean).join(', ')}</span></div>`,
    md ? `<div><small>Jours avec une position</small>${d === null ? `<b>…</b><span>${FT.busy ? 'lecture en cours' : 'pas encore lus'}</span>` : `<b class="ft-d" aria-label="${Math.min(d, md)} sur ${md}">${Array.from({ length: md }, (_, i) => `<i class="${i < d ? 'on' : ''}"></i>`).join('')}</b><span>${d >= md ? `${plur(d, 'jour')}, minimum ${md} : fait` : `${d} sur ${md} au minimum`}</span>`}</div>` : ''].join('');
  return sec(`<div class="ev-c ftm ${k}">${FT.pick ? ftPickHtml() : ''}<h4>${hmNb(h)}</h4>${s ? `<p>${hmNb(s)}</p>` : ''}${ftRail(C)}
    ${C.ex > .004 ? `<p class="ft-w"><i></i>Si tous tes stops sautent : <b>${ftPc(C.worst)}</b></p>` : ''}${C.unk ? `<p class="ft-w o">${C.unk > 1 ? C.unk + ' positions ouvertes ne sont pas comptées' : 'Une position ouverte n’est pas comptée'} : sans stop, ou valeur du point inconnue.</p>` : ''}
    <div class="ft-f">${T}</div>${C.ty === '1step' ? '<p class="en">Ta limite monte avec ton plus haut solde de fin de journée. FTMO regarde aussi le poids de ton meilleur jour : à lire dans ton espace client.</p>' : ''}
    <p class="ft-n${old ? ' o' : ''}">Solde de cTrader, lu ${old ? 'le ' + at.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' }) : 'à ' + at.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}, positions fermées seulement.</p></div>`, `<button type="button" class="ev-lk" data-ft-step aria-expanded="${FT.pick}">${C.S[0]}</button>`);
}
const fmE = v => `${Math.round(v).toLocaleString('fr-FR')} ${cuS()}`;
function ftRender() { setHtml($('evAcct'), ftHtml()); }

document.addEventListener('click', async e => {
  const b = e.target.closest('[data-ft],[data-ft-step],[data-ft-set],[data-ft-sync]'); if (!b) return; ordVib(10);
  if (b.dataset.ft) { try { await ctSave({ ftStep: b.dataset.ft }); FT.pick = false; ordVib([10, 30, 14]); } catch (x) { toast('Pas enregistré : ' + x.message, true); } }
  else if ('ftStep' in b.dataset) FT.pick = !FT.pick;
  else if ('ftSet' in b.dataset) { go('backup'); setGo('acct'); return; }
  else ftLook(true);
  ftRender();
});
document.addEventListener('visibilitychange', () => { if (!document.hidden) ftLook(); });
