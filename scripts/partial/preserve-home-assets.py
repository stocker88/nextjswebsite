"""Keep assets referenced by previously published/cached homepages available."""
import pathlib,json,hashlib,urllib.request
root=pathlib.Path(__file__).resolve().parents[2]
for route,digest in json.loads((root/'scripts/partial/legacy-home-assets.json').read_text()).items():
 assert route.startswith('/_home-footer-assets/') and '..' not in route
 data=urllib.request.urlopen('https://www.stockstobuynow.ai'+route,timeout=60).read()
 assert hashlib.sha256(data).hexdigest()==digest,route
 dest=root/'core-languages-out'/route.lstrip('/');dest.parent.mkdir(parents=True,exist_ok=True);dest.write_bytes(data)
print('Preserved existing homepage assets')
