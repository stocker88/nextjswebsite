import {useState} from 'react';
import s from '../styles/InstitutionalApi.module.css';

const endpoint='https://www.stockstobuynow.ai/institutional-api/v1/events';
const examples=[
 {label:'HTTP',note:'Send over HTTPS. Replace YOUR_API_KEY with your paid account’s API key.',code:`GET /institutional-api/v1/events?categories=stock_research&limit=100 HTTP/1.1
Host: www.stockstobuynow.ai
Authorization: Bearer YOUR_API_KEY
Accept: application/json`},
 {label:'cURL',note:'Set STBN_API_KEY in your server environment before running this request.',code:`curl --fail-with-body --get \\
  '${endpoint}' \\
  --header "Authorization: Bearer $STBN_API_KEY" \\
  --header 'Accept: application/json' \\
  --data-urlencode 'categories=stock_research' \\
  --data-urlencode 'limit=100'`},
 {label:'Python',note:'Python 3 · standard library only. Set STBN_API_KEY in your server environment.',code:`import json
import os
from urllib.parse import urlencode
from urllib.request import Request, urlopen

params = {"categories": "stock_research", "limit": 100}
# To resume, add: params["after"] = saved_cursor
request = Request(
    "${endpoint}?" + urlencode(params),
    headers={
        "Authorization": "Bearer " + os.environ["STBN_API_KEY"],
        "Accept": "application/json",
    },
)
with urlopen(request, timeout=30) as response:
    page = json.load(response)

for event in page["data"]:
    print(event)  # Replace with your event handler.

# Save only after every event has been processed successfully.
print("Next cursor:", page["next_cursor"])
print("More pages:", page["has_more"])`},
 {label:'JavaScript',note:'Node.js 22+ · save as signals.mjs. Keep your API key on the server, never in browser code.',code:`const key = process.env.STBN_API_KEY;
if (!key) throw new Error('Set STBN_API_KEY first');

const url = new URL('${endpoint}');
url.searchParams.set('categories', 'stock_research');
url.searchParams.set('limit', '100');
// To resume: url.searchParams.set('after', savedCursor);

const response = await fetch(url, {
  headers: {
    Authorization: \`Bearer \${key}\`,
    Accept: 'application/json',
  },
  signal: AbortSignal.timeout(30_000),
});
if (!response.ok) throw new Error(\`API returned \${response.status}\`);
const page = await response.json();

for (const event of page.data) {
  console.log(event); // Replace with your event handler.
}

// Save only after every event has been processed successfully.
console.log('Next cursor:', page.next_cursor);
console.log('More pages:', page.has_more);`},
];

export default function InstitutionalCodeExamples(){
 const [selected,setSelected]=useState(0),[copied,setCopied]=useState('');
 const example=examples[selected];
 function select(index:number){setSelected(index);setCopied('');}
 return <div className={s.examples}>
  <div className={s.exampleToolbar}>
   <div role="tablist" aria-label="Stock signal request language" className={s.exampleTabs}>
    {examples.map((item,index)=><button key={item.label} type="button" role="tab" id={`signal-tab-${index}`} aria-controls={`signal-panel-${index}`} aria-selected={selected===index} tabIndex={selected===index?0:-1} onClick={()=>select(index)} onKeyDown={event=>{
     let next=index;
     if(event.key==='ArrowRight')next=(index+1)%examples.length;
     else if(event.key==='ArrowLeft')next=(index+examples.length-1)%examples.length;
     else if(event.key==='Home')next=0;
     else if(event.key==='End')next=examples.length-1;
     else return;
     event.preventDefault();select(next);document.getElementById(`signal-tab-${next}`)?.focus();
    }}>{item.label}</button>)}
   </div>
   <button type="button" className={s.copyExample} onClick={async()=>{try{await navigator.clipboard.writeText(example.code);setCopied('Copied');}catch{setCopied('Select the code to copy manually.');}}}>Copy code</button>
  </div>
  <div role="tabpanel" id={`signal-panel-${selected}`} aria-labelledby={`signal-tab-${selected}`} tabIndex={0}>
   <p className={s.exampleNote}>{example.note}</p>
   <pre className={s.exampleCode}><code>{example.code}</code></pre>
  </div>
  <div className={s.exampleFooter}><span>GET /v1/events · stock_research</span><span role="status" aria-live="polite">{copied}</span></div>
 </div>;
}
