export type DesktopAlert={closed?:boolean;message?:string;title?:string;body?:string;postId?:string;ultraPostId?:string;topic?:string;notificationType?:string;href?:string};
// Only consume the server's verified result, never a URL from a push payload.
export function desktopAlertRoute(alert:DesktopAlert):string|null{
 if(alert.closed)return null;
 if(alert.href&&/^\/stock-market-news\/[a-z0-9-]+--[A-Za-z0-9_-]+\/\?desktopAlert=[a-f0-9]{64}$/.test(alert.href))return alert.href;
 if(alert.href?.startsWith('/read/?next=')){
  try{
   const url=new URL(alert.href,'https://www.stockstobuynow.ai');
   const next=url.searchParams.get('next')||'';
   if(/^\/(?:stock-market-news|results|news|catalysts)\/[A-Za-z0-9_%./-]+\/?$/.test(next)&&!next.includes('..'))return '/read/?next='+encodeURIComponent(next);
  }catch{/* Leave malformed destinations in the guarded alert dialog. */}
 }
 if(['insight_post','insightPostTaggedNotificationType'].includes(alert.notificationType||'')&&/^[A-Za-z0-9_-]{1,150}$/.test(alert.postId||''))return '/continue/';
 return null;
}
