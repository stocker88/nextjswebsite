import {publicDiscussionResponse} from './public-discussions.mjs';
// Alert URLs must reach the account-checked reader before static article assets.
// This router contains no private content; Firebase verifies every read/write.
export default {async fetch(request,env){
 const url=new URL(request.url);
 const alert=/^[a-f0-9]{64}$/.test(url.searchParams.get('desktopAlert')||'');
 const reader=/^\/notification-post\/?$/.test(url.pathname);
 const article=/^\/stock-market-news\/[^/]+--[A-Za-z0-9_-]+\/?$/.test(url.pathname);
 if(reader||(article&&alert)){
  if(!['GET','HEAD'].includes(request.method))return new Response(null,{status:405});
  url.pathname='/notification-post/';
  const response=await env.READER.fetch(new Request(url,request));
  const headers=new Headers(response.headers);
  headers.set('Cache-Control','private, no-store');headers.set('X-Robots-Tag','noindex');
  return new Response(response.body,{status:response.status,headers});
 }
 if(article||/^\/stock-market-news\/discussions(?:\/|$|-sitemap)/.test(url.pathname)){
  try{const response=await publicDiscussionResponse(request);if(response)return response;}catch{return new Response('Discussion temporarily unavailable. Please try again.',{status:503,headers:{'Retry-After':'60','Cache-Control':'no-store'}});}
 }
 return env.RESEARCH.fetch(request);
}};
