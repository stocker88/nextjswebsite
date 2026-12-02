import {useRouter} from 'next/router';
import DiscussionSkeleton from '../components/DiscussionSkeleton';
import {savedDiscussionAccount,readDiscussion,rememberDiscussion,forgetDiscussion} from '../lib/discussion-cache';
const useFirstPaint=typeof window==='undefined'?useEffect:useLayoutEffect;
import {createContext,useContext,useEffect,useLayoutEffect,useState} from 'react';
import {attachmentPath,attachmentUrl} from '../lib/attachment-route';
const AttachmentLocation=createContext('');
import Head from 'next/head';
import {commentThreads,type ThreadNode} from '../lib/comment-threads';
import DiscussionContextHeader from '../components/DiscussionContextHeader';
import DiscussionImages from '../components/DiscussionImages';
import {isResearchPost,researchCopy} from '../lib/research-post-format';
import Link from 'next/link';
import ReactMarkdown from 'react-markdown';
import Header from '../components/layout/Header';
import {useSiteAccount} from '../components/SiteAccount';
import {desktopPushCall} from '../lib/desktop-push';
import {desktopAlertRoute,type DesktopAlert} from '../lib/desktop-alert-route';
import {accountLoginUrl} from '../lib/site-auth';
import s from '../styles/NotificationThread.module.css';
type Post={symbols?:string[];parentId?:string|null;isAIAdvisor?:boolean;isResearch?:boolean;id:string;title:string;text:string;author?:string;avatar?:string;images:{url:string}[];time:number|null;likes?:number;liked?:boolean;attachments?:Post[];replyTo?:{author:string;text:string}|null};
type Result=DesktopAlert&{article?:Post;comments?:Post[];nextCursor?:{id:string;time:number}|null};
export function AttachedPostPreview({post,commentId}:{post:Post;commentId?:string}){
 const source=useContext(AttachmentLocation);
 const href=attachmentUrl(source,post.id,commentId);
 if(isResearchPost(post)){
  const copy=researchCopy(post.text);
  const summary=copy.markdown.split(/\n\s*\n/).find(part=>part.trim())||'';
  return <section className={`${s.attachedResearch} ${s.researchPost}`} aria-label="Attached research" onClick={event=>{if(!(event.target as HTMLElement).closest('a,button'))window.location.assign(href);}}>
   <header className={s.author}><img src="/assets/images/stockerRobotIcon.png" alt=""/><div><strong>Stocks to Buy Now Research</strong><span className={s.attachedResearchLabel}>RESEARCH</span></div></header>
   <DiscussionContextHeader symbols={post.symbols}/><h3 className={s.attachedResearchTitle}><a href={href}>{copy.title}</a></h3>
   {summary&&<div className={s.quickTake}><strong>Quick take</strong><div><ReactMarkdown skipHtml>{summary}</ReactMarkdown></div></div>}
   <DiscussionImages images={post.images||[]}/>
   <a className={s.readResearch} href={href}>View thread & comments <span aria-hidden="true">→</span></a>
  </section>;
 }
 const thumbnail=post.images?.find(image=>/^https:\/\//.test(image.url));
 const time=post.time?new Date(post.time>1e12?post.time:post.time*1000):null;
 return <div className={s.attachmentPreview}>
  <a className={s.previewSummary} href={href}>
   <span className={s.previewAuthor}>
    {post.avatar&&/^https:\/\//.test(post.avatar)?<img src={post.avatar} alt="" loading="lazy"/>:<span className={s.previewAvatar}>{(post.author||'M').slice(0,1).toUpperCase()}</span>}
    <span><strong>{post.author||'Member'}</strong>{time&&!Number.isNaN(time.getTime())&&<time dateTime={time.toISOString()}>{time.toLocaleDateString('en-GB',{month:'short',day:'numeric',year:'numeric',timeZone:'UTC'})}</time>}</span>
   </span>
   <span className={s.previewBody}>
    {thumbnail&&<img className={s.previewThumbnail} src={thumbnail.url} alt="Attached post preview" loading="lazy"/>}
    <span className={s.previewExcerpt}>{post.text.replace(/[#*_`]/g,'').trim()}</span>
   </span>
   <span className={s.previewAction}>View thread & comments <span aria-hidden="true">→</span></span>
  </a>
 </div>;
}
function PostContent({post,comment=false,nested=false,onLike,onShare}:{post:Post;comment?:boolean;nested?:boolean;onLike?:(id:string)=>Promise<{liked:boolean;likes:number}>;onShare?:()=>Promise<void>}){
 const [reaction,setReaction]=useState<{liked:boolean;likes:number}|null>(null),[busy,setBusy]=useState(false),[actionError,setActionError]=useState('');
 const liked=reaction?.liked??post.liked,likes=reaction?.likes??post.likes??0;
 async function like(){if(!onLike||busy||liked)return;setBusy(true);setActionError('');try{setReaction(await onLike(post.id));}catch{setActionError('Could not save your like. Please try again.');}finally{setBusy(false);}}

 const research=isResearchPost(post),copy=research?researchCopy(post.text):null;
 const time=post.time?new Date(post.time>1e12?post.time:post.time*1000):null;
 return <article className={`${comment?s.comment:s.post} ${research?s.researchPost:''}`}>
  <header className={s.author}>{research?<img src="/assets/images/stockerRobotIcon.png" alt="Stocks to Buy Now Research"/>:post.avatar&&/^https:\/\//.test(post.avatar)?<img src={post.avatar} alt=""/>:<span className={s.avatar}>{(post.author||'M').slice(0,1).toUpperCase()}</span>}<div><strong>{research?'Stocks to Buy Now Research':post.author||'Member'}</strong>{time&&!Number.isNaN(time.getTime())&&<time dateTime={time.toISOString()}>{time.toLocaleDateString('en-GB',{month:'short',day:'numeric',year:'numeric',timeZone:'UTC'})}</time>}</div></header>
  {post.replyTo&&!nested&&<blockquote className={s.reply}><strong>Replying to {post.replyTo.author}</strong><p>{post.replyTo.text}</p></blockquote>}
  {nested&&post.replyTo&&<p className={s.replyLabel}>Replying to {post.replyTo.author}</p>}
  <DiscussionContextHeader symbols={post.symbols}/>
  {copy&&<h2 className={s.researchTitle}>{copy.title}</h2>}
  <div className={s.text}><ReactMarkdown skipHtml>{copy?copy.markdown:post.text}</ReactMarkdown></div>
  <DiscussionImages images={post.images||[]}/>
  {onLike||onShare?<div className={s.actions}>
   {onLike&&<button aria-pressed={!!liked} disabled={busy||!!liked} onClick={()=>void like()}>{liked?'♥':'♡'} {liked?'Liked':'Like'}{likes>0?' · '+likes:''}</button>}
   {onShare&&<button onClick={()=>void onShare().catch(()=>setActionError('Could not share this post. Please try again.'))}>Share</button>}
  </div>:!!likes&&<p className={s.count}>{likes} {likes===1?'like':'likes'}</p>}
  {actionError&&<p role="alert">{actionError}</p>}
  {post.attachments?.map(attached=><AttachedPostPreview key={attached.id} post={attached} commentId={comment?post.id:undefined}/>)}
 </article>;
}
type DiscussionProps={comments:Post[];onLike?:(id:string)=>Promise<{liked:boolean;likes:number}>;onShare?:()=>Promise<void>};
function CommentBranch({node,depth=0,onLike,onShare}:{node:ThreadNode<Post>;depth?:number;onLike?:DiscussionProps['onLike'];onShare?:DiscussionProps['onShare']}){
 const [showAll,setShowAll]=useState(false);
 const replies=showAll?node.replies:node.replies.slice(0,20);
 return <div className={s.commentThread}>
  <PostContent post={node.comment} comment nested={depth>0} onLike={onLike} onShare={onShare}/>
  {node.replies.length>0&&<div className={`${s.threadReplies} ${depth>=2?s.threadRepliesFlat:''}`} role="group" aria-label={`Replies to ${node.comment.author||'Member'}`}>
   {replies.map(reply=><CommentBranch key={reply.comment.id} node={reply} depth={depth+1} onLike={onLike} onShare={onShare}/>)}
   {node.replies.length>20&&<button className={s.moreReplies} onClick={()=>setShowAll(v=>!v)}>{showAll?'Show fewer replies':`Show ${node.replies.length-20} more replies`}</button>}
  </div>}
 </div>;
}
export function ThreadedComments({comments,onLike,onShare}:DiscussionProps){return <div className={s.commentThreads}>{commentThreads(comments).map(node=><CommentBranch key={node.comment.id} node={node} onLike={onLike} onShare={onShare}/>)}</div>;}
export default function NotificationPost(){
 const {user,ready,error:authError}=useSiteAccount();
 const router=useRouter();
 const [savedUid,setSavedUid]=useState<string|null>(null);
 const [location,setLocation]=useState(''),[attempt,setAttempt]=useState(0),[loadingMore,setLoadingMore]=useState(false);
 const [result,setResult]=useState<{uid:string;value:Result}|null>(null);
 const [error,setError]=useState(''),[moreError,setMoreError]=useState(''),[shareStatus,setShareStatus]=useState('');
 useFirstPaint(()=>{
  const path=window.location.pathname+window.location.search,uid=savedDiscussionAccount();
  setLocation(path);setSavedUid(uid);
  if(uid){const cached=readDiscussion<Result>(uid,path);if(cached)setResult({uid,value:cached});}
 },[]);
 useEffect(()=>{
  if(ready&&!user&&!authError&&location){setResult(null);void router.replace(accountLoginUrl(location)+'&mode=create');}
 },[ready,user?.uid,authError,location]);
 useEffect(()=>{
  const refresh=()=>{if(document.visibilityState==='visible')setAttempt(n=>n+1);};
  window.addEventListener('focus',refresh);window.addEventListener('online',refresh);
  return()=>{window.removeEventListener('focus',refresh);window.removeEventListener('online',refresh);};
 },[]);
 const threadPath=(()=>{try{return attachmentPath(location?new URL(location,'https://www.stockstobuynow.ai').searchParams.get('threadPath'):null);}catch{return null;}})();
 const receipt=location?new URL(location,'https://www.stockstobuynow.ai').searchParams.get('desktopAlert'):null;
 useEffect(()=>{
  if(!user||!location)return;
  let active=true;setError('');setMoreError('');
  setResult(previous=>previous?.uid===user.uid?previous:(()=>{const cached=readDiscussion<Result>(user.uid,location);return cached?{uid:user.uid,value:cached}:null;})());
  if(threadPath===null||!/^[a-f0-9]{64}$/.test(receipt||'')){setError('This alert link is incomplete. Please reopen the notification.');return;}
  desktopPushCall<Result>({action:'open',id:receipt,threadPath,read:true}).then(value=>{
   if(!active)return;
   rememberDiscussion(user.uid,location,value);
   setResult({uid:user.uid,value});
   const canonical=desktopAlertRoute(value);
   if(canonical&&value.article&&location.startsWith('/stock-market-news/'))window.history.replaceState(window.history.state,'',canonical);
  }).catch(cause=>{if(!active)return;
   if(['functions/permission-denied','functions/unauthenticated','functions/not-found'].includes(cause?.code)){forgetDiscussion(user.uid,location);setResult(null);}
   setError('Couldn’t refresh this post. Please try again.');
  });
  return()=>{active=false};
 },[user?.uid,location,attempt]);
 const displayUid=ready?user?.uid:savedUid;
 const value=displayUid&&result?.uid===displayUid?result.value:null,article=value?.article;
 async function like(id:string){return desktopPushCall<{liked:boolean;likes:number}>({action:'open',id:receipt,threadPath,reaction:'like',...(id!==article?.id?{commentId:id}:{})});}
 async function share(){
  const url=new URL(location,window.location.origin);
  if(navigator.share){try{await navigator.share({title:article?.title||'Stocks to Buy Now Research',url:url.href});}catch(error){if((error as Error).name!=='AbortError')throw error;}}
  else{await navigator.clipboard.writeText(url.href);setShareStatus('Post link copied.');}
 }

 async function loadMore(){
  if(!user||!value?.nextCursor||loadingMore)return;
  const uid=user.uid;setLoadingMore(true);setMoreError('');
  try{const next=await desktopPushCall<Result>({action:'open',id:receipt,threadPath,read:true,cursor:value.nextCursor});
   setResult(previous=>{if(previous?.uid!==uid)return previous;if(next.closed){forgetDiscussion(uid,location);return {uid,value:next};}const comments=[...(previous.value.comments||[]),...(next.comments||[])];return {uid,value:{...next,comments:comments.filter((c,i)=>comments.findIndex(x=>x.id===c.id)===i)}}});
  }catch(cause){if(['functions/permission-denied','functions/unauthenticated','functions/not-found'].includes((cause as {code?:string})?.code||'')){forgetDiscussion(uid,location);setResult(null);setError('This thread is no longer available for your account.');}else setMoreError('Could not load more comments. Please try again.');}finally{setLoadingMore(false);}
 }
 return <><style jsx global>{`html, body, #__next, #__next > .App { background: #080e19 !important; min-height: 100%; }`}</style><Head><title>{article?.author?article.author+' · ':''}Research discussion | Stocks to Buy Now Research</title><meta name="robots" content="noindex,nofollow"/></Head><Header homeHref="/" navBasePath="/" forceDark hideAppDownload/>
 <AttachmentLocation.Provider value={location}><main className={`${s.page} ${ready&&!user?s.signedOutPage:''}`}><Link href="/">← Back to home</Link>
 {!value?(error||authError?<section role="alert"><p>{error||'Couldn’t restore your session. Please try again.'}</p><button onClick={()=>authError?window.location.reload():setAttempt(n=>n+1)}>Try again</button></section>:<DiscussionSkeleton/>):value.closed?<section><h1>Alert unavailable</h1><p>{value.message}</p><Link href="/account/">Back to account</Link></section>:article?<>
 {error&&<p role="status">{error} <button onClick={()=>setAttempt(n=>n+1)}>Retry</button></p>}<PostContent key={displayUid+':'+article.id} post={article} onLike={user?like:undefined} onShare={share}/>{shareStatus&&<p role="status">{shareStatus}</p>}
 <section aria-label="Comments" className={s.discussion}><div className={s.heading}><h2>Comments</h2><button onClick={()=>setAttempt(n=>n+1)}>Refresh discussion</button></div>
 {value.comments?.length?<ThreadedComments key={user?.uid} comments={value.comments} onLike={user?like:undefined} onShare={share}/>:<p>No visible comments yet.</p>}
 {moreError&&<p role="alert">{moreError}</p>}{value.nextCursor&&<button disabled={loadingMore} onClick={()=>void loadMore()}>{loadingMore?'Loading…':'Load more comments'}</button>}
 </section></>:<p>This notification does not contain a readable post.</p>}
 </main></AttachmentLocation.Provider></>;
}
