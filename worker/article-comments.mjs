const API='https://us-central1-stocker-fcda2.cloudfunctions.net/articleComments';
export const escape=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export function commentHTML(items){
 if(!Array.isArray(items)||!items.length)return '';
 const rows=items.filter(c=>c.author==='Aness'&&typeof c.text==='string'&&Number.isFinite(Date.parse(c.publishedAt)));
 if(!rows.length)return '';
 return `<div style="background:#0b0e16;padding:24px 16px"><section data-aness-comments style="box-sizing:border-box;margin:0 auto;max-width:1100px;padding:24px;border:1px solid #434959;border-radius:16px;background:#101622;color:#e7e9f1;font-family:system-ui,sans-serif"><h2 style="font-size:24px;font-weight:700;line-height:1.3;margin:0 0 12px">Aness’s comments</h2><p style="opacity:.75;font-size:.9em">Commentary from Aness in the app.</p>${rows.map(c=>`<article style="margin-top:20px"><div><strong>Aness</strong> · <time datetime="${escape(c.publishedAt)}">${escape(new Date(c.publishedAt).toLocaleDateString('en-US',{month:'long',day:'numeric',year:'numeric',timeZone:'America/New_York'}))}</time></div><p style="white-space:pre-wrap;overflow-wrap:anywhere;line-height:1.65">${escape(c.text)}</p></article>`).join('')}</section></div>`;
}
export async function loadComments(query,fetcher=fetch){
 try{const r=await fetcher(API+'?'+new URLSearchParams(query),{signal:AbortSignal.timeout(6000),cf:{cacheTtl:30,cacheEverything:true}});if(!r.ok)return [];const d=await r.json();return Array.isArray(d.items)?d.items:[];}catch{return [];}
}
export default {async fetch(request,env){
 const path=new URL(request.url).pathname;
 const article=request.method==='GET'&&/^\/(?:catalysts|news(?:\/(?:briefings|movers))?)\/[a-z0-9-]+\/$/.test(path);
 if(!article)return env.ASSETS.fetch(request);
 // An asset-only ETag cannot validate comments added, edited or deleted later.
 const headers=new Headers(request.headers);headers.delete('If-None-Match');headers.delete('If-Modified-Since');
 const response=await env.ASSETS.fetch(new Request(request,{headers}));
 if(response.status!==200||!response.headers.get('Content-Type')?.includes('text/html'))return response;
 const html=commentHTML(await loadComments({path}));
 let added=false;
 const rewritten=html?new HTMLRewriter().on('body',{element(e){if(!added){e.append(html,{html:true});added=true;}}}).transform(response):response;
 const out=new Response(rewritten.body,rewritten);out.headers.set('Cache-Control','public,max-age=60,s-maxage=60');out.headers.delete('ETag');out.headers.delete('Last-Modified');out.headers.delete('Content-Length');return out;
}};
