// Fast deployment gate: only unreadable/broken bundles are fatal.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const html=fs.readFileSync('public/index.html','utf8');
assert.ok(html.includes('</html>'),'Incomplete HTML');
const scripts=[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(x=>x[1]);
assert.equal(scripts.length,6,'Missing bundled scripts');
const context=vm.createContext({console,structuredClone});
for(const [i,script] of scripts.entries()){const compiled=new vm.Script(script,{filename:`bundle-${i}.js`});if(i<scripts.length-1)compiled.runInContext(context);}
const {DUKE_DATA,DUKE_ARCHIVE_2026,DukeReports}=context;
assert.ok(DUKE_DATA?.games?.length,'No current games');
assert.ok(DUKE_ARCHIVE_2026?.games?.length,'No historical games');
assert.equal(typeof DukeReports?.report,'function');
const newest=DUKE_DATA.games.slice().sort((a,b)=>b.date.localeCompare(a.date))[0];
for(const [key] of DukeReports.REPORTS){const {svg}=DukeReports.report(newest,key);assert.ok(svg.startsWith('<svg '),`Invalid ${key} report`);}
const n=DUKE_ARCHIVE_2026.games.filter(g=>g.stage==='NCAA Tournament');
if(n.length!==4||n.some(g=>!g.stints?.length||!g.opponentPlayers?.length))console.warn('WARNING: 2026 tournament coverage incomplete; publishing available data.');
console.log('Deployment smoke check passed.');
