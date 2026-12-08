import json
from pathlib import Path
source='https://goduke.com/documents/download/2026/11/3/Duke_MBB_vs._Army_West_Point_Box_Score.PDF'
rows='''30|Joaquim Boumtje Boumtje|18:59|4-8|1-4|6-6|0|7|0|15|0|0|1|3|27
21|Patrick Ngongba II|24:00|3-6|0-1|4-6|5|2|3|10|1|2|1|1|27
2|Cayden Boozer|19:38|3-7|1-2|2-4|1|2|1|9|3|0|1|0|24
7|Dame Sarr|21:25|5-5|0-0|6-6|1|3|0|16|3|3|2|0|27
13|John Blackwell|23:38|1-6|1-5|0-0|1|0|2|3|1|4|0|0|30
1|Caleb Foster|19:39|2-6|0-3|0-0|0|1|2|4|0|0|0|0|6
3|Deron Rippey Jr.|20:22|2-4|1-3|2-2|1|1|1|7|4|1|2|0|10
5|Sebastian Wilkins|19:10|2-4|0-1|2-2|1|1|2|6|1|2|4|0|7
8|Drew Scharnowski|08:24|2-2|0-0|0-0|1|1|1|4|1|1|1|0|5
12|Bryson Howard|10:05|2-5|0-2|0-0|1|0|0|4|0|0|2|0|3
14|Cameron Williams|10:49|2-4|0-1|0-0|1|2|1|4|0|0|2|0|2
15|Maxime Meyer|03:51|1-2|0-0|0-0|1|0|1|2|0|0|0|2|2'''
sec=lambda s: int(s.split(':')[0])*60+int(s.split(':')[1])
players=[]; names={}
for i,r in enumerate(rows.splitlines()):
 n,name,m,fg,tp,ft,*stats=r.split('|'); names[n]=name
 p=dict(zip(['orb','drb','pf','pts','ast','to','stl','blk','pm'],map(int,stats))); p.update(id=name,name=name,sec=sec(m),fg=fg,three=tp,ft=ft,starter=i<5); p['reb']=p['orb']+p['drb']; players.append(p)
# Official rotation boundary clocks; one row spans halftime; clocks differ by a second from printed duration because of source rounding.
st='''2 7 13 21 30|1 15:58|12|0
1 3 5 7 21|1 13:01|4|4
1 3 5 8 13|1 11:30|2|2
2 8 12 13 30|1 09:23|3|3
2 12 13 21 30|1 08:11|1|2
2 7 13 21 30|1 07:25|2|0
2 5 7 13 21|1 05:19|2|5
1 3 5 7 21|1 02:44|3|0
1 3 5 13 21|1 01:48|4|0
1 3 5 13 30|1 00:57|0|2
2 7 13 21 30|2 15:52|11|3
2 5 13 14 21|2 15:09|0|3
2 5 8 13 14|2 15:05|0|0
1 3 5 8 14|2 12:32|3|6
1 3 5 7 21|2 12:25|2|1
1 3 7 21 30|2 11:01|3|4
2 7 13 21 30|2 08:55|7|2
2 7 8 13 30|2 08:39|1|1
2 5 8 13 30|2 07:29|6|2
3 5 8 13 14|2 06:46|4|0
1 3 5 12 14|2 03:51|4|2
1 3 12 14 15|2 00:00|10|8'''
stints=[]; t=0; timeline=[[0,0,0]]; a=b=0
for r in st.splitlines():
 ids,end,d,o=r.split('|'); half,clock=end.split(); e=int(half)*1200-sec(clock); d,o=int(d),int(o); stints.append(dict(start=t,end=e,ids=sorted(names[x] for x in ids.split()),forPts=d,against=o)); t=e;a+=d;b+=o;timeline.append([t,a,b])
print('score',a,b,'time',t,'pm',sum(p['pm'] for p in players),'minutes',sum(p['sec'] for p in players))
for p in players:
 ss=[s for s in stints if p['id'] in s['ids']]; print(p['id'],sum(s['forPts']-s['against'] for s in ss),p['pm'],sum(s['end']-s['start'] for s in ss)-p['sec'])
# All scoring events, in official play-by-play order (same-clock free throws retained).
flow=[(1,"19:55 2-0;18:59 4-0;18:29 6-0;17:51 8-0;17:36 10-0;16:09 12-0;15:34 12-1;15:34 12-2;15:19 14-2;14:29 16-2;14:11 16-4;12:32 17-4;12:32 18-4;11:46 18-6;10:45 18-9;09:51 20-9;09:23 21-9;09:23 22-9;08:58 22-11;07:57 23-11;07:57 24-11;07:25 25-11;07:25 26-11;06:48 26-14;06:04 26-16;05:02 28-16;04:59 29-16;02:20 31-16;01:49 33-16;01:39 33-18"),(2,"19:50 35-18;19:21 37-18;18:04 38-18;18:04 39-18;17:30 41-18;16:54 44-18;16:17 44-21;15:24 44-24;13:56 44-27;13:19 44-30;13:00 47-30;12:32 47-31;12:25 49-31;12:25 50-31;11:43 50-33;11:32 51-33;11:32 52-33;11:20 52-35;10:47 53-35;10:47 54-35;10:42 54-37;10:02 55-37;10:02 56-37;09:14 59-37;08:55 59-38;08:39 60-38;08:39 61-38;08:16 63-38;08:08 63-40;08:01 66-40;07:15 68-40;06:54 70-40;06:07 70-42;04:53 72-42;04:22 74-42;03:28 74-43;03:28 74-44;03:01 76-44;02:51 76-47;02:35 77-47;02:35 78-47;02:09 80-47;01:37 82-47;00:50 84-47;00:32 84-50")]
timeline=[[0,0,0]]
for half,events in flow:
 for event in events.split(';'):
  clock,score=event.split(); timeline.append([half*1200-sec(clock),*map(int,score.split('-'))])
timeline.append([2400,84,50])
games=[dict(id='401909562',date='2026-11-02',opp='Army',duke=84,oppScore=50,duration=2400,players=players,stints=stints,timeline=timeline,resolution='scoring-event',source=source,quality='official',team={'fg':'29-59','three':'4-22','ft':'22-26','reb':37,'orb':14,'ast':14,'to':13,'stl':16,'blk':6,'pf':14,'paint':50,'bench':31,'fastBreak':25,'secondChance':20,'offTurnovers':29},opponent={'fg':'18-52','three':'8-30','ft':'6-9','orb':10,'to':24},notes=['Official rotation clocks rounded to seconds; displayed box minutes can differ by one second.','Chart uses official scoring events; same-clock substitutions follow the separate official rotations report.'])]
for d,o,a,b in [('11-05','Coastal Carolina',113,52),('11-10','Michigan State',73,79),('11-13','SIUE',90,47),('11-17','Illinois',78,99),('11-21','Washington State',78,74),('11-25','UConn',77,63),('12-01','Florida',74,63),('12-04','Harvard',78,46)]:
 games.append(dict(id='seed-'+d,date='2026-'+d,opp=o,duke=a,oppScore=b,source='https://goduke.com/sports/mbball/schedule/',quality='score-only'))
data={'season':2027,'asOf':'2026-12-08','games':games}
Path('site/data.js').write_text('globalThis.DUKE_DATA='+json.dumps(data,separators=(',',':'))+';\n')
