/* ==========================================================================
   88. LE FILM EN DIRECT (31/12, sa demande : « la barre comme actuellement puis le graphique comme quand le trade est fini »)
   Le même dessin que le film d'une position fermée (40), pour une position ouverte chez cTrader : un peu avant l'entrée, puis jusqu'à maintenant.
   · Où : dans sa fiche, sous la barre, à « Gestion » et dans « Lire la fiche ». Seul celui qui est à l'écran travaille.
   · Son stop EN PLACE (cTrader d'abord), et l'escalier de ses déplacements. Rouge tant qu'il est au départ, orange ensuite, comme sur la barre. Vert entre l'entrée et le stop = gain protégé.
   · Pas de verdict : « garder ou fermer » se juge une fois fini. Seulement les faits, « Contre toi » et « Pour toi ».
   · Bougies lues une fois, puis seulement les nouvelles, chaque minute ; entre deux, le prix en direct prolonge le trait (`hi`, `lo` = ce qu'il a touché depuis). Rien n'est enregistré, rien n'est envoyé.
   `FL.D[position]` = { P, L: bougies, to: dernière lecture, hi, lo }. Le dessin passe par `liveSet` : seules les valeurs changent.
   ========================================================================== */
const FL = { D: {}, I: {}, busy: '', err: {}, on: null, keep: 0 };
/* la position au moment présent, dans la forme qu'attend le film ; null = pas une position ouverte et reliée */
function flIn(t) {
  if (!t || isClosed(t) || !opLinked(t)) return null;
  const id = String(t.ct.posId), po = OR.pos[id], d = sgn(t.tDirection), e = num(t.tEntryActual), s0 = num(stop0(t) || t.tStop), a = Number(t.ct.openTs) || execTsOf(t), D = FL.D[id], q = ordQuote(Number(t.ct.symId)), px = OR.c ? (d > 0 ? q.bid : q.ask) : NaN, x = px > 0 ? px : D && D.L.length ? D.L.at(-1).c : NaN;
  if (!d || !(e > 0) || !(a > 0)) return null;
  const R = Math.abs(e - s0), hasR = R > 0 && d * (e - s0) > 0, s1 = po && Number(po.stopLoss) > 0 ? Number(po.stopLoss) : num(t.tStop), tp = po ? Number(po.takeProfit) : trailOf(t) ? NaN : num(t.tTarget);
  return { live: 1, id, d, e, x, a, b: Date.now(), s0: hasR ? s0 : NaN, s1: s1 > 0 ? s1 : NaN, tp: tp > 0 && d * (tp - e) > 0 ? tp : NaN, R: hasR ? R : NaN, how: 'live', bid: OR.c ? q.bid : NaN, moved: hasR && s1 > 0 && Math.abs(s1 - s0) > R * .005 };
}
/* ce que le film sait maintenant : les bougies, plus ce que le prix a touché depuis la dernière lecture */
function flRec(I) {
  const D = FL.D[I.id]; if (I.bid > 0) { D.hi = Math.max(D.hi, I.bid); D.lo = Math.min(D.lo, I.bid); }
  const z = D.L.at(-1), B = D.hi >= D.lo ? [...D.L, { t: Math.max(I.a, z ? z.t : 0, Math.min(D.to, I.b - 1)), m: 6e4, lo: D.lo, hi: D.hi, c: I.bid > 0 ? I.bid : D.hi }] : D.L;
  const F = fmCalc({ ...I, b: I.b + 1e10 }, B, I.b); F.mfeT = Math.min(F.mfeT, I.b); F.maeT = Math.min(F.maeT, I.b); return { F, G: fmPack(I, B, F) };
}
/* en attendant : la même place que le film, rien ne saute quand il arrive */
const FL_0 = ['Contre toi', 'Pour toi'].map(l => `<div><small>${l}</small><b>…</b><i></i><span>&nbsp;</span></div>`).join(''), flWait = (s, re) => `<div class="fm-w"><div class="fl-w"><span>${s}</span>${re ? '<button type="button" class="linkbtn" data-fmlive-re>Réessayer</button>' : ''}</div><div class="fm-c"></div></div><div class="fm-g fl-0" aria-hidden="true">${FL_0}</div>`;
function flFilm(t) {
  const I = flIn(t); if (!I) return ''; const D = FL.D[I.id];
  if (!D) return !navigator.onLine ? flWait('Hors ligne : le trajet du prix reviendra avec le réseau.') : FL.err[I.id] ? flWait(esc(FL.err[I.id].t), 1) : flWait('<span class="ct-spin">◌</span> Je relis le prix chez cTrader…');
  if (!(I.x > 0)) return flWait('J’attends le prix…');
  const rec = flRec(I); FL.I[I.id] = { I, rec };
  return `<div class="fm-w" data-noswipe>${fmSvg(t, I, rec)}<div class="fm-c">${FM_CAP}</div></div>${fmMovesHtml(t, I)}${fmFactsHtml(I, rec.F)}`;
}
/* la place dans la fiche, sous la barre */
function flBox(t) { if (!flIn(t)) return ''; setTimeout(flTick, 0); return `<div class="fm-b fm-live" data-fmlive="${t.id}">${flFilm(t)}</div>`; }
async function flLoad(t) {
  const I = flIn(t), sym = I && ctSymOf(t); if (!I || FL.busy || document.hidden || !navigator.onLine) return; const id = I.id, old = FL.D[id], P = fmPer(I.b - I.a), er = FL.err[id];
  if (er && Date.now() - er.at < 3e4) return; FL.busy = id;
  try {
    if (!sym) throw new Error('Instrument inconnu chez cTrader'); const c = await rdConn(), add = old && old.P[0] === P[0], out = new Map(add ? old.L.map(b => [b.t, b]) : []), now = Date.now();
    await fmBars(c, sym, P, add && old.L.length ? old.L.at(-1).t : I.a - Math.min(6 * 36e5 * Math.max(1, P[1]), Math.max(15 * P[1] * 6e4, (I.b - I.a) * .25)), now, out);
    const L = [...out.values()].sort((p, q) => p.t - q.t); if (!L.length) throw new Error('cTrader n’a pas les bougies de cette position'); FL.D[id] = { P, L, to: now, hi: -Infinity, lo: Infinity }; delete FL.err[id];
  } catch (e) { FL.err[id] = { at: Date.now(), t: /bougies|Instrument/.test(e.message) ? e.message : 'cTrader ne répond pas' }; }
  finally { FL.busy = ''; rdIdle(2e4); }
  flTick();
}
/* redessine ce qui se voit ; jamais sous le doigt */
function flTick() {
  const d = $('tDetail'); if (!d || d.classList.contains('hide')) return;
  d.querySelectorAll('[data-fmlive]').forEach(el => {
    if (opHid(el)) return; const t = trades.find(x => x.id === el.dataset.fmlive), I = flIn(t); if (!I) return; const D = FL.D[I.id];
    if (!D || Date.now() - D.to > 6e4) flLoad(t); if (FL.on || Date.now() < FL.keep) return; liveSet(el, flFilm(t));
  });
}
setInterval(() => { try { flTick(); } catch (e) { } }, 1500); /* marché fermé, onglet qu'on vient d'ouvrir : aucun prix n'arrive pour le réveiller */
$('tDetail').addEventListener('click', e => { const b = e.target.closest('[data-fmlive-re]'); if (!b) return; ordVib(8); const t = trades.find(x => x.id === b.closest('[data-fmlive]').dataset.fmlive), I = flIn(t); if (I) { delete FL.err[I.id]; flTick(); } });
/* le doigt : heure, prix, R ; le dessin s'arrête, et repart 2,5 s après */
{
  const at = e => { /* le graphique touché, pas son double de l'autre vue */
    const el = FL.on, s = el.querySelector('svg.fm'), t = trades.find(x => x.id === el.dataset.fmlive), K = s && t && FL.I[String(t.ct.posId)]; if (!K) return;
    fmAim(s, s.querySelector('.fm-cur'), el.querySelector('.fm-c'), K.I, K.rec, e.clientX, ['avant ton entrée', 'pendant', '']);
  };
  const end = () => { if (!FL.on) return; FL.on.__h = ''; FL.on = null; FL.keep = Date.now() + 2500; };
  $('tDetail').addEventListener('pointerdown', e => { const s = e.target.closest('.fm-live svg.fm'); if (s) { FL.on = s.closest('[data-fmlive]'); at(e); } });
  $('tDetail').addEventListener('pointermove', e => { if (FL.on) at(e); });
  ['pointerup', 'pointercancel', 'pointerleave'].forEach(k => $('tDetail').addEventListener(k, end));
}
