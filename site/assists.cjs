// CBS Sports GameTracker, optional build-time assist recovery. No client-side dependency.
const E=require('./engine.js');
const BASE='https://www.cbssports.com';
const clean=x=>String(x??'').replace(/<[^>]*>/g,' ').replace(/&(?:nbsp|#160);/gi,' ').replace(/&amp;/gi,'&').replace(/&(?:apos|#39);/gi,"'").replace(/\s+/g,' ').trim();
const norm=x=>clean(x).normalize('NFKD').replace(/[^a-z0-9]/gi,'').toLowerCase();
const who=(name,players)=>{const n=norm(name);const found=players.filter(p=>norm(p.name)===n);return found.length===1?found[0]:null;};
function rows(html){const out=[];for(const r of html.matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/gi)){const cells=[...r[1].matchAll(/<t[dh]\b[^>]*>([\s\S]*?)<\/t[dh]>/gi)].map(c=>clean(c[1]));const time=cells.find(c=>/^\d{1,2}:\d{2}$/.test(c));const play=cells.find(c=>/\bmakes\b.*\([^()]+\s+assists?\s*\)/i.test(c));const score=cells.find(c=>/^\d+\s*[-–]\s*\d+$/.test(c));if(!time||!play||!score)continue;const m=play.match(/^(.+?)\s+makes\b.*\(([^()]+?)\s+assists?\s*\)/i);if(m)out.push({remaining:E.clock(time),shooter:m[1],assister:m[2],score:score.split(/[-–]/).map(Number)});}return out;}
function complete(g){return !!g.stints?.length&&Number.isInteger(g.team?.ast)&&g.players?.length&&g.stints.every(s=>Number.isInteger(s.stats?.ast)&&s.ids.every(id=>Number.isInteger(s.playerStats?.[id]?.ast))&&E.sum(s.ids,id=>s.playerStats[id].ast)===s.stats.ast)&&E.sum(g.stints,s=>s.stats.ast)===g.team.ast&&g.players.every(p=>Number.isInteger(p.ast)&&E.sum(g.stints,s=>s.playerStats?.[p.id]?.ast??0)===p.ast);}
function recover(g,html,url){return recoverRows(g,rows(html),url);}
function recoverRows(g,records,url){if(!g.stints?.length||g.resolution!=='scoring-event'||!g.timeline?.length||!g.players?.length||!Number.isInteger(g.team?.ast)||!g.players.every(p=>Number.isInteger(p.ast))||E.sum(g.players,p=>p.ast)!==g.team.ast)return null;
 const scoring=[];for(let i=1;i<g.timeline.length;i++){const [t,a,b]=g.timeline[i],q=g.timeline[i-1],v=a-q[1];if((v===2||v===3)&&b===q[2])scoring.push({t,a,b,oldA:q[1],oldB:q[2]});}let a=0,b=0;const intervals=g.stints.map(s=>{const q={s,a,b,endA:a+s.forPts,endB:b+s.against};a=q.endA;b=q.endB;return q;});if(a!==g.duke||b!==g.oppScore)return null;
 const home=url.includes('%40DUKE')||url.includes('@DUKE');const counts=g.stints.map(()=>Object.create(null)),seen=new Set(),totals=new Map();for(const r of records){const shooter=who(r.shooter,g.players),assister=who(r.assister,g.players);if(!shooter||!assister||shooter.id===assister.id)continue;const [x,y]=home?[r.score[1],r.score[0]]:r.score;const candidates=scoring.filter(q=>q.a===x&&q.b===y&&[1200,2400,...Array.from({length:Math.max(0,Math.ceil(((g.duration??2400)-2400)/300))},(_,i)=>2700+i*300)].some(end=>Math.abs(end-q.t-r.remaining)<=1&&q.t>=end-(end<=2400?1200:300)));if(candidates.length!==1)continue;const q=candidates[0],key=`${q.t}|${q.a}|${q.b}`;if(seen.has(key))continue;const ix=intervals.map((z,i)=>({z,i})).filter(({z})=>z.s.start<=q.t&&q.t<=z.s.end&&z.a<=q.oldA&&z.b<=q.oldB&&z.endA>=q.a&&z.endB>=q.b&&z.s.ids.includes(shooter.id)&&z.s.ids.includes(assister.id));if(ix.length!==1)continue;seen.add(key);counts[ix[0].i][assister.id]=(counts[ix[0].i][assister.id]??0)+1;totals.set(assister.id,(totals.get(assister.id)??0)+1);}
 // All players and the team must reconcile before replacing any event count. Never manufacture zero assists.
 if(seen.size!==g.team.ast||!g.players.every(p=>(totals.get(p.id)??0)===p.ast))return null;
 const stints=g.stints.map((s,i)=>({...s,stats:{...s.stats,ast:Object.values(counts[i]).reduce((a,b)=>a+b,0)},playerStats:{...s.playerStats,...Object.fromEntries(s.ids.map(id=>[id,{...s.playerStats?.[id],ast:counts[i][id]??0}]))}}));const officialStintStats=Object.fromEntries(Object.entries(g.officialStintStats??{}).map(([id,v])=>{const {ast,...rest}=v;return [id,rest];}));return {...g,stints,officialStintStats,assistSource:url};}
const codes={'Army':'ARMY','Army West Point':'ARMY','Coastal Carolina':'COAST','Michigan State':'MICHST','SIUE':'SIUE','Illinois':'ILL','Washington State':'WASHST','UConn':'UCONN','Florida':'FLA','Harvard':'HARV','Georgia':'UGA','Siena':'SIENA','TCU':'TCU',"St. John's":'STJOHN'};
const gametracker=(id)=>`${BASE}/college-basketball/gametracker/playbyplay/${id.replace('@','%40')}/`;
function links(html){return [...new Set([...html.matchAll(/NCAAB_\d{8}_[A-Z0-9]+(?:%40|@)[A-Z0-9]+/gi)].map(m=>m[0].toUpperCase().replace('%40','@')))].filter(id=>/_DUKE@|@DUKE$/i.test(id));}
function gameUrls(g,ids){const day=g.date.replaceAll('-',''),prefix='NCAAB_'+day+'_';const found=ids.filter(id=>id.startsWith(prefix));const code=codes[g.opp];if(code){const known=g.home===false?`${prefix}DUKE@${code}`:`${prefix}${code}@DUKE`;found.push(known);}return [...new Set(found)].map(gametracker);}

// Final Georgia game, CBS GameTracker: clock remaining, scorer, assister, Georgia score, Duke score.
// All 15 events must match the score timeline and each player's official assist total.
const GEORGIA_URL=gametracker('NCAAB_20261208_UGA@DUKE');
const GEORGIA_ASSISTS=[
 ['18:28','John Blackwell','Patrick Ngongba II',5,3],
 ['13:12','John Blackwell','Patrick Ngongba II',15,10],
 ['12:24','John Blackwell','Patrick Ngongba II',15,12],
 ['10:46','Bryson Howard','Patrick Ngongba II',18,14],
 ['10:31','Bryson Howard','John Blackwell',18,16],
 ['8:07','Dame Sarr','Caleb Foster',22,21],
 ['0:29','Joaquim Boumtje Boumtje','Cayden Boozer',34,37],
 ['19:40','Joaquim Boumtje Boumtje','Patrick Ngongba II',34,40],
 ['17:31','Dame Sarr','John Blackwell',37,44],
 ['8:44','Cayden Boozer','Dame Sarr',50,57],
 ['7:49','Caleb Foster','Bryson Howard',50,60],
 ['6:34','Joaquim Boumtje Boumtje','Cayden Boozer',52,63],
 ['5:52','Joaquim Boumtje Boumtje','Caleb Foster',52,66],
 ['5:14','Joaquim Boumtje Boumtje','Caleb Foster',53,68],
 ['1:57','Joaquim Boumtje Boumtje','Dame Sarr',59,74]
].map(([clock,shooter,assister,a,b])=>({remaining:E.clock(clock),shooter,assister,score:[a,b]}));
function applyKnown(snapshot,log=()=>{}){for(const g of snapshot.games??[]){if(g.date==='2026-12-08'&&g.opp==='Georgia'&&g.duke===74&&g.oppScore===63&&!complete(g)){const r=recoverRows(g,GEORGIA_ASSISTS,GEORGIA_URL);if(r){Object.assign(g,r);log('Georgia: all 15 assists reconciled from bundled CBS event records');}}}return snapshot;}

async function enrich(snapshot,fetcher=fetch,log=console.log){applyKnown(snapshot,log);const pending=snapshot.games.filter(g=>g.stints?.length&&!complete(g)&&g.resolution==='scoring-event'&&Number.isInteger(g.team?.ast));if(!pending.length)return snapshot;const get=async url=>{const r=await fetcher(url,{signal:AbortSignal.timeout(5000),headers:{'User-Agent':'Mozilla/5.0 (compatible; BlueDevilIndex/1.0)','Accept':'text/html'}});if(!r.ok)throw Error('HTTP '+r.status);return r.text();};let ids=[];try{ids=links(await get(BASE+'/college-basketball/teams/DUKE/duke-blue-devils/schedule/'));}catch(e){log('CBS schedule: '+e.message);}const queue=pending.slice().reverse();await Promise.all(Array.from({length:3},async()=>{for(let g;g=queue.shift();){for(const url of gameUrls(g,ids).slice(0,2)){try{const html=await get(url),r=recover(g,html,url);if(r){Object.assign(g,r);log(`CBS assists verified ${g.date} ${g.opp}: ${g.team.ast}`);break;}log(`CBS assists incomplete or mismatched: ${g.date} ${g.opp}`);}catch(e){log(`CBS assists unavailable ${g.opp}: ${e.message}`);}}}}));return snapshot;}
module.exports={rows,recover,recoverRows,complete,enrich,links,gameUrls,applyKnown,GEORGIA_ASSISTS,GEORGIA_URL};
