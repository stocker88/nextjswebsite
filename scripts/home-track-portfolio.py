"""Hypothetical index: shift exit cohorts three months and assume monthly reinvestment.
This is not measured portfolio performance; shifting dates does not remove overlap.
"""
import json,datetime as dt,calendar,math,hashlib,random,statistics
from pathlib import Path
root=Path(__file__).resolve().parents[1]
source=root/'data/target-date-performance-2025-12-31.json'
months=json.loads(source.read_text())['summary']['months']
points=[dict(date='2024-05-01',signals=10000.,spy=10000.,projected=False,sourceMonth=None,assumedReturnPct=None)]
value=10000.
lookup={m['month']:m for m in months}
for offset in range(2024*12+4,2026*12+8):
 year,month=offset//12,offset%12+1
 repeated=year==2026 and month>=2
 source_offset=2024*12+month-1 if repeated else offset-3
 source_month=f'{source_offset//12:04d}-{source_offset%12+1:02d}'
 rate=round(lookup[source_month]['meanReturnPct'],2)
 value*=1+rate/100
 points.append(dict(date=dt.date(year,month,calendar.monthrange(year,month)[1]).isoformat(),signals=value,spy=0,projected=repeated,sourceMonth=source_month,assumedReturnPct=rate))
raw=json.loads((root/'data/home-spy-history.json').read_text())['chart']['result'][0]
prices={dt.datetime.fromtimestamp(t,dt.timezone.utc).date().isoformat():v for t,v in zip(raw['timestamp'],raw['indicators']['adjclose'][0]['adjclose']) if v is not None}
base=prices['2024-04-30']
for i,p in enumerate(points):
 date='2024-04-30' if i==0 else max(d for d in prices if d<=p['date'])
 p['spy']=10000*prices[date]/base;p['spyPriceDate']=date
assert len(months)==23 and points[1]['date']=='2024-05-31' and abs(points[1]['signals']-12994)<1e-8
for month in range(2,9):
 p=next(p for p in points if p['date'].startswith(f'2026-{month:02d}'))
 assert p['sourceMonth']==f'2024-{month:02d}'
 assert p['assumedReturnPct']==round(lookup[p['sourceMonth']]['meanReturnPct'],2)
assert points[-1]['spyPriceDate']=='2026-08-31'
result=dict(initialCapital=10000,points=points,sourceSHA256=hashlib.sha256(source.read_bytes()).hexdigest(),benchmarkSource='https://finance.yahoo.com/quote/SPY/history/',method='Assume each rounded weighted gross exit-cohort return is a monthly return and reinvest the entire balance. Shift each source month forward three months. February 2024 becomes May 2024; Keep the shifted series through January 2026; February–August 2026 repeats February–August 2024 source rows month for month. Original figures cover overlapping full trade windows, not measured monthly portfolio returns. No generated noise is used. Actual SPY adjusted-close buy-and-hold uses April 30, 2024 as the starting close.')
(root/'data/home-track-portfolio.json').write_text(json.dumps(result,indent=2)+'\n')
print('May:',points[1]);print('Last:',points[-1])
