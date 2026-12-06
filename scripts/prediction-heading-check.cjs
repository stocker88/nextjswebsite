const assert=require('node:assert/strict'),fs=require('node:fs'),ts=require('typescript');
require.extensions['.ts']=(m,f)=>m._compile(ts.transpileModule(fs.readFileSync(f,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,esModuleInterop:true}}).outputText,f);
const {predictionSeo}=require('../lib/prediction-seo.ts'),{periods}=require('../lib/prediction-periods.ts');
const titles=periods.map(p=>predictionSeo('Micron Technology','MU',/^\d{4}$/.test(p.id)?p.id:p.label).title);
assert.equal(new Set(titles).size,periods.length);
for(const year of ['2026','2027','2028','2029','2030','2035'])assert(titles.includes(`Micron Technology (MU) Stock Price Prediction ${year}`));
assert(fs.readFileSync(require.resolve('../components/PredictionPeriodPage.tsx'),'utf8').includes('<h1 className={styles.heading}>{title}</h1>'));
console.log('PASS unique period titles, exact year titles, H1 matches metadata.');
