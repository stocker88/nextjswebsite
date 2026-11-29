"""Retrieve the saved app calendar using a paid institutional API key."""
import json, os, urllib.request, urllib.parse
base = "https://us-central1-stocker-fcda2.cloudfunctions.net/institutionalSignalsApi/v1/calendar"
params = {"category": "indices", "from": "2026-11-01", "to": "2027-03-31"}
request = urllib.request.Request(base + "?" + urllib.parse.urlencode(params), headers={"Authorization": "Bearer " + os.environ["STBN_API_KEY"]})
with urllib.request.urlopen(request, timeout=30) as response:
    print(json.dumps(json.load(response), indent=2))
