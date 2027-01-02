/* ==========================================================================
   91 — HORAIRES DES MARCHÉS (1/1/2027, sa demande, photo de cTrader : « je voudrais pouvoir voir ça sur l'app, DAX, DJ et BTC »)
   · Tout vient de cTrader (`schedule` et `holiday` du symbole) : rien n'est écrit ici à la main. Gardé dans `CT.mkH` = { at, L: { DAX: { name, tz, S, H } } }, relu toutes les 6 h et à l'ouverture de la feuille.
   · À l'heure du téléphone : chaque borne est convertie depuis le fuseau de cTrader, au jour dit (changement d'heure compris).
   · SES COULEURS (2/1, 10 h 12 : « orange maintenance, rouge fermé et vert ouvert ») : ligne, bandes, listes. C'est le marché, pas lui : l'exception à « vert = règle tenue, rouge = écart ».
   · L'Accueil : une ligne, ce qui change ensuite. Une petite pause (30 min au plus, BTC chaque soir) n'y est dite que dans l'heure qui précède. La feuille, elle, montre tout.
   · Affichage seulement : aucun ordre n'en dépend (`lnSchedMs` et `fmHol`, 25 et 50, gardent leur propre calcul).
   ========================================================================== */
const MK_L = ['DAX', 'DJ', 'BTC'], MK = { day: 0, next: 0, run: null }, MK_W = 7 * 864e5, MK_P = 30 * 6e4;
const mkGet = i => ((CT && CT.mkH && CT.mkH.L) || {})[i] || null, mkOk = x => !!(x && x.S && x.S.length);
/* heure du mur dans un fuseau → instant réel */
const mkUtc = (tz, w) => w - cvTzOff(tz, w - cvTzOff(tz, w));
const mkMid = (now, n = 0) => { const d = new Date(now); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() + n); return d.getTime(); };
const mkClip = (A, t0, t1) => A.map(([a, b]) => [Math.max(a, t0), Math.min(b, t1)]).filter(x => x[1] > x[0]);
/* horaires habituels, secondes depuis dimanche 0 h dans le fuseau de cTrader ; une séance peut passer par-dessus la fin de la semaine */
function mkSched(x, t0, t1) {
  const out = [], tz = x.tz || 'UTC'; let w = Math.floor((t0 + cvTzOff(tz, t0) - 3 * 864e5) / MK_W) * MK_W + 3 * 864e5 - MK_W;
  for (; w < t1 + 2 * 864e5; w += MK_W) for (const [a, b] of x.S) out.push([mkUtc(tz, w + a * 1e3), mkUtc(tz, w + (b > a ? b : b + 604800) * 1e3)]);
  return mkClip(fmUni(out), t0, t1);
}
/* fermetures annoncées : { a, b, n } */
function mkHol(x, t0, t1) {
  const out = []; for (const h of x.H || []) {
    const tz = h.tz || x.tz || 'UTC', d = new Date(h.d * 864e5), Y = new Date(t0).getUTCFullYear(); if (!Number.isFinite(d.getTime())) continue;
    for (const y of h.r ? [Y - 1, Y, Y + 1] : [d.getUTCFullYear()]) { const m = Date.UTC(y, d.getUTCMonth(), d.getUTCDate()), a = mkUtc(tz, m + h.a * 1e3), b = mkUtc(tz, m + (h.b > h.a ? h.b : 86400) * 1e3); if (b > t0 && a < t1) out.push({ a, b, n: h.n }); }
  }
  return out.sort((p, q) => p.a - q.a);
}
const mkOpen = (x, t0, t1) => fmCut(mkSched(x, t0, t1), fmUni(mkHol(x, t0, t1).map(h => [h.a, h.b])));
/* en ce moment : ouvert ou non, et ce qui change ensuite. `t` null = rien avant 8 jours */
function mkNow(x, now = Date.now()) {
  const E = mkOpen(x, now - 864e5, now + 8 * 864e5), G = []; for (const [a, b] of E) { const l = G[G.length - 1]; if (l && a - l[1] <= MK_P) l[1] = b; else G.push([a, b]); }
  const far = now + 8 * 864e5 - 1, cur = E.find(([a, b]) => a <= now && now < b), H = t => mkHol(x, t - 1, t + 1).find(h => h.a <= t && t < h.b);
  if (!cur) { const n = E.find(([a]) => a > now), h = H(now); return { on: false, t: n ? n[0] : null, why: h ? h.n : '' }; }
  const end = cur[1], big = (G.find(([a, b]) => a <= now && now < b) || cur)[1], t = end - now <= 36e5 ? end : big, h = t < far ? H(t) : null;
  return { on: true, t: t < far ? t : null, pause: t === end && end !== big, why: h ? h.n : '' };
}

