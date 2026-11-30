import {useEffect,useState} from 'react';
import Link from 'next/link';
import ReactMarkdown from 'react-markdown';
import ResearchPage from '../components/ResearchPage';
import {useSiteAccount} from '../components/SiteAccount';
import {desktopPushCall} from '../lib/desktop-push';
import {desktopAlertRoute,type DesktopAlert} from '../lib/desktop-alert-route';
import {accountLoginUrl} from '../lib/site-auth';
type Article={id:string;title:string;text:string;images:{url:string}[];time:number|null};
export default function NotificationPost(){
 const {user,ready}=useSiteAccount();
 const [location,setLocation]=useState(''),[attempt,setAttempt]=useState(0);
 const [result,setResult]=useState<{uid:string;value:DesktopAlert&{article?:Article}}|null>(null);
 const [error,setError]=useState('');
 useEffect(()=>setLocation(window.location.pathname+window.location.search),[]);
 useEffect(()=>{
  if(!user||!location)return;
  let active=true;setResult(null);setError('');
  const id=new URL(location,'https://www.stockstobuynow.ai').searchParams.get('desktopAlert');
  if(!/^[a-f0-9]{64}$/.test(id||'')){setError('This alert link is incomplete. Please reopen the notification.');return;}
  desktopPushCall<DesktopAlert&{article?:Article}>({action:'open',id,read:true}).then(value=>{
   if(!active)return;
   setResult({uid:user.uid,value});
   const canonical=desktopAlertRoute(value);
   // Server-derived headline, stable ID and receipt. No new page build needed.
   if(canonical&&value.article)window.history.replaceState(window.history.state,'',canonical);
  }).catch(()=>{if(active)setError('We couldn’t verify access to this alert. Please try again.');});
  return()=>{active=false};
 },[user?.uid,location,attempt]);
 const value=result?.uid===user?.uid?result?.value:null,article=value?.article;
 return <ResearchPage title={article?.title||'Open research'} path={value?.href?.split('?')[0]||'/notification-post/'} noindex hideAppDownload>
  {!ready?<p role="status">Checking your account…</p>:!user?<section className="research-card"><h1>Sign in to open this post</h1><p>Use the same account as the app. Your membership and alert access rules apply.</p><Link className="research-cta" href={accountLoginUrl(location||'/account/')}>Sign in →</Link></section>:error?<section role="alert"><p>{error}</p><button onClick={()=>setAttempt(n=>n+1)}>Try again</button></section>:!value?<p role="status">Checking your access…</p>:value.closed?<section><h1>Alert unavailable</h1><p>{value.message}</p><Link href="/account/">Back to account</Link></section>:article?<article style={{maxWidth:820,margin:'0 auto',overflowWrap:'anywhere'}}>
   <h1>{article.title}</h1>
   <ReactMarkdown skipHtml>{article.text}</ReactMarkdown>
   {article.images.filter(image=>/^https:\/\//.test(image.url)).map((image,i)=><img key={i} src={image.url} alt={'Post illustration '+(i+1)} style={{maxWidth:'100%',height:'auto',marginTop:20}}/>)}
  </article>:<p>This notification does not contain a readable post.</p>}
 </ResearchPage>;
}
