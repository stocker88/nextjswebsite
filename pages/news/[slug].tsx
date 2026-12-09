import {latestOptionResult,type OptionResultPreviewData} from '../../lib/option-results';
import {SessionPerformanceCard,EarningsResultsCard} from '../../components/ResearchResultCards';
import ArticlePostEngagement from '../../components/ArticlePostEngagement';
import StockResults from '../../components/StockResults';
import EditorialPhoto from '../../components/EditorialPhoto';
import Head from 'next/head';
import Link from 'next/link';
import ResearchPage from '../../components/ResearchPage';
import StockLogo from '../../components/StockLogo';
import ResearchImages from '../../components/ResearchImages';
import {type InstrumentResearchProps} from '../../components/InstrumentResearch';
import CompanyResearchSection from '../../components/CompanyResearchSection';
import StockAppCTA from '../../components/StockAppCTA';
import {MoverArticle,moverArticles,moverArticleUrl,moverArticleSchema} from '../../lib/mover-research';
import {stockPageHref} from '../../lib/stock-page';
import {jsonLd,breadcrumbs} from '../../lib/seo';
import {catalog} from '../../lib/catalog';
import {loadStockResearch,loadStockEarnings} from '../../lib/stock-research-server';
import {recentStockNews} from '../../lib/stock-related-research';
import {fetchResearch} from '../../lib/research-server';
import {moverSocialImagePath} from '../../lib/mover-social-preview';
import styles from '../../styles/MoverStory.module.css';

