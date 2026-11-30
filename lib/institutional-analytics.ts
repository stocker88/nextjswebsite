import ReactGA from 'react-ga4';
import {initializeAnalytics} from './analytics';
import {analyticsExcluded} from './analytics-preferences';
export type InstitutionalEvent='cta_view'|'cta_click'|'auth_start'|'auth_success'|'checkout_click'|'checkout_started'|'checkout_error'|'checkout_cancelled'|'paid_return'|'docs_click'|'code_copy'|'language_select'|'feed_select'|'query_copy';
export function trackInstitutional(event:InstitutionalEvent,detail:string=''){
 try{
  if(analyticsExcluded())return;
  initializeAnalytics();
  // Only caller-controlled labels: no email, organization, UID, key or payment URL.
  ReactGA.event(`institutional_${event}`,{product:'institutional_api',page_path:window.location.pathname,detail:detail.slice(0,80)});
 }catch{/* Analytics must never interrupt billing or authentication. */}
}
