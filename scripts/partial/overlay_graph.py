"""Remove a replaceable wrapper without dropping newer handlers above it."""
import json,re

def detach_overlay(parts, entry, name):
    previous=next((body.decode() for n,body,t in parts if n==name),None)
    if previous is None:
        return parts,entry
    match=re.search(r'import previous from ("[^"\n]+")',previous)
    if not match:
        raise ValueError('Overlay has no predecessor: '+name)
    predecessor=json.loads(match[1]).removeprefix('./')
    if entry==name:
        entry=predecessor
    result=[]
    for n,body,mime in parts:
        if n==name:
            continue
        if 'javascript' in mime or n.endswith(('.mjs','.js')):
            source=body.decode()
            source=re.sub(r'(from\s*)[\"\'](?:\./)?'+re.escape(name)+r'[\"\']',lambda m:m[1]+json.dumps('./'+predecessor),source)
            body=source.encode()
        result.append((n,body,mime))
    return result,entry
