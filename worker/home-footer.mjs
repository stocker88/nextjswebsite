// Serve only the isolated core assets. Preserve unrelated paths if a language
// homepage route needs a trailing wildcard to support campaign query strings.
export default {async fetch(request,env){
 const url=new URL(request.url);
 const core=/^\/(?:it|pt|ar|hi)(?:\/(?:login|membership|ultra|account|continue))?\/?$/.test(url.pathname);
 if(core)return env.ASSETS.fetch(request);
 if(/^\/(?:it|pt|ar|hi)\//.test(url.pathname)){
  const upstream=new URL(url);upstream.hostname='stockstobuynow-research.aness-hussein-ali.workers.dev';
  const response=await fetch(new Request(upstream,request),{redirect:'manual'});
  const headers=new Headers(response.headers),location=headers.get('location');
  if(location?.startsWith(upstream.origin))headers.set('location',url.origin+location.slice(upstream.origin.length));
  return new Response(response.body,{status:response.status,statusText:response.statusText,headers});
 }
 return env.ASSETS.fetch(request);
}};
