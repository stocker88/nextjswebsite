const KEY='stbn.analytics.excluded';
const GA_ID='G-JPXMZYD5DY';
export function analyticsExcluded():boolean{
 if(typeof window==='undefined')return true;
 let excluded=['localhost','127.0.0.1','::1'].includes(window.location.hostname);
 try{
  if(new URLSearchParams(window.location.search).get('analytics')==='off')window.localStorage.setItem(KEY,'1');
  excluded=excluded||window.localStorage.getItem(KEY)==='1';
 }catch{/* Storage can be disabled. */}
 (window as unknown as Record<string,unknown>)[`ga-disable-${GA_ID}`]=excluded;
 return excluded;
}
export function setAnalyticsExcluded(excluded:boolean){
 try{if(excluded)window.localStorage.setItem(KEY,'1');else window.localStorage.removeItem(KEY);}catch{}
 (window as unknown as Record<string,unknown>)[`ga-disable-${GA_ID}`]=excluded;
}