/* ---------- mots ---------- */
const mkHM = t => { const d = new Date(t), h = d.getHours(), m = d.getMinutes(); return !h && !m ? 'minuit' : `${h}\u00a0h${m ? '\u00a0' + String(m).padStart(2, '0') : ''}`; };
/* « à » le jour même : « ouvre 12 h » se lisait « dans 12 h » (2/1, sa question) */
const mkAt = (t, now = Date.now()) => (t < mkMid(now, 1) ? 'à\u00a0' : new Date(t).toLocaleDateString('fr-FR', { weekday: 'short' }) + ' ') + mkHM(t);
const mkIn = ms => { const m = Math.max(1, Math.ceil(ms / 6e4)); return m < 60 ? `${m} min` : `${Math.floor(m / 60)} h${m % 60 ? ' ' + String(m % 60).padStart(2, '0') : ''}`; };
const MK_N = [[/maint/i, 'Maintenance'], [/christmas eve/i, 'Veille de Noël'], [/boxing/i, 'Lendemain de Noël'], [/christmas|x-?mas/i, 'Noël'], [/new year'?s? eve/i, 'Saint-Sylvestre'], [/new year/i, 'Nouvel an'], [/good friday/i, 'Vendredi saint'], [/easter/i, 'Lundi de Pâques'], [/thanksgiving/i, 'Thanksgiving'], [/independence|4th of july/i, 'Fête nationale américaine'], [/labou?r/i, 'Fête du travail'], [/memorial/i, 'Memorial Day'], [/luther|mlk/i, 'Martin Luther King'], [/president|washington/i, 'Presidents’ Day'], [/juneteenth/i, 'Juneteenth']];
const mkCol = (on, why) => on ? 'on' : why === 'Maintenance' ? 'w' : 'off';
const mkName = s => { s = String(s || ''); const k = MK_N.find(([r]) => r.test(s)); return k ? k[1] : s.replace(/\d{1,2}[/.]\d{1,2}[/.]\d{2,4}/g, '').replace(/\s+/g, ' ').trim().slice(0, 40) || 'Jour férié'; };

/* ---------- lecture chez cTrader ---------- */
async function mkLoad(ask) {
  if (!ordOn() || MK.run) return MK.run; const now = Date.now(), at = (CT.mkH && CT.mkH.at) || 0;
  if (ask ? now - at < 6e4 : now - at < 6 * 36e5 || now < MK.next || !OR.c) return;
  MK.run = (async () => {
    const acc = CT.acc, c = await ordC(), ids = {}, L = {};
    for (const i of MK_L) { const s = await cvSymbol(c, i); if (s) ids[s.id] = i; }
    if (Object.keys(ids).length) {
      const R = await c.send(CT_PT.SYMBOL_BY_ID, { ctidTraderAccountId: Number(acc), symbolId: Object.keys(ids).map(Number) });
      for (const s of R.symbol || []) { const i = ids[s.symbolId]; if (!i) continue; const z = s.scheduleTimeZone || 'UTC';
        L[i] = { tz: z, S: (s.schedule || []).map(q => [Number(q.startSecond) || 0, Number(q.endSecond) || 0]).filter(q => q[0] !== q[1]),
          H: (s.holiday || []).map(h => ({ n: mkName(`${h.name || ''} ${h.name ? '' : h.description || ''}`), d: Number(h.holidayDate), a: Number(h.startSecond) || 0, b: Number(h.endSecond) || 0, tz: h.scheduleTimeZone || z, r: h.isRecurring ? 1 : 0 })) }; }
    }
    if (CT.acc !== acc) return; /* compte changé pendant la lecture */
    await ctSave({ mkH: { at: Date.now(), L } }); MK.err = false;
  })();
  try { await MK.run; } catch (e) { MK.err = true; MK.next = Date.now() + 5 * 6e4; } finally { MK.run = null; mkDraw(); mkSheet(); }
}

/* ---------- l'Accueil : une ligne ---------- */
function mkDraw() {
  if (!$('hMkt')) return; const now = Date.now(), L = MK_L.filter(i => mkOk(mkGet(i)));
  hmSet('hMkt', !L.length ? '' : `<button type="button" class="mk-s" data-mk aria-label="Horaires des marchés">${L.map(i => { const s = mkNow(mkGet(i), now), soon = s.on && s.t && s.why && s.t - now < 24 * 36e5;
    return `<span class="${mkCol(s.on, s.why)}${soon ? ' s' : ''}"><b><i></i>${i}</b><small>${s.on ? s.t ? `${s.pause ? 'pause' : 'ferme'} ${mkAt(s.t, now)}` : 'ouvert' : s.t ? `ouvre ${mkAt(s.t, now)}` : 'fermé'}</small></span>`; }).join('')}</button>`);
}

/* ---------- la feuille : les trois marchés sur le même jour, puis ce qui est annoncé ---------- */
function mkState(x, now) {
  const s = mkNow(x, now), t = s.t; if (!s.on) return `<span class="${mkCol(false, s.why)}">${s.why === 'Maintenance' ? 'Maintenance' : 'Fermé'}${s.why && s.why !== 'Maintenance' ? ` (${esc(s.why)})` : ''}${t ? `, ouvre ${mkAt(t, now)}` : ''}</span>`;
  return `<span class="on">Ouvert${t ? `, ${s.pause ? 'pause' : 'ferme'} ${mkAt(t, now)}${t - now < 12 * 36e5 ? ` (dans ${mkIn(t - now)})` : ''}` : ''}</span>`;
}
/* ce qu'une fermeture annoncée enlève vraiment aux heures habituelles */
function mkLost(x, h) { const A = mkClip(mkSched(x, h.a, h.b), h.a, h.b); return A.length ? { a: A[0][0], b: A[A.length - 1][1] } : null; }
function mkNews(now) {
  const G = new Map(); for (const i of MK_L) { const x = mkGet(i); if (!mkOk(x)) continue;
    for (const h of mkHol(x, now, now + 60 * 864e5)) { const l = mkLost(x, h); if (!l || l.b <= now) continue; const d0 = mkMid(l.a), d1 = mkMid(l.a, 1), day = mkSched(x, d0, d1), all = day.length && day[0][0] >= l.a && day[day.length - 1][1] <= Math.max(h.b, l.b); if (all && l.a < now) continue; /* déjà en cours toute la journée : c'est écrit au-dessus */ const k = [h.n, all ? 'j' + d0 : l.a + '-' + l.b].join(); const g = G.get(k); if (g) g.I.push(i); else G.set(k, { ...l, all, n: h.n, I: [i] }); } }
  return [...G.values()].sort((p, q) => p.a - q.a);
}
function mkBody() {
  const now = Date.now(), any = MK_L.some(i => mkOk(mkGet(i))), at = (CT && CT.mkH && CT.mkH.at) || 0;
  if (!any) return `<p class="mk-n">${MK.run ? 'Je demande à cTrader…' : !ordOn() ? 'Connecte d’abord ton compte : Réglages, puis cTrader.' : MK.err ? 'cTrader ne répond pas. Réessaie dans un instant.' : 'cTrader ne donne pas d’horaires pour ce compte.'}</p>`;
  const n = MK.day, d0 = mkMid(now, n), d1 = mkMid(now, n + 1), T = d1 - d0, pc = t => (100 * (t - d0) / T).toFixed(2), mt = n => n === 'Maintenance', bar = ([a, b], k) => `<u class="${k}" style="left:${pc(a)}%;width:${(100 * (b - a) / T).toFixed(2)}%"></u>`;
  const days = [0, 1, 2, 3, 4, 5, 6].map(k => { const a = mkMid(now, k), b = mkMid(now, k + 1), hs = MK_L.flatMap(i => { const x = mkGet(i); return mkOk(x) ? mkHol(x, a, b).filter(h => mkClip(mkSched(x, a, b), h.a, h.b).length) : []; }), hol = [...new Set(hs.map(h => mt(h.n) ? 'w' : 'r'))], D = new Date(a);
    return `<button type="button" class="${k === n ? 'on' : ''}" data-mk-d="${k}" aria-pressed="${k === n}"><small>${k ? D.toLocaleDateString('fr-FR', { weekday: 'short' }).replace('.', '') : 'auj.'}</small><b>${D.getDate()}</b>${hol.length ? `<em>${hol.map(c => `<i class="${c}"></i>`).join('')}</em>` : ''}</button>`; }).join('');
  const rows = MK_L.map(i => { const x = mkGet(i); if (!mkOk(x)) return `<div class="mk-r"><div class="mk-h"><b>${i}</b><span class="off">Pas d’horaires chez ton courtier</span></div></div>`;
    const O = mkOpen(x, d0, d1), H = mkHol(x, d0, d1).flatMap(h => mkClip(mkSched(x, d0, d1), h.a, h.b).map(q => [q, h.n])), why = [...new Set(H.map(q => q[1]))].join(', ');
    const tx = O.length ? O.length === 1 && O[0][1] - O[0][0] >= T ? 'Toute la journée' : O.map(([a, b]) => `<span>${a <= d0 ? '0 h' : mkHM(a)} → ${mkHM(b)}</span>`).join('') : 'Fermé toute la journée';
    return `<div class="mk-r"><div class="mk-h"><b>${i}</b>${n ? '' : mkState(x, now)}</div><div class="mk-b">${O.map(q => bar(q, 'o')).join('')}${H.map(q => bar(q[0], mt(q[1]) ? 'h' : 'h r')).join('')}${n ? '' : `<em style="left:${pc(now)}%"></em>`}</div><p>${tx}${why ? `<span class="${mt(why) ? 'w' : 'r'}">${esc(why)}</span>` : ''}</p></div>`; }).join('');
  const N = mkNews(now), dt = t => new Date(t).toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short' });
  return `<div class="mk-d" role="group" aria-label="Jour montré">${days}</div><div class="mk-t">${rows}<div class="mk-x">${[0, 6, 12, 18, 24].map(h => `<span>${h} h</span>`).join('')}</div></div>
    <h3>Fermetures prévues</h3>${N.length ? `<ul class="mk-l">${N.map(g => `<li class="${mt(g.n) ? 'w' : 'r'}"><span><b>${dt(g.a)}</b><small>${g.all ? 'toute la journée' : `${mkHM(g.a)} → ${mkMid(g.a) === mkMid(g.b - 1) ? '' : dt(g.b) + ' '}${mkHM(g.b)}`}</small></span><span><b>${g.I.join(', ')}</b><small>${esc(g.n)}</small></span></li>`).join('')}</ul>` : '<p class="mk-n">Aucune annoncée par cTrader.</p>'}
    <p class="mk-f">À l’heure de ton téléphone. ${MK.err ? 'cTrader ne répond pas : horaires lus' : 'Donné par cTrader, lu'} ${at < mkMid(now) ? 'le ' + new Date(at).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' }) + ' ' : ''}à ${mkHM(at)}.</p>`;
}
function mkSheet() {
  const el = document.querySelector('.mks .mk'); if (!el) return; const at = (CT && CT.mkH && CT.mkH.at) || 0;
  if (el._at !== at) { /* la place du jour le plus long est gardée : en changeant de jour, rien ne bouge sous le doigt */ el._at = at; const d = MK.day; let m = 0; el.style.minHeight = ''; for (MK.day = 0; MK.day < 7; MK.day++) { el.innerHTML = mkBody(); m = Math.max(m, el.offsetHeight); } MK.day = d; el._h = ''; el.style.minHeight = m + 'px'; }
  const h = mkBody(); if (el._h !== h) { el._h = h; el.innerHTML = h; }
}
function mkShow() {
  if (document.querySelector('.nxs')) return; MK.day = 0; const el = document.createElement('div'); el.className = 'nxs mks'; el.setAttribute('data-noswipe', '');
  el.innerHTML = `<div class="nx-scrim" data-nx-x></div><div class="nx-p" role="dialog" aria-modal="true" aria-label="Horaires des marchés"><div class="nx-h"><b>Horaires des marchés</b><button type="button" class="or-x" data-nx-x aria-label="Fermer">${cvIc('x')}</button></div><div class="mk"></div></div>`;
  document.body.appendChild(el); mkLoad(true); mkSheet(); requestAnimationFrame(() => el.classList.add('on')); navPush({ ...(history.state || { page: curPage }), nx: 1 });
}
document.addEventListener('click', e => {
  const b = e.target.closest('[data-mk-d]'); if (b) { ordVib(8); MK.day = Number(b.dataset.mkD) || 0; mkSheet(); return; }
  if (e.target.closest('[data-mk]')) { ordVib(8); mkShow(); }
});
setInterval(() => { if (!dataLoaded || document.hidden) return; mkLoad(); if (curPage === 'home' && !CV.on) mkDraw(); mkSheet(); }, 10000);
