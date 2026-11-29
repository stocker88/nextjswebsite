async function render(request,env){
 const url=new URL(request.url),lang=env.PREDICTION_LANGUAGE||'en',prefix=lang==='en'?'':'/'+lang;
 const match=url.pathname.match(/^\/(?:(es|de|fr|ja|ko)\/)?prediction\/([a-z0-9-]+)(?:\/(today|tomorrow|next-week|next-month|2026|2027|2028|2029|2030|2035))?\/?$/);
 if(!match)return env.ASSETS.fetch(request);
 if((match[1]||'en')!==lang||match[3]==='2035'&&lang!=='en')return new Response(null,{status:404});
 if(!['GET','HEAD'].includes(request.method))return new Response(null,{status:405});
 if(!url.pathname.endsWith('/')){url.pathname+='/';return Response.redirect(url,308);}
 const pack=await env.ASSETS.fetch(new Request(new URL('/__localized/'+lang+'/'+match[2]+'.json.gz',url)));
 if(!pack.ok)return new Response(null,{status:404});
 const pages=await new Response(pack.body.pipeThrough(new DecompressionStream('gzip'))).json();
 const html=pages[match[3]||'overview'];if(typeof html!=='string')return new Response(null,{status:404});
 return new Response(request.method==='HEAD'?null:html,{headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'public, max-age=0, must-revalidate','X-Content-Type-Options':'nosniff'}});
}
export default {async fetch(request,env){
 const url=new URL(request.url),data=url.pathname.match(/^\/_next\/data\/[^/]+\/(.+)\.json$/);
 if(!data)return render(request,env);
 const route=data[1];if(route.split('/').some(p=>!p||p==='..'||p==='.'||/%(?:2f|5c|2e)/i.test(p)))return new Response(null,{status:404});
 const page=await render(new Request(new URL('/'+route+'/',url)),env);if(!page.ok)return page;
 const html=await page.text(),match=html.match(/<script\b[^>]*\bid="__NEXT_DATA__"[^>]*>([\s\S]*?)<\/script>/);
 if(!match)return new Response(null,{status:404});
 return new Response(request.method==='HEAD'?null:JSON.stringify(JSON.parse(match[1]).props),{headers:{'Content-Type':'application/json','Cache-Control':'no-cache','X-Robots-Tag':'noindex'}});
}};
