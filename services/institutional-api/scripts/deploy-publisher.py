"""Deploy only reviewed publisher changes on downloaded production sources."""
import sys,json,subprocess,urllib.request,pathlib,zipfile,io,time
name,source,expected=sys.argv[1:]
assert name in ['createPost','createComment']
token=subprocess.check_output(['gcloud','auth','print-access-token'],text=True).strip()
base='https://cloudfunctions.googleapis.com/v1/'
resource='projects/stocker-fcda2/locations/us-central1/functions/'+name
def api(url,body=None,method=None):
 req=urllib.request.Request(url,data=None if body is None else json.dumps(body).encode(),headers={'Authorization':'Bearer '+token,'x-goog-user-project':'stocker-fcda2','Content-Type':'application/json'},method=method)
 return json.load(urllib.request.urlopen(req,timeout=90))
current=api(base+resource)
assert str(current['versionId'])==expected, 'Publisher changed since source review; download and reapply patch'
buf=io.BytesIO()
with zipfile.ZipFile(buf,'w',zipfile.ZIP_DEFLATED) as z:
 for f in pathlib.Path(source).rglob('*'):
  if f.is_file() and not any(p in ['node_modules','.git','.DS_Store'] for p in f.parts):z.write(f,str(f.relative_to(source)))
upload=api(base+'projects/stocker-fcda2/locations/us-central1/functions:generateUploadUrl',{})['uploadUrl']
urllib.request.urlopen(urllib.request.Request(upload,data=buf.getvalue(),headers={'Content-Type':'application/zip','x-goog-content-length-range':'0,104857600'},method='PUT'),timeout=90).read()
op=api(base+resource+'?updateMask=sourceUploadUrl',{'name':resource,'sourceUploadUrl':upload},'PATCH')
print('Deploying '+name,flush=True)
while not op.get('done'):
 time.sleep(10);op=api(base+op['name'])
if op.get('error'):raise RuntimeError(str(op['error']))
live=api(base+resource)
print(name+' '+live['status']+' version '+str(live['versionId']),flush=True)
