// =====================================================================================================
//  Trading-pilotage : ROBOT CLOUD (cBot cTrader) — version 11
//  Il fait, appli fermée, ce que l'appli fait quand elle est ouverte :
//    1. Pilote de sortie : break even à +X R, puis activation du suiveur cTrader (jamais de recul du stop).
//    2. Entrée sur ligne (contact, Nᵉ passage, cassure clôturée, cassure puis retour), horizontale ou oblique.
//    3. Stop et objectif posés sur une ligne (version 3) : ils suivent LEUR ligne, avant et après l'entrée. Le stop ne
//       recule jamais ; l'objectif suit dans les deux sens. L'appli pose pour chacun un petit ordre garé « TP-suit … »
//       qui décrit la ligne. Le retirer (ou changer le niveau à la main) = je ne le fais plus suivre.
//    4. Ligne d'arrêt du jour (version 4) : l'appli la garde dans un petit ordre garé « TP-ligne … ». Dès que la perte ENCAISSÉE
//       du jour l'atteint, je retire les entrées de l'appli qui attendent encore. Jamais une position ouverte, jamais un ordre
//       posé ailleurs que dans l'appli. Je laisse une trace « TP-coupe … » : l'appli la lit et te montre ce qui est parti.
//    5. Garde-fous (version 5), chacun demandé par toi dans l'appli :
//       a. « Une seule des deux » (TP-duo) : deux entrées liées, la première qui part retire l'autre.
//       b. Garde-spread : pas d'entrée sur ligne tant que l'écart achat / vente dépasse le quart de ton stop.
//       c. Sortie à l'heure (TP-heure) : la position est fermée à l'heure décidée AVANT l'entrée.
//       d. Filet (TP-regle) : perte encaissée du jour + perte des positions ouvertes ≥ ton montant = tout est fermé, une fois par jour.
//       c et d sont les SEULS cas où je ferme une position.
//    6. Jours fermés (version 5) : une oblique ne compte pas les heures où le marché n'a pas coté (aucune bougie H1), comme le graphique.
//    7. Réserve (version 6) : une entrée sans place sous ta ligne d'arrêt attend dans un ordre garé TRÈS loin du prix (30 % ou 190 % du prix).
//       Quand la place revient (break even, stop en gain, clôture, même après une perte), je l'arme : le MÊME ordre est déplacé, jamais un deuxième.
//       La place disparaît : il repart en réserve. Il me faut l'autorisation du jour, laissée par l'appli dans « TP-place … » : sans elle, rien ne s'arme.
//    8. Cassure trop loin (version 7) : à la clôture, si le prix est plus loin de la ligne que la distance de ton stop, je n'entre pas.
//       L'ordre est retiré et mon journal dit pourquoi. Avant, j'entrais au marché quel que soit le prix.
//    9. Cassure, les mêmes règles que l'appli (version 8) :
//       a. prix revenu de l'autre côté de la ligne = rien ne part ; il la repasse dans les 5 min : elle compte encore ;
//       b. plus de 5 min après la clôture = rien ne part (avant : jusqu'à une bougie entière) ;
//       c. un stop ou un objectif qui a SA place (prix écrit dans la fiche, ou ligne) y reste ; le lot baisse si le stop est plus loin de l'entrée que prévu ;
//       d. « dès le Nᵉ passage » compte aussi la bougie en cours, comme l'appli et le graphique (avant : jusqu'à une bougie de retard) ;
//       e. je laisse la raison de chaque retrait dans une marque « TP-suit <cid> F=… » : l'appli te la dit avec les mêmes mots que si elle avait décidé elle-même.
//   10. Ordre que le prix doit franchir (version 8) : c'est un stop limite, avec un écart maximum. Je le garde quand je le déplace.
//   11. Le stop reste sur sa ligne (version 9), comme l'appli : entrée au contact ou au retour, si l'écart entre l'entrée et la ligne du stop
//       grandit pendant l'attente, le stop ne quitte pas sa ligne, c'est le lot qui baisse (même risque). L'écart se referme : le lot remonte,
//       jamais au-dessus du tien. Même le plus petit lot risquerait trop = rien ne part, et je dis pourquoi.
//       « BE puis suiveur » se compte sur la vraie distance à l'entrée, gardée dans une marque « TP-suit <cid> R=… ».
//   12. Biseau ou triangle fini (version 10), à la minute près : l'entrée dont le stop ou l'objectif est posé dessus se retire quand sa pointe
//       est passée. L'appli écrit sa durée en minutes (« ~ » devant). Avant, je ne comptais qu'en heures entières. Vaut aussi pour une entrée
//       à un prix sortie de la réserve : elle garde son heure de fin chez cTrader.
//   13. Ta ligne d'arrêt monte (version 11) : elle suit tes gains encaissés du jour, appli fermée comprise. L'appli écrit la règle à la fin de
//       « TP-ligne … » ; je refais le même calcul à chaque clôture. Elle ne redescend pas. Touchée = ce qui attend est retiré, comme avant.
//       La réserve compte la place depuis cette ligne montée : elle reste donc active ces jours-là.
//   14. Le suiveur réglé à la main « une fois en gain » (version 11, « TP-suiv <position> <points> ») : je le démarre quand le gain vaut la distance.
//   15. Une sortie ajoutée après l'entrée (version 11, « TP-sortie <position> … ») : break even et suiveur, comme si tu l'avais choisie dans le ticket.
//   16. Doublon (version 11) : deux plans pour la même entrée = je garde le plus récent et je retire l'autre, avant qu'aucun des deux n'entre.
//   17. Battement : un petit ordre « TP-robot » (achat limite à moitié prix, volume minimum) renouvelé toutes les
//       10 min. Tant qu'il existe, l'appli sait que le robot tourne. S'il n'est plus renouvelé, il expire seul.
//  Il ne touche QUE les ordres et positions envoyés par l'appli (commentaire qui commence par « TP-app »).
//  Une exception : le filet, qui protège tout le compte et ferme donc toutes les positions.
//  « Arrêter le pilote » dans l'appli pose un petit ordre garé « TP-stop <position> » : je laisse alors cette position.
//  Aucun réglage : le plan de chaque ordre est écrit par l'appli dans son commentaire.
//  Une seule instance suffit, sur n'importe quel symbole et n'importe quelle UT : elle surveille tout le compte.
// =====================================================================================================
using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;
using cAlgo.API;
using cAlgo.API.Internals;

namespace cAlgo.Robots
{
    [Robot(TimeZone = TimeZones.UTC, AccessRights = AccessRights.None)]
    public class TradingPilotage : Robot
    {
        const string Ver = "11";
        const string AppTag = "TP-app ";
        const string HbLabel = "TP-robot";
        const string HbComment = "TP-robot coeur v11"; // l'appli lit la version ici
        const string OrdLabel = "Trading-pilotage";
        const string StopTag = "TP-stop ";
        const string FolTag = "TP-suit ";
        const string CapTag = "TP-ligne ";
        const string CutTag = "TP-coupe ";
        const string DuoTag = "TP-duo ";
        const string HourTag = "TP-heure ";
        const string RuleTag = "TP-regle ";
        const string NetTag = "TP-filet ";
        const string PlaceTag = "TP-place ";
        const string GainTag = "TP-suiv ";
        const string ExitTag = "TP-sortie ";
        const double SpreadPct = 25; // garde-spread : part du stop, en %, si l'appli n'a rien dit d'autre
        const int FolGapSec = 120, OrphanSec = 60; // un recalage au plus toutes les 2 min par niveau ; marque sans position ni ordre : retirée après 1 min
        const int HbLifeMin = 30, HbEveryMin = 10;
        const long Minute = 60000L, Hour = 3600000L, Day = 86400000L, Week = 7 * 86400000L;
        const long Late = 5 * 60000L; // cassure : plus de 5 min après la clôture, trop tard
        const long Gtd = 15 * 60000L; // un ordre sur OBLIQUE expire seul 15 min après son dernier recalage
        static readonly CultureInfo Inv = CultureInfo.InvariantCulture;
        static readonly DateTime Epoch = new DateTime(1970, 1, 1, 0, 0, 0, DateTimeKind.Utc);

        int _sec;
        DateTime _hbNext = DateTime.MinValue;
        readonly Dictionary<int, DateTime> _posWait = new Dictionary<int, DateTime>();
        readonly Dictionary<int, int> _posFails = new Dictionary<int, int>();
        readonly Dictionary<int, DateTime> _ordWait = new Dictionary<int, DateTime>();
        readonly Dictionary<int, int> _ordFails = new Dictionary<int, int>();
        readonly HashSet<string> _subs = new HashSet<string>();
        readonly Dictionary<string, Bars> _bars = new Dictionary<string, Bars>();
        readonly Dictionary<string, string> _said = new Dictionary<string, string>();
        readonly Dictionary<string, DateTime> _folNext = new Dictionary<string, DateTime>();
        readonly Dictionary<int, DateTime> _orphan = new Dictionary<int, DateTime>();
        readonly Dictionary<int, double> _lastSl = new Dictionary<int, double>();
        readonly Dictionary<int, double> _lastTp = new Dictionary<int, double>();
        string _hitKey = "";
        long _hitAt;
        double _dayF = double.NaN, _dayS;   // ligne du jour montée avec les gains (NaN = pas encore), et résultat du jour
        readonly Dictionary<string, HashSet<string>> _plans = new Dictionary<string, HashSet<string>>(); // même entrée, même plan : les noms déjà vus
        readonly Dictionary<string, List<long[]>> _shut = new Dictionary<string, List<long[]>>();
        readonly Dictionary<string, DateTime> _shutAt = new Dictionary<string, DateTime>();
        readonly Dictionary<int, DateTime> _clWait = new Dictionary<int, DateTime>();
        readonly Dictionary<int, int> _clFails = new Dictionary<int, int>();
        readonly HashSet<int> _wide = new HashSet<int>();
        readonly HashSet<string> _past = new HashSet<string>();
        int _pastN = -1;
        readonly Dictionary<int, double> _realR = new Dictionary<int, double>(); // 1 R à l'entrée, par position
        readonly HashSet<int> _netIds = new HashSet<int>();
        long _netDay = -1;
        int _netSec;
        string _netKey = "";
        double _netSum;
        readonly HashSet<string> _deny = new HashSet<string>();   // réserve : à regarer, n'entre pas même si le déplacement a échoué
        readonly HashSet<string> _gone = new HashSet<string>();   // réserve : le prix est déjà passé à l'entrée
        string _resKey = "", _resSum = "";
        DateTime _resAt = DateTime.MinValue;
        double _resLoss, _resPart;
        int _resN, _resRow;
        long _resLast;

        // ------------------------------------------------------------------ démarrage / arrêt / horloge
        protected override void OnStart()
        {
            Print("🤖 Trading-pilotage robot v{0} démarré · compte {1} · {2} position(s), {3} ordre(s) en attente",
                Ver, Account.Number, Positions.Count(), PendingOrders.Count());
            Positions.Opened += a => { Subscribe(a.Position.SymbolName); SafeDuo(); }; // la première des deux est partie : l'autre s'en va tout de suite
            Positions.Closed += a => SafeCut(); // une clôture vient peut-être de toucher la ligne d'arrêt : avant toute nouvelle entrée
            foreach (var p in Positions.ToList())
                if (IsApp(p.Comment)) Subscribe(p.SymbolName);
            try { CatchUp(); } catch (Exception e) { Print("⚠️ Rattrapage : " + e.Message); }
            Heartbeat();
            SafeCut();
            SafeTwin();
            SafeDuo();
            SafeReserve();
            try { Lines(); } catch (Exception e) { Print("⚠️ Lignes : " + e.Message); }
            Timer.Start(TimeSpan.FromSeconds(1));
        }

        protected override void OnTimer()
        {
            _sec++;
            SafeNet();
            SafeCut();
            SafeTwin();
            SafeDuo();
            SafeReserve();
            SafeHours();
            SafePilot(null);
            try { SpreadGuard(); } catch (Exception e) { Say("spr", "⚠️ Garde-spread : " + e.Message); }
            if (_sec % 15 == 0)
            {
                try { Lines(); } catch (Exception e) { Say("lines", "⚠️ Lignes : " + e.Message); }
                try { Follow(); } catch (Exception e) { Say("fol", "⚠️ Suivi de ligne : " + e.Message); }
                try { CleanStops(); } catch (Exception e) { Say("stops", "⚠️ Ménage : " + e.Message); }
            }
            if (Server.Time >= _hbNext) Heartbeat();
        }

        protected override void OnStop()
        {
            foreach (var o in PendingOrders.Where(x => x.Label == HbLabel).ToList()) CancelPendingOrder(o);
            Print("🤖 Robot arrêté : battement retiré, l'appli le verra.");
        }

        // ------------------------------------------------------------------ battement (l'appli sait que je tourne)
        void Heartbeat()
        {
            _hbNext = Server.Time.AddMinutes(HbEveryMin);
            var exp = Server.Time.AddMinutes(HbLifeMin);
            var mine = PendingOrders.Where(x => x.Label == HbLabel).ToList();
            // battement d'une ancienne version : remplacé, son commentaire dirait à l'appli la mauvaise version
            foreach (var old in mine.Where(x => x.Comment != HbComment).ToList()) { CancelPendingOrder(old); mine.Remove(old); }
            for (int i = 1; i < mine.Count; i++) CancelPendingOrder(mine[i]);
            if (mine.Count > 0)
            {
                var o = mine[0];
                var r = ModifyPendingOrder(o, o.TargetPrice, o.StopLoss, o.TakeProfit, ProtectionType.Absolute, exp);
                if (!r.IsSuccessful) Say("hb", "⚠️ Battement non renouvelé : " + r.Error);
                return;
            }
            if (!(Symbol.Bid > 0)) { _hbNext = Server.Time.AddMinutes(1); return; }
            double px = Math.Round(Symbol.Bid * 0.5, Symbol.Digits);
            double sl = Math.Round(px * 0.98, Symbol.Digits);
            var res = PlaceLimitOrder(TradeType.Buy, SymbolName, Symbol.VolumeInUnitsMin, px, HbLabel, sl, null,
                ProtectionType.Absolute, exp, HbComment);
            if (res.IsSuccessful) Say("hb", "💓 Battement posé (" + SymbolName + ", achat limite à " + px.ToString(Inv) + ", volume minimum) : ne le supprime pas, c'est lui qui dit à l'appli que je tourne.");
            else { Say("hb", "⚠️ Battement impossible : " + res.Error + " (l'appli me croira arrêté, mais je travaille quand même)"); _hbNext = Server.Time.AddMinutes(2); }
        }

