// Isolated static export: one reviewed research page, never the site-wide build.
const fs=require('fs'),path=require('path'),{execFileSync}=require('child_process');
const root=path.resolve(__dirname,'../..'),stage=path.join(root,'.notification-page-build'),out=path.join(root,'notification-page-out');
fs.rmSync(stage,{recursive:true,force:true});fs.mkdirSync(stage);
for(const dir of ['components','lib','styles','data','context','contexts','hooks','utils','types','@types','interfaces','layouts','views'])if(fs.existsSync(path.join(root,dir)))fs.cpSync(path.join(root,dir),path.join(stage,dir),{recursive:true});
for(const f of ['package.json','tsconfig.json','next-env.d.ts','postcss.config.js','tailwind.config.js','tailwind.config.ts','stockerSession.tsx','mathjax-config.js'])if(fs.existsSync(path.join(root,f)))fs.copyFileSync(path.join(root,f),path.join(stage,f));
for(const f of ['_app.tsx','_document.tsx','notification-post.tsx']){const d=path.join(stage,'pages',f);fs.mkdirSync(path.dirname(d),{recursive:true});fs.copyFileSync(path.join(root,'pages',f),d);}
fs.symlinkSync(path.join(root,'node_modules'),path.join(stage,'node_modules'),'dir');
fs.writeFileSync(path.join(stage,'next.config.js'),`module.exports={output:'export',assetPrefix:'/notification-post/assets',generateBuildId:async()=>'notification-reader-'+Date.now(),trailingSlash:true,poweredByHeader:false,images:{unoptimized:true},experimental:{cpus:2}};`);
execFileSync(process.execPath,[path.join(root,'node_modules/next/dist/bin/next'),'build'],{cwd:stage,stdio:'inherit',env:{...process.env,NEXT_BUILD_DIR:'.next',NEXT_TELEMETRY_DISABLED:'1'}});
fs.rmSync(out,{recursive:true,force:true});fs.mkdirSync(out);
fs.cpSync(path.join(stage,'out/notification-post'),path.join(out,'notification-post'),{recursive:true});
fs.mkdirSync(path.join(out,'notification-post/assets'),{recursive:true});fs.cpSync(path.join(stage,'out/_next'),path.join(out,'notification-post/assets/_next'),{recursive:true});
// Legacy branding URLs must reach this asset-free router; the main static
// asset binding can take precedence over a handler-only icon replacement.
for(const f of ['logo192.png','manifest.json',...['assets/assets/icons','web/assets/assets/icons'].flatMap(dir=>fs.readdirSync(path.join(root,'public',dir)).filter(f=>/rocket.*\.png$/.test(f)).map(f=>dir+'/'+f))]){
 const dest=path.join(out,f);fs.mkdirSync(path.dirname(dest),{recursive:true});fs.copyFileSync(path.join(root,'public',f),dest);
}
console.log('Prepared notification reader and reviewed branding assets.');
