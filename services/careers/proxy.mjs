// Cloudflare serves static pages and forwards intake only. No candidate persistence here.
export default {async fetch(request,env){
 const url=new URL(request.url),prefix='/company/careers/api',path=url.pathname.replace(/\/$/,'');
 if(!path.startsWith(prefix))return env.ASSETS.fetch(request);
 const suffix=path.slice(prefix.length);
 if(!['/config','/device','/submit'].includes(suffix))return Response.json({error:'Not found.'},{status:404});
 if(!env.CAREERS_FUNCTION_URL||!env.CAREERS_PROXY_SECRET)return Response.json({error:'Applications are not available yet.',enabled:false},{status:suffix==='/config'?200:503});
 if(url.origin!=='https://www.stockstobuynow.ai'||(suffix!=='/config'&&request.headers.get('Origin')!==url.origin))return new Response('Forbidden',{status:403});
 if(request.method!==(suffix==='/config'?'GET':'POST'))return new Response('Method not allowed',{status:405});
 const headers=new Headers();for(const name of ['authorization','cookie','content-type','idempotency-key','origin','sec-fetch-site'])if(request.headers.has(name))headers.set(name,request.headers.get(name));
 headers.set('x-careers-proxy-secret',env.CAREERS_PROXY_SECRET);headers.set('x-careers-client-ip',request.headers.get('CF-Connecting-IP')||'unknown');
 try{return await fetch(env.CAREERS_FUNCTION_URL.replace(/\/$/,'')+suffix,{method:request.method,headers,body:request.method==='POST'?request.body:undefined,redirect:'manual'});}catch{return Response.json({error:'Please try again later.'},{status:503});}
}};
