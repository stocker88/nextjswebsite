const {fields}=require('./customerAttribution');
async function syncCustomerAttribution({db,stripe,uid}){
 const [account,mapping]=await Promise.all([db.collection('accountAcquisition').doc(uid).get(),db.collection('customers').doc(uid).get()]);
 if(!mapping.exists)return;
 const id=mapping.data()?.stripeId;if(typeof id!=='string'||!/^cus_[A-Za-z0-9]+$/.test(id))return;
 const customer=await stripe.get(id);
 if(customer.deleted||customer.metadata?.firebaseUID!==uid)return;
 const patch=fields(customer,{},account.data()||{},'',true);
 if(!patch.description||(patch.description===customer.description&&Object.entries(patch.metadata||{}).every(([key,value])=>customer.metadata?.[key]===value)))return;
 await stripe.update(id,patch);
}
function acquisitionChanged(before={},after={}){return JSON.stringify([before.firstTouch?.path,before.billingAttribution])!==JSON.stringify([after.firstTouch?.path,after.billingAttribution]);}
module.exports={syncCustomerAttribution,acquisitionChanged};
