// SIDEARM's public school box-score payload contains the full period-by-period event log.
// Build-time only, no browser library or external dependency. Never eval scripts.
const E=require('./engine.js');
const DUKE='https://goduke.com/sports/mens-basketball/stats/2026-27/texas-tech/boxscore/24893';
const TECH='https://texastech.com/sports/mens-basketball/stats/2026-27/no-6-duke/boxscore/21861';
const norm=x=>String(x??'').normalize('NFKD').replace(/[^a-z0-9]/gi,'').toLowerCase();
function rootFromHTML(html,g){
 const m=html.match(/<script\b[^>]*\bid=["']__NUXT_DATA__["'][^>]*>([\s\S]*?)<\/script>/i);
 if(!m)throw Error('No SIDEARM structured box score');
 const a=JSON.parse(m[1]);if(!Array.isArray(a))throw Error('Unsupported SIDEARM payload');
 // Only decode the match's basketball payload, not the entire Nuxt state.
 const decode=(i,depth=0)=>{if(!Number.isInteger(i)||i<0)return null;if(i>=a.length||depth>30)throw Error('Invalid SIDEARM payload reference');const v=a[i];return Array.isArray(v)?v.map(x=>decode(x,depth+1)):v&&typeof v==='object'?Object.fromEntries(Object.entries(v).map(([k,x])=>[k,decode(x,depth+1)])):v;};
 const candidates=a.filter(x=>x&&typeof x==='object'&&'periodsWithPlays' in x&&'homeTeam' in x&&'visitingTeam' in x&&'gameDate' in x);
 for(const x of candidates){const r=decode(a.indexOf(x));try{identity(r,g);return r;}catch{}}
 throw Error('Matching SIDEARM game not found');
}
function identity(r,g){
 const date=String(r.gameDate??'').match(/^(\d{1,2})\/(\d{1,2})\/(\d{2}|\d{4})$/);
 const iso=date&&[(date[3].length===2?'20':'')+date[3],date[1].padStart(2,'0'),date[2].padStart(2,'0')].join('-');
 if(iso!==g.date||r.itsWomens===true)throw Error('SIDEARM date or sport mismatch');
 const d=r.homeTeam?.name==='Duke'?r.homeTeam:r.visitingTeam?.name==='Duke'?r.visitingTeam:null,o=d===r.homeTeam?r.visitingTeam:r.homeTeam;
 if(!d||!o||norm(o.name)!==norm(g.opp)||Number(d.scoreSummary?.score)!==g.duke||Number(o.scoreSummary?.score)!==g.oppScore)throw Error('SIDEARM opponent or final mismatch');
 return {d,o,home:d===r.homeTeam};
}
const fields={PTS:'totalPointsScored',REB:'totalRebounds',AST:'assists',TO:'turnovers',STL:'steals',BLK:'blockedShots',OREB:'offensiveRebounds',DREB:'defensiveRebounds',PF:'personalFouls'};
const shots={FG:['totalFieldGoalsMade','totalFieldGoalsAttempted'],'3PT':['threePointFieldGoalsMade','threePointFieldGoalsAttempted'],FT:['freeThrowsMade','freeThrowsAttempted']};
const statNames={fg:'fieldGoalsMade-fieldGoalsAttempted',three:'threePointFieldGoalsMade-threePointFieldGoalsAttempted',ft:'freeThrowsMade-freeThrowsAttempted',reb:'totalRebounds',orb:'offensiveRebounds',drb:'defensiveRebounds',ast:'assists',to:'turnovers',stl:'steals',blk:'blocks',pf:'personalFouls'};
const oldName=(s)=>{const a=String(s).split(',');return a.length===2?a[1].trim()+' '+a[0].trim():s;};
function transform(r,g){
 const {d,o,home}=identity(r,g),teams=[d,o],teamId=t=>t===d?'150':'sidearm-opp',rosters=new Map(),boxes=[],totals=[];
 for(const t of teams){
  const id=teamId(t),roster=new Map(),old=t===d?g.players:g.opponentPlayers,athletes=[];
  for(const p of t.players??[]){
   if(p.uniform==='TM'||Number(p.gamePlayed)!==1)continue;
   let name=p.playerFirstLastName||oldName(p.name),prev=old?.find(q=>norm(q.name)===norm(name));if(prev)name=prev.name;
   const aid=id+':'+p.uniform,st=p.stats??{},min=Number(st.minutesPlayed),sec=Number(st.secondsPlayed);
   if(!Number.isInteger(min)||min<0)throw Error('Invalid SIDEARM minutes');
   const minute=Number.isInteger(sec)&&sec>=0&&sec<60&&sec!==0?min+':'+String(sec).padStart(2,'0'):String(min);
   const nums=Object.values(fields).map(k=>st[k]),splits=Object.values(shots).map(([m,a])=>st[m]+'-'+st[a]);
   if(nums.some(v=>v==null||!/^\d+$/.test(String(v)))||splits.some(v=>!/^\d+-\d+$/.test(v)))throw Error('Missing SIDEARM box data');
   if(roster.has(String(p.uniform)))throw Error('Duplicate uniform');
   roster.set(String(p.uniform),{aid,name,check:p.checkName});athletes.push({athlete:{id:aid,displayName:name},starter:Number(p.gameStarted)===1,stats:[minute,...nums,...splits]});
  }
  if(athletes.filter(p=>p.starter).length!==5)throw Error('SIDEARM starters missing');
  rosters.set(t.id,roster);boxes.push({team:{id},statistics:[{labels:['MIN',...Object.keys(fields),...Object.keys(shots)],athletes}]});
  const st=t.totals?.stats??{},stats=[...Object.entries(shots).map(([k,[m,a]])=>({name:statNames[{FG:'fg','3PT':'three',FT:'ft'}[k]],displayValue:st[m]+'-'+st[a]})),...Object.entries({reb:'totalRebounds',orb:'offensiveRebounds',drb:'defensiveRebounds',ast:'assists',to:'turnovers',stl:'steals',blk:'blockedShots',pf:'personalFouls'}).map(([k,v])=>({name:statNames[k],displayValue:st[v]}))];
  for(const [k,v] of Object.entries({pointsInThePaint:'pointsInThePaint',fastBreakPoints:'fastbreakPoints',secondChancePoints:'secondChancePoints',pointsOffTurnovers:'pointsOffTurnovers',benchPoints:'benchPoints'}))if(t.totals?.special?.[v]!=null)stats.push({name:k,displayValue:t.totals.special[v]});
  totals.push({team:{id},statistics:stats});
 }
 let hs=0,vs=0,plays=[],seq=0;
 const periods=r.periodsWithPlays;if(!Array.isArray(periods)||periods.length<2)throw Error('Missing SIDEARM periods');
 for(let i=0;i<periods.length;i++){
  const per=periods[i];if(Number(per.number)!==i+1||!per.plays?.length)throw Error('Missing SIDEARM period events');
  for(const e of per.plays){
   if(!/^\d{1,2}:\d{2}$/.test(String(e.time))||E.clock(e.time)<0||E.clock(e.time)>(i<2?1200:300))throw Error('Invalid SIDEARM clock');
   const t=teams.find(t=>t.id===e.teamId);if(!t)throw Error('Unknown SIDEARM team');
   const id=teamId(t),p=rosters.get(t.id).get(String(e.uniform)),action=String(e.action).toUpperCase(),type=String(e.type).toUpperCase();
   if(p&&e.checkname&&norm(p.check)!==norm(e.checkname))throw Error('SIDEARM player identity mismatch');
   const player=p?.name??'Team',scoring=action==='GOOD',shot=['GOOD','MISS'].includes(action),val=type==='FT'?1:type==='3PTR'?3:2;
   let text;
   if(action==='SUB'){if(!p||!['IN','OUT'].includes(type))throw Error('Unknown SIDEARM sub');text=player+' subbing '+type.toLowerCase()+' for '+t.name;}
   else if(shot){if(!p)throw Error('Unknown SIDEARM shooter');const desc=({FT:'free throw','3PTR':'three point jumper',LAYUP:'layup',DUNK:'dunk',JUMPER:'jumper',TIPIN:'tip-in',HOOK:'hook shot'})[type]??'field goal';text=player+(scoring?' makes ':' misses ')+desc;}
   else if(action==='REBOUND')text=player+' '+(type==='DEADB'?'Deadball':type==='OFF'?'Offensive':'Defensive')+' Rebound';
   else if(action==='ASSIST')text=player+' Assist';
   else if(action==='STEAL')text=player+' Steal';
   else if(action==='TURNOVER')text=player+' turnover';else if(action==='FOUL')text='Foul on '+player;else text=player+' '+action;
   if(scoring){if(t===r.homeTeam)hs+=val;else vs+=val;if(Number(e.homeScore)!==hs||Number(e.visitingScore)!==vs)throw Error('SIDEARM scoring mismatch');}
   plays.push({id:'sidearm-'+ ++seq,period:{number:i+1},clock:{displayValue:e.time},team:{id},participants:p?[{athlete:{id:p.aid}}]:[],text,type:{text:action==='SUB'?'Substitution':action},scoringPlay:scoring,shootingPlay:shot,pointsAttempted:shot?val:0,scoreValue:scoring?val:0,homeScore:hs,awayScore:vs});
  }
 }
 if((home?hs:vs)!==g.duke||(home?vs:hs)!==g.oppScore)throw Error('SIDEARM final event mismatch');
 return {boxscore:{players:boxes,teams:totals},plays,header:{competitions:[{competitors:[{team:{id:'150'},homeAway:home?'home':'away'}]}]}};
}
function recoverRoot(r,g,url){
 const parsed=E.fromESPN(transform(r,g),g);
 if(!parsed.stints?.length||E.validate(parsed,0).length)throw Error('SIDEARM rotations not reconciled: '+parsed.notes.join('; '));
 // SIDEARM has no shot coordinates or numbered free throws, and generic turnover labels.
 // Preserve ESPN's actual chart and detailed event data when available, never fabricate them.
 const team={...parsed.team},opponent={...parsed.opponent};
 for(const t of [team,opponent])for(const k of ['ftTrips','andOnes','chances','ppChance','chanceStarts','possessions','chanceEstimated','badPass','lostBall','offFoul','shotClock','otherTO'])delete t[k];
 const result={...g,...parsed,venue:g.venue??r.venue?.location,quality:'sidearm-reconciled',rotationSource:url,officialBoxSource:url,team:{...team,...g.team},opponent:{...opponent,...g.opponent},notes:[...(g.notes??[]).filter(n=>!/Rotations withheld|Unrecognized Duke substitution/.test(n)), 'Rotations reconstructed from official school play-by-play; scores and box minutes reconciled.']};
 for(const k of ['shots','shotCoverage','shotSchema','shotZones','shotBreakdown','shotChartPages'])if(g[k]!=null)result[k]=g[k];
 return result;
}
function recover(html,g,url){return recoverRoot(rootFromHTML(html,g),g,url);}
function knownUrls(g){return g.date==='2026-12-21'&&norm(g.opp)==='texastech'&&g.duke===68&&g.oppScore===48?[DUKE,TECH]:[];}
// The verified Texas Tech replay is also available offline, so an API outage cannot
// prevent this already-completed game's rotations from appearing on the next build.
function applyKnown(snapshot,log=()=>{}){
 if(snapshot?.season!==2027)return snapshot;
 const g=snapshot.games.find(g=>knownUrls(g).length);
 if(!g||g.stints?.length)return snapshot;
 try{
  const fs=require('node:fs'),path=require('node:path');
  const html=fs.readFileSync(path.join(__dirname,'../fixtures/texas-tech-duke-sidearm.html'),'utf8');
  const r=recover(html,g,DUKE);Object.assign(g,r);log('Texas Tech: verified official replay restored offline');
 }catch(e){log('Texas Tech offline replay unavailable: '+e.message);}
 return snapshot;
}
module.exports={rootFromHTML,transform,recoverRoot,recover,knownUrls,applyKnown,DUKE,TECH};
