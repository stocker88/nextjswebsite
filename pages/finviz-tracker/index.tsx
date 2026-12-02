import Head from 'next/head';
import Header from '../../components/layout/Header';
import StockHeatmap from '../../components/heatmap/StockHeatmap';
import {HeatSnapshot} from '../../lib/market-heatmap';
import {loadHeatmap} from '../../lib/market-heatmap-server';
import {breadcrumbs,jsonLd,SITE} from '../../lib/seo';
import styles from '../../components/heatmap/Heatmap.module.css';
const title='FinViz Pre Market and After Hours Heatmap Made Free';
const description='Explore FinViz Tracker: free pre-market and after-hours stock heatmaps, performance periods, sector filters and disclosed portfolios by Stocks To Buy Now Research.';
const path='/finviz-tracker/';
export default function FinVizTracker({snapshot}:{snapshot:HeatSnapshot}){
 return <><Head><title>{title}</title><meta name="description" content={description}/><link rel="canonical" href={SITE+path}/><meta property="og:title" content={title}/><meta property="og:description" content={description}/><meta property="og:url" content={SITE+path}/><meta property="og:type" content="website"/><meta name="twitter:card" content="summary"/><meta name="twitter:title" content={title}/><meta name="twitter:description" content={description}/><script type="application/ld+json" dangerouslySetInnerHTML={{__html:jsonLd({'@context':'https://schema.org','@type':'WebApplication',name:'FinViz Tracker',headline:title,description,url:SITE+path,applicationCategory:'FinanceApplication',operatingSystem:'Any',isAccessibleForFree:true,offers:{'@type':'Offer',price:'0',priceCurrency:'USD'},publisher:{'@type':'Organization',name:'Stocks To Buy Now Research',url:SITE+'/'}})}}/><script type="application/ld+json" dangerouslySetInnerHTML={{__html:jsonLd(breadcrumbs([{name:'Home',path:'/'},{name:'FinViz Tracker',path}]))}}/></Head>
 <Header homeHref="/" forceDark navBasePath="/"/>
 <main className={styles.page}><div className={styles.container}>
 <header className={styles.hero}><div><h1>{title}</h1><p>Explore the market with FinViz Tracker. Switch between pre-market, after-hours and regular-session performance. Compare sectors, choose a portfolio, or follow your own watchlist—all in one free stock heatmap.</p></div></header>
 <StockHeatmap initial={snapshot} sharePath={path} allPeriods/>
 <section className={styles.guides} aria-label="FinViz Tracker guide"><article>
 <h2>One heatmap, every available market session</h2><p>Select Pre-market to compare available quotes with the previous regular close, or After-hours to compare them with the same day’s regular close. Each view shows its data timestamp. Gray tiles mean a quote or comparable history is unavailable.</p>
 <h2>Compare periods and portfolios</h2><p>Choose daily, weekly, monthly, three-month, six-month, year-to-date, one-year, three-year or five-year performance. Use the portfolio picker to explore disclosed holdings, including available stock, call and put positions. Portfolio colors show the underlying stock returns; they are not fund or option returns.</p>
 <h2>Make the view yours</h2><p>Search a ticker, focus on a sector, change tile sizing or grouping, and save stocks to your browser’s watchlist. Switch to the table for exact values, or share a link that keeps your selected session, period and portfolio.</p>
 <p><a href="/stock-market-heatmap/">Stock market heatmap</a> · <a href="/premarket-stock-heatmap/">Pre-market heatmap</a> · <a href="/after-hours-stock-heatmap/">After-hours heatmap</a> · <a href="/fear-and-greed-index/">Fear and Greed Index</a></p>
 </article></section>
 <footer className={styles.footer}><a href="/">Stocks To Buy Now Research</a><p>FinViz Tracker is an independent Stocks To Buy Now Research tool and is not affiliated with FINVIZ. Quotes and holdings reflect the available dated data.</p></footer>
 </div></main></>;
}
export async function getStaticProps(){const data=await loadHeatmap();return {props:{snapshot:{...data,rows:data.rows.slice(0,100)}},revalidate:300};}
