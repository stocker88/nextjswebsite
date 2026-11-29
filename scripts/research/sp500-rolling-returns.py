"""Reproduce research from Shiller's monthly workbook. Requires xlrd.
Usage: python scripts/research/sp500-rolling-returns.py /path/to/ie_data.xls
The fixed December 2025 cutoff excludes preliminary 2026 inputs.
"""
import csv, hashlib, json, math, pathlib, statistics, sys
import xlrd
root = pathlib.Path(__file__).resolve().parents[2]
source = pathlib.Path(sys.argv[1])
sheet = xlrd.open_workbook(source).sheet_by_name('Data')
rows = []
for i in range(8, sheet.nrows):
    r = sheet.row_values(i)
    if not isinstance(r[0], (int, float)) or r[0] > 2025.12: continue
    year = int(r[0]); month = round((r[0]-year)*100)
    assert 1 <= month <= 12 and all(isinstance(r[j], (int,float)) and r[j]>0 for j in [1,2,4,7,8,9])
    rows.append(dict(date=f'{year}-{month:02}', serial=year*12+month, price=r[1], dividend=r[2], cpi=r[4], real=r[9], total=r[9]*r[4], real_price=r[7], real_dividend=r[8]))
assert rows[0]['date']=='1871-01' and rows[-1]['date']=='2025-12'
for a,b in zip(rows,rows[1:]):
    assert b['serial']==a['serial']+1
    assert math.isclose(a['real']*(b['real_price']+b['real_dividend']/12)/a['real_price'], b['real'], rel_tol=1e-10)
windows=[]
def analyze(sample, group):
    result=[]
    for years in [5,10,20,30]:
        record={'years':years,'count':len(sample)-years*12}
        for kind in ['price','total','real']:
            values=[]
            for i in range(years*12,len(sample)):
                a,b=sample[i-years*12],sample[i]; total=b[kind]/a[kind]-1
                value=dict(start=a['date'],end=b['date'],cumulative=total,annualized=(1+total)**(1/years)-1)
                values.append(value)
                windows.append(dict(sample=group,years=years,return_type=kind,**value))
            record[kind]={'losses':sum(v['cumulative']<0 for v in values),'worst':min(values,key=lambda v:v['cumulative']),'best':max(values,key=lambda v:v['cumulative']),'medianAnnualized':statistics.median(v['annualized'] for v in values)}
        result.append(record)
    return result
output={'source':'https://shillerdata.com/','workbookSha256':hashlib.sha256(source.read_bytes()).hexdigest(),'retrieved':'2026-11-29','firstMonth':rows[0]['date'],'lastMonth':rows[-1]['date'],'longHistory':analyze(rows,'1871 onward'),'sinceLaunch':analyze([r for r in rows if r['date']>='1957-03'],'March 1957 onward')}
(root/'data/editorial/sp500-rolling-returns.json').write_text(json.dumps(output,indent=2)+'\n')
with (root/'data/editorial/sp500-monthly-inputs.csv').open('w') as f:
    writer=csv.DictWriter(f,fieldnames=rows[0].keys(),lineterminator="\n");writer.writeheader();writer.writerows(rows)
with (root/'public/downloads/sp500-rolling-returns.csv').open('w') as f:
    writer=csv.DictWriter(f,fieldnames=windows[0].keys(),lineterminator="\n");writer.writeheader();writer.writerows(windows)
print(json.dumps(output,indent=2))
