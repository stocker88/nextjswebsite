// Isolated static export: one reviewed research page, never the site-wide build.
const fs=require('fs'),path=require('path'),{execFileSync}=require('child_process');
const root=path.resolve(__dirname,'../..'),stage=path.join(root,'.sp500-returns-build'),out=path.join(root,'sp500-returns-out');
fs.rmSync(stage,{recursive:true,force:true});fs.mkdirSync(stage);
for(const dir of ['components','lib','styles','data','context','contexts','hooks','utils','types','@types','interfaces','layouts','views'])if(fs.existsSync(path.join(root,dir)))fs.cpSync(path.join(root,dir),path.join(stage,dir),{recursive:true});
for(const f of ['package.json','tsconfig.json','next-env.d.ts','postcss.config.js','tailwind.config.js','tailwind.config.ts','stockerSession.tsx','mathjax-config.js'])if(fs.existsSync(path.join(root,f)))fs.copyFileSync(path.join(root,f),path.join(stage,f));
for(const f of ['_app.tsx','_document.tsx','research/has-the-sp-500-ever-lost-money-over-20-years.tsx']){const d=path.join(stage,'pages',f);fs.mkdirSync(path.dirname(d),{recursive:true});fs.copyFileSync(path.join(root,'pages',f),d);}
fs.symlinkSync(path.join(root,'node_modules'),path.join(stage,'node_modules'),'dir');
fs.writeFileSync(path.join(stage,'next.config.js'),`module.exports={output:'export',assetPrefix:'/_sp500-returns-assets',generateBuildId:async()=>'sp500-returns-letter-v1',trailingSlash:true,poweredByHeader:false,images:{unoptimized:true},experimental:{cpus:2}};`);
execFileSync(process.execPath,[path.join(root,'node_modules/next/dist/bin/next'),'build'],{cwd:stage,stdio:'inherit',env:{...process.env,NEXT_BUILD_DIR:'.next',NEXT_TELEMETRY_DISABLED:'1'}});
fs.rmSync(out,{recursive:true,force:true});fs.mkdirSync(out);
fs.cpSync(path.join(stage,'out/research'),path.join(out,'research'),{recursive:true});
fs.mkdirSync(path.join(out,'_sp500-returns-assets'));fs.cpSync(path.join(stage,'out/_next'),path.join(out,'_sp500-returns-assets/_next'),{recursive:true});
fs.mkdirSync(path.join(out,'sitemaps'));fs.writeFileSync(path.join(out,'sitemaps/sp500-returns-research.xml'),'<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>https://www.stockstobuynow.ai/research/has-the-sp-500-ever-lost-money-over-20-years/</loc></url></urlset>');
console.log('Prepared only S&P 500 returns research HTML, its assets and sitemap.');

fs.mkdirSync(path.join(out,'downloads'));fs.copyFileSync(path.join(root,'public/downloads/sp500-rolling-returns.csv'),path.join(out,'downloads/sp500-rolling-returns.csv'));
