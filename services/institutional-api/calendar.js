"use strict";
const snapshot=require('./market-calendar.json');
function calendar(query={}){
 const bad=()=>{throw Object.assign(new Error('Invalid calendar filter.'),{status:400})};
 const categories=[...new Set(snapshot.events.map(e=>e.category))];
 if(query.category!==undefined&&(typeof query.category!=='string'||!categories.includes(query.category)))bad();
 for(const key of ['from','to'])if(query[key]!==undefined&&(typeof query[key]!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(query[key])||!Number.isFinite(Date.parse(query[key]))||new Date(query[key]).toISOString().slice(0,10)!==query[key]))bad();
 if(query.from&&query.to&&query.from>query.to)bad();
 return {schema_version:'1',basis:'saved_app_schedule',checked:snapshot.checked,coverage:{from:snapshot.from,to:snapshot.to},categories,data:snapshot.events.filter(e=>(!query.category||e.category===query.category)&&(!query.from||e.date>=query.from)&&(!query.to||e.date<=query.to))};
}
module.exports={calendar};