export default function MoverStory({article:a,research,socialImage,optionResult}:{optionResult:OptionResultPreviewData|null;article:MoverArticle;research:InstrumentResearchProps|null;socialImage:{url:string;width:number;height:number;alt:string}}){
 const path=moverArticleUrl(a);
 const sector=a.kind==='sector_news';
 const money=(v:number)=>v.toLocaleString('en-US',{style:'currency',currency:'USD',maximumFractionDigits:2});
 const date=(value:string)=>new Intl.DateTimeFormat('en-US',{month:'short',day:'numeric',year:'numeric',timeZone:'America/New_York'}).format(new Date(value));
 const time=(value:string)=>new Intl.DateTimeFormat('en-US',{hour:'numeric',minute:'2-digit',timeZone:'America/New_York'}).format(new Date(value));
 const session=date(a.sessionDate+'T12:00:00Z');
 return <ResearchPage title={a.title} path={path} description={a.summary} socialImageUrl={socialImage.url} socialImageAlt={socialImage.alt} socialImageWidth={socialImage.width} socialImageHeight={socialImage.height} ogType="article" hideAppDownload>
 <Head><script type="application/ld+json" dangerouslySetInnerHTML={{__html:jsonLd(moverArticleSchema(a))}}/><script type="application/ld+json" dangerouslySetInnerHTML={{__html:jsonLd(breadcrumbs([{name:'Home',path:'/'},{name:'Stock Movers News',path:'/news/'},{name:a.title,path}]))}}/><meta property="article:published_time" content={a.publishedAt}/><meta property="article:modified_time" content={a.updatedAt}/></Head>
 <article className={styles.story} data-article-id={a.id} data-app-post-id={a.postId||undefined}>
 <Link className={styles.back} href="/news/">← Stock movers news</Link>
 <header className={styles.hero}>
 <div className={styles.topline}><span className={styles.tag}>{sector?'Sector news':a.kind==='manual_news'?'Company news':a.earningsPeriod?'Earnings results':'Market movers'}</span><time dateTime={a.sessionDate}>{session}</time></div>
 <div className={styles.identity}>{!sector&&<StockLogo symbol={a.symbol} src={'/assets/logo/'+encodeURIComponent(a.symbol)+'.webp'}/>}<span><strong>{a.companyName}</strong><small>{sector?a.symbols?.join(' · '):a.symbol} · {research?.item.industry||a.stockContext.industry}</small></span></div>
 <SessionPerformanceCard article={a}/>
 <h1>{a.title}</h1>
 <EarningsResultsCard article={a}/>
 <p className={styles.byline}>By {a.author.name}<span>Published <time dateTime={a.publishedAt}>{new Date(a.publishedAt).toLocaleString('en-US',{timeZone:'Europe/Paris',year:'numeric',month:'long',day:'numeric',hour:'numeric',minute:'2-digit',timeZoneName:'short'})}</time></span></p>
 {a.postId&&<ArticlePostEngagement postId={a.postId} interactive/>}
 <nav className={styles.jumps} aria-label="In this research"><a href="#recap">The recap</a><a href="#reports">{sector?'Company financials':'Financials & technicals'}</a><a href="#company-research">Explore {sector?'the companies':a.symbol} ↓</a></nav>
 </header>
 <EditorialPhoto photo={a.leadImage} priority/>
 <section className={styles.textSection}><span className={styles.kicker}>THE CATALYST</span><h2>{sector?'What happened':a.kind==='manual_news'?'The announcement':a.kind==='earnings_review'?'What the company reported':a.earningsPeriod?'Earnings and the stock move':'What is behind the stock move?'}</h2><p>{a.catalyst}</p></section>
 {(a.kind==='manual_news'||sector)&&a.sections?.map((section,i)=><section className={styles.textSection} key={i}><h2>{section.heading}</h2>{section.text.split('\n\n').map((p,j)=><p key={j}>{p}</p>)}</section>)}
 <section id="recap" className={styles.recap}><span className={styles.kicker}>AT A GLANCE</span><h2>{a.earningsPeriod?a.earningsPeriod+' earnings recap':'Latest company research'}</h2><p>{a.recap[0]}</p><ul>{a.recap.slice(1,7).map((point,i)=><li key={i}>{point}</li>)}</ul><p>{a.recap[7]}</p></section>
 <section id="reports" className={styles.reports}><span className={styles.kicker}>THE VISUAL RESEARCH</span><h2>{sector?'Three companies to watch':a.kind==='earnings_review'?'Financials, technicals and earnings':'Financials and technicals'}</h2><p className={styles.note}>Charts through {/^\d{4}-\d{2}-\d{2}$/.test(a.technicalDate)?date(a.technicalDate+'T12:00:00Z'):a.technicalDate}. {!sector&&a.kind!=='earnings_review'&&a.kind!=='manual_news'&&'The session move above may reflect later news.'}</p>
 <ResearchImages appOnly={false} images={a.images.map(image=>({url:image.url,thumbnailUrl:image.thumbnailUrl,filename:image.title+'.png',width:image.width,height:image.height}))}/>
</section>
 <section className={styles.textSection}><span className={styles.kicker}>WHAT TO WATCH</span><h2>{sector?'Investor risks and next steps':'Technical setup and risks'}</h2><p>{a.setup}</p></section>
 <p className={styles.disclosure}>{a.disclosure}</p>
 </article>
 {!sector&&<StockResults result={optionResult}/>}
 <div id="company-research">{sector?<p>{a.symbols?.map(symbol=><Link key={symbol} href={stockPageHref(symbol)} style={{marginRight:20}}>{symbol} research →</Link>)}</p>:research?<CompanyResearchSection research={research}/>:<StockAppCTA symbol={a.symbol}/>}</div>
 </ResearchPage>;
}
export function getStaticPaths(){return {paths:moverArticles.map(a=>({params:{slug:a.slug}})),fallback:false};}
export async function getStaticProps({params}:{params:{slug:string}}){
 const article=moverArticles.find(a=>a.slug===params.slug);if(!article)return {notFound:true};
 const expectedImage=moverSocialImagePath(article);
 const generated=require('node:fs').existsSync(require('node:path').join(process.cwd(),'public',expectedImage));
 const fallback=article.leadImage||article.images[0];
 const socialImage=generated?{url:`https://www.stockstobuynow.ai${expectedImage}`,width:1200,height:630,alt:`${article.symbol} ${article.marketSession} price chart`}:{url:fallback.url,width:fallback.width,height:fallback.height,alt:fallback.alt};
 const item=catalog.find(i=>i.symbol===article.symbol);
 const research=item?{item,news:recentStockNews(await fetchResearch(),item.symbol),bundle:item.type==='EQUITY'?loadStockResearch(item.symbol):null,calendar:item.type==='EQUITY'?loadStockEarnings(item.symbol):null}:null;
 return {props:{article,research,socialImage,optionResult:latestOptionResult(article.symbol)}};
}
