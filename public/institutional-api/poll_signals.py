"""Python 3 example. Replace process_event with durable, idempotent storage."""
import json, os, time, urllib.request, urllib.error
from pathlib import Path
API = "https://us-central1-stocker-fcda2.cloudfunctions.net/institutionalSignalsApi/v1/events"
STATE = Path("stbn-cursor.txt")
key = os.environ["STBN_API_KEY"]
def process_event(event):
    # Deduplicate by event["id"] in your database before performing side effects.
    print(json.dumps(event), flush=True)
while True:
    cursor = STATE.read_text().strip() if STATE.exists() else ""
    request = urllib.request.Request(API + ("?after=" + cursor if cursor else ""), headers={"Authorization": "Bearer " + key})
    try:
        with urllib.request.urlopen(request, timeout=30) as response:
            page = json.load(response)
        for event in page["data"]:
            process_event(event)
        temporary = STATE.with_suffix(".tmp")
        temporary.write_text(page["next_cursor"])
        temporary.replace(STATE)
        if not page["has_more"]: time.sleep(5)
    except urllib.error.HTTPError as error:
        if error.code in (400, 401, 403): raise SystemExit("Check request, API key or subscription; HTTP " + str(error.code))
        time.sleep(max(5, int(error.headers.get("Retry-After", "30"))))
    except (urllib.error.URLError, TimeoutError):
        time.sleep(30)
