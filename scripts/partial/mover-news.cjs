// Isolated mover news export. Leave all unrelated website routes unchanged.
const fs=require('fs'),path=require('path'),{execFileSync}=require('child_process');
const root=path.resolve(__dirname,'../..'),stage=path.join(root,'.mover-news-build'),out=path.join(root,'mover-news-out');
fs.rmSync(stage,{recursive:true,force:true});fs.mkdirSync(stage);
for(const dir of ['components','lib','styles','data','context','contexts','hooks','utils','types','@types','interfaces','layouts','views','_posts'])if(fs.existsSync(path.join(root,dir)))fs.cpSync(path.join(root,dir),path.join(stage,dir),{recursive:true});
for(const f of ['package.json','tsconfig.json','next-env.d.ts','postcss.config.js','tailwind.config.js','tailwind.config.ts','stockerSession.tsx','mathjax-config.js'])if(fs.existsSync(path.join(root,f)))fs.copyFileSync(path.join(root,f),path.join(stage,f));
const routes=['news','catalysts','stock-market-news'];
for(const f of ['_app.tsx','_document.tsx']){const dest=path.join(stage,'pages',f);fs.mkdirSync(path.dirname(dest),{recursive:true});fs.copyFileSync(path.join(root,'pages',f),dest);}
for(const route of ['news','catalysts'])fs.cpSync(path.join(root,'pages',route),path.join(stage,'pages',route),{recursive:true});
// Refresh listing pages only; article and authenticated reader routes retain their owner.
fs.mkdirSync(path.join(stage,'pages/stock-market-news/page'),{recursive:true});
fs.copyFileSync(path.join(root,'pages/stock-market-news/index.tsx'),path.join(stage,'pages/stock-market-news/index.tsx'));
const paging=fs.readFileSync(path.join(root,'pages/stock-market-news/page/[page].tsx'),'utf8')
 .replace("export function getStaticPaths() {return {paths:[],fallback:'blocking'};}","export async function getStaticPaths(){const items=await fetchResearch();return {paths:Array.from({length:Math.max(0,Math.ceil(items.length/40)-1)},(_,i)=>({params:{page:String(i+2)}})),fallback:false};}")
 .replace(/,?\s*revalidate:\s*60\s*,?/g,'');
fs.writeFileSync(path.join(stage,'pages/stock-market-news/page/[page].tsx'),paging);
fs.mkdirSync(path.join(stage,'public'),{recursive:true});

fs.writeFileSync(path.join(stage,'lib/research-server.ts'),"import data from '../data/research.json';\nimport type {ResearchPreview} from './research';\nexport async function fetchResearch():Promise<ResearchPreview[]>{return data as ResearchPreview[];}\n");
fs.symlinkSync(path.join(root,'node_modules'),path.join(stage,'node_modules'),'dir');
// Static worker exports refresh data in the client; ISR is only for the main server build.
for(const route of routes){const file=path.join(stage,'pages',route,'index.tsx');fs.writeFileSync(file,fs.readFileSync(file,'utf8').replace(/,?\s*revalidate:\s*(?:60|300)\s*,?/g,''));}
fs.writeFileSync(path.join(stage,'next.config.js'),`module.exports={output:'export',assetPrefix:'/_mover-news-assets',generateBuildId:async()=>'mover-news-'+Date.now(),trailingSlash:true,poweredByHeader:false,images:{unoptimized:true},experimental:{cpus:2}};`);
execFileSync(process.execPath,[path.join(root,'node_modules/next/dist/bin/next'),'build'],{cwd:stage,stdio:'inherit',env:{...process.env,NEXT_BUILD_DIR:'.next',NEXT_TELEMETRY_DISABLED:'1'}});
fs.rmSync(out,{recursive:true,force:true});fs.mkdirSync(out);
for(const route of routes)fs.cpSync(path.join(stage,'out',route),path.join(out,route),{recursive:true});
fs.mkdirSync(path.join(out,'_mover-news-assets'));fs.cpSync(path.join(stage,'out/_next'),path.join(out,'_mover-news-assets/_next'),{recursive:true});
for(const route of routes){const html=fs.readFileSync(path.join(out,route,'index.html'),'utf8');if(!html.includes('__NEXT_DATA__'))throw Error('Missing mover news HTML: '+route);}

const articles=JSON.parse(fs.readFileSync(path.join(root,'data/mover-research.json'),'utf8'));
for(const a of articles){const html=fs.readFileSync(path.join(out,'news',a.slug,'index.html'),'utf8');if(!html.includes(a.postId)||!html.includes('Financials'))throw Error('Missing reviewed article '+a.postId);}
console.log('Verified',articles.length,'mover article pages');
const briefings=JSON.parse(fs.readFileSync(path.join(root,'data/market-briefings.json'),'utf8'));
for(const a of briefings){
 const route=['premarket','post_close','weekly','market_outlook'].includes(a.kind)?'news/briefings':'catalysts';
 const html=fs.readFileSync(path.join(out,route,a.slug,'index.html'),'utf8');
 if(!html.includes(a.postId))throw Error('Missing reviewed briefing '+a.postId);
}
console.log('Verified',briefings.length,'recap and earnings-preview pages');

// Every published article must be discoverable in its section, not just accessible by URL.
const newsIndex=fs.readFileSync(path.join(out,'news/index.html'),'utf8'),catalystIndex=fs.readFileSync(path.join(out,'catalysts/index.html'),'utf8');
for(const a of articles)if(!newsIndex.includes('href="/news/'+a.slug+'/"'))throw Error('Mover missing from section: '+a.id);
for(const a of briefings){const market=['premarket','post_close','weekly','market_outlook'].includes(a.kind),href=(market?'/news/briefings/':'/catalysts/')+a.slug+'/';if(!(market?newsIndex:catalystIndex).includes('href="'+href+'"'))throw Error('Briefing missing from section: '+a.id);}
console.log('Verified every published mover and briefing appears in its section');
