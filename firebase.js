import {initializeApp} from 'https://www.gstatic.com/firebasejs/11.10.0/firebase-app.js';
import {getAuth,onAuthStateChanged,signInWithEmailAndPassword,createUserWithEmailAndPassword,signOut,sendPasswordResetEmail} from 'https://www.gstatic.com/firebasejs/11.10.0/firebase-auth.js';
import {getFirestore,collection,doc,onSnapshot,query,where,addDoc,setDoc,deleteDoc,writeBatch,runTransaction,getDocsFromServer,serverTimestamp,orderBy,limit} from 'https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js';
const fail=m=>{throw new Error(m)};
const text=(v,max)=>{if(typeof v!=='string'||!v.trim()||v.length>max)fail('بيانات نصية غير صالحة');return v.trim()};
const number=(v,min=0,max=100000000)=>{if(!Number.isSafeInteger(v)||v<min||v>max)fail('رقم غير صالح');return v};
const validId=v=>{if(typeof v!=='string'||!/^[\w-]{1,100}$/.test(v))fail('معرف غير صالح');return v};
const dateOnly=v=>{if(typeof v!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(v))fail('تاريخ غير صالح');return v};
const today=()=>new Date().toISOString().slice(0,10);
const image=v=>{if(!v)return '';if(typeof v==='string'&&((v.length<=450000&&/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(v))||(v.length<=2000&&/^https:\/\//.test(v))))return v;fail('صورة غير صالحة')};
function extraImages(o){const xs=o.images??[];if(!Array.isArray(xs)||xs.length>2)fail('صورتان إضافيتان فقط');const out=xs.map(image);if([o.image||'',...out].reduce((n,x)=>n+x.length,0)>850000)fail('حجم الصور كبير');return out;}
function checkedItems(items){if(!Array.isArray(items)||!items.length||items.length>20)fail('الطلب يجب أن يحتوي على 1 إلى 20 صنفاً');const lines=items.map(x=>({id:validId(x.id),qty:number(x.qty,1,100)}));if(new Set(lines.map(x=>x.id)).size!==lines.length)fail('تكرار المنتج');return lines}
export async function connect(config,update,toast){
 const app=initializeApp(config),auth=getAuth(app),db=getFirestore(app);
 auth.languageCode='ar';
 const col=k=>collection(db,k),ref=(k,id)=>doc(db,k,id),settings=ref('settings','store');
 let stops=[],contentStops=[],admin=false,products=[],orders=[],costs={},orderCosts={},generation=0,contentGeneration=0;
 const err=e=>toast(e.message||String(e));
 const sub=(r,cb)=>onSnapshot(r,cb,err);
 const list=s=>s.docs.map(d=>({...d.data(),id:d.id}));
 const visible=(k,a)=>a?col(k):query(col(k),where('active','==',true));
 function emit(includeProducts=true,extra={}){
  const pp=products.map(p=>({...p,cost:admin?(costs[p.id]??p.cost??0):0}));
  const oo=orders.map(o=>{
   const date=o.createdAt?.toDate?.().toISOString()||o.date||new Date().toISOString();
   let lines=o.lines;
   if(!Array.isArray(lines)){lines=(Array.isArray(o.items)?o.items:[]).map(x=>{const p=pp.find(p=>p.id===x.id);return {id:x.id,name:p?.name||x.id,qty:Number.isInteger(x.qty)?x.qty:0,price:0,cost:0}})}
   else lines=lines.map(l=>({...l,cost:admin?(orderCosts[o.id]?.[l.id]??l.cost??0):0}));
   return {...o,date,lines};
  }).sort((a,b)=>b.date.localeCompare(a.date));
  update({nextData:{...(includeProducts?{products:pp}:{}),orders:oo},...extra});
 }
 function watchContent(){
  const g=++contentGeneration,a=admin;
  contentStops.forEach(f=>f());contentStops=[];
  for(const k of ['products','offers','coupons']){
   const off=onSnapshot(visible(k,a),{includeMetadataChanges:true},s=>{
    if(g!==contentGeneration)return;
    // Do not replace a previously visible catalogue with a temporary empty SDK cache.
    if(s.metadata.fromCache){
     if(k==='products')update({catalogState:'waiting'});
     return;
    }
    if(k==='products'){
     products=list(s);
     emit(true,{catalogState:'ready',...(!a?{publicSnapshot:'products'}:{})});
    }else update({nextData:{[k]:list(s)},...(!a&&k==='offers'?{publicSnapshot:'offers'}:{})});
   },e=>{if(g!==contentGeneration)return;if(k==='products')update({catalogState:'error'});err(e);});
   contentStops.push(off);
  }
 }
 watchContent();
 function publicSub(ref,make,key){
  return onSnapshot(ref,{includeMetadataChanges:true},s=>{if(!s.metadata.fromCache)update({nextData:make(s),publicSnapshot:key});},err);
 }
 publicSub(col('categories'),s=>({categories:list(s)}),'categories');
 publicSub(settings,s=>({discount:s.data()?.discount??10,store:s.data()?.store||{}}),'store');
 onAuthStateChanged(auth,async u=>{
  const g=++generation;stops.forEach(f=>f());stops=[];
  const oldAdmin=admin;admin=false;orders=[];costs={};orderCosts={};
  // On logout/role change immediately remove private and inactive data.
  if(oldAdmin){
   products=products.filter(p=>p.active).map(({cost,...p})=>p);
   update({nextData:{products,offers:[],coupons:[]},catalogState:'waiting'});
   watchContent();
  }
  update({nextUser:u?{uid:u.uid,email:u.email}:null,nextAdmin:false,authResolved:false,nextData:{orders:[],expenses:[],customers:{}}});
  let a=false;if(u){try{a=(await u.getIdTokenResult()).claims.admin===true}catch(e){err(e)}}
  if(g!==generation||auth.currentUser!==u)return;
  admin=a;
  update({nextAdmin:a,authResolved:true});
  // Public data was already subscribed before Auth finished; do not restart for guests or customers.
  if(a)watchContent();
  if(!u)return;
  stops.push(onSnapshot(a?col('orders'):query(col('orders'),where('customer','==',u.uid)),{includeMetadataChanges:true},s=>{if(g!==generation)return;orders=list(s);emit(false,!s.metadata.fromCache?{orderSnapshot:true}:{})},err));
  if(a){
   stops.push(sub(col('expenses'),s=>{if(g===generation)update({nextData:{expenses:list(s)}})}),
    sub(col('customers'),s=>{if(g===generation)update({nextData:{customers:Object.fromEntries(s.docs.map(d=>[d.id,d.data()]))}})}),
    sub(col('productCosts'),s=>{if(g===generation){costs=Object.fromEntries(s.docs.map(d=>[d.id,d.data().cost]));emit()}}),
    sub(col('orderCosts'),s=>{if(g===generation){orderCosts=Object.fromEntries(s.docs.map(d=>[d.id,d.data().costs]));emit(false)}}));
  }else stops.push(sub(ref('customers',u.uid),s=>{if(g===generation)update({nextData:{customers:{[u.uid]:s.data()||{count:0}}}})}));
 });
 async function order(f,items){
  if(!auth.currentUser)fail('سجّل الدخول أولاً');
  const lines=checkedItems(items.map(({p,qty})=>({id:p.id,qty})));
  await addDoc(col('orders'),{customer:auth.currentUser.uid,name:text(f.name,200),phone:text(f.phone,40),region:text(f.region,100),address:text(f.address,500),coupon:String(f.coupon||'').trim().slice(0,40),items:lines,status:'pending',createdAt:serverTimestamp()});
 }
 async function orderAction(kind,o){
  const r=ref('orders',validId(o.id));
  // The administrator, not the buyer, validates current prices, inventory and discounts.
  const [offerDocs,couponDocs]=kind==='cancel'?[[],[]]:await Promise.all([getDocsFromServer(query(col('offers'),where('active','==',true))).then(s=>s.docs),getDocsFromServer(query(col('coupons'),where('active','==',true))).then(s=>s.docs)]);
  await runTransaction(db,async t=>{
   const snap=await t.get(r),v=snap.data();if(!v||['done','cancelled'].includes(v.status))fail('الطلب مغلق');
   if(kind==='cancel'){
    if(v.status!=='pending'||v.reserved===true){const lines=checkedItems(v.lines);const ps=await Promise.all(lines.map(x=>t.get(ref('products',x.id))));ps.forEach((p,i)=>{if(p.exists())t.update(p.ref,{stock:number(p.data().stock??0)+lines[i].qty})})}
    t.update(r,{status:'cancelled'});return;
   }
   if(kind==='progress'&&v.status!=='pending'){if(v.status==='preparing')t.update(r,{status:'shipping'});return;}
   const ss=await t.get(settings);const s=ss.data()||{};let priced={},stockUpdates=[],privateCosts=null;
   if(v.status==='pending'){
    const items=checkedItems(v.items||v.lines);
    const [ps,cs,os,ks]=await Promise.all([Promise.all(items.map(x=>t.get(ref('products',x.id)))),Promise.all(items.map(x=>t.get(ref('productCosts',x.id)))),Promise.all(offerDocs.filter(d=>items.some(x=>x.id===d.data().productId)).map(d=>t.get(d.ref))),Promise.all(couponDocs.filter(d=>d.data().code===v.coupon).map(d=>t.get(d.ref)))]);
    const day=today();privateCosts={};
    const lines=items.map((x,i)=>{const p=ps[i].data();if(!p?.active||number(p.stock??0)<x.qty)fail('الكمية غير متوفرة: '+(p?.name||x.id));const prices=os.map(d=>d.data()).filter(o=>o?.active&&o.productId===x.id&&o.start<=day&&o.end>=day&&Number.isSafeInteger(o.sale)&&o.sale>0).map(o=>o.sale);privateCosts[x.id]=number(cs[i].data()?.cost??p.cost??0);stockUpdates.push([ps[i].ref,p.stock-x.qty]);return {...x,name:p.name,price:Math.min(number(p.price,1),...prices)}});
    const subtotal=lines.reduce((sum,l)=>sum+l.qty*l.price,0),c=ks.map(d=>d.data()).find(c=>c?.active&&c.code===v.coupon&&c.end>=day);const couponDiscount=Math.round(subtotal*number(c?.percent??0,0,100)/100),delivery=number(s.store?.delivery??0);
    priced={lines,subtotal,couponDiscount,delivery,total:subtotal-couponDiscount+delivery,reserved:true};
   }
   const value={...v,...priced};let customerRef,count,paid;
   if(kind==='done'){customerRef=ref('customers',validId(v.customer));const c=await t.get(customerRef);count=number(c.data()?.count??0);const total=number(value.total,0,Number.MAX_SAFE_INTEGER);paid=total-(count%8===7?Math.round((total-number(value.delivery??0))*number(s.discount??10,0,100)/100):0);}
   for(const [p,stock] of stockUpdates)t.update(p,{stock});
   if(privateCosts)t.set(ref('orderCosts',r.id),{costs:privateCosts});
   if(kind==='done'){t.set(customerRef,{count:count+1},{merge:true});t.update(r,{...priced,status:'done',paid,completedAt:new Date().toISOString()});}
   else t.update(r,{...priced,status:'preparing'});
  });
 }
 async function mutate(kind,o){
  if(!admin||!auth.currentUser)fail('غير مصرح');
  const put=(k,v)=>setDoc(ref(k,validId(o.id)),v);
  if(kind==='product'){
   const batch=writeBatch(db),id=validId(o.id);batch.set(ref('products',id),{name:text(o.name,100),price:number(o.price,1),description:text(o.description,1000),image:image(o.image),images:extraImages(o),active:o.active===true,category:text(o.category,100),stock:number(o.stock),createdAt:products.find(p=>p.id===id)?.createdAt||new Date().toISOString()});batch.set(ref('productCosts',id),{cost:number(o.cost)});await batch.commit();
  }else if(kind==='content'&&o.collection==='offers'){if(o.start>o.end)fail('تاريخ غير صالح');await put('offers',{name:text(o.name,100),description:text(o.description,1000),image:image(o.image),active:o.active===true,productId:validId(o.productId),sale:number(o.sale,1),start:dateOnly(o.start),end:dateOnly(o.end),date:today()});}
  else if(kind==='entry'&&o.collection==='categories')await put('categories',{name:text(o.name,100)});
  else if(kind==='entry'&&o.collection==='coupons')await put('coupons',{code:text(o.code,40),percent:number(o.percent,1,100),end:dateOnly(o.end),active:true});
  else if(kind==='delete'&&['products','offers','categories','coupons'].includes(o.collection)){
   if(o.collection==='products'){
    if(orders.some(v=>!['done','cancelled'].includes(v.status)&&(v.lines||v.items||[]).some(l=>l.id===o.id)))fail('يوجد طلب غير مكتمل لهذا المنتج');
    const batch=writeBatch(db);batch.delete(ref('products',validId(o.id)));batch.delete(ref('productCosts',o.id));await batch.commit();
   }else await deleteDoc(ref(o.collection,validId(o.id)));
  }else if(kind==='expense')await put('expenses',{note:text(o.note,500),amount:number(o.amount,1),date:dateOnly(o.date)});
  else if(kind==='discount')await setDoc(settings,{discount:number(o.value,0,100)},{merge:true});
  else if(kind==='store'){
   const store={delivery:number(o.delivery),banner:image(o.banner),usdRate:number(o.usdRate??0)};
   const logo=o.logo??'';
   if(typeof logo!=='string'||(logo&&!(logo.length<=180000&&/^data:image\/(?:webp|png|jpeg);base64,[A-Za-z0-9+/=]+$/.test(logo))&&!(logo.length<=2000&&/^https:\/\//.test(logo))))fail('صورة اللوغو غير صالحة');
   store.logo=logo;
   for(const k of ['headline','description','whatsapp','instagram','phone','footerText']){
    const value=o[k]??'';if(typeof value!=='string'||value.length>1000)fail('بيانات غير صالحة');store[k]=value;
   }
   await setDoc(settings,{store},{merge:true});
  }
  else if(['done','cancel','progress'].includes(kind))await orderAction(kind,o);
  else fail('إجراء غير معروف');
 }
 async function publicReviews(productId){
  return list(await getDocsFromServer(query(collection(db,'productReviews',validId(productId),'public'),orderBy('createdAt','desc'),limit(50))));
 }
 async function submitReview(o){
  if(!auth.currentUser||admin)fail('سجّل الدخول كزبون أولاً');
  const orderId=validId(o.orderId),productId=validId(o.productId),id=orderId+'~'+productId;
  await setDoc(ref('reviewRequests',id),{orderId,productId,customer:auth.currentUser.uid,lineIndex:number(o.lineIndex,0,19),rating:number(o.rating,1,5),text:text(o.text,500),name:text(o.name,60),status:'pending',createdAt:serverTimestamp()});
 }
 async function reviewQueue(){
  if(!admin||!auth.currentUser)fail('غير مصرح');
  const results=await Promise.all(['pending','approved'].map(status=>getDocsFromServer(query(col('reviewRequests'),where('status','==',status),limit(60)))));
  return results.flatMap(list).sort((a,b)=>(b.createdAt?.seconds||0)-(a.createdAt?.seconds||0));
 }
 async function moderateReview(id,action){
  if(!admin||!auth.currentUser||!/^[-_a-zA-Z0-9]{1,100}~[-_a-zA-Z0-9]{1,100}$/.test(id))fail('غير مصرح');
  const request=ref('reviewRequests',id);
  await runTransaction(db,async t=>{
   const snap=await t.get(request),r=snap.data();if(!r)fail('التقييم غير موجود');
   if(action==='approve'&&r.status==='pending'){
    const target=doc(collection(db,'productReviews',validId(r.productId),'public'));
    t.set(target,{name:text(r.name,60),rating:number(r.rating,1,5),text:text(r.text,500),createdAt:serverTimestamp()});
    t.update(request,{status:'approved',publicId:target.id});
   }else if(action==='reject'&&r.status==='pending')t.update(request,{status:'rejected'});
   else if(action==='hide'&&r.status==='approved'){
    t.delete(doc(db,'productReviews',validId(r.productId),'public',validId(r.publicId)));
    t.update(request,{status:'hidden'});
   }else fail('تغيرت حالة التقييم، حدّث الصفحة');
  });
 }
 return {login:async f=>{const email=String(f.email||'').trim();if(f.mode==='register')await createUserWithEmailAndPassword(auth,email,f.password);else await signInWithEmailAndPassword(auth,email,f.password)},resetPassword:email=>sendPasswordResetEmail(auth,String(email||'').trim()),logout:()=>signOut(auth),order,mutate,publicReviews,submitReview,reviewQueue,moderateReview};
}
