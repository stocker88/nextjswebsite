"""Apply attribution to a freshly downloaded Firebase source, preserving all other code.
Usage: python3 apply-checkout-overlay.py SOURCE_DIRECTORY CORE_FILENAME
Deploy only the corresponding checkout entrypoint after tests, never all exports.
"""
from pathlib import Path
import sys
root=Path(sys.argv[1]);name=sys.argv[2];folder=root/'src/subscriptions';p=folder/name
helper=(Path(__file__).parent/'customerAttribution.js').read_text()
s=p.read_text()
if "require('./customerAttribution')" not in s:
    needle='await stripe.customers.update(customer.id,{metadata:{'
    assert s.count(needle)==1, 'Checkout changed; review integration manually'
    s="const {customerAttribution}=require('./customerAttribution');\n"+s
    s=s.replace(needle,"const attribution=await customerAttribution(db,uid,customer,data);\n   await stripe.customers.update(customer.id,{...(attribution.description?{description:attribution.description}:{}),metadata:{...attribution.metadata,",1)
    p.write_text(s)
(folder/'customerAttribution.js').write_text(helper)
