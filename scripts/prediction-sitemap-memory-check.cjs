// Canonical URL extraction must not retain each complete HTML page in memory.
const fs=require('node:fs'),os=require('node:os'),path=require('node:path'),{execFileSync}=require('node:child_process');
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'prediction-sitemap-memory-'));
try{
 const padding='x'.repeat(256*1024);
 for(let i=0;i<800;i++){
  const slug=`company-${i}-stock-price-prediction-2035`,folder=path.join(dir,'prediction',slug);
  fs.mkdirSync(folder,{recursive:true});
  fs.writeFileSync(path.join(folder,'index.html'),`<link rel="canonical" href="https://www.stockstobuynow.ai/prediction/${slug}/">${padding}`);
 }
 const script=`const coverage=require(${JSON.stringify(path.join(__dirname,'prediction-sitemaps.cjs'))}).generate(${JSON.stringify(dir)},true);require('node:assert/strict').equal(coverage['2035'],800);`;
 execFileSync(process.execPath,['--max-old-space-size=64','-e',script],{stdio:'inherit'});
 console.log('PASS sitemap extraction handles 200 MB of HTML with a 64 MB heap');
}finally{fs.rmSync(dir,{recursive:true,force:true});}
