const assert=require('node:assert/strict'),fs=require('node:fs'),ts=require('typescript');
require.extensions['.ts']=(m,f)=>m._compile(ts.transpileModule(fs.readFileSync(f,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,esModuleInterop:true}}).outputText,f);
const {predictionSeo}=require('../lib/prediction-seo.ts'),{periods}=require('../lib/prediction-periods.ts');
const titles=periods.map(p=>predictionSeo('Micron Technology','MU',/^\d{4}$/.test(p.id)?p.id:p.label).title);
assert.equal(new Set(titles).size,periods.length);
for(const year of ['2026','2027','2028','2029','2030','2035'])assert(titles.includes(`Micron Technology (MU) Stock Price Scenarios in ${year}`));
assert(fs.readFileSync(require.resolve('../components/PredictionPeriodPage.tsx'),'utf8').includes('<h1 className={styles.heading}>{title}</h1>'));
console.log('PASS unique period titles, exact year titles, H1 matches metadata.');

assert.equal(predictionSeo('Tesla','TSLA','next week').title,'Tesla (TSLA) Stock Price Scenarios Next Week');
assert.equal(predictionSeo('Tesla','TSLA','next month').title,'Tesla (TSLA) Stock Price Scenarios Next Month');
assert.equal(predictionSeo('Tesla','TSLA').title,'Tesla (TSLA) Stock Price Scenarios from 2027 to 2035');
assert(predictionSeo('Tesla','TSLA','2030','en',1250).description.includes('$1,250'));
const {predictionEditorialModified,predictionEditorialLabel}=require('../lib/prediction-editorial.ts');
assert(Date.parse(predictionEditorialModified)<=Date.now());
assert(predictionEditorialLabel.includes('December 26, 2026'));
for(const f of ['../components/PredictionPeriodPage.tsx','../pages/stocks/[ticker]/index.tsx']){
 const text=fs.readFileSync(require.resolve(f),'utf8');
 assert(text.includes('dateModified:predictionEditorialModified'));
 assert(text.includes('dateTime={predictionEditorialModified}'));
 assert(!text.includes('datePublished:'));
}
console.log('PASS editorial titles, comma formatting, honest persistent update dates and matching metadata.');
