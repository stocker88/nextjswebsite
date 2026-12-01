import {writeFile} from 'node:fs/promises';
const cursors=[''];let after='',count=0;
for(let page=0;page<10000;page++){
 let data;
 for(let attempt=0;attempt<4;attempt++){
  try {const response=await fetch('https://us-central1-stocker-fcda2.cloudfunctions.net/researchPreviews?'+new URLSearchParams({discussionIndex:'1',...(after?{after}:{})}),{signal:AbortSignal.timeout(60000)});if(!response.ok)throw Error('HTTP '+response.status);data=await response.json();break;}catch(error){if(attempt===3)throw error;await new Promise(r=>setTimeout(r,2000*(attempt+1)));}
 }
 count+=data.items.length;
 if(!data.next){await writeFile(new URL('../../worker/discussion-manifest.json',import.meta.url),JSON.stringify({generatedAt:new Date().toISOString(),count,cursors}));console.log(`Prepared ${count} public posts across ${cursors.length} sitemap pages.`);process.exit(0);}
 if(cursors.includes(data.next))throw Error('Repeated cursor');cursors.push(data.next);after=data.next;
 if(page%50===0)console.log(`Scanned ${page+1} pages (${count} eligible posts).`);
}
throw Error('Manifest incomplete; refusing deployment.');
