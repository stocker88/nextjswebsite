const assert=require('node:assert/strict'),fs=require('fs'),vm=require('vm');
const handlers={},shown=[],opened=[];
const self={location:{origin:'https://www.stockstobuynow.ai'},addEventListener:(name,fn)=>handlers[name]=fn,skipWaiting:()=>{},registration:{showNotification:async(...a)=>shown.push(a)},clients:{openWindow:async url=>opened.push(url)}};
vm.runInNewContext(fs.readFileSync('public/desktop-push/sw.js','utf8'),{self});
(async()=>{
 const id='a'.repeat(64),pending=[];
 handlers.push({data:{json:()=>({id,title:'Research alert',body:'Update',url:'https://evil.test'})},waitUntil:p=>pending.push(p)});
 await Promise.all(pending);assert.equal(shown.length,1);assert.equal(shown[0][1].tag,'stbn-'+id);
 handlers.notificationclick({notification:{close:()=>{},data:{id,url:'https://evil.test'}},waitUntil:p=>pending.push(p)});
 await Promise.all(pending);assert.equal(opened[0],'https://www.stockstobuynow.ai/account/?desktopAlert='+id);
 handlers.push({data:{json:()=>({id:'bad'})},waitUntil:()=>assert.fail()});
 const provider=fs.readFileSync('components/SiteAccount.tsx','utf8'),prompt=fs.readFileSync('components/DesktopPushPrompt.tsx','utf8');
 assert.match(provider,/state.ready&&<DesktopPushPrompt/);
 assert.match(prompt,/owner!==expected/);assert.match(prompt,/Date.now\(\)-dismissed>=86400000/);
 assert.match(prompt,/user\?\.uid\|\|'guest'/);
 const pushSource=fs.readFileSync('lib/desktop-push.ts','utf8');
 const helper=pushSource.slice(pushSource.indexOf('export function needsHomeScreenPush'),pushSource.indexOf('export async function pushRegistration'));
 const helperJs=require('typescript').transpile(helper.replace('export ',''));
 const needsHelp=(ua,platform='',touch=0,display=false,standalone=false)=>vm.runInNewContext(helperJs+';needsHomeScreenPush()',{
  navigator:{userAgent:ua,platform,maxTouchPoints:touch,standalone},window:{matchMedia:()=>({matches:display})}
 });
 assert.equal(needsHelp('iPhone'),true);
 assert.equal(needsHelp('iPad'),true);
 assert.equal(needsHelp('Macintosh','MacIntel',5),true);
 assert.equal(needsHelp('iPhone','',0,true),false);
 assert.equal(needsHelp('iPhone','',0,false,true),false);
 assert.equal(needsHelp('Android'),false);
 assert.equal(needsHelp('Macintosh','MacIntel',0),false);
 assert.ok(prompt.indexOf('if(needsInstall)')<prompt.indexOf('if(!desktopPushSupported())'));
 assert.match(prompt,/Choose Add to Home Screen, then tap Add/);
 handlers.notificationclick({notification:{close:()=>{},data:{id,guest:true}},waitUntil:p=>pending.push(p)});
 await Promise.all(pending);assert.equal(opened[1],'https://www.stockstobuynow.ai/?from=stock-alert#product-reveal');
 assert.match(prompt,/Notification.requestPermission\(\)/);
 assert.doesNotMatch(prompt,/Turn off on this browser/);
 assert.match(fs.readFileSync('components/DesktopPushSettings.tsx','utf8'),/Turn off on this browser/);
 assert.match(prompt,/setVisible\(false\);window.dispatchEvent/);
 assert.match(fs.readFileSync('scripts/partial/core-languages.cjs','utf8'),/public\/desktop-push/);
 console.log('Browser push: safe account/guest destinations, invalid payload rejection, consent, account cleanup and asset packaging passed.');
})().catch(e=>{console.error(e);process.exitCode=1});
