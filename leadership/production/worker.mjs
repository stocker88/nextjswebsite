export default {
 async fetch(request, env) {
  const url=new URL(request.url);
  const roots=['/ceo','/richest-people'];
  if(!['GET','HEAD'].includes(request.method)) return new Response('Method not allowed',{status:405,headers:{Allow:'GET, HEAD'}});
  if(roots.includes(url.pathname)){url.pathname+='/';return Response.redirect(url.toString(),308);}
  const valid=roots.some(p=>url.pathname.startsWith(p+'/'))||url.pathname.startsWith('/_leadership-assets/');
  if(!valid)return new Response('Not found',{status:404});
  const response=await env.ASSETS.fetch(request);
  const headers=new Headers(response.headers);
  headers.set('X-Content-Type-Options','nosniff');
  headers.set('Referrer-Policy','strict-origin-when-cross-origin');
  headers.set('Cache-Control',url.pathname.startsWith('/_leadership-assets/')?'public, max-age=3600':'public, max-age=300');
  headers.set('X-Leadership-Edition','2026-12-07');
  return new Response(response.body,{status:response.status,headers});
 }
};