        // ------------------------------------------------------------------ 1. pilote de sortie
        class Exit { public char M; public double Be, At, D, R; }

        // plan de sortie : « x=b,BE,activation,distance,R » (ordre du ticket) ou champ sortie du plan de ligne (R = stop)
        Exit ExitPlan(string c, bool after = false) // after : ajouté après l'entrée, même un suiveur 1 R reste à démarrer
        {
            var kv = Kv(c); string v;
            if (kv == null) return null;
            if (!kv.TryGetValue("x", out v))
            {
                var Lp = ParseLine(c);
                if (Lp == null || Lp.ExitTxt == null || Lp.ExitTxt == "-") return null;
                v = Lp.ExitTxt.Substring(0, 1) + "," + Lp.ExitTxt.Substring(1) + "," + Lp.SlD.ToString(Inv);
            }
            var a = v.Split(',');
            if (a.Length < 5 || a[0].Length == 0) return null;
            var x = new Exit { M = a[0][0], Be = N(a[1]), At = N(a[2]), D = N(a[3]), R = N(a[4]) };
            if ((x.M != 'b' && x.M != 't') || !(x.R > 0)) return null;
            if (double.IsNaN(x.Be)) x.Be = 1;
            if (double.IsNaN(x.At)) x.At = 2;
            if (double.IsNaN(x.D)) x.D = 1;
            if (x.M == 't' && x.D <= 1.0001 && !after) return null; // suiveur 1 R : natif cTrader dès l'entrée, rien à faire
            return x;
        }

        // 1 R = la distance du stop AU MOMENT DE L'ENTRÉE. Un ordre posé sur la ligne garde dans son commentaire celle de l'armement : si le stop a suivi sa ligne, elle n'est plus vraie.
        // Lue sur la position qui vient de naître, gardée dans une marque « TP-suit <cid> R=<points> » (relue après un redémarrage, et par l'appli). null = stop pas encore connu, on attend
        Exit RealR(Position p, Exit X)
        {
            if (X == null || LineTok(p.Comment) == null) return X; // ticket et entrée au marché : la vraie distance est déjà écrite
            double r;
            if (!_realR.TryGetValue(p.Id, out r))
            {
                string pre = FolTag + Cid(p.Comment) + " R=";
                var m = PendingOrders.FirstOrDefault(o => o.Comment != null && o.Comment.StartsWith(pre));
                double age = (Server.Time - p.EntryTime).TotalSeconds;
                r = X.R;
                if (m != null) r = N(m.Comment.Substring(pre.Length));
                else if (age < 120)
                {
                    if (!p.StopLoss.HasValue) return null;
                    double dist = Math.Round((p.TradeType == TradeType.Buy ? 1 : -1) * (p.EntryPrice - p.StopLoss.Value), p.Symbol.Digits);
                    if (dist > 0 && Math.Abs(dist / X.R - 1) > 0.1) { r = dist; LeaveMark(pre + dist.ToString(Inv), null); }
                }
                if (!(r > 0)) r = X.R;
                _realR[p.Id] = r;
            }
            X.R = r;
            return X;
        }

        void Subscribe(string name)
        {
            if (string.IsNullOrEmpty(name) || _subs.Contains(name)) return;
            var s = Symbols.GetSymbol(name);
            if (s == null) return;
            _subs.Add(name);
            s.Tick += a => SafePilot(name);
        }

        void SafePilot(string sym)
        {
            try { Pilot(sym); } catch (Exception e) { Say("pil", "⚠️ Pilote : " + e.Message); }
            try { GainTrail(sym); } catch (Exception e) { Say("gt", "⚠️ Suiveur une fois en gain : " + e.Message); }
        }

        // le plan de sortie d'une position : écrit dans son ordre, sinon ajouté après l'entrée (version 11)
        //   TP-sortie <position> <b|t>,<BE>,<activation>,<distance>,<1 R en points>
        Exit PlanOf(Position p)
        {
            var X = ExitPlan(p.Comment);
            if (X != null) return RealR(p, X);
            string pre = ExitTag + p.Id.ToString(Inv) + " ";
            var m = PendingOrders.Where(o => o.Comment != null && o.Comment.StartsWith(pre)).OrderByDescending(o => o.Id).FirstOrDefault(); // la plus récente : l'appli pose la nouvelle avant de retirer l'ancienne
            if (m == null) return null;
            Subscribe(p.SymbolName);
            return ExitPlan(AppTag + "- x=" + m.Comment.Substring(pre.Length).Trim(), true);
        }

        // suiveur réglé à la main « une fois en gain » :  TP-suiv <position> <distance en points>   (trTick dans l'appli : mêmes règles)
        //   il part de l'entrée, ou du stop s'il protège déjà mieux ; jamais un stop plus loin que celui en place
        void GainTrail(string sym)
        {
            foreach (var m in PendingOrders.Where(o => o.Comment != null && o.Comment.StartsWith(GainTag)).OrderByDescending(o => o.Id).ToList())
            {
                var w = Words(m.Comment);
                int id;
                if (w.Length < 3 || !int.TryParse(w[1], NumberStyles.Integer, Inv, out id)) continue;
                double D = N(w[2]);
                var p = Positions.FirstOrDefault(q => q.Id == id);
                if (p == null || p.HasTrailingStop || !p.StopLoss.HasValue || !(D > 0)) continue;
                if (sym != null && p.SymbolName != sym) continue;
                Subscribe(p.SymbolName);
                DateTime wait;
                if (_posWait.TryGetValue(p.Id, out wait) && Server.Time < wait) continue;
                var s = p.Symbol;
                int d = p.TradeType == TradeType.Buy ? 1 : -1;
                double px = d > 0 ? s.Bid : s.Ask, cur = p.StopLoss.Value, from = d * (cur - p.EntryPrice) > 0 ? cur : p.EntryPrice;
                if (!(px > 0) || d * (px - from) < D - 1e-9) continue;
                double sl = Math.Round(px - d * D, s.Digits);
                if (d * (sl - cur) <= 0) sl = cur;
                Modify(p, sl, true, "🪜 Suiveur une fois en gain, à " + F(D) + " pts du prix");
            }
        }

        // positions que tu as reprises en main (« arrêter » le pilote dans l'appli)
        HashSet<int> Stopped()
        {
            var h = new HashSet<int>();
            foreach (var o in PendingOrders)
            {
                int id;
                if (o.Comment != null && o.Comment.StartsWith(StopTag) && int.TryParse(o.Comment.Substring(StopTag.Length).Trim(), NumberStyles.Integer, Inv, out id)) h.Add(id);
            }
            return h;
        }

        // ménage : une marque (« TP-stop », « TP-suiv », « TP-sortie ») dont la position est fermée ne sert plus
        void CleanStops()
        {
            var open = new HashSet<int>(Positions.Select(p => p.Id));
            foreach (var o in PendingOrders.ToList())
            {
                int id;
                if (o.Comment == null || !(o.Comment.StartsWith(StopTag) || o.Comment.StartsWith(GainTag) || o.Comment.StartsWith(ExitTag))) continue;
                var w = Words(o.Comment);
                if (w.Length > 1 && int.TryParse(w[1], NumberStyles.Integer, Inv, out id) && !open.Contains(id)) CancelPendingOrder(o);
            }
        }

        void Pilot(string sym)
        {
            HashSet<int> stopped = null;
            foreach (var p in Positions.ToList())
            {
                if (sym != null && p.SymbolName != sym) continue;
                if (p.HasTrailingStop) continue;
                var X = PlanOf(p);
                if (X == null) continue;
                if (stopped == null) stopped = Stopped();
                if (stopped.Contains(p.Id)) continue;
                DateTime wait;
                if (_posWait.TryGetValue(p.Id, out wait) && Server.Time < wait) continue;
                var s = p.Symbol;
                int d = p.TradeType == TradeType.Buy ? 1 : -1;
                double px = d > 0 ? s.Bid : s.Ask;
                if (!(px > 0)) continue;
                double R = X.R, e = p.EntryPrice, tick = Math.Pow(10, -s.Digits);
                double g = d * (px - e) / R;
                double cur = p.StopLoss.HasValue ? p.StopLoss.Value : (d > 0 ? -1e12 : 1e12);
                double act = X.M == 't' ? X.D - 1 : X.At, dist = X.M == 't' ? X.D : X.At;
                if (X.M == 'b' && g >= X.Be)
                {
                    double be = BreakEven(e, d, s.Digits);
                    if (d * (be - cur) > tick / 2) { Modify(p, be, false, "🔒 Break even posé à +" + F(X.Be) + " R"); continue; }
                }
                if (g >= act && d * (px - cur) >= dist * R * 0.999)
                {
                    double sl = Math.Round(px - d * dist * R, s.Digits);
                    if (d * (sl - cur) <= 0) sl = cur;
                    Modify(p, sl, true, "🪜 Suiveur activé chez cTrader à " + F(dist) + " R du prix");
                }
            }
        }

        // robot (re)démarré : ce que le plan aurait déjà fait, d'après le meilleur prix atteint depuis l'entrée (M1)
        void CatchUp()
        {
            var stopped = Stopped();
            foreach (var p in Positions.ToList())
            {
                if (p.HasTrailingStop || stopped.Contains(p.Id)) continue;
                var X = PlanOf(p);
                if (X == null) continue;
                var s = p.Symbol;
                int d = p.TradeType == TradeType.Buy ? 1 : -1;
                double R = X.R, e = p.EntryPrice, tick = Math.Pow(10, -s.Digits);
                var B = MarketData.GetBars(TimeFrame.Minute, p.SymbolName);
                int guard = 0;
                while (guard++ < 40 && B.Count > 0 && B.OpenTimes[0] > p.EntryTime && B.LoadMoreHistory() > 0) { }
                double best = e;
                for (int i = 0; i < B.Count; i++)
                {
                    if (B.OpenTimes[i] < p.EntryTime) continue; // minutes complètes après l'entrée
                    double f = d > 0 ? B.HighPrices[i] : B.LowPrices[i];
                    if (d * (f - best) > 0) best = f;
                }
                double gB = d * (best - e) / R;
                double cur = p.StopLoss.HasValue ? p.StopLoss.Value : (d > 0 ? -1e12 : 1e12), want = cur;
                double act = X.M == 't' ? X.D - 1 : X.At, dist = X.M == 't' ? X.D : X.At;
                if (X.M == 'b' && gB >= X.Be) { double be = BreakEven(e, d, s.Digits); if (d * (be - want) > 0) want = be; }
                if (gB >= act) { double w = best - d * dist * R; if (d * (w - want) > 0) want = w; }
                want = Math.Round(want, s.Digits);
                if (d * (want - cur) <= tick / 2) continue;
                double px = d > 0 ? s.Bid : s.Ask;
                if (px > 0 && d * (px - want) <= 0)
                {
                    Print("⚠️ {0} #{1} : pendant mon arrêt, ton plan aurait dû te sortir (stop prévu {2}, prix {3}). Je ne ferme rien : à toi de décider.",
                        p.SymbolName, p.Id, want.ToString(Inv), px.ToString(Inv));
                    continue;
                }
                Modify(p, want, false, "🤖 Rattrapage d'après le meilleur prix atteint");
            }
        }

        void Modify(Position p, double sl, bool trail, string why)
        {
            var r = ModifyPosition(p, sl, p.TakeProfit, ProtectionType.Absolute, trail);
            if (r.IsSuccessful)
            {
                _posWait.Remove(p.Id); _posFails.Remove(p.Id);
                Print("{0} · {1} #{2} · stop {3}", why, p.SymbolName, p.Id, sl.ToString(Inv));
                return;
            }
            int n; _posFails.TryGetValue(p.Id, out n); n++; _posFails[p.Id] = n;
            _posWait[p.Id] = Server.Time.AddSeconds(Math.Min(600, 8 * Math.Pow(2, n - 1))); // 8 s, 16 s, 32 s… 10 min max
            Say("mod" + p.Id, "⚠️ " + p.SymbolName + " #" + p.Id + " : stop non modifié (" + r.Error + "), je réessaie plus tard");
        }

        static double BreakEven(double e, int d, int dg)
        {
            double k = Math.Pow(10, dg);
            return (d > 0 ? Math.Ceiling(e * k - 1e-6) : Math.Floor(e * k + 1e-6)) / k;
        }

        // ------------------------------------------------------------------ 2. entrée sur ligne
        // L'appli pose un ordre « garé » (limite très loin du prix, volume minimum) dont le commentaire porte le plan.
        // Quand le scénario le demande, je le pose sur la ligne avec le vrai lot (ou j'entre au marché pour une cassure).
        class Line
        {
            public bool Seg; public long Ta; public double Pa, Slope, Lo, Hi; // oblique : prix à l'armement, pente / heure cotée, bornes (min cotées, NaN = prolongée)
            public string W, ExitTxt; public double[] Ws; // horaires : minutes depuis dimanche 00:00 UTC
            public char Kind; public int MinN; public string Ut; public long ArmT, Exp; public double Tol; public int Side;
            public double Lot, SlD, TpD, SlD0, TpD0; public bool Native;
            public char SlOwn = '-', TpOwn = '-'; // cassure : ce niveau a sa propre place (f = prix fixe, l = ligne)
            public List<long[]> Shut; // heures cotées où le marché était en fait fermé
        }
        class Bar1 { public long T; public double H, L, C; }
        class Ev { public int N, NR; public bool Brk, Armed; }

