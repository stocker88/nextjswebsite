import ReactGA from 'react-ga4';
import {initializeAnalytics, appDownloadStore, SITE_VERSION} from './analytics';
import {isDesktopDevice} from './device-access';

export function isEnglishPrediction(path:string) {
  return /^\/prediction(?:\/|$)/.test(path);
}
export function trackPredictionConversion(event:'cta_impression'|'app_store_picker_open'|'sign_up_click', placement:string, target:string) {
  if(typeof window==='undefined'||!isEnglishPrediction(window.location.pathname))return;
  try {
    initializeAnalytics();
    ReactGA.event(event, {page_path:window.location.pathname,page_type:'stock_prediction',language:'en',
      placement:placement.slice(0,100),cta_target:target,device_flow:isDesktopDevice(navigator)?'desktop':'mobile',
      site_version:SITE_VERSION,tracking_version:'prediction-funnel-v1'});
  } catch { /* Analytics must never interrupt the conversion. */ }
}

// Installed per route: no events on other content or translated predictions.
export function installPredictionConversions() {
  if(!isEnglishPrediction(window.location.pathname))return()=>{};
  const timers=new Map<Element,ReturnType<typeof setTimeout>>(),visible=new Set<Element>(),seen=new Set<string>();
  const observed=new Set<Element>(),pickers=new WeakSet<Element>();
  const classify=(el:Element):string|null=>{
    if(el instanceof HTMLAnchorElement){
      if(appDownloadStore(el.href))return 'app_store_'+appDownloadStore(el.href);
      try {const u=new URL(el.href,location.origin);if(u.origin===location.origin&&/^\/(?:login|signup|sign-up|register)\/?$/.test(u.pathname))return 'signup';}catch{}
    }
    if(/^sign\s*up\b/i.test(el.textContent?.trim()||''))return 'signup';
    return /^get\s+(?:the\s+)?app\b/i.test(el.textContent?.trim()||'')?'app_prompt':null;
  };
  const placement=(el:Element)=>el.closest('[data-conversion-placement]')?.getAttribute('data-conversion-placement')||
    (el.closest('header')?'header':el.closest('footer')?'footer':el.closest('[role="dialog"]')?'store_picker':
      el.closest('section[id],aside[id]')?.id||'prediction_content');
  const key=(el:Element,target:string)=>placement(el)+':'+target;
  const cancel=(el:Element)=>{const timer=timers.get(el);if(timer)clearTimeout(timer);timers.delete(el);};
  const obscured=(el:Element)=>{const modal=document.querySelector('[aria-modal="true"]');return !!modal&&!modal.contains(el);};
  const start=(el:Element)=>{
    const target=classify(el);if(!target||seen.has(key(el,target))||timers.has(el)||document.visibilityState!=='visible')return;
    timers.set(el,setTimeout(()=>{
      timers.delete(el);
      // Hidden responsive variants and controls removed during hydration don't count.
      if(obscured(el)||!el.isConnected||!visible.has(el)||document.visibilityState!=='visible'||!el.getClientRects().length)return;
      const current=classify(el);if(!current)return;
      const id=key(el,current);if(seen.has(id))return;seen.add(id);
      trackPredictionConversion('cta_impression',placement(el),current);
    },1000));
  };
  const observer=typeof IntersectionObserver==='undefined'?null:new IntersectionObserver(entries=>{
    for(const entry of entries){if(entry.isIntersecting&&entry.intersectionRatio>=0.5){visible.add(entry.target);start(entry.target);}else{visible.delete(entry.target);cancel(entry.target);}}
  },{threshold:[0,0.5]});
  const scan=()=>{
    document.querySelectorAll('a[href],button').forEach(el=>{
      if(classify(el)&&!observed.has(el)){observed.add(el);observer?.observe(el);}
    });
    visible.forEach(start);
    document.querySelectorAll('[data-app-store-picker]').forEach(el=>{
      if(pickers.has(el)||!el.getClientRects().length)return;
      pickers.add(el);trackPredictionConversion('app_store_picker_open',placement(el),'store_picker');
    });
  };
  const mutation=new MutationObserver(scan);
  mutation.observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['href','data-app-store-picker']});
  const click=(event:Event)=>{
    if(event.type==='auxclick'&&(event as MouseEvent).button!==1)return;
    const el=event.target instanceof Element?event.target.closest('a[href],button'):null;
    if(el instanceof HTMLAnchorElement&&classify(el)==='signup')trackPredictionConversion('sign_up_click',placement(el),'signup');
  };
  const visibility=()=>{timers.forEach((_,el)=>cancel(el));if(document.visibilityState==='visible')visible.forEach(start);};
  document.addEventListener('click',click,true);document.addEventListener('auxclick',click,true);
  document.addEventListener('visibilitychange',visibility);scan();
  return()=>{observer?.disconnect();mutation.disconnect();timers.forEach((_,el)=>cancel(el));
    document.removeEventListener('click',click,true);document.removeEventListener('auxclick',click,true);document.removeEventListener('visibilitychange',visibility);};
}
