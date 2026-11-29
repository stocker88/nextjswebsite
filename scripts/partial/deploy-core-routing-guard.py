"""Update only the core Worker handler, preserving all published assets."""
import json,os,urllib.request,uuid,pathlib
base='https://api.cloudflare.com/client/v4/accounts/'+os.environ['CLOUDFLARE_ACCOUNT_ID']+'/workers/scripts/stockstobuynow-homepages'
def api(path,data=None,ctype='application/json'):
 req=urllib.request.Request(base+path,data=data,headers={'Authorization':'Bearer '+os.environ['CLOUDFLARE_API_TOKEN'],'Content-Type':ctype})
 result=json.load(urllib.request.urlopen(req,timeout=90));assert result['success'];return result['result']
settings=api('/settings');assert settings['bindings']==[{'name':'ASSETS','type':'assets'}]
metadata={k:v for k,v in settings.items() if k in ['bindings','compatibility_date','compatibility_flags','limits','observability','placement','tail_consumers','logpush']}
metadata.update(main_module='core-routing.mjs',keep_assets=True,annotations={'workers/message':'Guard core-language routes; preserve other pages'})
parts=[('metadata',json.dumps(metadata).encode(),'application/json'),('core-routing.mjs',pathlib.Path('worker/home-footer.mjs').read_bytes(),'application/javascript+module')]
boundary=uuid.uuid4().hex;data=b''
for name,body,ctype in parts:data+=('--'+boundary+'\r\nContent-Disposition: form-data; name="'+name+'"; filename="'+name+'"\r\nContent-Type: '+ctype+'\r\n\r\n').encode()+body+b'\r\n'
data+=('--'+boundary+'--\r\n').encode()
version=api('/versions',data,'multipart/form-data; boundary='+boundary)['id']
api('/deployments',json.dumps({'strategy':'percentage','versions':[{'version_id':version,'percentage':100}]}).encode())
print('Published core routing guard; all assets preserved:',version)
