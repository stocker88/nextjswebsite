import {useEffect,useState} from 'react';
import Head from 'next/head';
import Link from 'next/link';
import ReactMarkdown from 'react-markdown';
import Header from '../components/layout/Header';
import {useSiteAccount} from '../components/SiteAccount';
import {desktopPushCall} from '../lib/desktop-push';
import {desktopAlertRoute,type DesktopAlert} from '../lib/desktop-alert-route';
import {accountLoginUrl} from '../lib/site-auth';
import s from '../styles/NotificationThread.module.css';
type Post={id:string;title:string;text:string;author?:string;avatar?:string;images:{url:string}[];time:number|null;likes?:number;attachments?:Post[];replyTo?:{author:string;text:string}|null};
type Result=DesktopAlert&{article?:Post;comments?:Post[];nextCursor?:{id:string;time:number}|null};
function AttachedPostPreview({post}:{post:Post}){
 const thumbnail=post.images?.find(image=>/^https:\/\//.test(image.url));
 const time=post.time?new Date(post.time>1e12?post.time:post.time*1000):null;
 return <details className={s.attachmentPreview}>
  <summary className={s.previewSummary}>
   <span className={s.previewAuthor}>
    {post.avatar&&/^https:\/\//.test(post.avatar)?<img src={post.avatar} alt="" loading="lazy"/>:<span className={s.previewAvatar}>{(post.author||'M').slice(0,1).toUpperCase()}</span>}
    <span><strong>{post.author||'Member'}</strong>{time&&!Number.isNaN(time.getTime())&&<time dateTime={time.toISOString()}>{time.toLocaleDateString(undefined,{month:'short',day:'numeric',year:'numeric'})}</time>}</span>
   </span>
   <span className={s.previewBody}>
    {thumbnail&&<img className={s.previewThumbnail} src={thumbnail.url} alt="Attached post preview" loading="lazy"/>}
    <span className={s.previewExcerpt}>{post.text.replace(/[#*_`]/g,'').trim()}</span>
   </span>
   <span className={s.previewAction}><span className={s.previewOpen}>View post</span><span className={s.previewClose}>Close preview</span><span aria-hidden="true">⌄</span></span>
  </summary>
  <div className={s.previewFull}><PostContent post={post}/></div>
 </details>;
}
function PostContent({post,comment=false}:{post:Post;comment?:boolean}){
 const time=post.time?new Date(post.time>1e12?post.time:post.time*1000):null;
 return <article className={comment?s.comment:s.post}>
  <header className={s.author}>{post.avatar&&/^https:\/\//.test(post.avatar)?<img src={post.avatar} alt=""/>:<span className={s.avatar}>{(post.author||'M').slice(0,1).toUpperCase()}</span>}<div><strong>{post.author||'Member'}</strong>{time&&!Number.isNaN(time.getTime())&&<time dateTime={time.toISOString()}>{time.toLocaleDateString(undefined,{month:'short',day:'numeric',year:'numeric'})}</time>}</div></header>
  {post.replyTo&&<blockquote className={s.reply}><strong>Replying to {post.replyTo.author}</strong><p>{post.replyTo.text}</p></blockquote>}
  <div className={s.text}><ReactMarkdown skipHtml>{post.text}</ReactMarkdown></div>
  {post.images?.filter(image=>/^https:\/\//.test(image.url)).map((image,i)=><a key={image.url} href={image.url} target="_blank" rel="noopener noreferrer"><img className={s.image} src={image.url} alt={'Post image '+(i+1)} loading="lazy"/></a>)}
  {!!post.likes&&<p className={s.count}>{post.likes} {post.likes===1?'like':'likes'}</p>}
  {post.attachments?.map(attached=><AttachedPostPreview key={attached.id} post={attached}/>)}
 </article>;
}
export default function NotificationPost(){
 const {user,ready}=useSiteAccount();
 const [location,setLocation]=useState(''),[attempt,setAttempt]=useState(0),[loadingMore,setLoadingMore]=useState(false);
 const [result,setResult]=useState<{uid:string;value:Result}|null>(null);
 const [error,setError]=useState(''),[moreError,setMoreError]=useState('');
 useEffect(()=>setLocation(window.location.pathname+window.location.search),[]);
 const receipt=location?new URL(location,'https://www.stockstobuynow.ai').searchParams.get('desktopAlert'):null;
 useEffect(()=>{
  if(!user||!location)return;
  let active=true;setResult(null);setError('');setMoreError('');
  if(!/^[a-f0-9]{64}$/.test(receipt||'')){setError('This alert link is incomplete. Please reopen the notification.');return;}
  desktopPushCall<Result>({action:'open',id:receipt,read:true}).then(value=>{
   if(!active)return;
   setResult({uid:user.uid,value});
   const canonical=desktopAlertRoute(value);
   if(canonical&&value.article)window.history.replaceState(window.history.state,'',canonical);
  }).catch(()=>{if(active)setError('We couldn’t verify access to this alert. Please try again.');});
  return()=>{active=false};
 },[user?.uid,location,attempt]);
 const value=result?.uid===user?.uid?result?.value:null,article=value?.article;
 async function loadMore(){
  if(!user||!value?.nextCursor||loadingMore)return;
  const uid=user.uid;setLoadingMore(true);setMoreError('');
  try{const next=await desktopPushCall<Result>({action:'open',id:receipt,read:true,cursor:value.nextCursor});
   setResult(previous=>{if(previous?.uid!==uid)return previous;if(next.closed)return {uid,value:next};const comments=[...(previous.value.comments||[]),...(next.comments||[])];return {uid,value:{...next,comments:comments.filter((c,i)=>comments.findIndex(x=>x.id===c.id)===i)}}});
  }catch{setMoreError('Could not load more comments. Please try again.');}finally{setLoadingMore(false);}
 }
 return <><style jsx global>{`html, body, #__next, #__next > .App { background: #080e19 !important; min-height: 100%; }`}</style><Head><title>{article?.author?article.author+' · ':''}Research discussion | Stocks to Buy Now Research</title><meta name="robots" content="noindex,nofollow"/></Head><Header homeHref="/" navBasePath="/" forceDark hideAppDownload/>
 <main className={s.page}><Link href="/">← Back to home</Link>
 {!ready?<p role="status">Checking your account…</p>:!user?<section className={s.post}><h1>Sign in to open this post</h1><p>Use the same account as the app. Your membership and alert access rules apply.</p><Link href={accountLoginUrl(location||'/account/')}>Sign in →</Link></section>:error?<section role="alert"><p>{error}</p><button onClick={()=>setAttempt(n=>n+1)}>Try again</button></section>:!value?<p role="status">Checking your access…</p>:value.closed?<section><h1>Alert unavailable</h1><p>{value.message}</p><Link href="/account/">Back to account</Link></section>:article?<>
 <h1 className={s.title}>Post & discussion</h1><PostContent post={article}/>
 <section aria-label="Comments" className={s.discussion}><div className={s.heading}><h2>Comments</h2><button onClick={()=>setAttempt(n=>n+1)}>Refresh discussion</button></div>
 {value.comments?.length?value.comments.map(comment=><PostContent key={comment.id} post={comment} comment/>):<p>No visible comments yet.</p>}
 {moreError&&<p role="alert">{moreError}</p>}{value.nextCursor&&<button disabled={loadingMore} onClick={()=>void loadMore()}>{loadingMore?'Loading…':'Load more comments'}</button>}
 </section></>:<p>This notification does not contain a readable post.</p>}
 </main></>;
}
