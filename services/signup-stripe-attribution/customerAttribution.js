// Reporting only. Never used for identity, authorization, tax or billing address.
function page(value){
 if(typeof value!=='string'||!value||value.length>2048)return '';
 let path=value;
 if(/^https?:\/\//i.test(path)){try{const u=new URL(path);if(!['stockstobuynow.ai','www.stockstobuynow.ai'].includes(u.hostname))return '';path=u.pathname;}catch{return '';}}
 path=path.split(/[?#]/)[0].replace(/^\/+|\/+$/g,'').replace(/^(en|fr|de|es|it|pt|ar|hi|ja|ko|zh)(\/|$)/,'');
 if(!/^[a-zA-Z0-9_./%-]*$/.test(path)||path.includes('..')||/^(account|login|signup|continue|membership)(\/|$)/.test(path))return '';
 return (path||'home').slice(0,300);
}
function country(value){return typeof value==='string'&&/^[A-Z]{2}$/.test(value)&&!['XX','T1','ZZ'].includes(value)?value:'';}
function fields(customer={},data={},saved={},forcedPage='',includeUnknown=false){
 const old=customer.metadata||{};
 const source=page(old.website_origin_page||'')||page(forcedPage)||page(data.originPage||'')||page(saved.billingAttribution?.originPage||'')||page(saved.firstTouch?.path||'');
 const code=country(old.website_visit_country)||country(data.visitCountry)||country(saved.billingAttribution?.visitCountry);
 const metadata={};
 if(source)metadata.website_origin_page=source;
 if(code){metadata.website_visit_country=code;metadata.website_country_source=old.website_country_source||'cloudflare_trace_client_reported';}
 if(!source&&!code&&!includeUnknown)return {};
 const segment='Website origin: '+(source||'unknown')+(code?' | Visit country (approx.): '+code:'');
 const prior=typeof customer.description==='string'?customer.description:'';
 // Only replace the suffix previously written by us; preserve all other notes.
 const managed=old.website_attribution_description;
 const base=managed&&prior.endsWith(managed)?prior.slice(0,-managed.length).replace(/\n$/,''):prior;
 metadata.website_attribution_description=segment;
 return {description:(base?base+'\n':'')+segment,metadata};
}
async function customerAttribution(db,uid,customer,data,forcedPage=''){
 let saved={};try{saved=(await db.collection('accountAcquisition').doc(uid).get()).data()||{};}catch{/* Attribution must not prevent checkout. */}
 return fields(customer,data,saved,forcedPage);
}
module.exports={page,country,fields,customerAttribution};
