/* Les fichiers de beta/js partagent les mêmes noms : un nom déclaré deux fois au premier niveau = le second efface le premier, sans erreur. */
const fs = require('fs'), path = require('path'), D = path.join(__dirname, '../beta/js'), vu = {}; let ko = 0;
for (const f of fs.readdirSync(D).filter(f => f.endsWith('.js')).sort()) for (const l of fs.readFileSync(path.join(D, f), 'utf8').split('\n')) {
  const noms = []; let m;
  if ((m = l.match(/^(?:async )?function\*? (\w+)/))) noms.push(m[1]);
  if ((m = l.match(/^(?:var|let|const) (.*)/))) { let s = m[1], p = 0, q = null, cur = ''; const parts = []; for (const c of s) { if (q) { if (c === q) q = null; } else if (`'"\``.includes(c)) q = c; else if ('([{'.includes(c)) p++; else if (')]}'.includes(c)) p--; else if (c === ';' && !p) break; else if (c === ',' && !p) { parts.push(cur); cur = ''; continue; } cur += c; } parts.push(cur); parts.forEach(x => { const n = x.trim().match(/^(\w+)\s*(=|$)/); if (n) noms.push(n[1]); }); }
  for (const n of noms) { if (vu[n]) { ko++; console.log('ECHEC', n, ':', vu[n], 'et', f); } else vu[n] = f; }
}
console.log(ko ? 'ECHEC' : 'OK  ', Object.keys(vu).length, 'noms partagés, déclarés une seule fois'); process.exit(ko ? 1 : 0);
