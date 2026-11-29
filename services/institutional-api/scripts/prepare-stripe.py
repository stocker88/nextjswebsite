"""Prepare a recurring catalog price only. Never creates customers or charges."""
import json,subprocess,urllib.request,urllib.parse,pathlib,re
key=subprocess.check_output(['gcloud','secrets','versions','access','latest','--secret=firestore-stripe-payments-STRIPE_API_KEY','--project=stocker-fcda2'],text=True).strip()
def api(path,data=None,idempotency=None):
 headers={'Authorization':'Bearer '+key,'Stripe-Version':'2023-10-16'}
 if idempotency:headers['Idempotency-Key']=idempotency
 request=urllib.request.Request('https://api.stripe.com/v1/'+path,data=None if data is None else urllib.parse.urlencode(data).encode(),headers=headers)
 try:return json.load(urllib.request.urlopen(request,timeout=60))
 except urllib.error.HTTPError as e:
  error=json.loads(e.read()).get('error',{});raise RuntimeError(str(e.code)+' '+str(error.get('code',error.get('type','stripe_error')))) from None
# User explicitly authorized this existing billing credential source.
existing=api('prices?limit=1')['data'][0]
source=pathlib.Path('/tmp/core-language-billing/createWebsiteCheckout/src/utils/stripe.js').read_text()
key=re.search(r'\"(sk_live_[^\"]+)\"',source).group(1)
assert api('prices/'+existing['id'])['product']==existing['product'], 'Stripe account mismatch'
lookup='stbn_institutional_signals_usd_monthly_100000_v1'
prices=api('prices?'+urllib.parse.urlencode({'lookup_keys[]':lookup,'limit':10}))['data']
if prices:
 assert len(prices)==1;price=prices[0]
else:
 product=api('products',{'name':'Stocks to Buy Now Research — Institutional Signals API','description':'Stocks to Buy Now Research. Self-service institutional signal API access. US$100,000 per month. API credentials become available after verified subscription payment.','metadata[offering]':'institutional_signals_api_v1'},'stbn-institutional-product-v1')
 price=api('prices',{'product':product['id'],'currency':'usd','unit_amount':10000000,'recurring[interval]':'month','recurring[interval_count]':1,'lookup_key':lookup,'nickname':'Institutional Signals API — USD 100,000 / month','metadata[offering]':'institutional_signals_api_v1'},'stbn-institutional-price-v1')
assert price['livemode'] is True and price['unit_amount']==10000000 and price['currency']=='usd' and price['recurring']['interval']=='month' and price['recurring']['interval_count']==1
api('products/'+price['product'],{'description':'Stocks to Buy Now Research. Self-service institutional signal API access. US$100,000 per month. API credentials become available after verified subscription payment.'})
public={k:price[k] for k in ['id','product','unit_amount','currency','livemode','lookup_key']};public['interval']='month'
out=pathlib.Path(__file__).resolve().parents[1]/'stripe-catalog.json';out.write_text(json.dumps(public,indent=2)+'\n')
print(json.dumps(public));print('Catalog prepared only; no customer, subscription, invoice or payment created.')