        void Lines()
        {
            var fols = Fols();
            long hit = Hit(); // ligne d'arrêt touchée : ce qui attendait avant n'entre plus, même si son retrait a échoué
            foreach (var o in PendingOrders.ToList())
            {
                if (o.Comment == null || !o.Comment.StartsWith(AppTag) || LineTok(o.Comment) == null || Doomed(o, hit)) continue;
                if (IsRes(o.Comment) && (Held(o, o.Symbol) || _deny.Contains(Cid(o.Comment)))) continue; // en réserve : elle ne surveille pas encore sa ligne
                DateTime w;
                if (_ordWait.TryGetValue(o.Id, out w) && Server.Time < w) continue;
                if (IsTwin(o)) continue;
                try { LineStep(o, fols); } catch (Exception e) { Fail(o, e.Message); }
            }
        }

        void LineStep(PendingOrder o, Dictionary<string, Fol> fols)
        {
            var L = ParseLine(o.Comment);
            if (L == null) { Say("p" + o.Id, "⚠️ " + o.SymbolName + " #" + o.Id + " : plan illisible, je n'y touche pas"); return; }
            Subscribe(o.SymbolName); // prix en direct de ce symbole
            var s = o.Symbol;
            if (!(s.Bid > 0) || !(s.Ask > 0)) return;
            if (In(Cid(o.Comment))) { Cancel(o, "déjà entré"); return; } // position ouverte, ou déjà refermée : jamais deux entrées pour un plan
            if (PartnerIn(Cid(o.Comment))) return; // l'autre des deux est partie : celle-ci n'entre plus, même si son retrait a échoué
            long now = Ms(Server.Time);
            L.Shut = Shut(o.SymbolName, L, now);
            if (now > L.Exp) { Cancel(o, "⌛ entrée sur ligne expirée", "e"); return; }
            bool parked = Parked(o, s);
            double Ln = LineAt(L, now);
            if (double.IsNaN(Ln))
            {
                if (!double.IsNaN(LineAt(L, L.ArmT))) { Cancel(o, "la ligne s'arrête ici", "l"); return; }
                if (!parked) Park(o, L, s); // la ligne ne commence pas encore
                return;
            }
            Distances(L, fols, Cid(o.Comment), Ln, now, s.Digits); // stop / objectif sur leur propre ligne : leur écart maintenant
            long P = Per(L.Ut);
            var B = UtBars(o.SymbolName, L.Ut, L.ArmT, now);
            double tol = L.Tol;
            int sd = L.Side;
            var closed = B.Where(b => b.T + P <= now && b.T + P > L.ArmT).ToList();
            Func<Bar1, double> clo = b => { double c = LineAt(L, b.T + P); return double.IsNaN(c) ? double.NaN : sd * (b.C - c); };
            double px = sd > 0 ? s.Ask : s.Bid;
            if (L.Kind == 'b' || L.Kind == 'r')
            {
                var hit = closed.FirstOrDefault(b => clo(b) > tol);
                if (hit == null) { if (!parked) Park(o, L, s); return; } // pas encore de cassure clôturée
                if (L.Kind == 'b')
                {
                    bool back = sd * (s.Bid - Ln) <= 0; // comme les clôtures : au prix de vente
                    if (hit.T + P < now - Late)
                    {
                        if (back) Cancel(o, "💥 cassure ratée : le prix est revenu de l'autre côté", "r");
                        else Cancel(o, "💥 cassure passée depuis plus de 5 min (mon arrêt, ou spread trop large) : pas d'entrée en retard", "p");
                        return;
                    }
                    if (back) { Say("w" + o.Id, "💥 " + o.SymbolName + " #" + o.Id + " : cassure clôturée, mais le prix est revenu : rien ne part"); return; }
                    // version 7 : jamais une entrée plus loin de la ligne que la distance du stop dite à l'armement
                    if (Math.Abs(px - Ln) > L.SlD0) { Cancel(o, "💥 cassure trop loin de ta ligne (" + F(Math.Round(Math.Abs(px - Ln), s.Digits)) + " pts, limite " + F(L.SlD0) + ") : rien n'est parti", "t," + F(Math.Round(Math.Abs(px - Ln), s.Digits)) + "," + F(L.SlD0)); return; }
                    if (Wide(o, L, s)) return; // je réessaie tant que la cassure est fraîche
                    Market(o, L, s, Ln, px, fols, true, "💥 Cassure clôturée en " + L.Ut);
                    return;
                }
                long brkT = hit.T + P;
                if (closed.Any(b => b.T + P > brkT && clo(b) < -tol)) { Cancel(o, "↩ cassure ratée : clôture revenue de l'autre côté", "a"); return; }
            }
            else
            {
                if (closed.Any(b => clo(b) < -tol)) { Cancel(o, "clôture de l'autre côté de la ligne : contact annulé", "c"); return; }
                if (L.MinN > 0 && parked)
                {
                    var hist = UtBars(o.SymbolName, L.Ut, L.ArmT, now, true); // version 8 : la bougie en cours compte aussi pour les passages, comme sur ton graphique
                    hist = hist.Skip(Math.Max(0, hist.Count - 300)).ToList();
                    var r = Events(L, hist, P, now);
                    if (r.N >= L.MinN) { Cancel(o, "le " + L.MinN + "ᵉ passage a déjà eu lieu sans toi", "n," + L.MinN); return; }
                    if (r.N < L.MinN - 1) { Say("w" + o.Id, "🎯 " + o.SymbolName + " #" + o.Id + " : " + r.N + " passage(s), j'attends le " + (L.MinN - 1) + "ᵉ avant le tien"); return; }
                    if (!r.Armed) { Say("w" + o.Id, "🎯 " + o.SymbolName + " #" + o.Id + " : passage en cours, j'attends que le prix s'éloigne"); return; }
                }
            }
            OnLine(o, L, s, Ln, px, tol, parked, fols);
        }

        void OnLine(PendingOrder o, Line L, Symbol s, double Ln, double px, double tol, bool parked, Dictionary<string, Fol> fols)
        {
            int sd = L.Side, dg = s.Digits;
            double tick = Math.Pow(10, -dg);
            double price = Math.Round(Ln, dg), sl = Math.Round(price - sd * L.SlD, dg);
            double? tp = L.TpD > 0 ? Math.Round(price + sd * L.TpD, dg) : (double?)null;
            bool obl = L.Seg && Math.Abs(L.Slope) > 1e-12;
            long now = Ms(Server.Time);
            long exp = obl ? Math.Min(L.Exp, now + Gtd) : L.Exp;
            if (Wide(o, L, s)) { if (!parked) Park(o, L, s); return; }
            // le stop est resté sur sa ligne, plus loin de l'entrée : le lot baisse, même risque (lnLimit dans l'appli)
            double vol = LotFit(RealVol(L, s), L.SlD0, L.SlD, s);
            if (!(vol > 0)) { Cancel(o, "ton stop serait à " + F(L.SlD) + " pts de l'entrée, trop pour le plus petit lot : rien n'est parti", "m," + F(L.SlD)); return; }
            if (sd * (px - price) <= 0)
            {
                // le prix est déjà sur la ligne (ou au-delà) : une limite serait refusée
                if (Math.Abs(px - price) <= tol && sd * (px - sl) >= L.SlD / 4) Market(o, L, s, Ln, px, fols, false, "👆 Contact"); // jamais collé à son stop
                return;
            }
            if (!parked)
            {
                double move = Math.Abs(price - o.TargetPrice);
                long left = o.ExpirationTime.HasValue ? Ms(o.ExpirationTime.Value) - now : long.MaxValue;
                double lim = Math.Max(tick, tol / 4) + move;
                bool lv = (o.StopLoss.HasValue && Math.Abs(o.StopLoss.Value - sl) >= lim) || (tp.HasValue && o.TakeProfit.HasValue && Math.Abs(o.TakeProfit.Value - tp.Value) >= lim) || Math.Abs(o.VolumeInUnits - vol) > s.VolumeInUnitsStep / 2;
                if (lv && !Due("o" + o.Id)) lv = false;
                if (!lv && move < Math.Max(tick, tol / 4) && (!obl || left > Gtd / 2)) return; // pas de requête inutile (FTMO : 2 000 / jour)
            }
            var r = Mod(o, price, sl, tp, Dt(exp), vol, L.Native);
            if (r.IsSuccessful)
            {
                _ordFails.Remove(o.Id);
                Later("o" + o.Id);
                if (parked) Print("🎯 {0} #{1} : ordre posé sur la ligne à {2}{3}", o.SymbolName, o.Id, price.ToString(Inv), obl ? " (il suit la ligne)" : "");
            }
            else Fail(o, "pose sur la ligne refusée : " + r.Error);
        }

        // déplacer un ordre sans rien perdre : un stop limite garde son écart maximum
        TradeResult Mod(PendingOrder o, double price, double? sl, double? tp, DateTime? exp, double vol, bool trail)
        {
            if (o.OrderType == PendingOrderType.StopLimit)
                return ModifyPendingOrder(o, price, sl, tp, ProtectionType.Absolute, exp, vol, trail, o.StopLossTriggerMethod, o.StopOrderTriggerMethod, o.StopLimitRangePips);
            return ModifyPendingOrder(o, price, sl, tp, ProtectionType.Absolute, exp, vol, trail);
        }

        void Park(PendingOrder o, Line L, Symbol s)
        {
            double m = (s.Bid + s.Ask) / 2;
            double pk = Math.Round(L.Side > 0 ? m * 0.5 : m * 1.5, s.Digits), sl = Math.Round(pk - L.Side * L.SlD, s.Digits);
            var r = Mod(o, pk, sl, null, Dt(L.Exp), s.VolumeInUnitsMin, false);
            if (r.IsSuccessful) Print("🅿️ {0} #{1} : ordre regaré (le scénario n'est plus d'actualité pour l'instant)", o.SymbolName, o.Id);
            else Fail(o, "impossible de regarer l'ordre : " + r.Error);
        }

        // où vont le stop et l'objectif quand l'entrée part au marché, exactement comme l'appli (lnLevels) :
        //   contact, retour : là où l'ordre limite les aurait mis ; cassure : un prix fixe ou une ligne reste à sa place, une distance se compte depuis l'entrée
        void Levels(Line L, string cid, Dictionary<string, Fol> fols, double Ln, double px, bool brk, out double sl, out double tp)
        {
            int sd = L.Side;
            long now = Ms(Server.Time);
            Fol f;
            sl = double.NaN; tp = double.NaN;
            if (!brk || L.SlOwn != '-')
            {
                if (brk) sl = fols.TryGetValue(cid + "|S", out f) ? LineAt(f.L, now) : L.SlOwn == 'f' ? L.Pa - sd * L.SlD0 : double.NaN;
                if (!(sd * (px - sl) >= L.SlD0 / 4)) sl = Ln - sd * L.SlD; // NaN compris
            }
            if (!(sd * (px - sl) > 0)) sl = px - sd * L.SlD;
            if (!(L.TpD > 0)) return;
            if (!brk || L.TpOwn != '-')
            {
                if (brk) tp = fols.TryGetValue(cid + "|T", out f) ? LineAt(f.L, now) : L.TpOwn == 'f' ? L.Pa + sd * L.TpD0 : double.NaN;
                if (double.IsNaN(tp)) tp = Ln + sd * L.TpD;
            }
            else tp = px + sd * L.TpD;
        }

        // stop plus loin que prévu : le lot baisse pour garder le même risque (lnLotFit). Au pas le plus proche, jamais plus d'un quart de risque en trop ; 0 = même le plus petit lot risquerait trop
        double LotFit(double v0, double d0, double dist, Symbol s)
        {
            if (!(dist > d0 * 1.0001)) return v0;
            double st = s.VolumeInUnitsStep, mn = Math.Max(s.VolumeInUnitsMin, st), raw = v0 * d0 / dist;
            double v = Math.Max(mn, Math.Floor(raw / st + 0.5) * st);
            if (v > raw * 1.25) v -= st;
            return v >= mn - st * 1e-6 ? s.NormalizeVolumeInUnits(Math.Min(v, v0), RoundingMode.ToNearest) : 0;
        }

        void Market(PendingOrder o, Line L, Symbol s, double Ln, double px, Dictionary<string, Fol> fols, bool brk, string why)
        {
            double pip = s.PipSize, tick = Math.Pow(10, -s.Digits), sl, tp;
            string cid = Cid(o.Comment);
            int sd = L.Side;
            Levels(L, cid, fols, Ln, px, brk, out sl, out tp);
            double dist = sd * (px - sl), v0 = RealVol(L, s), vol = LotFit(v0, L.SlD0, dist, s);
            if (!(vol > 0)) { Cancel(o, "ton stop serait à " + F(Math.Round(dist, s.Digits)) + " pts de l'entrée, trop pour le plus petit lot : rien n'est parti", "m," + F(Math.Round(dist, s.Digits))); return; }
            if (!double.IsNaN(tp) && sd * (tp - px) <= tick) { Cancel(o, "💥 cassure : le prix est déjà à ton objectif, rien n'est parti", "o"); return; }
            double? tpPips = double.IsNaN(tp) ? (double?)null : Math.Abs(tp - px) / pip;
            // le commentaire de la position dit sa vraie distance (1 R) : le pilote, ici comme dans l'appli, lit la même
            string cm = AppTag + cid;
            if (L.ExitTxt != "-") cm += " x=" + L.ExitTxt.Substring(0, 1) + "," + L.ExitTxt.Substring(1) + "," + Math.Round(dist, s.Digits).ToString(Inv);
            cm += " D=" + Math.Round(dist, s.Digits).ToString(Inv); // pour la fiche : la distance du stop au départ
            var r = ExecuteMarketOrder(sd > 0 ? TradeType.Buy : TradeType.Sell, o.SymbolName, vol, OrdLabel, dist / pip, tpPips, cm, L.Native);
            if (!r.IsSuccessful) { Fail(o, "entrée au marché refusée : " + r.Error); return; }
            CancelPendingOrder(o); // si l'annulation échoue, le tour suivant voit la position (HasPos) et réessaie
            Print("{0} : entrée au marché {1} {2} · position #{3}{4}", why, o.SymbolName, sd > 0 ? "▲" : "▼",
                r.Position != null ? r.Position.Id.ToString(Inv) : "?", vol < v0 ? " · lot réduit, ton stop est à " + F(dist) + " pts" : "");
            if (r.Position != null && !L.Native) Exact(r.Position, sl, tp, dist, !brk || L.SlOwn != '-', !brk || L.TpOwn != '-', s);
        }

