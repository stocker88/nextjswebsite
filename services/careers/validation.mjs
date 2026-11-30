export const MAX_PDF=5*1024*1024;
export class Rejection extends Error {constructor(message,status=400){super(message);this.status=status;}}
const text=(v,n,max,required=false)=>{if(typeof v!=='string'||v.length>max||/[\x00-\x08\x0b\x0c\x0e-\x1f]/.test(v))throw new Rejection(`Check ${n}.`);v=v.trim();if(required&&!v)throw new Rejection(`Enter ${n}.`);return v;};
const choice=(v,values,n)=>{if(!values.includes(v))throw new Rejection(`Choose ${n}.`);return v;};
const date=v=>{if(v==='')return '';if(typeof v!=='string'||!/^\d{4}-(0[1-9]|1[0-2])$/.test(v))throw new Rejection('Use month and year for dates.');return v;};
const rows=(v,max)=>{if(!Array.isArray(v)||v.length>max)throw new Rejection('Too many history entries.');return v;};
export function validateApplication(v,roles){
 if(!v||typeof v!=='object'||Array.isArray(v))throw new Rejection('Invalid application.');
 if(v.website)throw new Rejection('Unable to submit this application.');
 if(v.confirm!==true||v.privacy!==true)throw new Rejection('Confirm your details and acknowledge the privacy notice.');
 const result={role:choice(v.role,roles,'a current role'),firstName:text(v.firstName,'first name',80,true),lastName:text(v.lastName,'last name',80,true),city:text(v.city,'city',120,true),country:text(v.country,'country',120,true),phone:text(v.phone,'phone number',40),location:choice(v.location,['Remote','New York','London','Paris','Dubai'],'a preferred location'),authorization:choice(v.authorization,['Yes','No','Unsure'],'work authorization'),sponsorship:choice(v.sponsorship,['Yes','No','Unsure'],'sponsorship needs'),availability:text(v.availability,'availability',160,true),source:text(v.source,'how you heard about us',200),skills:text(v.skills,'skills',1000),answer:text(v.answer,'your role-specific answer',3000,true),links:text(v.links,'professional links',1000),privacyVersion:'2026-11-30',confirmed:true};
 for(const link of result.links.split(/\s+/).filter(Boolean)){let u;try{u=new URL(link);}catch{throw new Rejection('Use full HTTPS URLs for professional links.');}if(u.protocol!=='https:'||u.username||u.password)throw new Rejection('Use public HTTPS links without embedded credentials.');}
 result.education=rows(v.education,5).map(x=>({degree:text(x.degree,'degree',120,true),subject:text(x.subject,'subject',160,true),school:text(x.school,'school',160,true),start:date(x.start),end:date(x.end),current:x.current===true}));
 result.experience=rows(v.experience,8).map(x=>({title:text(x.title,'job title',160,true),company:text(x.company,'company',160,true),description:text(x.description,'experience description',2000,true),start:date(x.start),end:date(x.end),current:x.current===true}));
 for(const x of [...result.education,...result.experience])if(x.start&&x.end&&x.end<x.start)throw new Rejection('An end date cannot precede its start date.');
 return result;
}
export function validatePdf(bytes,name,type){
 if(!/\.pdf$/i.test(name)||type!=='application/pdf'||bytes.length<32||bytes.length>MAX_PDF)throw new Rejection('Upload a PDF résumé up to 5 MB.');
 const start=new TextDecoder('latin1').decode(bytes.slice(0,8)),end=new TextDecoder('latin1').decode(bytes.slice(-1024));
 if(!/^%PDF-1\.[0-7]/.test(start)&&!/^%PDF-2\.0/.test(start))throw new Rejection('The file is not a supported PDF.');
 if(!end.includes('%%EOF'))throw new Rejection('The PDF appears incomplete.');
 // Conservative rejection only. This is NOT a malware scan; every accepted file remains quarantined.
 const source=new TextDecoder('latin1').decode(bytes).replace(/#([0-9a-f]{2})/gi,(_,hex)=>String.fromCharCode(parseInt(hex,16)));
 if(/\/(JavaScript|JS|Launch|EmbeddedFile|RichMedia|OpenAction|AA|Encrypt)\b/.test(source))throw new Rejection('Use a plain PDF without embedded files, scripts or password protection.');
 return true;
}
