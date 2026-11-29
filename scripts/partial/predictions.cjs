// Build one language's prediction section only, with its own assets and Worker.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{execFileSync}=require('node:child_process');
const root=path.resolve(__dirname,'../..'),language=process.env.PREDICTION_LANGUAGE||'en';
assert(['en','es','fr','de','ja','ko'].includes(language));
const prefix=language==='en'?'':'/'+language,assetPrefix='/_prediction-assets/'+language;
const stage=path.join(process.env.WEBSITE_EXPORT_VOLUME||root,'.prediction-build-'+language);
async function build(){
 fs.rmSync(stage,{recursive:true,force:true});fs.mkdirSync(stage,{recursive:true});
 for(const dir of ['components','lib','styles','data','context','contexts','hooks','utils','types','@types','interfaces','layouts','views'])if(fs.existsSync(path.join(root,dir)))fs.cpSync(path.join(root,dir),path.join(stage,dir),{recursive:true});
 for(const file of ['package.json','tsconfig.json','next-env.d.ts','postcss.config.js','tailwind.config.js','tailwind.config.ts','stockerSession.tsx','mathjax-config.js'])if(fs.existsSync(path.join(root,file)))fs.copyFileSync(path.join(root,file),path.join(stage,file));
 for(const dir of ['earnings-data','company-financials','assets/logo'])if(fs.existsSync(path.join(root,'public',dir)))fs.cpSync(path.join(root,'public',dir),path.join(stage,'public',dir),{recursive:true});
 fs.mkdirSync(path.join(stage,'pages'),{recursive:true});
 for(const file of ['_app.tsx','_document.tsx'])fs.copyFileSync(path.join(root,'pages',file),path.join(stage,'pages',file));
 // Each page owns its data exports so Next can strip server-only imports from client bundles.
 const pureStock=path.join(stage,'route-source/stocks/[ticker]/index.tsx');fs.mkdirSync(path.dirname(pureStock),{recursive:true});
 let stockSource=fs.readFileSync(path.join(root,'pages/stocks/[ticker]/index.tsx'),'utf8').split('export function getStaticPaths()')[0];
 stockSource=stockSource.replace(/^import .*from ['"][^'"]*(?:stock-research-server|stock-related-research|research-server)['"];?\n/gm,'');
 fs.writeFileSync(pureStock,stockSource);
 for(const rel of ['index.tsx','[slug].tsx','[slug]/[period].tsx']){
  let source=fs.readFileSync(path.join(root,'pages/prediction',rel),'utf8');
  if(language!=='en'){
   source=source.replace(/(from\s+['"])(\.\.\/)/g,'$1../$2');
   if(rel==='[slug].tsx')source=source.replace("import Stock from '../../stocks/[ticker]/index';", "import Stock from '../../../components/localization/LocalizedPredictionOverview';");
   if(rel==='[slug]/[period].tsx')source=source.replace('periods.map(period=>','periods.filter(p=>p.id!==\'2035\').map(period=>');
  }else if(rel==='[slug].tsx')source=source.replace("import Stock from '../stocks/[ticker]/index';", "import Stock from '../../route-source/stocks/[ticker]/index';");
  if(process.env.PREDICTION_TEST_SLUGS&&rel!=='index.tsx'){
   const slugs=JSON.stringify(process.env.PREDICTION_TEST_SLUGS.split(','));
   source=source.replace('predictionCatalog().map(stock =>',`predictionCatalog().filter(s=>${slugs}.includes(predictionSlug(s))).map(stock =>`).replace('cachedPredictionStocks().flatMap(stock=>',`cachedPredictionStocks().filter(s=>${slugs}.includes(predictionSlug(s))).flatMap(stock=>`);
  }
  const target=path.join(stage,'pages',prefix,'prediction',rel);fs.mkdirSync(path.dirname(target),{recursive:true});fs.writeFileSync(target,source);
 }
 function staticProps(dir){for(const e of fs.readdirSync(dir,{withFileTypes:true})){const file=path.join(dir,e.name);if(e.isDirectory())staticProps(file);else if(/\.tsx?$/.test(e.name))fs.writeFileSync(file,fs.readFileSync(file,'utf8').replace(/\brevalidate:\s*\d+\s*,?/g,''));}}
 staticProps(path.join(stage,'pages'));
 fs.writeFileSync(path.join(stage,'lib/research-server.ts'),"import data from '../data/research.json';import type {ResearchPreview} from './research';export async function fetchResearch():Promise<ResearchPreview[]>{return data as ResearchPreview[];}");
 fs.symlinkSync(path.join(root,'node_modules'),path.join(stage,'node_modules'),'dir');
 fs.writeFileSync(path.join(stage,'next.config.js'),`module.exports={output:'export',assetPrefix:${JSON.stringify(assetPrefix)},generateBuildId:async()=>${JSON.stringify('prediction-'+language+'-v1')},trailingSlash:true,poweredByHeader:false,images:{unoptimized:true},staticPageGenerationTimeout:180,experimental:{cpus:2}};`);
 execFileSync(process.execPath,[path.join(root,'node_modules/next/dist/bin/next'),'build'],{cwd:stage,stdio:'inherit',env:{...process.env,NEXT_TELEMETRY_DISABLED:'1'}});
 const generated=path.join(stage,'out');
 // Generate a separate sitemap for the new English 2035 URLs, not the rest of the website.
 if(language==='en'){
  const base=path.join(generated,'prediction'),urls=[];
  for(const stock of fs.readdirSync(base,{withFileTypes:true}).filter(e=>e.isDirectory())){
   const file=path.join(base,stock.name,'2035/index.html');if(!fs.existsSync(file))continue;const html=fs.readFileSync(file,'utf8');
   if(!/name="robots" content="noindex/.test(html))urls.push('https://www.stockstobuynow.ai/prediction/'+stock.name+'/2035/');
  }
  assert(urls.length>(process.env.PREDICTION_TEST_SLUGS?0:100),'New 2035 sitemap is unexpectedly empty');
  fs.mkdirSync(path.join(generated,'sitemaps'),{recursive:true});fs.writeFileSync(path.join(generated,'sitemaps/predictions-2035.xml'),'<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+urls.map(u=>'<url><loc>'+u+'</loc></url>').join('')+'</urlset>');
 }
 require('../compact-prediction-export.cjs').compact(generated);
 await require('../pack-localized-predictions.cjs').pack(generated);
 fs.mkdirSync(path.join(generated,assetPrefix),{recursive:true});fs.renameSync(path.join(generated,'_next'),path.join(generated,assetPrefix,'_next'));
 // Output only this section; shared public images and data remain on the existing site.
 for(const e of fs.readdirSync(generated))if(!['__localized','_prediction-assets','sitemaps',language==='en'?'prediction':language,'_headers'].includes(e))fs.rmSync(path.join(generated,e),{recursive:true,force:true});
 const out=path.join(root,'prediction-out');fs.rmSync(out,{recursive:true,force:true});fs.renameSync(generated,out);
 const routes=[{pattern:'www.stockstobuynow.ai'+prefix+'/prediction*',zone_name:'stockstobuynow.ai'},{pattern:'www.stockstobuynow.ai'+assetPrefix+'/*',zone_name:'stockstobuynow.ai'},{pattern:'www.stockstobuynow.ai/_next/data/*'+prefix+'/prediction/*',zone_name:'stockstobuynow.ai'}];
 if(language==='en')routes.push({pattern:'www.stockstobuynow.ai/sitemaps/predictions-2035.xml*',zone_name:'stockstobuynow.ai'});
 const preview=!!process.env.PREDICTION_TEST_SLUGS;
 const config={name:'stockstobuynow-predictions-'+(preview?'preview-':'')+language,account_id:'4e00a3eed53a095fe547ea7a997ebc51',main:'worker/predictions-isolated.mjs',compatibility_date:'2026-11-25',compatibility_flags:['assets_navigation_has_no_effect'],workers_dev:true,preview_urls:false,routes:preview?[]:routes,vars:{PREDICTION_LANGUAGE:language},limits:{cpu_ms:200},assets:{directory:'./prediction-out',binding:'ASSETS',html_handling:'auto-trailing-slash',not_found_handling:'none'}};
 fs.writeFileSync(path.join(root,'wrangler.predictions.generated.json'),JSON.stringify(config,null,2));
 console.log('Prediction-only export ready:',language);
}
build().catch(e=>{console.error(e);process.exitCode=1});
