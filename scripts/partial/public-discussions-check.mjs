import assert from 'node:assert/strict';
import {renderThread,markdown,publicDiscussionResponse} from '../../worker/public-discussions.mjs';
const post={id:'p1',title:'Stock research',text:'**Research**\n\n<script>alert(1)</script>',author:'Member',time:'2026-12-01T10:00:00Z',images:[],likes:3,path:'/stock-market-news/stock-research--p1/'};
const data={post,comments:[{...post,id:'c1',text:'My comment'}],next:'c2'};
const html=renderThread(data,new URL('https://www.stockstobuynow.ai'+post.path));
assert(html.includes('DiscussionForumPosting'));assert(html.includes('My comment'));assert(html.includes('?comments=c2'));assert(!html.includes('<script>alert(1)</script>'));assert(html.includes('&lt;script&gt;'));assert(!markdown('<img onerror="alert(1)">').includes('<img'));
globalThis.fetch=async url=>new Response(JSON.stringify(String(url).includes('discussionIndex')?{items:[{...post,updatedAt:post.time}],next:null}:data));
for(const path of [post.path,'/stock-market-news/discussions/','/stock-market-news/discussions-sitemap.xml','/stock-market-news/discussions-sitemap-page.xml']){const r=await publicDiscussionResponse(new Request('https://www.stockstobuynow.ai'+path));assert.equal(r.status,200);assert((await r.text()).includes('stock-research--p1')||path.endsWith('discussions-sitemap.xml'));}
console.log('Public HTML, comment pagination, structured data, sitemap and injection checks passed.');
