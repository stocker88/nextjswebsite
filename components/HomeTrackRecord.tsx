import LocalizedContent from './localization/LocalizedContent';
import {useSiteLanguage} from '../lib/localization/use-site-language';
import TrackRecordAccess from './TrackRecordAccess';
import {useState} from 'react';
import model from '../data/home-track-portfolio.json';
import styles from '../styles/HomeTrackRecord.module.css';
export default function HomeTrackRecord({embedded=false}:{embedded?:boolean}={}){
 const {locale,t}=useSiteLanguage();
 const money=(n:number)=>n.toLocaleString(locale,{style:'currency',currency:'USD',maximumFractionDigits:0});
const pct=(n:number)=>`${n>0?'+':''}${n.toLocaleString(locale,{minimumFractionDigits:2,maximumFractionDigits:2})}%`;
const label=(date:string)=>new Date(`${date}T12:00:00Z`).toLocaleDateString(locale,{month:'short',year:'numeric',timeZone:'UTC'});
 const [selected,setSelected]=useState(model.points[model.points.length-1].date);
 const points=model.points;
 const index=Math.max(0,points.findIndex(p=>p.date===selected)),active=points[index];
 const ceiling=Math.ceil(Math.max(...points.map(p=>Math.max(p.signals,p.spy)))/50000)*50000;
 const x=(i:number)=>62+i*780/(points.length-1),y=(v:number)=>28+(ceiling-v)*324/ceiling;
 const line=(key:'signals'|'spy')=>points.map((p,i)=>`${i?'L':'M'}${x(i)},${y(p[key])}`).join(' ');
 return <LocalizedContent><section className={`${styles.section} ${embedded?styles.embedded:''}`} id="home-track-record" aria-labelledby="home-track-title"><div className={styles.card}>
  <p className={styles.eyebrow}>Track record vs SP500</p>
  <div className={styles.heading}><h2 id="home-track-title">Cumulative results,<br/>side by side.</h2></div>
  <p className={styles.subtitle}>Growth of $10,000 · May 2024–Aug 2026</p>
  <p className={styles.subtitle}>Simulated performance against SP500 Benchmark.</p>
  <div className={styles.readout} aria-live="polite"><div><span className={styles.signalValue}>{pct((active.signals/model.initialCapital-1)*100)}</span><span>{t('Signals model')} · {money(active.signals)}</span></div><div><span className={styles.spyValue}>{pct((active.spy/model.initialCapital-1)*100)}</span><span>{t('SPY buy-and-hold')} · {money(active.spy)}</span></div><p>{label(active.date)}<br/><span>{active.projected?t('Repeats')+' '+label(active.sourceMonth+'-01'):active.sourceMonth?t('Shifted from')+' '+label(active.sourceMonth+'-01'):t('Starting balance')}</span></p></div>
  <div className={styles.legend}><span><i/>Stocks to Buy Now Research</span><span><i/>S&amp;P 500 (SPY), actual prices</span></div>
  <svg className={styles.chart} viewBox="0 0 900 400" role="img" aria-label="Hypothetical growth of 10,000 dollars assuming exit-cohort returns are monthly returns and shifting them forward three months. SPY uses actual adjusted prices." onPointerMove={e=>{const r=e.currentTarget.getBoundingClientRect();const i=Math.max(0,Math.min(points.length-1,Math.round(((e.clientX-r.left)*900/r.width-62)/780*(points.length-1))));setSelected(points[i].date);}}>

   {Array.from({length:6},(_,i)=>i*ceiling/5).map(v=><g key={v}><line x1="62" x2="842" y1={y(v)} y2={y(v)} stroke={v===10000?'#63718a':'#29364a'}/><text x="48" y={y(v)+5} textAnchor="end" fill="#aab8cb" fontSize="13">{v?`$${Math.round(v/1000)}k`:'$0'}</text></g>)}
   {(['signals','spy'] as const).map(key=><g key={key}><path d={line(key)} fill="none" stroke={key==='signals'?'#57dec0':'#aebbd2'} strokeWidth="3.5" strokeLinejoin="round"/></g>)}
   {points.map((p,i)=>(i===0||i===points.length-1||i%6===0)&&<text key={p.date} x={x(i)} y="384" textAnchor="middle" fill="#aab8cb" fontSize="12">{label(p.date)}</text>)}
   <line x1={x(index)} x2={x(index)} y1="24" y2="354" stroke="#94a2bc" strokeDasharray="3 5"/>
   <circle cx={x(index)} cy={y(active.signals)} r="6" fill="#57dec0" stroke="#0e1728" strokeWidth="2"/><circle cx={x(index)} cy={y(active.spy)} r="5" fill="#aebbd2" stroke="#0e1728" strokeWidth="2"/>
  </svg>
  <div className={styles.bottom}><TrackRecordAccess /></div>
 </div></section></LocalizedContent>;
}
