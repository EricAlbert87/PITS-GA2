"""Test API sur une base de démonstration neuve. Insère des données de test."""
import json,urllib.request,uuid,pathlib
base='http://localhost:8080/api'
def get(p):
 with urllib.request.urlopen(base+p) as r:return json.load(r)
def post(p,data):
 req=urllib.request.Request(base+p,json.dumps(data).encode(),{'Content-Type':'application/json'})
 with urllib.request.urlopen(req) as r:return json.load(r)
s=get('/state');assert len(s['accounts'])>=2
r=get('/report/2026');assert r['version']=='DEMO-2026-v1';assert any(l['id']=='D03' for l in r['lines'])
t=dict(id='TEST-'+uuid.uuid4().hex,account='QT',date='2026-11-01',symbol='TEST',type='ACHAT',quantity=1,price=10,fee=0,currency='CAD',rate=1,rateDate='2026-11-01',rateSource='test',source='test',note='')
assert post('/import/commit',[t])['imported']==1
assert post('/import/commit',[t])['skipped']==1
req=urllib.request.Request(base+'/transactions/'+t['id']+'?note=test',method='DELETE');urllib.request.urlopen(req).close()
for ext in ['csv','md']:
 with urllib.request.urlopen(base+'/export/2026/'+ext) as f:assert len(f.read())>20
print('OK : état, rapport, import idempotent, suppression et exports')