        // l'entrée a glissé d'un rien : stop et objectif remis au prix exact voulu
        void Exact(Position p, double sl, double tp, double dist, bool fixSl, bool fixTp, Symbol s)
        {
            int d = p.TradeType == TradeType.Buy ? 1 : -1;
            double tick = Math.Pow(10, -s.Digits), px = d > 0 ? s.Bid : s.Ask;
            double? wsl = p.StopLoss, wtp = p.TakeProfit;
            sl = Math.Round(sl, s.Digits);
            if (fixSl && wsl.HasValue && Math.Abs(wsl.Value - sl) > tick / 2 && d * (px - sl) > 0) wsl = sl;
            if (fixTp && wtp.HasValue && !double.IsNaN(tp) && Math.Abs(wtp.Value - Math.Round(tp, s.Digits)) > tick / 2 && d * (tp - px) > 0) wtp = Math.Round(tp, s.Digits);
            if (wsl == p.StopLoss && wtp == p.TakeProfit) return;
            var r = ModifyPosition(p, wsl, wtp, ProtectionType.Absolute, p.HasTrailingStop);
            if (!r.IsSuccessful) Say("ex" + p.Id, "⚠️ " + p.SymbolName + " #" + p.Id + " : stop gardé à la distance prévue (" + r.Error + ")");
        }

        // la raison part AVANT le retrait : « TP-suit <cid> F=<lettre>,<chiffres> » (l'appli la lit, la dit, puis la retire ; sinon elle expire en 3 jours)
        void LeaveWhy(PendingOrder o, string code)
        {
            string t = FolTag + Cid(o.Comment) + " F=" + code;
            if (!(Symbol.Bid > 0) || PendingOrders.Any(x => x.Comment != null && x.Comment.StartsWith(FolTag + Cid(o.Comment) + " F="))) return;
            LeaveMark(t, Server.Time.AddDays(3));
        }

        // petit ordre garé (moitié du prix, volume minimum) qui ne sert qu'à garder un mot
        void LeaveMark(string t, DateTime? exp)
        {
            if (!(Symbol.Bid > 0)) return;
            double px = Math.Round(Symbol.Bid * 0.5, Symbol.Digits);
            var r = PlaceLimitOrder(TradeType.Buy, SymbolName, Symbol.VolumeInUnitsMin, px, "TP-raison", Math.Round(px * 0.98, Symbol.Digits), null, ProtectionType.Absolute, exp, t);
            if (!r.IsSuccessful) Say("why", "⚠️ Marque non posée pour l'appli (" + r.Error + ")");
        }

        void Cancel(PendingOrder o, string why, string code = null)
        {
            if (code != null) LeaveWhy(o, code);
            var r = CancelPendingOrder(o);
            if (r.IsSuccessful) Print("🎯 {0} #{1} : {2} → ordre retiré", o.SymbolName, o.Id, why);
            else Fail(o, why + " mais annulation refusée : " + r.Error);
        }

        void Fail(PendingOrder o, string why)
        {
            int n; _ordFails.TryGetValue(o.Id, out n); n++; _ordFails[o.Id] = n;
            _ordWait[o.Id] = Server.Time.AddSeconds(Math.Min(600, 30 * Math.Pow(2, n - 1))); // 30 s, 1 min, 2 min… 10 min max
            Say("f" + o.Id, "⚠️ " + o.SymbolName + " #" + o.Id + " : " + why);
        }

        bool Parked(PendingOrder o, Symbol s)
        {
            double m = (s.Bid + s.Ask) / 2;
            return Math.Abs(o.TargetPrice - m) > 0.2 * m;
        }

        double RealVol(Line L, Symbol s)
        {
            return s.NormalizeVolumeInUnits(s.QuantityToVolumeInUnits(L.Lot));
        }

        bool HasPos(string cid)
        {
            if (string.IsNullOrEmpty(cid)) return false;
            string pre = AppTag + cid + " ";
            return Positions.Any(p => p.Comment != null && (p.Comment.StartsWith(pre) || p.Comment == AppTag + cid));
        }

        static string Cid(string c)
        {
            var t = c.Split(' ');
            return t.Length > 1 ? t[1] : "";
        }

        // prix de la ligne à l'instant t (ms UTC), en temps de COTATION comme l'appli (NaN hors de sa longueur)
        double LineAt(Line L, long t)
        {
            if (!L.Seg) return L.Pa;
            double m = OpenMs(L.ArmT, t, L) / (double)Minute; // minutes cotées depuis l'armement
            if ((!double.IsNaN(L.Lo) && m < L.Lo - 1e-6) || (!double.IsNaN(L.Hi) && m > L.Hi + 1e-6)) return double.NaN;
            return L.Pa + L.Slope * m / 60.0;
        }

        // millisecondes de cotation entre t0 et t1 (signé) : horaires envoyés par l'appli (w=…), sinon 24/7 (c)
        // ou fermé du vendredi 21:00 au dimanche 22:00 UTC (d)
        double OpenMs(long t0, long t1, Line L)
        {
            if (t1 < t0) return -OpenMs(t1, t0, L);
            if (t1 == t0) return 0;
            double tot = Sched(t0, t1, L);
            if (L.Shut != null)
                foreach (var x in L.Shut)
                    if (x[0] < t1 && x[1] > t0) tot -= Sched(Math.Max(x[0], t0), Math.Min(x[1], t1), L);
            return tot;
        }

        // jours fermés (fériés, séances écourtées) : le marché aurait dû coter et aucune bougie H1 n'existe
        List<long[]> Shut(string sym, Line L, long now)
        {
            if (!L.Seg || Math.Abs(L.Slope) < 1e-12) return null;
            string key = sym + "|" + L.W + "|" + L.ArmT.ToString(Inv);
            DateTime t;
            List<long[]> r;
            if (_shutAt.TryGetValue(key, out t) && Server.Time < t && _shut.TryGetValue(key, out r)) return r;
            r = new List<long[]>();
            string bk = sym + "|H1";
            Bars b;
            if (!_bars.TryGetValue(bk, out b)) { b = MarketData.GetBars(TimeFrame.Hour, sym); _bars[bk] = b; }
            long from = Math.Min(L.ArmT, now) - 45 * Day;
            int guard = 0;
            while (guard++ < 30 && b.Count > 0 && Ms(b.OpenTimes[0]) > from && b.LoadMoreHistory() > 0) { }
            for (int i = 0; i < b.Count; i++)
            {
                long a = Ms(b.OpenTimes[i]) + Hour, e = i + 1 < b.Count ? Ms(b.OpenTimes[i + 1]) : now; // après la dernière : fermé jusqu'à maintenant
                long min = i + 1 < b.Count ? Hour : 2 * Hour; // une heure cotée sans bougie = fermé ; en ce moment, 2 h pour en être sûr
                if (e <= from || e - a < min) continue;
                if (Sched(a, e, L) >= min) r.Add(new long[] { a, e });
            }
            if (_shut.Count > 200) { _shut.Clear(); _shutAt.Clear(); }
            _shut[key] = r;
            _shutAt[key] = Server.Time.AddSeconds(30);
            return r;
        }

        // les horaires habituels seuls
        double Sched(long t0, long t1, Line L)
        {
            if (t1 <= t0) return 0;
            if (L.W == "c") return t1 - t0;
            double tot = 0;
            if (L.Ws != null && L.Ws.Length >= 2)
            {
                for (long ws = Flr(t0 - 3 * Day, Week) * Week + 3 * Day - Week; ws < t1; ws += Week) // dimanche 00:00 UTC
                    for (int i = 0; i + 1 < L.Ws.Length; i += 2)
                        tot += Ov(ws + (long)(L.Ws[i] * Minute), ws + (long)(L.Ws[i + 1] * Minute), t0, t1);
                return tot;
            }
            tot = t1 - t0;
            for (long f = Flr(t0 - Day, Week) * Week + Day + 21 * Hour - Week; f < t1; f += Week) // un vendredi 21:00 UTC
                tot -= Ov(f, f + 49 * Hour, t0, t1);
            return tot;
        }

        static double Ov(long s, long e, long t0, long t1) { return Math.Max(0, Math.Min(e, t1) - Math.Max(s, t0)); }
        static long Flr(long a, long b) { long q = a / b; if (a % b != 0 && ((a < 0) != (b < 0))) q--; return q; }

        // passages et cassures, exactement comme l'appli (lnEvents)
        Ev Events(Line L, List<Bar1> bars, long P, long now)
        {
            double tol = L.Tol, sep = 3 * tol;
            bool armed = true, brk = false;
            int side = 0, n = 0, nR = 0;
            long from = L.Seg ? long.MinValue : L.Ta - P;
            foreach (var b in bars)
            {
                if (b.T < from) continue;
                double Lm = LineAt(L, b.T + P / 2), Lc = LineAt(L, b.T + P);
                if (double.IsNaN(Lm)) continue;
                bool touch = b.H >= Lm - tol && b.L <= Lm + tol;
                int tEv = 0;
                if (touch && armed) { if (brk) { nR++; tEv = 2; } else { n++; tEv = 1; } armed = false; }
                if (b.L > Lm + sep || b.H < Lm - sep) armed = true;
                bool fin = b.T + P <= now;
                double cl = double.IsNaN(Lc) ? Lm : Lc;
                int cs = !fin ? 0 : b.C > cl + tol ? 1 : b.C < cl - tol ? -1 : 0;
                if (cs != 0)
                {
                    if (side != 0 && cs != side)
                    {
                        if (tEv == 1) n--; else if (tEv == 2) nR--; // la bougie qui traverse n'est pas un passage
                        brk = true; nR = 0; armed = false;
                    }
                    side = cs;
                }
            }
            return new Ev { N = n, NR = nR, Brk = brk, Armed = armed };
        }

        // bougies CLOSES de l'UT (H3 = H1 regroupées par 3 h UTC, comme l'appli), depuis avant l'armement
        List<Bar1> UtBars(string sym, string ut, long armT, long now, bool live = false)
        {
            TimeFrame tf = ut == "M5" ? TimeFrame.Minute5 : ut == "M15" ? TimeFrame.Minute15 : TimeFrame.Hour;
            long baseP = ut == "M5" ? 5 * Minute : ut == "M15" ? 15 * Minute : Hour;
            int grp = ut == "H3" ? 3 : 1;
            string key = sym + "|" + (ut == "H3" ? "H1" : ut);
            Bars b;
            if (!_bars.TryGetValue(key, out b)) { b = MarketData.GetBars(tf, sym); _bars[key] = b; }
            long need = Math.Min(armT, now - 310L * grp * baseP) - 2 * grp * baseP;
            int guard = 0;
            while (guard++ < 30 && b.Count > 0 && Ms(b.OpenTimes[0]) > need && b.LoadMoreHistory() > 0) { }
            var res = new List<Bar1>();
            for (int i = 0; i < b.Count; i++)
            {
                long t = Ms(b.OpenTimes[i]);
                if (t + baseP > now && !live) continue; // bougie en cours : elle ne compte que pour les passages
                double h = b.HighPrices[i], l = b.LowPrices[i], c = b.ClosePrices[i];
                if (grp == 1) { res.Add(new Bar1 { T = t, H = h, L = l, C = c }); continue; }
                long g = Flr(t, 3 * baseP) * 3 * baseP;
                var last = res.Count > 0 ? res[res.Count - 1] : null;
                if (last != null && last.T == g) { last.H = Math.Max(last.H, h); last.L = Math.Min(last.L, l); last.C = c; }
                else res.Add(new Bar1 { T = g, H = h, L = l, C = c });
            }
            return res;
        }

        static long Per(string ut)
        {
            return ut == "M5" ? 5 * Minute : ut == "M15" ? 15 * Minute : ut == "H3" ? 3 * Hour : Hour;
        }

        // plan écrit par l'appli dans le commentaire (100 caractères max chez cTrader) :
        //  TP-app <cid> L<t|b|r, MAJUSCULE = achat><N><UT : 5 f h 3>/<armement min b36>/<heures b36>/<tol>/<lot>/<stop pts>[f|l]/<obj pts>[f|l]/<sortie>/<ligne>/<horaires>
        //  sortie : - | bBE,act,dist | tBE,act,dist   (R = stop)
        //  ligne  : h,<prix>,<minutes ancre→armement b36>  |  s,<prix à l'armement>,<pente/heure cotée>,<début b36>,<fin b36> (vide = prolongée)
        //  horaires (oblique) : c 24/7 | d fermé ven 21 h → dim 22 h UTC | <début jour>.<durée>.<jours> b36 (plusieurs : joints par +) | <déb-fin>.<déb-fin>… b36 | -
        static string LineTok(string c)
        {
            foreach (var t in c.Split(' '))
                if (t.Length > 3 && t[0] == 'L' && t.IndexOf('/') > 0) return t;
            return null;
        }

        static bool B36(string s, out long v)
        {
            v = 0;
            if (string.IsNullOrEmpty(s)) return false;
            int i = 0; bool neg = s[0] == '-';
            if (neg) i = 1;
            if (i >= s.Length) return false;
            for (; i < s.Length; i++)
            {
                char ch = s[i];
                int dgt = ch >= '0' && ch <= '9' ? ch - '0' : ch >= 'a' && ch <= 'z' ? ch - 'a' + 10 : -1;
                if (dgt < 0) return false;
                v = v * 36 + dgt;
            }
            if (neg) v = -v;
            return true;
        }

        static string Own(string v, out char own)
        {
            own = v.EndsWith("f") ? 'f' : v.EndsWith("l") ? 'l' : '-';
            return own == '-' ? v : v.Substring(0, v.Length - 1);
        }

