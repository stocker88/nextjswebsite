import {trackInstitutional} from '../lib/institutional-analytics';
import InstitutionalSyntax from './InstitutionalSyntax';
import categories from '../data/institutional-categories.json';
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

export default function InstitutionalCodeExamples({category,onCategoryChange}:{category:string;onCategoryChange:(category:string)=>void}){
 const [selected,setSelected]=useState(0),[copied,setCopied]=useState('');
 const example={...examples[selected],code:examples[selected].code.replace(/stock_research/g,category)};
 const language=(['http','curl','python','javascript'] as const)[selected];
 function select(index:number){trackInstitutional('language_select',examples[index].label);setSelected(index);setCopied('');}
 return <div className={s.examples} id="signal-examples">
  <div className={s.feedPicker}><div><span className={s.methodBadge}>GET</span><span>/v1/events</span></div><label>Research feed <select value={category} onChange={e=>{trackInstitutional('feed_select',e.target.value);onCategoryChange(e.target.value);setCopied('');}}>{categories.filter(c=>c.status==='enabled').map(c=><option key={c.id} value={c.id}>{c.label}</option>)}</select></label></div>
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
   <button type="button" className={s.copyExample} onClick={async()=>{try{await navigator.clipboard.writeText(example.code);trackInstitutional('code_copy',`${category}:${example.label}`);setCopied('Copied');}catch{setCopied('Select the code to copy manually.');}}}>Copy code</button>
  </div>
  <div role="tabpanel" id={`signal-panel-${selected}`} aria-labelledby={`signal-tab-${selected}`} tabIndex={0}>
   <p className={s.exampleNote}>{example.note}</p>
   <pre className={s.exampleCode}><InstitutionalSyntax code={example.code} language={language} lineNumbers/></pre>
  </div>
  <div className={s.exampleFooter}><span>{examples[selected].label} · {category}</span><span role="status" aria-live="polite">{copied}</span></div>
 </div>;
}
