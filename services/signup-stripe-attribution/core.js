const {fields}=require('./customerAttribution');
async function syncCustomerAttribution({db,stripe,uid}){
 const [account,mapping]=await Promise.all([db.collection('accountAcquisition').doc(uid).get(),db.collection('customers').doc(uid).get()]);
 if(!account.exists||!mapping.exists)return;
 const id=mapping.data()?.stripeId;if(typeof id!=='string'||!/^cus_[A-Za-z0-9]+$/.test(id))return;
 const customer=await stripe.get(id);
 if(customer.deleted||customer.metadata?.firebaseUID!==uid)return;
 const patch=fields(customer,{},account.data());
 if(!patch.description||patch.description===customer.description)return;
 await stripe.update(id,patch);
}
module.exports={syncCustomerAttribution};
