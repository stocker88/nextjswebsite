export type AttachmentStep={postId:string;commentId?:string};
export function attachmentPath(raw:string|null):AttachmentStep[]{
 if(!raw)return [];
 const path=JSON.parse(raw);
 if(!Array.isArray(path)||path.length>8||path.some(s=>!s||!/^[A-Za-z0-9_-]{1,200}$/.test(s.postId)||s.commentId!==undefined&&!/^[A-Za-z0-9_-]{1,200}$/.test(s.commentId)))throw new Error('Invalid attachment path');
 return path.map(s=>({postId:s.postId,...(s.commentId?{commentId:s.commentId}:{})}));
}
export function attachmentUrl(location:string,postId:string,commentId?:string):string{
 const url=new URL(location,'https://www.stockstobuynow.ai');
 const path=attachmentPath(url.searchParams.get('threadPath'));
 return '/notification-post/?'+new URLSearchParams({desktopAlert:url.searchParams.get('desktopAlert')||'',threadPath:JSON.stringify([...path,{postId,...(commentId?{commentId}:{})}])}).toString();
}
