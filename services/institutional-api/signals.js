'use strict';
const {matches}=require('./feeds');
function searchQuery(value){
 if(value===undefined)return '';
 if(typeof value!=='string'||!value.trim()||value.length>200)throw Object.assign(new Error('q must contain 1–200 characters.'),{status:400});
 return value.trim().toLowerCase();
}
// Current records only, not every historical revision. Bound scans like /events.
function pageSignals(records,after,count,selection,q){
 let last=after,i=0;const data=[];
 for(;i<Math.min(records.length,500);i++){
  const row=records[i];last=row.sequence;
  if(row.removed||!matches(row,selection))continue;
  const s=row.signal;
  if(q&&![s.title,s.research,...(s.symbols||[])].filter(Boolean).join('\n').toLowerCase().includes(q))continue;
  data.push(s);
  if(data.length===count){i++;break;}
 }
 return {data,next_cursor:String(last),has_more:i<records.length};
}
module.exports={searchQuery,pageSignals};