        Line ParseLine(string c)
        {
            if (!IsApp(c)) return null;
            var tok = LineTok(c);
            if (tok == null) return null;
            var f = tok.Substring(1).Split('/');
            if (f.Length < 10 || f[0].Length < 3) return null;
            var L = new Line();
            char kc = f[0][0];
            L.Side = char.IsUpper(kc) ? 1 : -1;
            L.Kind = char.ToLowerInvariant(kc);
            string uc = f[0].Substring(f[0].Length - 1); // l'UT est TOUJOURS le dernier caractère (5 et 3 sont aussi des chiffres)
            L.MinN = (int)Lg(f[0].Substring(1, f[0].Length - 2));
            L.Ut = uc == "5" ? "M5" : uc == "f" ? "M15" : uc == "h" ? "H1" : uc == "3" ? "H3" : "?";
            long am, dur;
            bool mins = f[2].Length > 1 && f[2][0] == '~'; // version 10 : durée en minutes (« ~ »), sinon en heures
            if (!B36(f[1], out am) || !B36(mins ? f[2].Substring(1) : f[2], out dur) || dur <= 0) return null;
            L.ArmT = am * Minute;
            L.Exp = L.ArmT + dur * (mins ? Minute : Hour);
            L.Tol = N(f[3]);
            L.Lot = N(f[4]); L.SlD = N(Own(f[5], out L.SlOwn)); L.TpD = N(Own(f[6], out L.TpOwn));
            if (double.IsNaN(L.TpD)) L.TpD = 0;
            L.SlD0 = L.SlD; L.TpD0 = L.TpD;
            L.ExitTxt = f[7];
            if (L.ExitTxt != "-" && (L.ExitTxt.Length < 2 || (L.ExitTxt[0] != 'b' && L.ExitTxt[0] != 't'))) L.ExitTxt = "-";
            var ex = L.ExitTxt == "-" ? new string[0] : L.ExitTxt.Substring(1).Split(',');
            L.Native = L.ExitTxt[0] == 't' && ex.Length >= 3 && N(ex[2]) <= 1.0001;
            if (!Geo(L, f[8], f[9])) return null;
            if ("tbr".IndexOf(L.Kind) < 0 || !(L.Ut == "M5" || L.Ut == "M15" || L.Ut == "H1" || L.Ut == "H3")) return null;
            if (!(L.SlD > 0) || !(L.Lot > 0) || !(L.Tol > 0) || double.IsNaN(L.Pa)) return null;
            return L;
        }

        // ligne et horaires, relatifs à L.ArmT (même écriture pour une entrée sur ligne et pour une marque « TP-suit »)
        bool Geo(Line L, string geo, string w)
        {
            var g = geo.Split(',');
            long v;
            if (g[0] == "h" && g.Length >= 3)
            {
                L.Seg = false; L.Pa = N(g[1]);
                L.Ta = B36(g[2], out v) ? L.ArmT - v * Minute : 0;
            }
            else if (g[0] == "s" && g.Length >= 5)
            {
                L.Seg = true; L.Pa = N(g[1]); L.Slope = N(g[2]);
                L.Lo = B36(g[3], out v) ? v : double.NaN;
                L.Hi = B36(g[4], out v) ? v : double.NaN;
                if (double.IsNaN(L.Slope)) return false;
            }
            else return false;
            L.W = w;
            if (L.W != "c" && L.W != "d" && L.W != "-" && L.W.Length > 0)
            {
                var ws = new List<double>();
                if (L.W.IndexOf('-') >= 0)
                {
                    foreach (var part in L.W.Split('.'))
                    {
                        var se = part.Split('-'); long a, b;
                        if (se.Length == 2 && B36(se[0], out a) && B36(se[1], out b)) { ws.Add(a); ws.Add(b); }
                    }
                }
                else
                {
                    foreach (var grp in L.W.Split('+')) // plusieurs séances (vendredi écourté, pause…) : groupes joints par +
                    {
                        var u = grp.Split('.'); long st, len, mask;
                        if (u.Length == 3 && B36(u[0], out st) && B36(u[1], out len) && B36(u[2], out mask))
                            for (int dd = 0; dd < 7; dd++)
                                if (((mask >> dd) & 1) == 1) { ws.Add(dd * 1440 + st); ws.Add(dd * 1440 + st + len); }
                    }
                }
                L.Ws = ws.ToArray();
            }
            return true;
        }

        // ------------------------------------------------------------------ 3. stop et objectif qui suivent leur ligne
        //  TP-suit <cid> <S|T><distance du stop à l'envoi>/<origine min b36>/<tol>/<ligne>/<horaires>
        //  <cid> = celui de l'ordre et de la position (« TP-app <cid> … ») ; S = stop, T = objectif
        class Fol { public Line L; public double D0; public PendingOrder O; }

        Fol ParseFol(string c)
        {
            if (c == null || !c.StartsWith(FolTag)) return null;
            var t = c.Split(' ');
            if (t.Length < 3) return null;
            var f = t[2].Split('/');
            if (f.Length < 5 || f[0].Length < 1 || (f[0][0] != 'S' && f[0][0] != 'T')) return null;
            long am;
            if (!B36(f[1], out am)) return null;
            var L = new Line();
            L.ArmT = am * Minute;
            L.Tol = N(f[2]);
            if (!(L.Tol > 0) || !Geo(L, f[3], f[4]) || double.IsNaN(L.Pa)) return null;
            return new Fol { L = L, D0 = N(f[0].Substring(1)) };
        }

        // marques en place, par « cid|S » et « cid|T » (la plus récente si l'appli vient d'en remplacer une)
        Dictionary<string, Fol> Fols()
        {
            var h = new Dictionary<string, Fol>();
            foreach (var o in PendingOrders)
            {
                if (o.Comment == null || !o.Comment.StartsWith(FolTag) || IsWhy(o.Comment) || o.Comment.Contains(" R=")) continue;
                var f = ParseFol(o.Comment);
                if (f == null) { Say("fp" + o.Id, "⚠️ " + o.SymbolName + " #" + o.Id + " : ligne à suivre illisible, je n'y touche pas"); continue; }
                f.O = o;
                f.L.Shut = Shut(o.SymbolName, f.L, Ms(Server.Time));
                string k = Cid(o.Comment) + "|" + o.Comment.Split(' ')[2].Substring(0, 1);
                Fol old;
                if (!h.TryGetValue(k, out old) || old.O.Id < o.Id) h[k] = f;
            }
            return h;
        }

        bool Due(string k) { DateTime w; return !_folNext.TryGetValue(k, out w) || Server.Time >= w; }
        void Later(string k) { _folNext[k] = Server.Time.AddSeconds(FolGapSec); }

        // ordre « à un prix » : distance du stop jamais plus que celle acceptée à l'envoi (D0), jamais moins que le quart ; NaN = garder la dernière
        static double StopDist(double raw, double d0, double tol)
        {
            double D = Math.Min(d0, raw);
            return D >= Math.Max(tol, d0 / 4) ? D : double.NaN;
        }

        static double Pts(double v, int dg) { return Math.Round(v, v >= 10 ? Math.Min(1, dg) : dg); } // même arrondi que l'appli

        // entrée sur ligne : stop et objectif mesurés depuis la ligne d'entrée, maintenant. Plus loin que prévu : le stop reste sur sa ligne, le lot baisse (LotFit)
        void Distances(Line L, Dictionary<string, Fol> fols, string cid, double Ln, long now, int dg)
        {
            Fol f;
            if (fols.TryGetValue(cid + "|S", out f))
            {
                double D = L.Side * (Ln - LineAt(f.L, now));
                if (D >= Math.Max(L.Tol, L.SlD0 / 4)) L.SlD = Pts(D, dg); // NaN : on garde la dernière
            }
            if (L.TpD > 0 && fols.TryGetValue(cid + "|T", out f))
            {
                double D = L.Side * (LineAt(f.L, now) - Ln);
                if (D > L.Tol) L.TpD = Pts(D, dg);
            }
        }

        void Follow()
        {
            var fols = Fols();
            long now = Ms(Server.Time);
            if (fols.Count > 0)
            {
                foreach (var p in Positions.ToList())
                {
                    if (!IsApp(p.Comment)) continue;
                    try { FollowPos(p, fols, now); } catch (Exception e) { Say("fe" + p.Id, "⚠️ " + p.SymbolName + " #" + p.Id + " : " + e.Message); }
                }
                foreach (var o in PendingOrders.ToList())
                {
                    if (!IsApp(o.Comment) || LineTok(o.Comment) != null || (IsRes(o.Comment) && Held(o, o.Symbol))) continue; // les entrées sur ligne ont leur propre pas (LineStep)
                    try { FollowOrd(o, fols, now); } catch (Exception e) { Say("fo" + o.Id, "⚠️ " + o.SymbolName + " #" + o.Id + " : " + e.Message); }
                }
            }
            CleanFols();
        }

        void FollowPos(Position p, Dictionary<string, Fol> fols, long now)
        {
            Fol fs, ft;
            string cid = Cid(p.Comment);
            fols.TryGetValue(cid + "|S", out fs);
            fols.TryGetValue(cid + "|T", out ft);
            if (fs == null) _lastSl.Remove(p.Id);
            if (ft == null) _lastTp.Remove(p.Id);
            if (fs == null && ft == null) return;
            if ((Server.Time - p.EntryTime).TotalSeconds < 20) return; // l'appli finit de poser le stop au prix exact
            Subscribe(p.SymbolName);
            var s = p.Symbol;
            int d = p.TradeType == TradeType.Buy ? 1 : -1, dg = s.Digits;
            double px = d > 0 ? s.Bid : s.Ask, tick = Math.Pow(10, -dg), last;
            if (!(px > 0)) return;
            double? sl = p.StopLoss, tp = p.TakeProfit;
            // niveau changé à la main (stop éloigné, objectif déplacé ou retiré) : il est à toi, je retire la marque
            if (fs != null && sl.HasValue)
            {
                if (_lastSl.TryGetValue(p.Id, out last) && d * (sl.Value - last) < -tick) { Drop(fs, p, "stop éloigné à la main"); fs = null; _lastSl.Remove(p.Id); }
                else _lastSl[p.Id] = sl.Value;
            }
            if (ft != null)
            {
                if (!tp.HasValue || (_lastTp.TryGetValue(p.Id, out last) && Math.Abs(tp.Value - last) > tick)) { Drop(ft, p, "objectif changé à la main"); ft = null; _lastTp.Remove(p.Id); }
                else _lastTp[p.Id] = tp.Value;
            }
            bool ch = false;
            string why = "";
            if (fs != null && !p.HasTrailingStop)
            {
                double w = Math.Round(LineAt(fs.L, now), dg);
                if (!double.IsNaN(w) && (!sl.HasValue || d * (w - sl.Value) >= Math.Max(tick, fs.L.Tol / 4)))
                {
                    if (d * (px - w) > 0) { sl = w; ch = true; why += " · stop " + w.ToString(Inv); }
                    else Say("fx" + p.Id, "⚠️ " + p.SymbolName + " #" + p.Id + " : le prix a déjà traversé la ligne du stop. Je ne ferme rien : à toi de décider.");
                }
            }
            if (ft != null)
            {
                double w = Math.Round(LineAt(ft.L, now), dg);
                if (!double.IsNaN(w) && d * (w - p.EntryPrice) > 0 && Math.Abs(w - tp.Value) >= Math.Max(tick, ft.L.Tol / 4))
                {
                    if (d * (w - px) > 0) { tp = w; ch = true; why += " · objectif " + w.ToString(Inv); }
                    else Say("fy" + p.Id, "⚠️ " + p.SymbolName + " #" + p.Id + " : le prix a déjà atteint la ligne de l'objectif. Je ne ferme rien : à toi de décider.");
                }
            }
            string key = "p" + p.Id;
            if (!ch || !Due(key)) return;
            Later(key);
            var r = ModifyPosition(p, sl, tp, ProtectionType.Absolute, p.HasTrailingStop);
            if (!r.IsSuccessful) { Say("fm" + p.Id, "⚠️ " + p.SymbolName + " #" + p.Id + " : niveau non recalé (" + r.Error + "), je réessaie"); return; }
            if (sl.HasValue && fs != null) _lastSl[p.Id] = sl.Value;
            if (tp.HasValue && ft != null) _lastTp[p.Id] = tp.Value;
            Print("📏 {0} #{1} suit sa ligne{2}", p.SymbolName, p.Id, why);
        }

        // ordre en attente « à un prix » : son stop et son objectif suivent leur ligne, sans dépasser le risque accepté
        void FollowOrd(PendingOrder o, Dictionary<string, Fol> fols, long now)
        {
            Fol fs, ft;
            string cid = Cid(o.Comment), key = "o" + o.Id;
            fols.TryGetValue(cid + "|S", out fs);
            fols.TryGetValue(cid + "|T", out ft);
            if ((fs == null && ft == null) || !Due(key)) return;
            int d = o.TradeType == TradeType.Buy ? 1 : -1, dg = o.Symbol.Digits;
            double e = o.TargetPrice, tick = Math.Pow(10, -dg);
            double? sl = o.StopLoss, tp = o.TakeProfit;
            bool ch = false;
            if (fs != null && sl.HasValue && fs.D0 > 0)
            {
                double D = StopDist(d * (e - LineAt(fs.L, now)), fs.D0, fs.L.Tol);
                double w = Math.Round(e - d * D, dg);
                if (!double.IsNaN(D) && Math.Abs(w - sl.Value) >= Math.Max(tick, fs.L.Tol / 4)) { sl = w; ch = true; }
            }
            if (ft != null && tp.HasValue)
            {
                double w = Math.Round(LineAt(ft.L, now), dg);
                if (!double.IsNaN(w) && d * (w - e) > ft.L.Tol && Math.Abs(w - tp.Value) >= Math.Max(tick, ft.L.Tol / 4)) { tp = w; ch = true; }
            }
            if (!ch) return;
            Later(key);
            var r = Mod(o, o.TargetPrice, sl, tp, o.ExpirationTime, o.VolumeInUnits, o.HasTrailingStop);
            if (!r.IsSuccessful) Say("fn" + o.Id, "⚠️ " + o.SymbolName + " #" + o.Id + " : niveaux non recalés (" + r.Error + ")");
        }

        void Drop(Fol f, Position p, string why)
        {
            CancelPendingOrder(f.O);
            Print("✋ {0} #{1} : {2}, je ne le fais plus suivre la ligne", p.SymbolName, p.Id, why);
        }

