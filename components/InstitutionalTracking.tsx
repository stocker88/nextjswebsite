import {useEffect,useState} from 'react';
import {analyticsExcluded,setAnalyticsExcluded} from '../lib/analytics-preferences';
import {trackInstitutional} from '../lib/institutional-analytics';
import s from '../styles/InstitutionalApi.module.css';
export default function InstitutionalTracking(){
 const [excluded,setExcluded]=useState(false);
 useEffect(()=>{
  setExcluded(analyticsExcluded());
  const clicks=(e:MouseEvent)=>{
   const el=e.target instanceof Element?e.target.closest('a'):null;
   if(!el)return;
   const href=el.getAttribute('href')||'';
   if(href==='#access'||href==='/institutional-api/#access')trackInstitutional('cta_click',el.closest('header')?'navigation':'page');
   if(href==='/institutional-api/doc/')trackInstitutional('docs_click');
  };
  document.addEventListener('click',clicks);
  const target=document.getElementById('access');
  let observer:IntersectionObserver|undefined;
  if(target&&typeof IntersectionObserver!=='undefined'){
   observer=new IntersectionObserver(entries=>{if(entries.some(e=>e.isIntersecting)){trackInstitutional('cta_view');observer?.disconnect();}},{threshold:0.25});observer.observe(target);
  }
  if(new URLSearchParams(window.location.search).get('checkout')==='cancelled'){
   const key='institutional.cancelled.reported';
   try{if(!sessionStorage.getItem(key)){trackInstitutional('checkout_cancelled');sessionStorage.setItem(key,'1');}}catch{}
  }
  return()=>{document.removeEventListener('click',clicks);observer?.disconnect();};
 },[]);
 return <button type="button" className={s.analyticsPreference} onClick={()=>{const next=!excluded;setAnalyticsExcluded(next);setExcluded(next);}}>{excluded?'Analytics excluded for this browser · Enable':'Exclude this browser from analytics'}</button>;
}
