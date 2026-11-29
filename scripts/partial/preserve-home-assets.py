"""Keep assets referenced by previously published/cached homepages available."""
import pathlib,json,hashlib,subprocess
root=pathlib.Path(__file__).resolve().parents[2]
for route,digest in json.loads((root/'scripts/partial/legacy-home-assets.json').read_text()).items():
 assert route.startswith('/_home-footer-assets/') and '..' not in route
 data=subprocess.check_output(['curl','--retry','3','--compressed','-fsSL','https://www.stockstobuynow.ai'+route])
 assert hashlib.sha256(data).hexdigest()==digest,route
 dest=root/'core-languages-out'/route.lstrip('/');dest.parent.mkdir(parents=True,exist_ok=True);dest.write_bytes(data)
print('Preserved existing homepage assets')