        // ménage : une marque dont l'ordre et la position n'existent plus ne sert plus
        void CleanFols()
        {
            var live = new HashSet<string>();
            foreach (var p in Positions) if (IsApp(p.Comment)) live.Add(Cid(p.Comment));
            foreach (var o in PendingOrders) if (IsApp(o.Comment)) live.Add(Cid(o.Comment));
            foreach (var o in PendingOrders.ToList())
            {
                if (o.Comment == null || !o.Comment.StartsWith(FolTag) || IsWhy(o.Comment)) continue; // une raison attend d'être lue par l'appli
                if (live.Contains(Cid(o.Comment))) { _orphan.Remove(o.Id); continue; }
                DateTime t;
                if (!_orphan.TryGetValue(o.Id, out t)) { _orphan[o.Id] = Server.Time; continue; }
                if ((Server.Time - t).TotalSeconds >= OrphanSec) { CancelPendingOrder(o); _orphan.Remove(o.Id); }
            }
        }

        // ------------------------------------------------------------------ 4. ligne d'arrêt du jour
        //  TP-ligne <montant aujourd'hui>,<montant les jours suivants>/<minuit d'aujourd'hui chez toi, min b36>/<déjà traité par l'appli jusqu'à, min b36>
        //    version 11, à la fin :  /<respiration>,<part gardée>,<ligne déjà montée à, ou vide>,<clôtures connues jusqu'à, min b36>,<résultat pris ailleurs>,<ligne d'arrêt du jour>
        //  TP-coupe <heure où la ligne a été touchée, min b36> <cid> <cid>…   (trace lue puis retirée par l'appli)
        class Cap { public double A, B, R, G, F0 = double.NaN, Away, Lim; public long Day0, Ack, From; public int Id; public bool Up; }
        class Done { public double Net; public long Last; }

        Cap ReadCap()
        {
            Cap best = null;
            foreach (var o in PendingOrders)
            {
                if (o.Comment == null || !o.Comment.StartsWith(CapTag)) continue;
                var f = o.Comment.Substring(CapTag.Length).Trim().Split('/');
                if (f.Length < 3) continue;
                var v = f[0].Split(',');
                long d0, ack;
                if (v.Length < 2 || !B36(f[1], out d0) || !B36(f[2], out ack)) continue;
                var c = new Cap { A = N(v[0]), B = N(v[1]), Day0 = d0, Ack = ack, Id = o.Id };
                if (double.IsNaN(c.A) || double.IsNaN(c.B)) continue;
                if (f.Length > 3)
                {
                    var u = f[3].Split(',');
                    long from;
                    if (u.Length >= 6 && B36(u[3], out from))
                    {
                        c.R = N(u[0]); c.G = N(u[1]); c.F0 = N(u[2]); c.From = from; c.Away = N(u[4]); c.Lim = N(u[5]);
                        c.Up = c.R > 0 && c.G > 0 && c.G < 1 && c.Lim > 0 && !double.IsNaN(c.Away);
                    }
                }
                if (best == null || c.Id > best.Id) best = c; // l'appli pose la nouvelle avant de retirer l'ancienne
            }
            return best;
        }

        // la ligne quand un nouveau sommet est atteint : elle monte, ou reste où elle est (pgUp dans l'appli)
        static double Climb(double F, double top, double r, double g)
        {
            if (!(top >= r - 0.005)) return F;
            return Math.Max(double.IsNaN(F) ? 0 : F, Math.Round(top - Math.Max(r, (1 - g) * top), 2, MidpointRounding.AwayFromZero));
        }

        // la journée rejouée clôture par clôture (arHitAt dans l'appli) : où en est la ligne, et depuis quand elle est touchée (0 = pas touchée)
        long Replay(Cap c, bool today, long start, IEnumerable<Done> L)
        {
            double s = today ? c.Away : 0, lim = today ? c.Lim : c.B, top = 0, f = today ? c.F0 : double.NaN;
            long at = 0, from = today ? c.From * Minute : 0;
            Func<bool> under = () => double.IsNaN(f) ? -s >= lim - 1e-6 : s <= f + 0.004;
            if (under()) at = start;
            foreach (var d in L)
            {
                s += d.Net;
                if (d.Last >= from && s > top + 1e-9) { top = s; f = Climb(f, top, c.R, c.G); } // avant : déjà compté par l'appli dans F0
                if (under()) { if (at == 0) at = d.Last; } else at = 0;
            }
            _dayF = f; _dayS = s;
            return at;
        }

        // heure (ms UTC) où la perte encaissée du jour a atteint la ligne ; 0 = pas touchée, repassée au-dessus depuis, ou déjà traitée par l'appli
        long Hit()
        {
            var c = ReadCap();
            if (c == null) return 0;
            long now = Ms(Server.Time), k = Flr(now / Minute - c.Day0, 1440);
            if (k < 0) return 0;
            string key = History.Count() + "|" + Positions.Count() + "|" + k + "|" + c.Id;
            if (key == _hitKey) return _hitAt;
            long start = (c.Day0 + k * 1440) * Minute, at = 0;
            double lim = k == 0 ? c.A : c.B, sum = 0;
            _dayF = double.NaN; _dayS = 0;
            if (k == 0 || lim > 0)
            {
                var open = new HashSet<int>(Positions.Select(p => p.Id));
                var sums = new Dictionary<int, Done>();
                foreach (var h in History) // une position fermée en plusieurs fois = un seul résultat, à l'heure de sa dernière clôture (comme l'appli)
                {
                    if (open.Contains(h.PositionId)) continue;
                    Done d;
                    if (!sums.TryGetValue(h.PositionId, out d)) { d = new Done(); sums[h.PositionId] = d; }
                    d.Net += h.NetProfit;
                    d.Last = Math.Max(d.Last, Ms(h.ClosingTime));
                }
                var done = sums.Values.Where(x => x.Last >= start && x.Last <= now).OrderBy(x => x.Last).ToList();
                if (c.Up) at = Replay(c, k == 0, start, done);
                else
                {
                    if (lim <= 0) at = start; // l'appli compte déjà des pertes prises ailleurs qui suffisent
                    foreach (var d in done)
                    {
                        sum += d.Net;
                        if (-sum >= lim - 1e-6) { if (at == 0) at = d.Last; } else at = 0;
                    }
                }
            }
            _hitKey = key;
            _hitAt = at > c.Ack * Minute ? at : 0;
            return _hitAt;
        }

        // concerné : un ordre de l'appli qui attendait déjà à ce moment-là (une entrée sur ligne armée ensuite, exprès, reste)
        bool Doomed(PendingOrder o, long hit)
        {
            if (hit <= 0 || !IsApp(o.Comment)) return false;
            if (IsRes(o.Comment) && (Held(o, o.Symbol) || PlaceToday() != null)) return false; // la réserve se met en pause toute seule (Reserve)
            if (LineTok(o.Comment) == null) return true;
            var L = ParseLine(o.Comment);
            return L == null || L.ArmT <= hit;
        }

        void SafeCut()
        {
            try { Cut(); } catch (Exception e) { Say("cut", "⚠️ Ligne d'arrêt : " + e.Message); }
        }

        void Cut()
        {
            if (!PendingOrders.Any(o => IsApp(o.Comment))) return;
            long hit = Hit();
            if (hit <= 0) return;
            var L = PendingOrders.Where(o => Doomed(o, hit)).ToList();
            if (L.Count == 0) return;
            LeaveTrace(hit, L.Select(o => Cid(o.Comment)).Where(c => c != "" && !HasPos(c)).ToList());
            int n = 0;
            foreach (var o in L)
            {
                DateTime w;
                if (_ordWait.TryGetValue(o.Id, out w) && Server.Time < w) continue;
                var r = CancelPendingOrder(o);
                if (r.IsSuccessful) { n++; _ordWait.Remove(o.Id); _ordFails.Remove(o.Id); }
                else Fail(o, "ligne d'arrêt touchée mais retrait refusé : " + r.Error);
            }
            if (n > 0) Print("🛑 Ligne d'arrêt du jour touchée : {0} entrée(s) en attente retirée(s). Ce qui est ouvert garde son stop.", n);
        }

        // la trace part AVANT les retraits : l'appli vérifie elle-même que chaque ordre a disparu avant de le dire désarmé
        void LeaveTrace(long hit, List<string> cids)
        {
            string head = CutTag + To36(hit / Minute);
            foreach (var o in PendingOrders)
                if (o.Comment != null && o.Comment.StartsWith(CutTag))
                    foreach (var c in o.Comment.Split(' ').Skip(2)) cids.Remove(c);
            while (cids.Count > 0)
            {
                string t = head;
                while (cids.Count > 0 && t.Length + 1 + cids[0].Length <= 100) { t += " " + cids[0]; cids.RemoveAt(0); }
                if (t == head || !(Symbol.Bid > 0)) return;
                double px = Math.Round(Symbol.Bid * 0.5, Symbol.Digits);
                var r = PlaceLimitOrder(TradeType.Buy, SymbolName, Symbol.VolumeInUnitsMin, px, "TP-coupe", Math.Round(px * 0.98, Symbol.Digits), null,
                    ProtectionType.Absolute, Server.Time.AddDays(30), t);
                if (!r.IsSuccessful) { Say("trace", "⚠️ Trace non posée (" + r.Error + ") : les entrées sont retirées quand même"); return; }
            }
        }

        static string To36(long v)
        {
            if (v <= 0) return "0";
            string s = "";
            while (v > 0) { int d = (int)(v % 36); s = (char)(d < 10 ? '0' + d : 'a' + d - 10) + s; v /= 36; }
            return s;
        }

        // ------------------------------------------------------------------ 5. garde-fous
        static string[] Words(string c) { return c.Split(new[] { ' ' }, StringSplitOptions.RemoveEmptyEntries); }

        // cette entrée est partie : position ouverte, ou déjà refermée
        bool In(string cid)
        {
            if (string.IsNullOrEmpty(cid)) return false;
            if (HasPos(cid)) return true;
            int n = History.Count();
            if (n != _pastN)
            {
                _pastN = n;
                foreach (var h in History) if (IsApp(h.Comment)) _past.Add(Cid(h.Comment));
            }
            return _past.Contains(cid);
        }

        // --- a. « une seule des deux » :  TP-duo <cid> <cid>
        bool PartnerIn(string cid)
        {
            foreach (var o in PendingOrders)
            {
                if (o.Comment == null || !o.Comment.StartsWith(DuoTag)) continue;
                var w = Words(o.Comment);
                if (w.Length < 3) continue;
                if ((w[1] == cid && In(w[2])) || (w[2] == cid && In(w[1]))) return true;
            }
            return false;
        }

        void SafeDuo()
        {
            try { Duo(); } catch (Exception e) { Say("duo", "⚠️ Une seule des deux : " + e.Message); }
        }

        void Duo()
        {
            foreach (var m in PendingOrders.Where(o => o.Comment != null && o.Comment.StartsWith(DuoTag)).ToList())
            {
                var w = Words(m.Comment);
                if (w.Length < 3) continue;
                bool a = In(w[1]), b = In(w[2]);
                var A = PendingOrders.Where(o => IsApp(o.Comment) && Cid(o.Comment) == w[1]).ToList();
                var B = PendingOrders.Where(o => IsApp(o.Comment) && Cid(o.Comment) == w[2]).ToList();
                if (a || b)
                {
                    var rest = new List<PendingOrder>();
                    if (a) rest.AddRange(B);
                    if (b) rest.AddRange(A);
                    foreach (var o in rest)
                    {
                        DateTime t;
                        if (_ordWait.TryGetValue(o.Id, out t) && Server.Time < t) continue;
                        var r = CancelPendingOrder(o);
                        if (r.IsSuccessful) Print("🔀 {0} #{1} retiré : l'autre des deux est parti", o.SymbolName, o.Id);
                        else Fail(o, "l'autre des deux est parti, mais retrait refusé : " + r.Error);
                    }
                    if (rest.Count == 0) CancelPendingOrder(m); // plus rien à retirer : le lien ne sert plus
                    continue;
                }
                Orphan(m, A.Count > 0 && B.Count > 0); // l'une a été annulée ou a expiré : l'autre reste, sans lien
            }
        }

        // marque dont l'ordre ou la position n'existe plus : retirée après 1 min
        void Orphan(PendingOrder m, bool alive)
        {
            DateTime t;
            if (alive) { _orphan.Remove(m.Id); return; }
            if (!_orphan.TryGetValue(m.Id, out t)) { _orphan[m.Id] = Server.Time; return; }
            if ((Server.Time - t).TotalSeconds >= OrphanSec) { CancelPendingOrder(m); _orphan.Remove(m.Id); }
        }

        // --- a bis. doublon (version 11) : la même entrée confiée deux fois. L'appli met l'empreinte de l'entrée au début du nom (« r » ou « v », puis 3 caractères) :
        //     même empreinte ET même plan = la même entrée. Deux entrées identiques armées exprès ont deux empreintes : je n'y touche pas
        static string TwinKey(string c)
        {
            if (!IsApp(c) || (LineTok(c) == null && !IsRes(c))) return null;
            string id = Cid(c);
            if (id.Length != 6 || (id[0] != 'r' && id[0] != 'v')) return null;
            return id.Substring(0, 4) + c.Substring(AppTag.Length + id.Length);
        }

        void SafeTwin()
        {
            try { Twin(); } catch (Exception e) { Say("tw", "⚠️ Doublons : " + e.Message); }
        }

        void Twin()
        {
            foreach (var p in Positions) { string k = TwinKey(p.Comment); if (k != null) PlanSeen(k, Cid(p.Comment)); }
            var G = PendingOrders.Where(o => TwinKey(o.Comment) != null).GroupBy(o => TwinKey(o.Comment)).ToList();
            foreach (var g in G)
            {
                foreach (var o in g) PlanSeen(g.Key, Cid(o.Comment));
                int last = g.Max(o => o.Id);
                foreach (var o in g.ToList())
                {
                    string me = Cid(o.Comment);
                    bool gone = _plans[g.Key].Any(c => c != me && In(c)); // l'autre est déjà entré
                    if ((o.Id == last && !gone) || Waiting(o)) continue;
                    Cancel(o, gone ? "en double, l'entrée est déjà partie" : "en double, je garde le plus récent", "d");
                }
            }
        }

        void PlanSeen(string key, string cid)
        {
            HashSet<string> h;
            if (!_plans.TryGetValue(key, out h)) { if (_plans.Count > 500) _plans.Clear(); _plans[key] = h = new HashSet<string>(); }
            h.Add(cid);
        }

