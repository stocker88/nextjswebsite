import {useRef,useState} from 'react';
import {TrackerProfile,trackerRequest} from '../../lib/investor-tracker';
import {FundHeatmap} from '../../lib/fund-heatmap';
import {publicHeatmapFunds,loadHeatmapFund} from '../../lib/fund-heatmap-source';
import styles from './FundHeatmapPicker.module.css';
export default function FundHeatmapPicker({value,onChange}:{value:FundHeatmap|null;onChange:(value:FundHeatmap|null)=>void}){
 const dialog=useRef<HTMLDialogElement>(null),button=useRef<HTMLButtonElement>(null),request=useRef(0);
 const [profiles,setProfiles]=useState<TrackerProfile[]>(publicHeatmapFunds),[query,setQuery]=useState(''),[busy,setBusy]=useState(false),[error,setError]=useState('');
 const close=()=>{request.current++;dialog.current?.close();setBusy(false);button.current?.focus()};
 async function open(){
  dialog.current?.showModal();setQuery('');setError('');
  if(profiles.length>publicHeatmapFunds.length)return;
  const sequence=++request.current;
  try{const result=await trackerRequest<{profiles:TrackerProfile[]}>('list');if(sequence===request.current)setProfiles([...publicHeatmapFunds,...result.profiles.filter(p=>p.kind==='funds'&&!publicHeatmapFunds.some(f=>f.id===p.id))]);}
  catch{/* Public filing portfolios remain available without private access. */}
  finally{if(sequence===request.current)setBusy(false)}
 }
 async function select(profile:TrackerProfile){
  const sequence=++request.current;setBusy(true);setError('');
  try{const result=await loadHeatmapFund(profile.id);if(sequence===request.current){onChange(result);close()}}
  catch{if(sequence===request.current)setError('Unable to load these holdings. An eligible membership may be required. Please try again.');}
  finally{if(sequence===request.current)setBusy(false)}
 }
 return <><button ref={button} className={styles.picker} title="Choose fund portfolio" aria-label="Choose fund portfolio" aria-haspopup="dialog" onClick={open}><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="M3 9h18L12 3 3 9ZM5 10v8m7-8v8m7-8v8M3 21h18M3 18h18"/></svg></button>
 <dialog ref={dialog} className={styles.dialog} onCancel={close} aria-labelledby="fund-heatmap-picker-heading"><header><h2 id="fund-heatmap-picker-heading">Choose a heatmap</h2><button onClick={close} aria-label="Close portfolio picker">×</button></header>
 <button className={styles.row} disabled={busy} onClick={()=>{onChange(null);close()}}>Market overview {value===null?'✓':''}</button>
 <input autoFocus aria-label="Search funds or managers" placeholder="Search funds or managers" value={query} onChange={e=>setQuery(e.target.value)}/>
 {busy&&<p role="status">Loading holdings…</p>}{error&&<p role="alert">{error} {!profiles.length&&<button onClick={open}>Retry</button>}</p>}
 <div className={styles.list}>{profiles.filter(p=>p.name.toLowerCase().includes(query.toLowerCase())).map(p=><button key={p.id} className={styles.row} disabled={busy} onClick={()=>select(p)}>{p.name} {value?.id===p.id?'✓':''}<small>Latest disclosed holdings</small></button>)}</div>
 <p>Tile size: reported equity holding value. Colour: stock returns, not actual fund performance. Missing quotes appear grey.</p></dialog></>;
}
