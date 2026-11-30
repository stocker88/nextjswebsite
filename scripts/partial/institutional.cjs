// Isolated static export: one reviewed research page, never the site-wide build.
const fs=require('fs'),path=require('path'),{execFileSync}=require('child_process');
const root=path.resolve(__dirname,'../..'),stage=path.join(root,'.institutional-build'),out=path.join(root,'institutional-out');
fs.rmSync(stage,{recursive:true,force:true});fs.mkdirSync(stage);
for(const dir of ['components','lib','styles','data','context','contexts','hooks','utils','types','@types','interfaces','layouts','views'])if(fs.existsSync(path.join(root,dir)))fs.cpSync(path.join(root,dir),path.join(stage,dir),{recursive:true});
for(const f of ['package.json','tsconfig.json','next-env.d.ts','postcss.config.js','tailwind.config.js','tailwind.config.ts','stockerSession.tsx','mathjax-config.js'])if(fs.existsSync(path.join(root,f)))fs.copyFileSync(path.join(root,f),path.join(stage,f));
for(const f of ['_app.tsx','_document.tsx','institutional-api.tsx','institutional-api/doc.tsx','institutional-api/account.tsx']){const d=path.join(stage,'pages',f);fs.mkdirSync(path.dirname(d),{recursive:true});fs.copyFileSync(path.join(root,'pages',f),d);}
fs.symlinkSync(path.join(root,'node_modules'),path.join(stage,'node_modules'),'dir');
fs.writeFileSync(path.join(stage,'next.config.js'),`module.exports={output:'export',assetPrefix:'/_institutional-assets',generateBuildId:async()=>'institutional-letter-v1',trailingSlash:true,poweredByHeader:false,images:{unoptimized:true},experimental:{cpus:2}};`);
execFileSync(process.execPath,[path.join(root,'node_modules/next/dist/bin/next'),'build'],{cwd:stage,stdio:'inherit',env:{...process.env,NEXT_BUILD_DIR:'.next',NEXT_TELEMETRY_DISABLED:'1'}});
fs.rmSync(out,{recursive:true,force:true});fs.mkdirSync(out);
fs.cpSync(path.join(stage,'out/institutional-api'),path.join(out,'institutional-api'),{recursive:true});
fs.cpSync(path.join(root,'public/institutional-api'),path.join(out,'institutional-api'),{recursive:true});
fs.mkdirSync(path.join(out,'_institutional-assets'));fs.cpSync(path.join(stage,'out/_next'),path.join(out,'_institutional-assets/_next'),{recursive:true});
fs.mkdirSync(path.join(out,'sitemaps'));fs.writeFileSync(path.join(out,'sitemaps/institutional-api.xml'),'<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>https://www.stockstobuynow.ai/institutional-api/</loc></url><url><loc>https://www.stockstobuynow.ai/institutional-api/doc/</loc></url></urlset>');