        // refusé une fois : il reste chez cTrader, mais il n'entre pas
        bool IsTwin(PendingOrder o)
        {
            string k = TwinKey(o.Comment);
            return k != null && PendingOrders.Any(q => q.Id > o.Id && TwinKey(q.Comment) == k);
        }

        // --- b. garde-spread : l'écart achat / vente comparé au stop ; une fois trop large, il doit redescendre nettement (70 % du seuil)
        bool Wide(PendingOrder o, Line L, Symbol s)
        {
            double pct = SpreadPct;
            var R = ReadRule();
            if (R != null) pct = R.Spr;
            double sp = s.Ask - s.Bid;
            if (!(pct > 0) || !(sp > 0) || !(L.SlD > 0)) { _wide.Remove(o.Id); return false; }
            double lim = (_wide.Contains(o.Id) ? 0.7 : 1) * pct / 100 * L.SlD;
            if (sp <= lim) { if (_wide.Remove(o.Id)) Say("sp" + o.Id, "🎯 " + o.SymbolName + " #" + o.Id + " : spread revenu à la normale"); return false; }
            _wide.Add(o.Id);
            Say("sp" + o.Id, "↔️ " + o.SymbolName + " #" + o.Id + " : spread trop large pour ton stop, j'attends");
            return true;
        }

        // chaque seconde : un ordre déjà posé sur la ligne est retiré du prix dès que le spread s'écarte
        void SpreadGuard()
        {
            foreach (var o in PendingOrders.ToList())
            {
                if (!IsApp(o.Comment) || LineTok(o.Comment) == null) continue;
                var s = o.Symbol;
                if (!(s.Bid > 0) || !(s.Ask > 0) || Parked(o, s)) continue;
                DateTime t;
                if (_ordWait.TryGetValue(o.Id, out t) && Server.Time < t) continue;
                var L = ParseLine(o.Comment);
                if (L != null && Wide(o, L, s)) Park(o, L, s);
            }
        }

        // --- c. sortie à l'heure :  TP-heure <cid> <=heure exacte | +minutes après l'entrée> (b36)
        void SafeHours()
        {
            try { Hours(); } catch (Exception e) { Say("hr", "⚠️ Sortie à l'heure : " + e.Message); }
        }

        void Hours()
        {
            long now = Ms(Server.Time);
            foreach (var m in PendingOrders.Where(o => o.Comment != null && o.Comment.StartsWith(HourTag)).ToList())
            {
                var w = Words(m.Comment);
                long v;
                if (w.Length < 3 || w[2].Length < 2 || !B36(w[2].Substring(1), out v) || v <= 0) { Say("hp" + m.Id, "⚠️ #" + m.Id + " : heure de sortie illisible, je n'y touche pas"); continue; }
                bool abs = w[2][0] == '=', live = false;
                foreach (var p in Positions.ToList())
                {
                    if (!IsApp(p.Comment) || Cid(p.Comment) != w[1]) continue;
                    live = true;
                    long due = abs ? v * Minute : Ms(p.EntryTime) + v * Minute;
                    if (now >= due) Close(p, "⏰ Heure de sortie prévue");
                }
                foreach (var o in PendingOrders.ToList())
                {
                    if (!IsApp(o.Comment) || Cid(o.Comment) != w[1]) continue;
                    live = true;
                    if (abs && now >= v * Minute && !(_ordWait.ContainsKey(o.Id) && Server.Time < _ordWait[o.Id])) Cancel(o, "⏰ l'heure de sortie prévue est passée : plus d'entrée");
                }
                Orphan(m, live);
            }
        }

        bool Close(Position p, string why)
        {
            DateTime t;
            if (_clWait.TryGetValue(p.Id, out t) && Server.Time < t) return false;
            var r = ClosePosition(p);
            if (r.IsSuccessful) { Print("{0} : {1} #{2} fermée", why, p.SymbolName, p.Id); return true; }
            int n; _clFails.TryGetValue(p.Id, out n); n++; _clFails[p.Id] = n;
            _clWait[p.Id] = Server.Time.AddSeconds(Math.Min(300, 5 * Math.Pow(2, n - 1))); // 5 s, 10 s, 20 s… 5 min max (marché fermé : dès qu'il rouvre)
            Say("cl" + p.Id, "⚠️ " + p.SymbolName + " #" + p.Id + " : fermeture refusée (" + r.Error + "), je réessaie");
            return false;
        }

        // --- d. filet :  TP-regle <montant>/<minuit chez toi, min b36>/<garde-spread en % du stop>
        //        trace :  TP-filet <heure, min b36> <perte totale> <position b36> …   (reste jusqu'au lendemain : une seule fois par jour)
        class Rule { public double Net, Spr; public long Day0; public int Id; }

        Rule ReadRule()
        {
            Rule best = null;
            foreach (var o in PendingOrders)
            {
                if (o.Comment == null || !o.Comment.StartsWith(RuleTag)) continue;
                var f = o.Comment.Substring(RuleTag.Length).Trim().Split('/');
                long d0;
                if (f.Length < 3 || !B36(f[1], out d0)) continue;
                var c = new Rule { Net = N(f[0]), Spr = N(f[2]), Day0 = d0, Id = o.Id };
                if (double.IsNaN(c.Net) || double.IsNaN(c.Spr)) continue;
                if (best == null || c.Id > best.Id) best = c;
            }
            return best;
        }

        void SafeNet()
        {
            try { Net(); } catch (Exception e) { Say("net", "⚠️ Filet : " + e.Message); }
        }

        void Net()
        {
            var R = ReadRule();
            if (R == null) { _netSec = 0; return; }
            long now = Ms(Server.Time), k = Flr(now / Minute - R.Day0, 1440), start = (R.Day0 + k * 1440) * Minute;
            bool done = _netDay == start;
            var ids = new HashSet<int>(done ? _netIds : new HashSet<int>());
            foreach (var o in PendingOrders.ToList())
            {
                if (o.Comment == null || !o.Comment.StartsWith(NetTag)) continue;
                var w = Words(o.Comment);
                long at, id;
                if (w.Length < 2 || !B36(w[1], out at)) continue;
                var mine = new List<int>();
                for (int i = 3; i < w.Length; i++) if (B36(w[i], out id)) mine.Add((int)id);
                if (at * Minute >= start) { done = true; foreach (var x in mine) ids.Add(x); }
                else if (Positions.Any(q => mine.Contains(q.Id))) foreach (var x in mine) ids.Add(x); // pas encore toutes fermées hier : je finis
                else CancelPendingOrder(o);
            }
            foreach (var p in Positions.Where(q => ids.Contains(q.Id)).ToList()) Close(p, "🛟 Filet");
            if (done || !(R.Net > 0) || !Positions.Any()) { _netSec = 0; return; }
            string key = History.Count() + "|" + start;
            if (key != _netKey)
            {
                _netKey = key; _netSum = 0;
                foreach (var h in History) { long t = Ms(h.ClosingTime); if (t >= start && t <= now) _netSum += h.NetProfit; }
            }
            double tot = _netSum + Positions.Sum(q => q.NetProfit);
            if (tot > -R.Net + 1e-6) { _netSec = 0; return; }
            if (++_netSec < 3) return; // 3 secondes de suite : pas sur un prix d'un instant
            _netSec = 0;
            var all = Positions.ToList();
            _netDay = start; _netIds.Clear();
            foreach (var p in all) _netIds.Add(p.Id);
            NetTrace(now, tot, all.Select(q => To36(q.Id)).ToList());
            Print("🛟 FILET : perte totale du jour {0} (limite {1}). Je ferme les {2} position(s) du compte.", F(tot), F(R.Net), all.Count);
            foreach (var p in all) Close(p, "🛟 Filet");
        }

        void NetTrace(long now, double tot, List<string> ids)
        {
            string head = NetTag + To36(now / Minute) + " " + Math.Round(-tot).ToString(Inv);
            while (ids.Count > 0)
            {
                string t = head;
                while (ids.Count > 0 && t.Length + 1 + ids[0].Length <= 100) { t += " " + ids[0]; ids.RemoveAt(0); }
                if (t == head || !(Symbol.Bid > 0)) return;
                double px = Math.Round(Symbol.Bid * 0.5, Symbol.Digits);
                var r = PlaceLimitOrder(TradeType.Buy, SymbolName, Symbol.VolumeInUnitsMin, px, "TP-filet", Math.Round(px * 0.98, Symbol.Digits), null,
                    ProtectionType.Absolute, Server.Time.AddDays(30), t);
                if (!r.IsSuccessful) { Say("ntr", "⚠️ Trace du filet non posée (" + r.Error + ") : je ferme quand même"); return; }
            }
        }

        // ------------------------------------------------------------------ 6. réserve
        //  TP-place <ligne d'arrêt du jour>,<positions max du jour>,<pause après perte, min>,<pertes d'affilée max>/<minuit chez toi, min b36>/<pause jusqu'à, min b36>/<cid>.<cid>…
        //  (0 = pas de limite pour les trois derniers nombres). Les cid sont dans TON ordre. Valable ce jour-là seulement.
        //  Entrée en réserve : ordre « TP-app <cid> … R<risque> ». Très loin du prix (30 % / 190 %) = en réserve ; ailleurs = armée.
        //  Entrée à un prix : mot « P=<l|s>,<entrée>,<stop>,<objectif ou vide>,<lot>,<mise en réserve, min b36>[,<fin, min b36>] » (l = limite, s = stop ; fin : version 10).
        class Place { public double Lim; public bool Up; public int Max, Row, Id; public long Pause, Day0, Until; public string[] Cids; }
        class Res { public PendingOrder O; public string Cid; public Line L; public bool Stp, Held, Native; public double E, Sl, Tp, Lot, Cost; public long At, End; public int D; }

        static string ResTok(string c)
        {
            if (!IsApp(c)) return null;
            int i = c.LastIndexOf(' ');
            string t = c.Substring(i + 1);
            return t.Length > 1 && t[0] == 'R' && !double.IsNaN(N(t.Substring(1))) ? t.Substring(1) : null;
        }

        static bool IsRes(string c) { return ResTok(c) != null; }

        static bool Held(PendingOrder o, Symbol s)
        {
            double m = (s.Bid + s.Ask) / 2;
            return !(m > 0) || o.TargetPrice < 0.4 * m || o.TargetPrice > 1.7 * m; // prix pas encore reçu : on ne fait rien
        }

        Place ReadPlace()
        {
            Place best = null;
            foreach (var o in PendingOrders)
            {
                if (o.Comment == null || !o.Comment.StartsWith(PlaceTag)) continue;
                var f = o.Comment.Substring(PlaceTag.Length).Trim().Split('/');
                long d0, un;
                if (f.Length < 4 || !B36(f[1], out d0) || !B36(f[2], out un)) continue;
                var v = f[0].Split(',');
                if (v.Length < 4 || !(N(v[0]) > 0)) continue;
                var c = new Place { Lim = N(v[0]), Max = (int)Lg(v[1]), Pause = Lg(v[2]), Row = (int)Lg(v[3]), Day0 = d0, Until = un, Id = o.Id, Up = v.Length > 4 && v[4] == "1", Cids = f[3].Split('.') };
                if (best == null || c.Id > best.Id) best = c; // l'appli pose la nouvelle avant de retirer l'ancienne
            }
            return best;
        }

        Place PlaceToday()
        {
            var p = ReadPlace();
            return p != null && Flr(Ms(Server.Time) / Minute - p.Day0, 1440) == 0 ? p : null;
        }

        // valeur d'un point pour une unité, dans la monnaie du compte
        static double Val(Symbol s) { return s.PipValue / s.PipSize; }

        double Units(double lot, Symbol s) { return s.NormalizeVolumeInUnits(s.QuantityToVolumeInUnits(lot)); }

        Res ReadRes(PendingOrder o)
        {
            var s = o.Symbol;
            var x = new Res { O = o, Cid = Cid(o.Comment), D = o.TradeType == TradeType.Buy ? 1 : -1, Held = Held(o, s) };
            double dist;
            if (LineTok(o.Comment) != null)
            {
                x.L = ParseLine(o.Comment);
                if (x.L == null) return null;
                x.Lot = x.L.Lot;
                dist = x.L.SlD;
            }
            else
            {
                string p, e;
                var kv = Kv(o.Comment);
                if (kv == null || !kv.TryGetValue("P", out p)) return null;
                var f = p.Split(',');
                long at;
                if (f.Length < 6 || !B36(f[5], out at)) return null;
                x.Stp = f[0] == "s";
                x.E = N(f[1]); x.Sl = N(f[2]); x.Tp = N(f[3]); x.Lot = N(f[4]); x.At = at * Minute;
                long end;
                if (f.Length > 6 && B36(f[6], out end)) x.End = end * Minute; // son biseau finit là
                dist = x.D * (x.E - x.Sl);
                if (kv.TryGetValue("x", out e))
                {
                    var a = e.Split(',');
                    x.Native = a.Length >= 5 && a[0] == "t" && N(a[3]) <= 1.0001;
                }
            }
            if (!(dist > 0) || !(x.Lot > 0)) return null;
            double mine = dist * Units(x.Lot, s) * Val(s), app = N(ResTok(o.Comment));
            x.Cost = Math.Max(mine, app);
            if (!(mine > 0) || !(app > 0) || mine > 2 * app + 2 || app > 2 * mine + 2)
            {
                Say("rv" + x.Cid, "⚠️ Réserve " + o.SymbolName + " : je compte un risque de " + F(mine) + ", l'appli de " + F(app) + ". Trop différent, je n'arme pas.");
                x.Cost = double.NaN;
            }
            return x;
        }

        void SafeReserve()
        {
            try { Reserve(); } catch (Exception e) { Say("res", "⚠️ Réserve : " + e.Message); }
        }

