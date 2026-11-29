import PageContents from './PageContents';
import {useRef,useEffect} from 'react';
import {useRouter} from 'next/router';
import {installPredictionConversions} from '../lib/prediction-conversions';
import {useSiteLanguage} from '../lib/localization/use-site-language';
import {englishPath} from '../lib/localization/routes';
import ShareControl from './ShareControl';
import TrackRecordDownload from './TrackRecordDownload';
import Head from 'next/head';
import Header from './layout/Header';
import ResearchSections from './ResearchSections';
import Link from 'next/link';
import type {ReactNode} from 'react';
export default function ResearchPage({title, path, children, description = title, noindex = false, hideAppDownload = false, hideResearchNavigation = false, predictionLayout = false, socialImageUrl = "https://www.stockstobuynow.ai/assets/images/research-platform-social.png", socialImageAlt = "Stocks To Buy Now Research research platform", socialImageWidth = 1200, socialImageHeight = 630, ogType = "website"}: {title:string; path:string; children:ReactNode; description?:string; noindex?:boolean; hideAppDownload?:boolean;hideResearchNavigation?:boolean;predictionLayout?:boolean;socialImageUrl?:string;socialImageAlt?:string;socialImageWidth?:number;socialImageHeight?:number;ogType?:string}) {
  const {t,href}=useSiteLanguage();
  const router=useRouter();
  const conversionPath=router.asPath.split(/[?#]/)[0];
  useEffect(()=>installPredictionConversions(),[conversionPath]);
  const basePath=englishPath(path);
  const contentRef=useRef<HTMLElement>(null);
  const showContents=/^\/(?:prediction\/[^/]+(?:\/[^/]+)?|stocks\/[^/]+(?:\/(?:forecast|earnings))?)\/?$/.test(basePath);
  const stockDirectory = /^\/stocks(?:\/page\/\d+)?(?:\?|\/?$)/.test(basePath);
  return <>
    <Head>
      <title>{basePath.startsWith('/prediction/')?title:`${title} | Stocks To Buy Now Research`}</title>
      <meta name="description" content={description} />
      <link key="canonical" rel="canonical" href={`https://www.stockstobuynow.ai${path}`} />
      <meta name="robots" content={noindex ? "noindex,follow" : "index,follow,max-image-preview:large"} />
      <meta property="og:title" content={title} />
      <meta property="og:url" content={`https://www.stockstobuynow.ai${path}`} />
      <meta property="og:type" content={ogType} />
      <meta property="og:description" content={description} />
      <meta property="og:site_name" content="Stocks To Buy Now Research" />
      <meta property="og:image" content={socialImageUrl} />
      <meta property="og:image:type" content={socialImageUrl.includes(".png")?"image/png":"image/jpeg"} />
      <meta property="og:image:width" content={String(socialImageWidth)} />
      <meta property="og:image:height" content={String(socialImageHeight)} />
      <meta property="og:image:alt" content={socialImageAlt} />
      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:title" content={title} />
      <meta name="twitter:description" content={description} />
      <meta name="twitter:image" content={socialImageUrl} />
      <meta name="twitter:image:alt" content={socialImageAlt} />
    </Head>
    <Header homeHref="/" navBasePath="/" forceDark hideAppDownload={hideAppDownload} />
    {showContents&&<PageContents content={contentRef} path={path}/>}
    <main ref={contentRef} data-page-contents={showContents||undefined} className={predictionLayout ? "prediction-layout" : stockDirectory ? "stock-directory" : basePath === "/trading-tools/" ? "trading-tools" : basePath.startsWith("/crypto-prediction") ? "crypto-research" : undefined}>
      {!noindex && !predictionLayout && (path.replace(/\/$/,'')==='/methodology' ? <div className="research-share-actions"><ShareControl title={title} path={path}/><TrackRecordDownload /></div> : <ShareControl title={title} path={path}/>)}
      {stockDirectory ? children : !hideResearchNavigation && <div className={predictionLayout?"prediction-nav-top":undefined}><ResearchSections path={path} /></div>}
      {!stockDirectory && children}
      {predictionLayout&&!hideResearchNavigation&&<div className="prediction-nav-bottom"><ResearchSections path={path}/></div>}
      <nav className="research-resources" aria-label={t('Research resources')}>
        {[
          {href:'/stocks',label:'Browse stocks',icon:'M3 17l6-6 4 4 8-10 M15 5h6v6'},
          {href:'/glossary',label:'Investing glossary',icon:'M12 5v15 M12 5C8 2 4 3 2 4v15c3-2 7-2 10 1 3-3 7-3 10-1V4c-2-1-6-2-10 1'},
          {href:'/editorial-policy',label:'Editorial standards',icon:'M12 3l8 3v6c0 5-8 9-8 9s-8-4-8-9V6l8-3 M8 12l3 3 5-6'},
          {href:'/methodology',label:'Research methodology',icon:'M4 6h16 M4 12h16 M4 18h16 M8 3v6 M16 9v6 M10 15v6'},
          {href:'/learn',label:'Free educational courses',icon:'M2 9l10-5 10 5-10 5-10-5 M6 11v6c4 3 8 3 12 0v-6 M22 9v7'},
        ].map(resource => {
          const current = path.split('?')[0];
          const active = current === resource.href || current.startsWith(resource.href + '/') || (resource.href === '/stocks' && current.startsWith('/instruments/'));
          return <Link key={resource.href} href={href(resource.href)} aria-current={active ? 'page' : undefined}>
            <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={resource.icon}/></svg>
            <span>{t(resource.label)}</span>
          </Link>;
        })}
      </nav>
    </main>
    <style jsx>{`
      .prediction-nav-bottom{display:none}
      @media(min-width:1024px){main[data-page-contents]{padding-left:max(260px,calc((100vw - 1000px)/2));padding-right:max(24px,calc((100vw - 1000px)/2))}main[data-page-contents] :global(h2){scroll-margin-top:150px}}
      main.prediction-layout{min-width:0;max-width:100%;box-sizing:border-box}
      main.prediction-layout > :global(*){min-width:0;max-width:100%;box-sizing:border-box}
      @media(max-width:700px){main.prediction-layout{padding:24px 12px 28px}.prediction-nav-top{display:none}.prediction-nav-bottom{display:block;margin:24px 0}main.prediction-layout :global(.public-copy){font-size:14px;line-height:1.55;overflow-wrap:anywhere}main.prediction-layout :global(.public-copy h1){font-size:28px;margin:8px 0 12px}main.prediction-layout :global(.public-copy p){margin:8px 0 14px}main.prediction-layout :global(p),main.prediction-layout :global(a){overflow-wrap:anywhere}}
      @media(min-width:1024px) and (max-width:1359px){main[data-page-contents]{padding-left:216px;padding-right:20px}}
      .research-share-actions{display:flex;justify-content:flex-end;align-items:center;gap:8px;flex-wrap:wrap;margin:8px 0}
      .stock-directory .research-resources {display:flex;flex-wrap:wrap;gap:6px 20px;margin:28px 0 0;padding-top:18px;border-top:1px solid #ffffff12;}
      .stock-directory .research-resources :global(a),.stock-directory .research-resources :global(a[aria-current="page"]) {padding:4px 0;min-height:28px;border:0;background:none;border-radius:0;color:#8fa0b8;font-size:11px;font-weight:400;}
      .stock-directory .research-resources svg {display:none;}
      .stock-directory .research-resources :global(a:hover) {color:white;text-decoration:underline;}
      main.stock-directory {padding-top:110px;}
      main.trading-tools {padding-top:40px;}
      main.crypto-research {padding:24px max(20px,calc((100vw - 1200px)/2)) 40px;}
      .research-resources {display:flex;flex-wrap:wrap;gap:10px;margin:0 0 32px;}
      .research-resources :global(a) {display:inline-flex;align-items:center;gap:9px;min-height:46px;padding:10px 15px;border:1px solid #2b3750;border-radius:12px;background:#10192a;color:#b9c9e1;font-size:13px;font-weight:600;line-height:1.4;text-decoration:none;transition:background .15s,border-color .15s,color .15s;}
      .research-resources svg {flex-shrink:0;color:#94b6e7;}
      .research-resources :global(a:hover) {background:#1b2940;border-color:#6f89b6;color:#fff;}
      .research-resources :global(a[aria-current="page"]) {background:#25203e;border-color:#9d7bdd;color:#e7dbff;}
      .research-resources :global(a[aria-current="page"]) svg {color:#c6a8ff;}
      .research-resources :global(a:focus-visible) {outline:2px solid #c6a8ff;outline-offset:3px;}
      @media(max-width:600px) {.research-resources {display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;margin-bottom:26px;} .research-resources :global(a) {min-width:0;padding:10px;font-size:12px;gap:8px;}}
      @media(prefers-reduced-motion:reduce) {.research-resources :global(a) {transition:none;}}
      main :global(.public-copy) {max-width:760px;font-size:16px;line-height:1.75;}
      main :global(.public-copy h2) {font-size:24px;margin-top:32px;}
      main :global(.public-copy a) {color:#8dc8ff;text-decoration:underline;}
      main :global(.public-copy li) {margin:10px 0;}
      main :global(.stock-grid) {display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:16px;}
      main :global(.pagination) {display:flex;justify-content:space-between;gap:18px;margin:32px 0;}
      main :global(.pagination a) {color:#a5caff;}
      main {min-height:100vh;background:#070b18;color:white;padding:120px max(20px,calc((100vw - 1000px)/2)) 40px;}


      main :global(h1) {font-size:clamp(28px,5vw,48px);line-height:1.2;}
      main :global(.research-board) {display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:clamp(8px,1.8vw,22px);margin-top:42px;align-items:start;width:100%;}
      main :global(.research-column) {min-width:0;}
      main :global(.research-column + .research-column) {border-left:1px solid rgba(120,145,190,.18);padding-left:16px;}
      main :global(.research-card-compact) {margin:0 0 16px;padding:18px;border-radius:18px;}
      main :global(.research-card-compact h2) {font-size:clamp(16px,1.8vw,22px);margin:12px 0 8px;line-height:1.2;}
      main :global(.research-card-compact .research-meta) {display:none;}
      main :global(.research-card-compact .metrics) {font-size:11px;gap:9px;flex-wrap:wrap;}
      main :global(.research-card) {display:block;min-width:0;overflow:hidden;overflow-wrap:anywhere;padding:28px;margin:18px 0;border:1px solid rgba(120,145,190,.25);border-radius:24px;background:linear-gradient(145deg,#121c2d,#0c1220);box-shadow:0 18px 44px rgba(0,0,0,.2);transition:transform .2s,border-color .2s;}
      main :global(.research-card:hover) {transform:translateY(-3px);border-color:#8d68ff;}
      main :global(.news-headline) {display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden;}
      main :global(.research-card > a) {color:inherit;text-decoration:none;}
      main :global(.news-quick-take) {background:rgba(155,92,255,.09);border:1px solid rgba(155,92,255,.25);border-radius:12px;padding:12px;margin:12px 0;}
      main :global(.news-quick-take > span) {font-size:12px;font-weight:700;color:#c5a4ff;}
      main :global(.news-quick-take p) {font-size:14px;line-height:1.5;color:#b9c5d8;margin:6px 0 0;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;}
      main :global(.research-card h2) {margin:14px 0 10px;font-size:clamp(15px,1.7vw,20px);line-height:1.32;overflow-wrap:anywhere;}
      main :global(.insight-bubble) {display:inline-flex;align-items:center;gap:9px;border:1px solid #895cff;border-radius:999px;padding:8px 14px;color:#d9c8ff;background:rgba(91,49,172,.22);font-size:13px;font-weight:800;letter-spacing:.06em;}
      main :global(.ticker-logo) {width:24px;height:24px;border-radius:50%;object-fit:contain;background:#fff;}
      main :global(.signal-chart) {display:block;width:100%;height:150px;margin:18px 0 10px;border-radius:14px;background:linear-gradient(180deg,rgba(53,212,119,.14),rgba(19,31,50,.25));}
            main :global(.metric-switcher) {display:flex;gap:6px;margin:16px 0 2px;flex-wrap:wrap;} main :global(.metric-switcher button) {border:1px solid rgba(181,108,255,.35);background:transparent;color:#b9a6d9;border-radius:999px;padding:5px 9px;font-size:10px;cursor:pointer;} main :global(.metric-switcher button.active) {background:rgba(181,108,255,.22);color:#e2d4ff;border-color:#b56cff;} main :global(.metric-locked) {height:150px;display:grid;place-items:center;margin:12px 0;color:#c184ff;background:rgba(181,108,255,.1);border-radius:14px;text-align:center;font-size:12px;font-weight:700;}
main :global(.chart-label) {font-size:10px;font-weight:800;letter-spacing:.12em;margin-top:14px;} main :global(.price-label) {color:#35d477;} main :global(.prediction-label) {color:#c184ff;} main :global(.prediction-badge) {display:inline-block;margin-top:12px;padding:7px 12px;border-radius:999px;background:rgba(181,108,255,.16);border:1px solid rgba(181,108,255,.5);color:#d6a7ff;font-size:10px;font-weight:800;letter-spacing:.1em;}
      main :global(.insight-dot) {width:10px;height:10px;border-radius:50%;background:#a968ff;box-shadow:0 0 12px #a968ff;}
      main :global(.metrics) {display:flex;gap:18px;color:#aeb8ca;font-size:13px;}
      main :global(.research-meta) {color:#aeb8ca;font-size:14px;margin:14px 0;}
      @media (max-width: 700px) { main {padding-left:10px;padding-right:10px;} main :global(.research-board) {grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;margin-top:26px;} main :global(.research-column + .research-column) {padding-left:7px;} main :global(.research-card-compact) {padding:10px;margin-bottom:8px;border-radius:12px;} main :global(.research-card-compact h2) {font-size:12px;margin:8px 0 6px;} main :global(.insight-bubble) {font-size:8px;padding:5px 6px;gap:4px;letter-spacing:.02em;} main :global(.ticker-logo) {width:16px;height:16px;} main :global(.metrics) {font-size:8px;gap:4px;} }
      main :global(.news-feed) {display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:24px;margin-top:42px;align-items:start;}
      main :global(.news-feed .research-card) {min-width:0;margin-bottom:0;}
      @media(max-width:900px) {
        main :global(.news-headline) {-webkit-line-clamp:4;}
        main :global(.news-feed) {grid-template-columns:minmax(0,1fr);gap:16px;max-width:680px;margin:26px auto 0;}
        main :global(.news-feed .research-card) {padding:20px;margin:0;border-radius:18px;}
        main :global(.news-feed h2) {font-size:21px;line-height:1.35;margin:14px 0 12px;}
        main :global(.news-feed .insight-bubble) {font-size:11px;padding:8px 12px;gap:8px;}
        main :global(.news-feed .ticker-logo) {width:26px;height:26px;}
        main :global(.news-feed .metrics) {font-size:12px;gap:12px;flex-wrap:wrap;}
        main :global(.news-feed .education-preview) {font-size:15px!important;line-height:1.55!important;}
      }
      main :global(.research-cta) {display:inline-block;background:#1683ff;padding:14px 22px;border-radius:28px;margin:18px 0;color:white;font-weight:750;}
    `}</style>
  </>;
}
