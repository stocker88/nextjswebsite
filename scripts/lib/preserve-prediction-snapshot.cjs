const fs=require('node:fs'),path=require('node:path');
const read=file=>{try{return JSON.parse(fs.readFileSync(file,'utf8'));}catch{return null;}};
function publishSnapshot(snapshot,published,financialDir){
 const {detail,...financial}=snapshot,target=path.join(published,snapshot.symbol+'.json'),current=read(target);
 if(!current||detail.priceDate>current.priceDate||(detail.priceDate===current.priceDate&&detail.updatedAt>=current.updatedAt))fs.writeFileSync(target,JSON.stringify(detail));
 const file=path.join(financialDir,snapshot.symbol+'.json'),previous=read(file);
 if(!previous||(financial.financialsUpdatedAt||financial.updatedAt)>=(previous.financialsUpdatedAt||previous.updatedAt))fs.writeFileSync(file,JSON.stringify(financial));
}
module.exports={publishSnapshot};