        void Reserve()
        {
            _deny.Clear();
            var all = new List<Res>();
            foreach (var o in PendingOrders.Where(q => IsRes(q.Comment)).ToList())
            {
                Subscribe(o.SymbolName);
                if (In(Cid(o.Comment))) { if (!Waiting(o)) Cancel(o, "déjà entré"); continue; } // jamais deux entrées pour un plan
                var x = ReadRes(o);
                if (x == null) { Say("rp" + o.Id, "⚠️ " + o.SymbolName + " #" + o.Id + " : réserve illisible, je n'y touche pas"); continue; }
                if (x.End > 0 && Ms(Server.Time) > x.End) { if (!Waiting(o)) Cancel(o, "⌛ son biseau est fini"); continue; } // cTrader l'a normalement déjà retirée à l'heure
                all.Add(x);
                if (x.Held && x.L == null && Beyond(x)) _gone.Add(x.Cid);
            }
            if (all.Count == 0) return;
            var P = PlaceToday();
            if (P == null) return; // pas d'autorisation pour aujourd'hui : rien ne bouge
            long now = Ms(Server.Time), start = (P.Day0) * Minute;
            Totals(start, now);
            double wait, eur = 0;
            int nWait;
            string unk = null;
            foreach (var p in Positions)
            {
                if (!p.StopLoss.HasValue) { unk = "une position sans stop"; continue; }
                double v = (p.TradeType == TradeType.Buy ? 1 : -1) * (p.EntryPrice - p.StopLoss.Value) * p.VolumeInUnits * Val(p.Symbol);
                if (v > 0) eur += v;
            }
            var costs = WaitCosts(out wait, out nWait, ref unk);
            // ligne montée avec les gains du jour (version 11) : ce qui est gardé n'est plus de la place (exNow dans l'appli)
            double kept = 0;
            bool floor = false;
            if (P.Up)
            {
                var cap = ReadCap();
                if (cap == null || !cap.Up || cap.Day0 != P.Day0) { Say("rw", "📦 Réserve en pause : j'attends la règle de ta ligne d'arrêt"); return; }
                Hit();
                if (!double.IsNaN(_dayF))
                {
                    kept = Math.Max(0, Math.Min(cap.Lim, cap.Lim - (_dayS - _resPart - _dayF)) - _resLoss - Math.Max(0, -cap.Away));
                    floor = _dayS <= _dayF + 0.004;
                }
            }
            double room = P.Lim - _resLoss - kept - eur - wait;
            bool stop = _resLoss >= P.Lim - 0.004 || floor;
            var armed = all.Where(x => !x.Held).OrderByDescending(x => { int i = Array.IndexOf(P.Cids, x.Cid); return i < 0 ? int.MaxValue : i; }).ToList();
            if (stop) { foreach (var x in armed) Hold(x, "ligne d'arrêt touchée"); return; }
            string key = History.Count() + "|" + Positions.Count();
            if (key != _resKey) { _resKey = key; _resAt = Server.Time; }
            if ((Server.Time - _resAt).TotalSeconds < 3) return; // une position vient de s'ouvrir ou de se fermer : les comptes finissent d'arriver
            if (unk == null && -room > Math.Max(1, P.Lim * 0.02) && armed.Count > 0) { Hold(armed[0], "plus assez de place"); return; } // la dernière d'abord, une par seconde
            string why = unk != null ? unk + " : je ne peux pas compter ta place"
                : P.Max > 0 && _resN + nWait >= P.Max ? "ton nombre de positions du jour est atteint"
                : P.Row > 0 && _resRow >= P.Row ? _resRow + " pertes d'affilée"
                : P.Pause > 0 && _resLast > 0 && now < _resLast + P.Pause * Minute ? "pause après une perte"
                : now < P.Until * Minute ? "pause en cours" : null;
            if (why != null) { Say("rw", "📦 Réserve en pause : " + why); return; }
            foreach (var c in P.Cids)
            {
                var x = all.FirstOrDefault(q => q.Held && q.Cid == c);
                if (x == null || double.IsNaN(x.Cost) || Waiting(x.O) || PartnerIn(c) || IsTwin(x.O)) continue;
                if (Math.Max(0, x.Cost - PartnerCost(c, costs)) > room + 0.5) continue; // elle ne tient pas : la suivante, peut-être
                if (Passed(x, now)) { Say("rg" + c, "📦 " + x.O.SymbolName + " : le prix est déjà passé à ton entrée, je ne l'arme pas"); continue; }
                Say("rw", "📦 Réserve : il y a la place");
                Arm(x);
                return; // une à la fois : la suivante se compte avec celle-ci
            }
        }

        bool Waiting(PendingOrder o) { DateTime t; return _ordWait.TryGetValue(o.Id, out t) && Server.Time < t; }

        // le prix a déjà dépassé l'entrée, maintenant
        bool Beyond(Res x)
        {
            var s = x.O.Symbol;
            double px = x.D > 0 ? s.Ask : s.Bid;
            if (!(px > 0)) return false;
            return x.Stp ? x.D * (px - x.E) >= 0 : x.D * (px - x.E) <= 0;
        }

        // … ou depuis la mise en réserve (bougies closes) : ce n'est plus la même situation
        bool Passed(Res x, long now)
        {
            if (_gone.Contains(x.Cid)) return true;
            bool hit;
            if (x.L == null) hit = Beyond(x) || UtBars(x.O.SymbolName, "M5", x.At, now).Any(b => b.T >= x.At && b.L <= x.E && b.H >= x.E);
            else
            {
                var L = x.L;
                var s = x.O.Symbol;
                L.Shut = Shut(x.O.SymbolName, L, now);
                long P = Per(L.Ut);
                var B = UtBars(x.O.SymbolName, L.Ut, L.ArmT, now).Where(b => b.T >= L.ArmT).ToList();
                if (L.Kind != 't')
                {
                    // la cassure se lit comme dans LineStep : clôture de SON unité de temps, bougie en cours à l'armement comprise
                    var cl = UtBars(x.O.SymbolName, L.Ut, L.ArmT, now).Where(b => b.T + P <= now && b.T + P > L.ArmT).ToList();
                    var c = cl.FirstOrDefault(b => L.Side * (b.C - LineAt(L, b.T + P)) > L.Tol); // NaN (hors de la ligne) = faux
                    if (c == null || L.Kind == 'b') hit = c != null;
                    else
                    {
                        // retour (version 8) : la clôture n'est que la première étape ; trop tard si elle a raté, ou si le prix est déjà revenu sur la ligne
                        long T0 = c.T + P, M5 = 5 * Minute;
                        hit = cl.Any(b => b.T + P > T0 && L.Side * (b.C - LineAt(L, b.T + P)) < -L.Tol) || L.Side * (s.Bid - LineAt(L, now)) <= 0
                            || UtBars(x.O.SymbolName, "M5", T0, now).Any(b => b.T >= T0 && L.Side * ((L.Side > 0 ? b.L : b.H) - LineAt(L, b.T + M5 / 2)) <= 0);
                    }
                }
                else if (L.MinN > 0) hit = false; // « dès le Nᵉ passage » : LineStep compte lui-même
                else hit = L.Side * ((L.Side > 0 ? s.Ask : s.Bid) - LineAt(L, now)) <= 0 || B.Any(b => { double v = LineAt(L, b.T + P / 2); return b.L <= v && b.H >= v; });
            }
            if (hit) _gone.Add(x.Cid);
            return hit;
        }

        // pertes, nombre de positions et série du jour : mêmes comptes que l'appli
        void Totals(long start, long now)
        {
            string key = History.Count() + "|" + Positions.Count() + "|" + start;
            if (key == _resSum) return;
            _resSum = key;
            var open = new HashSet<int>(Positions.Select(p => p.Id));
            var day = new HashSet<int>(Positions.Where(p => Ms(p.EntryTime) >= start).Select(p => p.Id));
            var part = new Dictionary<int, double>();
            var sums = new Dictionary<int, Done>();
            foreach (var h in History)
            {
                if (Ms(h.EntryTime) >= start) day.Add(h.PositionId);
                if (open.Contains(h.PositionId)) { double q; part.TryGetValue(h.PositionId, out q); part[h.PositionId] = q + h.NetProfit; continue; }
                Done d;
                if (!sums.TryGetValue(h.PositionId, out d)) { d = new Done(); sums[h.PositionId] = d; }
                d.Net += h.NetProfit;
                d.Last = Math.Max(d.Last, Ms(h.ClosingTime));
            }
            double sum = 0;
            _resRow = 0;
            foreach (var d in sums.Values.Where(x => x.Last >= start && x.Last <= now).OrderBy(x => x.Last))
            {
                sum += d.Net;
                _resRow = d.Net < 0 ? _resRow + 1 : 0;
            }
            _resPart = part.Values.Where(v => v < 0).Sum(v => -v);
            _resLoss = Math.Max(0, -sum) + _resPart; // moitié déjà fermée en perte : perdue
            _resN = day.Count;
            var lost = sums.Values.Where(x => x.Net < 0).ToList();
            _resLast = lost.Count > 0 ? lost.Max(x => x.Last) : 0;
        }

        // ce que perdrait chaque entrée qui attend déjà (la réserve n'en fait pas partie) ; « une seule des deux » = la plus lourde seulement
        Dictionary<string, double> WaitCosts(out double wait, out int n, ref string unk)
        {
            var c = new Dictionary<string, double>();
            wait = 0;
            n = 0;
            foreach (var o in PendingOrders)
            {
                string t = o.Comment ?? "";
                if (o.Label == HbLabel || (t.StartsWith("TP-") && !IsApp(t))) continue; // battement et marques
                var s = o.Symbol;
                if (IsRes(t) && Held(o, s)) continue;
                double v;
                if (LineTok(t) != null && IsApp(t))
                {
                    var L = ParseLine(t);
                    if (L == null) { unk = "un ordre illisible"; continue; }
                    v = L.SlD * RealVol(L, s) * Val(s);
                }
                else
                {
                    if (!o.StopLoss.HasValue) { unk = "un ordre sans stop"; continue; }
                    v = Math.Abs(o.TargetPrice - o.StopLoss.Value) * o.VolumeInUnits * Val(s);
                }
                n++;
                wait += v;
                if (IsApp(t)) c[Cid(t)] = v;
            }
            foreach (var o in PendingOrders)
            {
                if (o.Comment == null || !o.Comment.StartsWith(DuoTag)) continue;
                var w = Words(o.Comment);
                double a, b;
                if (w.Length >= 3 && c.TryGetValue(w[1], out a) && c.TryGetValue(w[2], out b)) wait -= Math.Min(a, b);
            }
            return c;
        }

        double PartnerCost(string cid, Dictionary<string, double> costs)
        {
            double best = 0, v;
            foreach (var o in PendingOrders)
            {
                if (o.Comment == null || !o.Comment.StartsWith(DuoTag)) continue;
                var w = Words(o.Comment);
                if (w.Length < 3 || (w[1] != cid && w[2] != cid)) continue;
                if (costs.TryGetValue(w[1] == cid ? w[2] : w[1], out v)) best = Math.Max(best, v);
            }
            return best;
        }

        void Arm(Res x)
        {
            var o = x.O;
            var s = o.Symbol;
            TradeResult r;
            if (x.L != null)
            {
                double m = (s.Bid + s.Ask) / 2, pk = Math.Round(x.D > 0 ? m * 0.5 : m * 1.5, s.Digits);
                r = Mod(o, pk, Math.Round(pk - x.D * x.L.SlD, s.Digits), null, Dt(x.L.Exp), s.VolumeInUnitsMin, false);
            }
            else
            {
                double? tp = x.Tp > 0 ? x.Tp : (double?)null;
                r = Mod(o, x.E, x.Sl, tp, x.End > 0 ? Dt(x.End) : (DateTime?)null, Units(x.Lot, s), x.Native);
            }
            if (!r.IsSuccessful) { Fail(o, "la place est là, mais cTrader refuse de l'armer : " + r.Error); return; }
            _ordFails.Remove(o.Id);
            Print("📦 {0} #{1} : la place est revenue, je l'arme{2}", o.SymbolName, o.Id, x.L != null ? " sur sa ligne" : " à " + x.E.ToString(Inv));
        }

        void Hold(Res x, string why)
        {
            var o = x.O;
            var s = o.Symbol;
            _deny.Add(x.Cid);
            if (Waiting(o)) return;
            bool low = (x.D > 0) != x.Stp; // achat limite ou vente stop : sous le prix ; achat stop ou vente limite : au-dessus
            double m = (s.Bid + s.Ask) / 2, pk = Math.Round(low ? m * 0.3 : m * 1.9, s.Digits), dist = x.L != null ? x.L.SlD : x.D * (x.E - x.Sl);
            DateTime? exp = x.L != null ? Dt(x.L.Exp) : x.End > 0 ? Dt(x.End) : (DateTime?)null;
            var r = Mod(o, pk, Math.Round(pk - x.D * dist, s.Digits), null, exp, s.VolumeInUnitsMin, false);
            if (r.IsSuccessful) { _ordFails.Remove(o.Id); Print("📦 {0} #{1} : retourne en réserve, {2}", o.SymbolName, o.Id, why); }
            else Fail(o, "à remettre en réserve (" + why + ") mais refusé : " + r.Error);
        }

        // ------------------------------------------------------------------ outils
        static bool IsWhy(string c) { return c != null && c.StartsWith(FolTag) && c.Contains(" F="); }
        static bool IsApp(string c) { return c != null && c.StartsWith(AppTag); }

        static Dictionary<string, string> Kv(string c)
        {
            if (!IsApp(c)) return null;
            var d = new Dictionary<string, string>();
            foreach (var t in c.Split(' '))
            {
                int i = t.IndexOf('=');
                if (i > 0) d[t.Substring(0, i)] = t.Substring(i + 1);
            }
            return d;
        }

        static double N(string s)
        {
            double v;
            return double.TryParse(s, NumberStyles.Float, Inv, out v) ? v : double.NaN;
        }

        static long Lg(string s)
        {
            double v = N(s);
            return double.IsNaN(v) || double.IsInfinity(v) ? 0 : (long)Math.Round(v);
        }

        static string F(double v) { return v.ToString("0.##", Inv); }
        static long Ms(DateTime t) { return (long)(t - Epoch).TotalMilliseconds; }
        static DateTime Dt(long ms) { return Epoch.AddMilliseconds(ms); }

        // un message par sujet, seulement s'il change (journal lisible, pas de répétition toutes les 15 s)
        void Say(string key, string msg)
        {
            string prev;
            if (_said.TryGetValue(key, out prev) && prev == msg) return;
            _said[key] = msg;
            Print(msg);
        }
    }
}
