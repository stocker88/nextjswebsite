// Isolated static export: one reviewed research page, never the site-wide build.
const fs=require('fs'),path=require('path'),{execFileSync}=require('child_process');
const root=path.resolve(__dirname,'../..'),stage=path.join(root,'.home-footer-build'),out=path.join(root,'home-footer-out');
fs.rmSync(stage,{recursive:true,force:true});fs.mkdirSync(stage);
for(const dir of ['components','lib','styles','data','context','contexts','hooks','utils','types','@types','interfaces','layouts','views','_posts'])if(fs.existsSync(path.join(root,dir)))fs.cpSync(path.join(root,dir),path.join(stage,dir),{recursive:true});
for(const f of ['package.json','tsconfig.json','next-env.d.ts','postcss.config.js','tailwind.config.js','tailwind.config.ts','stockerSession.tsx','mathjax-config.js'])if(fs.existsSync(path.join(root,f)))fs.copyFileSync(path.join(root,f),path.join(stage,f));
for(const f of ['_app.tsx','_document.tsx','index.tsx','methodology.tsx','track-record-app.tsx',...['es','fr','de','ja','ko'].map(l=>l+'/index.tsx')]){const d=path.join(stage,'pages',f);fs.mkdirSync(path.dirname(d),{recursive:true});fs.copyFileSync(path.join(root,'pages',f),d);}
const original=fs.readFileSync(path.join(stage,'pages/index.tsx'),'utf8');
const live=execFileSync('curl',['--retry','3','-fsSL','https://www.stockstobuynow.ai/'],{encoding:'utf8'});
const props=JSON.parse(live.match(/<script[^>]*id="__NEXT_DATA__"[^>]*>([\s\S]*?)<\/script>/)[1]).props.pageProps;
fs.writeFileSync(path.join(stage,'pages/index.tsx'),original.slice(0,original.indexOf('export const getStaticProps'))+'export const getStaticProps = async () => ({props:'+JSON.stringify(props)+'});');
fs.symlinkSync(path.join(root,'node_modules'),path.join(stage,'node_modules'),'dir');
fs.writeFileSync(path.join(stage,'next.config.js'),`module.exports={output:'export',assetPrefix:'/_home-footer-assets',generateBuildId:async()=>'home-footer-'+Date.now(),trailingSlash:true,poweredByHeader:false,images:{unoptimized:true},experimental:{cpus:2}};`);
execFileSync(process.execPath,[path.join(root,'node_modules/next/dist/bin/next'),'build'],{cwd:stage,stdio:'inherit',env:{...process.env,NEXT_BUILD_DIR:'.next',NEXT_TELEMETRY_DISABLED:'1'}});
fs.rmSync(out,{recursive:true,force:true});fs.mkdirSync(out);
for(const lang of ['','es','fr','de','ja','ko']){const route=lang?lang+'/index.html':'index.html';const target=path.join(out,route);fs.mkdirSync(path.dirname(target),{recursive:true});fs.copyFileSync(path.join(stage,'out',route),target);}
for(const route of ['methodology','track-record-app']){fs.mkdirSync(path.join(out,route),{recursive:true});fs.copyFileSync(path.join(stage,'out',route,'index.html'),path.join(out,route,'index.html'));}
fs.mkdirSync(path.join(out,'_home-footer-assets'));fs.cpSync(path.join(stage,'out/_next'),path.join(out,'_home-footer-assets/_next'),{recursive:true});
console.log('Prepared six homepages, methodology, app track record and isolated assets only.');
