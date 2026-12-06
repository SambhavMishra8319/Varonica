// Sends due reminders (mirrored by the app into the "reminders" collection) as web push notifications.
const {onSchedule}=require('firebase-functions/v2/scheduler');
const admin=require('firebase-admin');
admin.initializeApp();
exports.sendReminders=onSchedule('every 1 minutes',async()=>{
  const db=admin.firestore(),now=Date.now();
  const snap=await db.collection('reminders').where('at','<=',now).limit(200).get();
  for(const d of snap.docs){
    const r=d.data();
    if(now-r.at>6*36e5){await d.ref.delete();continue}            // too old, drop it
    const devs=await db.collection('users').doc(r.uid).collection('devices').get();
    const tokens=devs.docs.map(x=>x.data().token).filter(Boolean);
    if(tokens.length){
      const res=await admin.messaging().sendEachForMulticast({tokens,data:{title:String(r.title||'Varonika'),body:String(r.body||'')},webpush:{headers:{Urgency:'high',TTL:'3600'}}});
      res.responses.forEach((x,i)=>{const c=x.error&&x.error.code;if(c==='messaging/registration-token-not-registered'||c==='messaging/invalid-registration-token')devs.docs[i].ref.delete()});
    }
    await d.ref.delete();
  }
});
