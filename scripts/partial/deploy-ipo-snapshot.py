"""Publish only the app IPO JSON, preserving deployed assets, modules and routes."""
import os, json, urllib.request, email.parser, email.policy, uuid, pathlib, hashlib, subprocess

root = pathlib.Path(__file__).resolve().parents[2]
base = 'https://api.cloudflare.com/client/v4/accounts/' + os.environ['CLOUDFLARE_ACCOUNT_ID'] + '/workers/scripts/stockstobuynow-research'
headers = {'Authorization': 'Bearer ' + os.environ['CLOUDFLARE_API_TOKEN']}
def request(url, data=None, content_type=None, method=None):
    return urllib.request.urlopen(urllib.request.Request(url, data=data, method=method,
        headers={**headers, **({'Content-Type': content_type} if content_type else {})}), timeout=90)
def api(url):
    value = json.load(request(url))
    assert value['success']
    return value['result']

snapshot = json.loads((root / 'public/data/ipo-calendar.json').read_text())
assert snapshot['version'] == 1 and len(snapshot['coverageMonths']) == 3
settings = api(base + '/settings')
print('Asset routing configuration:', json.dumps(settings.get('assets', {})))
try:
    zones = api('https://api.cloudflare.com/client/v4/zones?name=stockstobuynow.ai')
    routes = api('https://api.cloudflare.com/client/v4/zones/' + zones[0]['id'] + '/workers/routes')
    print('Data routes:', json.dumps([r for r in routes if 'data' in r.get('pattern', '') or r.get('pattern', '').endswith('ai/*')]))
except Exception as error:
    print('Route inspection unavailable:', str(error))
assert any(b.get('type') == 'assets' for b in settings['bindings'])
service = base.replace('/scripts/', '/services/')
environment = api(service)['default_environment']['environment']
response = request(service + '/environments/' + environment + '/content/v2')
body, ctype, entry = response.read(), response.headers.get('Content-Type', ''), response.headers.get('cf-entrypoint')
message = email.parser.BytesParser(policy=email.policy.default).parsebytes(
    ('Content-Type: ' + ctype + '\r\nMIME-Version: 1.0\r\n\r\n').encode() + body)
parts = [(p.get_param('name', header='content-disposition') or p.get_filename(),
          p.get_payload(decode=True), p.get_content_type()) for p in message.iter_parts()] if message.is_multipart() else [(entry or 'previous.mjs', body, ctype.split(';')[0])]
if not entry:
    candidates = [n for n, b, t in parts if 'javascript' in t]
    assert len(candidates) == 1
    entry = candidates[0]
assert entry in [n for n, b, t in parts]
parts = [(n, b, 'application/javascript+module' if 'javascript' in t or n.endswith(('.mjs', '.js')) else t) for n, b, t in parts]
wrapper = 'import previous from ' + json.dumps('./' + entry) + ';\nconst snapshot=' + json.dumps(snapshot) + ';\n' + '''
export default {...previous, async fetch(request, env, ctx) {
  if (new URL(request.url).pathname === '/data/ipo-calendar.json') {
    if (!['GET', 'HEAD'].includes(request.method)) return new Response(null, {status:405});
    return new Response(request.method === 'HEAD' ? null : JSON.stringify(snapshot), {
      headers: {'Content-Type':'application/json; charset=utf-8', 'Cache-Control':'public, max-age=60',
        'X-Content-Type-Options':'nosniff', 'Access-Control-Allow-Origin':'*'}});
  }
  return previous.fetch(request, env, ctx);
}};
'''
subprocess.run(['node', '--input-type=module', '--check'], input=wrapper.encode(), check=True)
name = 'ipo-snapshot-' + hashlib.sha256(wrapper.encode()).hexdigest()[:12] + '.mjs'
assert name not in [n for n, b, t in parts]
meta = {k:v for k,v in settings.items() if k in ['bindings','compatibility_date','compatibility_flags','limits','observability','placement','tail_consumers','logpush']}
meta.update(main_module=name, keep_assets=True)
config = dict(settings.get('assets', {}).get('config', {}))
existing = config.get('run_worker_first', False)
if existing is not True:
    config['run_worker_first'] = list(dict.fromkeys((existing if isinstance(existing, list) else []) + ['/data/ipo-calendar.json']))
meta['assets'] = {'config': config}
before = api(base + '/deployments')
(root / 'ipo-deployment-before.json').write_text(json.dumps(before))
parts = [('metadata', json.dumps(meta).encode(), 'application/json')] + parts + [(name, wrapper.encode(), 'application/javascript+module')]
assert sum(len(b) for n,b,t in parts) < 10000000
boundary, chunks = uuid.uuid4().hex, []
for n,b,t in parts:
    chunks += [('--'+boundary+'\r\nContent-Disposition: form-data; name="'+n+'"; filename="'+n+'"\r\nContent-Type: '+t+'\r\n\r\n').encode(), b, b'\r\n']
chunks += [('--'+boundary+'--\r\n').encode()]
result = json.load(request(base, b''.join(chunks), 'multipart/form-data; boundary='+boundary, 'PUT'))
assert result['success']
print('Published IPO JSON only; existing modules, assets and routes preserved.')
