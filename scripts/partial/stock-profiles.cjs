// Isolated stock-profile export. Leave all unrelated website routes unchanged.
const fs=require('fs'),path=require('path'),{execFileSync}=require('child_process');
const root=path.resolve(__dirname,'../..'),stage=path.join(root,'.stock-profiles-build'),out=path.join(root,'stock-profiles-out');
fs.rmSync(stage,{recursive:true,force:true});fs.mkdirSync(stage);
for(const dir of ['components','lib','styles','data','context','contexts','hooks','utils','types','@types','interfaces','layouts','views','_posts'])if(fs.existsSync(path.join(root,dir)))fs.cpSync(path.join(root,dir),path.join(stage,dir),{recursive:true});
for(const f of ['package.json','tsconfig.json','next-env.d.ts','postcss.config.js','tailwind.config.js','tailwind.config.ts','stockerSession.tsx','mathjax-config.js'])if(fs.existsSync(path.join(root,f)))fs.copyFileSync(path.join(root,f),path.join(stage,f));
const routes=['stocks','stocks/[ticker]'];
for(const f of ['_app.tsx','_document.tsx',...routes.map(r=>r+'/index.tsx'),'stocks/[ticker]/earnings.tsx']){const dest=path.join(stage,'pages',f);fs.mkdirSync(path.dirname(dest),{recursive:true});fs.copyFileSync(path.join(root,'pages',f),dest);}
fs.symlinkSync(path.join(root,'node_modules'),path.join(stage,'node_modules'),'dir');
function write(file,text){const dest=path.join(stage,file);fs.mkdirSync(path.dirname(dest),{recursive:true});fs.writeFileSync(dest,text);}
function replace(file,from,to){const dest=path.join(stage,file),text=fs.readFileSync(dest,'utf8');if(!text.includes(from))throw Error(file);fs.writeFileSync(dest,text.replace(from,to));}
fs.mkdirSync(path.join(stage,'public'),{recursive:true});
for(const dir of ['assets/logo','earnings-data'])fs.cpSync(path.join(root,'public',dir),path.join(stage,'public',dir),{recursive:true});
write('lib/research-server.ts',`import data from '../data/research.json';import type {ResearchPreview} from './research';export async function fetchResearch():Promise<ResearchPreview[]>{return data as ResearchPreview[];}`);
for(const file of ['pages/stocks/[ticker]/index.tsx']){const dest=path.join(stage,file);fs.writeFileSync(dest,fs.readFileSync(dest,'utf8').replace(/revalidate:\s*60,?/g,''));}
 // Stock directory: crawlable static pagination, browser-side query filtering.
 replace('pages/stocks/index.tsx',"import fs from 'fs';", "import fs from 'fs';\nimport {useRouter} from 'next/router';");
 const stockFile=path.join(stage,'pages/stocks/index.tsx');
 let stocks=fs.readFileSync(stockFile,'utf8');
 const start=stocks.indexOf('export default function Stocks('), end=stocks.indexOf(' const url=',start);
 if(start<0||end<0)throw new Error('Stock directory adapter needs updating');
 stocks=stocks.slice(0,start)+`export default function Stocks({items:initialItems,total:initialTotal,page:initialPage,count,logos}:any) {
 const router=useRouter();
 const query=router.isReady&&typeof router.query.q==='string'?router.query.q.slice(0,100):'';
 const requestedPage=Number(router.query.page||initialPage);
 const matching=query?searchCatalog(query):null;
 const total=matching?matching.length:initialTotal;
 const page=query?Math.max(1,Math.min(Number.isSafeInteger(requestedPage)?requestedPage:1,Math.max(1,Math.ceil(total/SIZE)))):initialPage;
 const items=matching?matching.slice((page-1)*SIZE,page*SIZE).map(i=>({...i,logo:logos[i.symbol]||null})):initialItems;
`+stocks.slice(end);
 stocks=stocks.replace("const url=(n:number)=>'/stocks?'+new URLSearchParams({...query?{q:query}:{},page:String(n)});", "const url=(n:number)=>query?'/stocks?'+new URLSearchParams({q:query,page:String(n)}):(n===1?'/stocks':`/stocks/page/${n}`);");
 stocks=stocks.replace('`/stocks?page=${page}`','`/stocks/page/${page}`');
 stocks=stocks.slice(0,stocks.indexOf('export function getServerSideProps'))+`export function getStaticProps({params}:any){
 const page=Number(params?.page||1);const all=searchCatalog('');
 const logos=Object.fromEntries(catalog.map(i=>[i.symbol,fs.existsSync(path.join(process.cwd(),'public/assets/logo',i.symbol+'.webp'))?'/assets/logo/'+encodeURIComponent(i.symbol)+'.webp':null]));
 return {props:{items:all.slice((page-1)*SIZE,page*SIZE).map(i=>({...i,logo:logos[i.symbol]})),total:all.length,page,count:catalog.length,logos}};
}\n`;
 stocks=stocks.replaceAll("'/stocks?'","'/stocks/search/?'").replace('action="/stocks"','action="/stocks/search/"');
fs.writeFileSync(stockFile,stocks);
 write('pages/stocks/page/[page].tsx',`export {default,getStaticProps} from '../index';\nimport {catalog} from '../../../lib/catalog';\nexport function getStaticPaths(){return {paths:Array.from({length:Math.ceil(catalog.length/48)-1},(_,i)=>({params:{page:String(i+2)}})),fallback:false};}\n`);
fs.writeFileSync(path.join(stage,'next.config.js'),`module.exports={output:'export',assetPrefix:'/_stock-profile-assets',generateBuildId:async()=>'stock-profiles-v1',trailingSlash:true,poweredByHeader:false,images:{unoptimized:true},experimental:{cpus:2}};`);
execFileSync(process.execPath,[path.join(root,'node_modules/next/dist/bin/next'),'build'],{cwd:stage,stdio:'inherit',env:{...process.env,NEXT_BUILD_DIR:'.next',NEXT_TELEMETRY_DISABLED:'1'}});
fs.rmSync(out,{recursive:true,force:true});fs.mkdirSync(out);
fs.cpSync(path.join(stage,'out/stocks'),path.join(out,'stocks'),{recursive:true});
fs.mkdirSync(path.join(out,'_stock-profile-assets'));fs.cpSync(path.join(stage,'out/_next'),path.join(out,'_stock-profile-assets/_next'),{recursive:true});
for(const file of ['assets/logo/ANT.webp','earnings-data/ANT.json']){const dest=path.join(out,file);fs.mkdirSync(path.dirname(dest),{recursive:true});fs.copyFileSync(path.join(root,'public',file),dest);}
const html=fs.readFileSync(path.join(out,'stocks/ant/index.html'),'utf8');if(!html.includes('Dario Amodei')||!html.includes('Anthropic'))throw Error('Missing company content');
fs.writeFileSync(path.join(out,'stocks/sitemap.xml'),'<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+['/stocks/','/stocks/ant/','/stocks/ant/earnings/'].map(p=>'<url><loc>https://www.stockstobuynow.ai'+p+'</loc></url>').join('')+'</urlset>');

fs.mkdirSync(path.join(out,'stocks/search'),{recursive:true});fs.copyFileSync(path.join(out,'stocks/index.html'),path.join(out,'stocks/search/index.html'));fs.copyFileSync(path.join(out,'_stock-profile-assets/_next/data/stock-profiles-v1/stocks.json'),path.join(out,'_stock-profile-assets/_next/data/stock-profiles-v1/stocks/search.json'));
