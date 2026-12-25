const fs=require('node:fs');
const url='https://firebasestorage.googleapis.com/v0/b/stocker-fcda2.appspot.com/o/option-results%2Fv1%2Findex.json?alt=media&token=published-option-results-v1';
(async()=>{try{
 const response=await fetch(url+'&refresh='+Date.now(),{headers:{'Cache-Control':'no-cache'},signal:AbortSignal.timeout(20000)});if(!response.ok)throw Error('Results feed HTTP '+response.status);
 const results=await response.json();if(!Array.isArray(results)||results.length===0||results.some(r=>(!/^options_results_[A-Z0-9.-]+_\d{4}-\d{2}-\d{2}$/.test(r.id)&&r.id!=='options_results_SPY_2026-12-10_second')||!Array.isArray(r.moves)||!r.moves.length||r.moves.some(m=>m.optionType!==undefined&&!['call','put'].includes(m.optionType))||(!Array.isArray(r.images)||!r.images.length||(r.images.length>r.moves.length&&!(r.id==='options_results_SPY_2026-12-10'&&r.moves.length===1&&r.images.length===2&&r.images[1].filename==='SP500-Dec8-close-to-Dec10.png'&&r.images[1].width===1200&&r.images[1].height===1200)))||!Array.isArray(r.recap)||!r.recap.length||r.recap.length>8))throw Error('Invalid results feed');
 const text=JSON.stringify(results,null,2);if(/massive|apiKey|Bearer /i.test(text))throw Error('Unexpected private field in public results');
 fs.writeFileSync('data/option-results.json',text+'\n');console.log('Saved '+results.length+' option result reports');
 }catch(error){if(process.env.STRICT_OPTION_RESULTS==='1')throw error;console.warn('Keeping saved option results:',error.message);if(!fs.existsSync('data/option-results.json'))process.exitCode=1;}finally{if(fs.existsSync('data/option-results.json'))require('./option-result-preview.cjs').writeResultPreviews();}})();

