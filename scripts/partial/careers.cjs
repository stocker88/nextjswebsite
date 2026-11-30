// Isolated static export: one reviewed research page, never the site-wide build.
const fs=require('fs'),path=require('path'),{execFileSync}=require('child_process');
const root=path.resolve(__dirname,'../..'),stage=path.join(root,'.careers-build'),out=path.join(root,'careers-out');
fs.rmSync(stage,{recursive:true,force:true});fs.mkdirSync(stage);
for(const dir of ['components','lib','styles','data','context','contexts','hooks','utils','types','@types','interfaces','layouts','views'])if(fs.existsSync(path.join(root,dir)))fs.cpSync(path.join(root,dir),path.join(stage,dir),{recursive:true});
for(const f of ['package.json','tsconfig.json','next-env.d.ts','postcss.config.js','tailwind.config.js','tailwind.config.ts','stockerSession.tsx','mathjax-config.js'])if(fs.existsSync(path.join(root,f)))fs.copyFileSync(path.join(root,f),path.join(stage,f));
for(const f of ['_app.tsx','_document.tsx','company/index.tsx','company/culture.tsx','company/careers.tsx','company/careers/apply.tsx']){const d=path.join(stage,'pages',f);fs.mkdirSync(path.dirname(d),{recursive:true});fs.copyFileSync(path.join(root,'pages',f),d);}
fs.symlinkSync(path.join(root,'node_modules'),path.join(stage,'node_modules'),'dir');
fs.writeFileSync(path.join(stage,'next.config.js'),`module.exports={output:'export',assetPrefix:'/_careers-assets',generateBuildId:async()=>'careers-preview-v1',trailingSlash:true,poweredByHeader:false,images:{unoptimized:true},experimental:{cpus:2}};`);
execFileSync(process.execPath,[path.join(root,'node_modules/next/dist/bin/next'),'build'],{cwd:stage,stdio:'inherit',env:{...process.env,NEXT_BUILD_DIR:'.next',NEXT_TELEMETRY_DISABLED:'1'}});
fs.rmSync(out,{recursive:true,force:true});fs.mkdirSync(out);
fs.cpSync(path.join(stage,'out/company'),path.join(out,'company'),{recursive:true});
fs.cpSync(path.join(root,'public'),out,{recursive:true});
fs.mkdirSync(path.join(out,'_careers-assets'),{recursive:true});fs.cpSync(path.join(stage,'out/_next'),path.join(out,'_careers-assets/_next'),{recursive:true});

const deploy=path.join(root,"careers-deploy-out");fs.rmSync(deploy,{recursive:true,force:true});fs.mkdirSync(deploy);for(const dir of ["company","_careers-assets"])fs.cpSync(path.join(out,dir),path.join(deploy,dir),{recursive:true});
