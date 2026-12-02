// Isolated heatmap export. Leave all unrelated website routes unchanged.
const fs=require('fs'),path=require('path'),{execFileSync}=require('child_process');
const root=path.resolve(__dirname,'../..'),stage=path.join(root,'.heatmaps-build'),out=path.join(root,'heatmaps-out');
fs.rmSync(stage,{recursive:true,force:true});fs.mkdirSync(stage);
for(const dir of ['components','lib','styles','data','context','contexts','hooks','utils','types','@types','interfaces','layouts','views','_posts'])if(fs.existsSync(path.join(root,dir)))fs.cpSync(path.join(root,dir),path.join(stage,dir),{recursive:true});
for(const f of ['package.json','tsconfig.json','next-env.d.ts','postcss.config.js','tailwind.config.js','tailwind.config.ts','stockerSession.tsx','mathjax-config.js'])if(fs.existsSync(path.join(root,f)))fs.copyFileSync(path.join(root,f),path.join(stage,f));
const routes=['finviz-map','stock-market-heatmap','premarket-stock-heatmap','after-hours-stock-heatmap',...['','es/','fr/','de/','ja/','ko/'].flatMap(prefix=>['pentagon-pizza-index','fear-and-greed-index'].map(page=>prefix+page))];
for(const f of ['_app.tsx','_document.tsx',...routes.map(r=>r+'/index.tsx')]){const dest=path.join(stage,'pages',f);fs.mkdirSync(path.dirname(dest),{recursive:true});fs.copyFileSync(path.join(root,'pages',f),dest);}
fs.symlinkSync(path.join(root,'node_modules'),path.join(stage,'node_modules'),'dir');
// Static worker exports refresh data in the client; ISR is only for the main server build.
for(const route of routes){const file=path.join(stage,'pages',route,'index.tsx');fs.writeFileSync(file,fs.readFileSync(file,'utf8').replace(/,?\s*revalidate:\s*300\s*,?/g,''));}
fs.writeFileSync(path.join(stage,'next.config.js'),`module.exports={output:'export',assetPrefix:'/_heatmap-assets',generateBuildId:async()=>'heatmap-'+Date.now(),trailingSlash:true,poweredByHeader:false,images:{unoptimized:true},experimental:{cpus:2}};`);
execFileSync(process.execPath,[path.join(root,'node_modules/next/dist/bin/next'),'build'],{cwd:stage,stdio:'inherit',env:{...process.env,NEXT_BUILD_DIR:'.next',NEXT_TELEMETRY_DISABLED:'1'}});
fs.rmSync(out,{recursive:true,force:true});fs.mkdirSync(out);
for(const route of routes)fs.cpSync(path.join(stage,'out',route),path.join(out,route),{recursive:true});
fs.mkdirSync(path.join(out,'_heatmap-assets'));fs.cpSync(path.join(stage,'out/_next'),path.join(out,'_heatmap-assets/_next'),{recursive:true});
for(const route of routes){const html=fs.readFileSync(path.join(out,route,'index.html'),'utf8');if(!html.includes('__NEXT_DATA__'))throw Error('Missing heatmap HTML: '+route);}

// Keep the daily snapshot and its generated share image on the existing route.
fs.copyFileSync(path.join(root,'data/fear-greed.json'),path.join(out,'fear-and-greed-index/data.json'));
const share=JSON.parse(fs.readFileSync(path.join(root,'data/fear-greed-share.json'),'utf8'));
if(!share.image.startsWith('/fear-and-greed-index/share/')||share.image.includes('..'))throw Error('Unexpected sentiment image path');
const shareDest=path.join(out,share.image);fs.mkdirSync(path.dirname(shareDest),{recursive:true});fs.copyFileSync(path.join(root,'public',share.image),shareDest);
fs.copyFileSync(path.join(root,'data/fear-greed-share.json'),path.join(out,'fear-and-greed-index/share.json'));

fs.writeFileSync(path.join(out,'_redirects'),'/finviz-tracker /finviz-map/ 301\n/finviz-tracker/ /finviz-map/ 301\n');
