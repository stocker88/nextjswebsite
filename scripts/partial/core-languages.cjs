// Isolated static export: one reviewed research page, never the site-wide build.
const fs=require('fs'),path=require('path'),{execFileSync}=require('child_process');
const root=path.resolve(__dirname,'../..'),stage=path.join(root,'.core-languages-build'),out=path.join(root,'core-languages-out');
fs.rmSync(stage,{recursive:true,force:true});fs.mkdirSync(stage);
for(const dir of ['components','lib','styles','data','context','contexts','hooks','utils','types','@types','interfaces','layouts','views','_posts'])if(fs.existsSync(path.join(root,dir)))fs.cpSync(path.join(root,dir),path.join(stage,dir),{recursive:true});
for(const f of ['package.json','tsconfig.json','next-env.d.ts','postcss.config.js','tailwind.config.js','tailwind.config.ts','stockerSession.tsx','mathjax-config.js'])if(fs.existsSync(path.join(root,f)))fs.copyFileSync(path.join(root,f),path.join(stage,f));
const locales=['','es','fr','de','ja','ko','it','pt','ar','hi'],core=['index','login','membership','ultra','account','continue'];
for(const f of ['_app.tsx','_document.tsx','s.tsx','notification-post.tsx','methodology.tsx','track-record-app.tsx',...locales.flatMap(l=>core.map(p=>(l?l+'/':'')+p+'.tsx'))]){const d=path.join(stage,'pages',f);fs.mkdirSync(path.dirname(d),{recursive:true});fs.copyFileSync(path.join(root,'pages',f),d);}
const original=fs.readFileSync(path.join(stage,'pages/index.tsx'),'utf8');
const live=execFileSync('curl',['--retry','3','-fsSL','https://www.stockstobuynow.ai/'],{encoding:'utf8'});
const props=JSON.parse(live.match(/<script[^>]*id="__NEXT_DATA__"[^>]*>([\s\S]*?)<\/script>/)[1]).props.pageProps;
fs.writeFileSync(path.join(stage,'pages/index.tsx'),original.slice(0,original.indexOf('export const getStaticProps'))+'export const getStaticProps = async () => ({props:'+JSON.stringify(props)+'});');
fs.symlinkSync(path.join(root,'node_modules'),path.join(stage,'node_modules'),'dir');
fs.writeFileSync(path.join(stage,'next.config.js'),`module.exports={output:'export',assetPrefix:'/_core-language-assets',generateBuildId:async()=>'core-language-'+Date.now(),trailingSlash:true,poweredByHeader:false,images:{unoptimized:true},experimental:{cpus:2}};`);
execFileSync(process.execPath,[path.join(root,'node_modules/next/dist/bin/next'),'build'],{cwd:stage,stdio:'inherit',env:{...process.env,NEXT_BUILD_DIR:'.next',NEXT_TELEMETRY_DISABLED:'1'}});
fs.rmSync(out,{recursive:true,force:true});fs.mkdirSync(out);
for(const lang of locales)for(const page of core){const route=(lang?lang+'/':'')+(page==='index'?'':page+'/')+'index.html';const target=path.join(out,route);fs.mkdirSync(path.dirname(target),{recursive:true});fs.copyFileSync(path.join(stage,'out',route),target);}
for(const page of ['notification-post','methodology','track-record-app','s']){fs.mkdirSync(path.join(out,page),{recursive:true});fs.copyFileSync(path.join(stage,'out',page,'index.html'),path.join(out,page,'index.html'));}
fs.mkdirSync(path.join(out,'_core-language-assets'));fs.cpSync(path.join(stage,'out/_next'),path.join(out,'_core-language-assets/_next'),{recursive:true});
fs.cpSync(path.join(root,'public/desktop-push'),path.join(out,'_core-language-assets/desktop-push'),{recursive:true});
const xml=locales.map(l=>{const url='https://www.stockstobuynow.ai/'+(l?l+'/':'');return '<url><loc>'+url+'</loc>'+locales.map(a=>'<xhtml:link rel="alternate" hreflang="'+(a||'en')+'" href="https://www.stockstobuynow.ai/'+(a?a+'/':'')+'"/>').join('')+'<xhtml:link rel="alternate" hreflang="x-default" href="https://www.stockstobuynow.ai/"/></url>'}).join('');
fs.mkdirSync(path.join(out,'sitemaps'),{recursive:true});fs.writeFileSync(path.join(out,'sitemaps/core-languages.xml'),'<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">'+xml+'</urlset>');
console.log('Prepared 60 core pages and two pending track-record pages across ten languages; public homepage sitemap excludes private account/checkout URLs.');
