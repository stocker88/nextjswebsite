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
 assert.match(provider,/desktop&&state.ready&&<DesktopPushPrompt/);
 assert.match(prompt,/owner!==user\?\.uid/);assert.match(prompt,/30\*86400000/);
 assert.match(prompt,/Notification.requestPermission\(\)/);
 assert.match(fs.readFileSync('scripts/partial/core-languages.cjs','utf8'),/public\/desktop-push/);
 console.log('Desktop push: dedicated worker, safe click destination, invalid payload rejection, desktop gate, account cleanup and asset packaging passed.');
})().catch(e=>{console.error(e);process.exitCode=1});
