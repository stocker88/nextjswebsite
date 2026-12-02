import {useState} from 'react';
import catalog from '../lib/discussion-symbols.json';
import s from '../styles/NotificationThread.module.css';
type Company={name:string;href:string;industry:string;peers:string|null;logo:string|null};
export default function DiscussionContextHeader({symbols=[]}:{symbols?:string[]}){
 const symbol=String(symbols[0]||'').trim().replace(/^[#$]/,'').split(/\s/)[0].toUpperCase();
 const company=(catalog as Record<string,Company>)[symbol];
 const [failedLogo,setFailedLogo]=useState('');
 if(!symbol)return null;
 const calendar=symbol==='EARNINGS'?{label:'Earnings Calendar',href:'/earnings-calendar/'}:symbol==='MARKET'?{label:'Market Calendar',href:'/stock-market-calendar/'}:null;
 const href=company?.href||calendar?.href;
 const categoryLogo=symbol==='EARNINGS'?'/assets/logo/EARNINGS.webp':symbol==='MARKET'?'/assets/logo/MARKET.webp':/^(RESEARCH|INSIGHTS|AI)$/.test(symbol)?'/assets/images/stockerRobotIcon.png':null;
 const logo=categoryLogo||company?.logo;
 const label=company?.name||calendar?.label||'Research';
 const identity=<><span className={s.symbolSquare}>{logo&&failedLogo!==symbol?<img src={logo} alt="" onError={()=>setFailedLogo(symbol)}/>:symbol.slice(0,5)}</span><span><strong>{symbol}</strong><small>{label} {href&&<span aria-hidden="true">↗</span>}</small></span></>;
 return <div className={s.contextHeader}>{href?<a className={s.symbolIdentity} href={href}>{identity}</a>:<span className={s.symbolIdentity}>{identity}</span>}<div className={s.contextActions}>{calendar?<a href={calendar.href}><svg aria-hidden="true" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7"><rect x="3" y="5" width="18" height="16" rx="3"/><path d="M7 3v4m10-4v4M3 11h18"/></svg>{calendar.label}<span aria-hidden="true">›</span></a>:company?.peers?<a href={company.peers} title={`Explore ${company.industry}`}>Peers <span aria-hidden="true">›</span></a>:null}</div></div>;
}
