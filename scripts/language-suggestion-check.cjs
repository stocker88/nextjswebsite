const fs=require('fs'),vm=require('vm'),ts=require('typescript'),assert=require('node:assert/strict');
function load(file){const exports={};vm.runInNewContext(ts.transpileModule(fs.readFileSync(file,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS}}).outputText,{exports,require:()=>load('lib/localization/routes.ts')});return exports;}
const {suggestedLanguage:s}=load('lib/localization/language-suggestion.ts');
assert.equal(s('/fr/','fr','de-DE',null),'de');
assert.equal(s('/fr/','fr','en-US',null),'en');
assert.equal(s('/es/','es','es-MX',null),null);
assert.equal(s('/fr/','fr','nl-NL',null),null);
assert.equal(s('/legal/','en','de-DE',null),null);
assert.equal(s('/fr/','fr','de-DE','fr'),null);
assert.equal(s('/fr/','fr','de-DE','bad-value'),'de');
assert.equal(s('/fr/login/?next=%2Fcontinue%2F#form','fr','de-DE',null),'de');
const {languagePath}=load('lib/localization/routes.ts');
assert.equal(languagePath('/fr/login/?next=%2Fcontinue%2F#form','de'),'/de/login/?next=%2Fcontinue%2F#form');
console.log('Language prompts: mismatches, unsupported pages/devices, saved choices and preserved destination passed');

for(const lang of ['it','pt','ar','hi']){assert.equal(s('/login/','en',lang+'-XX',null),lang);assert.equal(s('/prediction/tesla-stock-price-prediction/2030/','en',lang,null),null);}
