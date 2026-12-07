// Isolated mover news export. Leave all unrelated website routes unchanged.
const fs=require('fs'),path=require('path'),{execFileSync}=require('child_process');
const root=path.resolve(__dirname,'../..'),stage=path.join(root,'.option-results-build'),out=path.join(root,'option-results-out');
fs.rmSync(stage,{recursive:true,force:true});fs.mkdirSync(stage);
for(const dir of ['components','lib','styles','data','context','contexts','hooks','utils','types','@types','interfaces','layouts','views','_posts'])if(fs.existsSync(path.join(root,dir)))fs.cpSync(path.join(root,dir),path.join(stage,dir),{recursive:true});
for(const f of ['package.json','tsconfig.json','next-env.d.ts','postcss.config.js','tailwind.config.js','tailwind.config.ts','stockerSession.tsx','mathjax-config.js'])if(fs.existsSync(path.join(root,f)))fs.copyFileSync(path.join(root,f),path.join(stage,f));
const routes=['results'];
for(const f of ['_app.tsx','_document.tsx']){const dest=path.join(stage,'pages',f);fs.mkdirSync(path.dirname(dest),{recursive:true});fs.copyFileSync(path.join(root,'pages',f),dest);}
for(const route of routes)fs.cpSync(path.join(root,'pages',route),path.join(stage,'pages',route),{recursive:true});
fs.mkdirSync(path.join(stage,'public'),{recursive:true});

fs.writeFileSync(path.join(stage,'lib/research-server.ts'),"import data from '../data/research.json';\nimport type {ResearchPreview} from './research';\nexport async function fetchResearch():Promise<ResearchPreview[]>{return data as ResearchPreview[];}\n");
fs.symlinkSync(path.join(root,'node_modules'),path.join(stage,'node_modules'),'dir');
// Static worker exports refresh data in the client; ISR is only for the main server build.
for(const route of routes){const file=path.join(stage,'pages',route,'index.tsx');fs.writeFileSync(file,fs.readFileSync(file,'utf8').replace(/,?\s*revalidate:\s*300\s*,?/g,''));}
fs.writeFileSync(path.join(stage,'next.config.js'),`module.exports={output:'export',assetPrefix:'/_option-results-assets',generateBuildId:async()=>'option-results-'+Date.now(),trailingSlash:true,poweredByHeader:false,images:{unoptimized:true},experimental:{cpus:2}};`);
execFileSync(process.execPath,[path.join(root,'node_modules/next/dist/bin/next'),'build'],{cwd:stage,stdio:'inherit',env:{...process.env,NEXT_BUILD_DIR:'.next',NEXT_TELEMETRY_DISABLED:'1'}});
fs.rmSync(out,{recursive:true,force:true});fs.mkdirSync(out);
for(const route of routes)fs.cpSync(path.join(stage,'out',route),path.join(out,route),{recursive:true});
fs.mkdirSync(path.join(out,'_option-results-assets'));fs.cpSync(path.join(stage,'out/_next'),path.join(out,'_option-results-assets/_next'),{recursive:true});
for(const route of routes){const html=fs.readFileSync(path.join(out,route,'index.html'),'utf8');if(!html.includes('__NEXT_DATA__'))throw Error('Missing mover news HTML: '+route);}

const reports=JSON.parse(fs.readFileSync(path.join(root,'data/option-result-previews.json'),'utf8'));
const escape=s=>s.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c]));
for(const a of reports){const html=fs.readFileSync(path.join(out,'results',a.id.toLowerCase().replaceAll('_','-'),'index.html'),'utf8');if(!html.includes(a.id)||!html.includes(escape(a.title).replaceAll('&apos;','&#x27;')))throw Error('Missing result '+a.id);}
const urls=['https://www.stockstobuynow.ai/results/',...reports.map(a=>'https://www.stockstobuynow.ai/results/'+a.id.toLowerCase().replaceAll('_','-')+'/')];
fs.writeFileSync(path.join(out,'results/sitemap.xml'),'<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+urls.map(url=>'<url><loc>'+url+'</loc></url>').join('')+'</urlset>');
console.log('Verified',reports.length,'result pages and discovery sitemap');
