const {firebaseConfig,currency}=globalThis.RAWAA_CONFIG;
// Use the same brand icon on every store and admin page.
for(const link of document.querySelectorAll('link[rel~="icon"]'))link.remove();
let defaultLogo='./logo-rawaa-r.png?v=16';const defaultBanner='./rawaa-hero.webp';
const rawaaIcon=document.createElement('link');rawaaIcon.rel='icon';rawaaIcon.href=defaultLogo;document.head.append(rawaaIcon);
const safeBrandImage=(v,fallback)=>typeof v==='string'&&((v.length<=450000&&/^data:image\/(?:jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(v))||(/^https:\/\//i.test(v)&&v.length<=2000))?v:fallback;
const brandLogo=()=>safeBrandImage(data.store?.logo,defaultLogo);
const brandBanner=()=>safeBrandImage(data.store?.banner,defaultBanner);
function applyBrand(){
 const logo=brandLogo();
 if(rawaaIcon.getAttribute('href')!==logo){rawaaIcon.href=logo;}
 for(const img of document.querySelectorAll('.brand img,.footer-logo')){
  if(img.dataset.rawaaLogo===logo)continue;
  img.dataset.rawaaLogo=logo;
  img.onerror=()=>{const src=img.getAttribute('src');if(src!==defaultLogo&&!src.includes('/assets/logo-rawaa-r.png'))img.src=defaultLogo;else if(src===defaultLogo&&!src.includes('/assets/')){defaultLogo='./assets/logo-rawaa-r.png?v=16';rawaaIcon.href=defaultLogo;img.src=defaultLogo;}};
  img.src=logo;
 }
 const banner=document.querySelector('.raw-photo-art img');
 if(banner)banner.onerror=()=>{if(banner.getAttribute('src')===defaultBanner)banner.src='./assets/rawaa-hero.webp';else if(!banner.getAttribute('src').includes('/assets/rawaa-hero.webp'))banner.src=defaultBanner;};
 const footer=document.querySelector('.footer-brand p');
 if(footer){footer.dataset.rawaaDefault??=footer.textContent;footer.textContent=data.store?.footerText||footer.dataset.rawaaDefault;}
}
function normalizeContact(v,kind){
 const value=String(v||'').trim();if(!value)return '';
 if(kind==='phone'){const n=value.replace(/[\s()-]/g,'');if(!/^\+?\d{7,15}$/.test(n))throw new Error('أدخل رقم هاتف صالحاً مع رمز الدولة');return n;}
 if(kind==='whatsapp'&&!/^https:\/\//i.test(value)){const n=normalizeContact(value,'phone').replace(/^\+/,'');return 'https://wa.me/'+n;}
 if(kind==='instagram'&&!/^https:\/\//i.test(value)){const n=value.replace(/^@/,'');if(!/^[A-Za-z0-9._]{1,30}$/.test(n))throw new Error('اسم حساب إنستغرام غير صالح');return 'https://www.instagram.com/'+n+'/';}
 let u;try{u=new URL(value)}catch{throw new Error('رابط تواصل غير صالح');}
 const allowed=kind==='whatsapp'?['wa.me','api.whatsapp.com','web.whatsapp.com','www.whatsapp.com']:['instagram.com','www.instagram.com'];
 if(u.protocol!=='https:'||u.username||u.password||!allowed.includes(u.hostname))throw new Error('أدخل رابطاً رسمياً لـ '+(kind==='whatsapp'?'واتساب':'إنستغرام'));
 return u.href;
}
function contactMarkup(){
 const names={whatsapp:'واتساب',instagram:'إنستغرام',phone:'اتصال'};
 return Object.keys(names).map(k=>{try{const val=normalizeContact(data.store?.[k],k);if(!val)return '';return k==='phone'?`<a href="tel:${esc(val)}">☎ ${esc(val)}</a>`:`<a href="${esc(val)}" target="_blank" rel="noopener noreferrer">${names[k]}</a>`;}catch{return '';}}).join('');
}
const localDemo=['localhost','127.0.0.1','[::1]'].includes(location.hostname);
const $=id=>document.getElementById(id), main=$('main'), dialog=$('dialog'), form=$('form');
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const usdRate=()=>Number(data.store?.usdRate)||0;
const usdFormatter=new Intl.NumberFormat('en-US',{style:'currency',currency:'USD'});
const money=x=>usdRate()>0?usdFormatter.format(Number(x||0)/usdRate()):`${Number(x||0).toLocaleString('ar-SY')} ${currency}`;
const priceLabel=()=>usdRate()>0?'USD':'ل.س';
const priceInput=x=>x===''||x==null?'':usdRate()>0?Number((Number(x)/usdRate()).toFixed(2)):x;
const fromPrice=x=>Math.round(Number(x||0)*(usdRate()||1));
const priceStep=()=>usdRate()>0?'0.01':'1';
let minPrice='',maxPrice='',stockFilter='',advancedOpen=false,sortMode='default',visibleLimit=12,filterTimer;
let recent=[];try{recent=JSON.parse(localStorage.getItem('rawaa-recent')||'[]');if(!Array.isArray(recent))recent=[]}catch{}
function rememberProduct(id){recent=[id,...recent.filter(x=>x!==id)].slice(0,8);try{localStorage.setItem('rawaa-recent',JSON.stringify(recent))}catch{}}
const stockState=p=>Number(p.stock??20)<=0?'out':Number(p.stock??20)<=5?'low':'in';
const stockLabel=p=>({out:'غير متوفر',low:'كمية قليلة',in:'متوفر'})[stockState(p)];
const stockBadge=p=>`<span class="raw-stock ${stockState(p)}">${stockLabel(p)}</span>`;
const isNew=p=>{const t=Date.parse(p.createdAt||'');return Number.isFinite(t)&&Date.now()>=t&&Date.now()-t<14*86400000};
const heartIcon=f=>`<svg viewBox="0 0 24 24" width="21" height="21" fill="${f?'currentColor':'none'}" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8l1.1 1.1L12 21l7.8-7.5 1.1-1.1a5.5 5.5 0 0 0-.1-7.8Z"/></svg>`;
const uid=()=>globalThis.crypto?.randomUUID?.()||('p'+Date.now()+Math.random().toString(36).slice(2));
const date=()=>new Date().toISOString();
let category=new URLSearchParams(location.search).get('category')||'',onlyFav=new URLSearchParams(location.search).has('favorites'),couponCode=''; let favorites=[];try{favorites=JSON.parse(localStorage.getItem('rawaa-favorites')||'[]')}catch{};
let page=document.body.dataset.page||'shop',tab=document.body.dataset.tab||'dashboard',cart={}, search='', user=null, admin=false, remote=null;
if(page==='admin'&&new URLSearchParams(location.search).get('view')==='reviews')tab='reviews';
let data={products:[],orders:[],expenses:[],customers:{},offers:[],discount:10,coupons:[],categories:[],store:{},manualIncome:[]};
const key='rawaa-idlib-v3';
const cacheKey='rawaa-public-catalog-v1:'+String(firebaseConfig?.projectId||'');
let catalogReady=!firebaseConfig, catalogError=false, catalogSlow=false, cachedCatalog=false, cacheTimer=0, connectionError=false, authReady=!firebaseConfig;
const cataloguePage=()=>['shop','details','cart','offers'].includes(page);
const publicKeys=['products','offers','categories','store'];
const snapshots=new Set();
function publicPick(value,keys){return Object.fromEntries(keys.filter(k=>value?.[k]!==undefined).map(k=>[k,value[k]]));}
function cacheLoad(){
 if(!firebaseConfig||!cataloguePage())return;
 try{
  const saved=JSON.parse(localStorage.getItem(cacheKey)||'null');
  if(!saved||!Number.isFinite(saved.time)||Date.now()-saved.time>86400000||saved.time>Date.now()||!Array.isArray(saved.products))return;
  for(const k of publicKeys)if(saved[k]!==undefined)data[k]=saved[k];
  cachedCatalog=true;normalizeCategories();
 }catch{}
}
function queueCatalogCache(){
 if(!firebaseConfig||admin||!catalogReady||!cataloguePage()||!publicKeys.every(k=>snapshots.has(k)))return;
 clearTimeout(cacheTimer);
 cacheTimer=setTimeout(()=>{
  if(admin||!catalogReady||!publicKeys.every(k=>snapshots.has(k)))return;
  try{
   const payload={time:Date.now(),
    products:data.products.filter(p=>p.active).map(p=>publicPick(p,['id','name','description','price','stock','category','active','image','images','emoji','createdAt'])),
    offers:data.offers.filter(o=>o.active).map(o=>publicPick(o,['id','name','description','image','active','productId','sale','start','end','date'])),
    categories:data.categories.map(c=>publicPick(c,['id','name'])),
    store:publicPick(data.store,['headline','description','logo','banner','footerText','phone','whatsapp','instagram','usdRate','delivery'])
   };
   const json=JSON.stringify(payload);
   if(json.length<=2000000)localStorage.setItem(cacheKey,json);else localStorage.removeItem(cacheKey);
  }catch{}
 },500);
}
function catalogStatus(){
 if(!firebaseConfig||catalogReady)return '';
 const hasCache=cachedCatalog;
 const message=connectionError||catalogError
   ?(hasCache?'تعذر التحديث. تظهر آخر نسخة محفوظة؛ الأسعار والتوفر يحتاجان تأكيداً.':'تعذر تحميل المنتجات. تحقق من الاتصال.')
   :hasCache?'تظهر آخر نسخة محفوظة، جارٍ تحديث الأسعار والتوفر…':catalogSlow?'الاتصال يستغرق وقتاً أطول من المعتاد.':'جارٍ تحميل المنتجات من المتجر…';
 return `<div class="panel" role="status" style="margin:12px 0;padding:12px"><span>${message}</span>${catalogSlow||catalogError||connectionError?' <button id="retryCatalog" type="button" class="secondary">إعادة المحاولة</button>':''}</div>`;
}
function resultCount(list){return firebaseConfig&&!catalogReady&&!cachedCatalog?'جارٍ التحميل…':list.length+' منتج';}
function purchaseReady(){return localDemo&&!firebaseConfig||!!remote&&catalogReady&&authReady&&navigator.onLine!==false;}

const samples=[
  {id:'p1',name:'باقة ورد جوري',price:85000,description:'باقة ورد جوري أحمر منسقة للتقديم والهدايا.',image:'https://images.pexels.com/photos/931177/pexels-photo-931177.jpeg?auto=compress&cs=tinysrgb&w=1200',active:true,emoji:'🌹'},
  {id:'p2',name:'أكواب قهوة سيراميك',price:65000,description:'طقم أكواب سيراميك أنيق مكون من 4 قطع.',image:'https://images.pexels.com/photos/302899/pexels-photo-302899.jpeg?auto=compress&cs=tinysrgb&w=1200',active:true,emoji:'☕'},
  {id:'p3',name:'فازة زهور زجاجية',price:45000,description:'فازة شفافة متوسطة الحجم مناسبة للورد الطبيعي والصناعي.',image:'https://images.pexels.com/photos/1128318/pexels-photo-1128318.jpeg?auto=compress&cs=tinysrgb&w=1200',active:true,emoji:'🏺'},
  {id:'p4',name:'شمعة معطرة',price:28000,description:'شمعة منزلية برائحة الفانيلا بعلبة زجاجية.',image:'https://images.pexels.com/photos/4207909/pexels-photo-4207909.jpeg?auto=compress&cs=tinysrgb&w=1200',active:true,emoji:'🕯️'},
  {id:'p5',name:'دفتر هدية فاخر',price:35000,description:'دفتر غلاف سميك مناسب للهدايا والكتابة اليومية.',image:'https://images.pexels.com/photos/733857/pexels-photo-733857.jpeg?auto=compress&cs=tinysrgb&w=1200',active:true,emoji:'📒'},
  {id:'p6',name:'كوب حراري',price:55000,description:'كوب سفر بغطاء للحفاظ على حرارة المشروبات.',image:'https://images.pexels.com/photos/1793034/pexels-photo-1793034.jpeg?auto=compress&cs=tinysrgb&w=1200',active:true,emoji:'🥤'},
  {id:'p7',name:'نبتة زينة صغيرة',price:40000,description:'نبتة منزلية في أصيص أنيق للديكور.',image:'https://images.pexels.com/photos/1084199/pexels-photo-1084199.jpeg?auto=compress&cs=tinysrgb&w=1200',active:true,emoji:'🪴'},
  {id:'p8',name:'صندوق هدية',price:30000,description:'علبة تغليف هدايا مع شريط ساتان.',image:'https://images.pexels.com/photos/1666065/pexels-photo-1666065.jpeg?auto=compress&cs=tinysrgb&w=1200',active:true,emoji:'🎁'},
  {id:'p9',name:'ورد مجفف للديكور',price:32000,description:'مجموعة ورد مجفف بألوان ناعمة لديكور الطاولات.',image:'https://images.pexels.com/photos/1070850/pexels-photo-1070850.jpeg?auto=compress&cs=tinysrgb&w=1200',active:true,emoji:'💐'},
  {id:'p10',name:'صحن تقديم خزفي',price:48000,description:'صحن تقديم بيج مناسب للحلويات والضيافة.',image:'https://images.pexels.com/photos/6249476/pexels-photo-6249476.jpeg?auto=compress&cs=tinysrgb&w=1200',active:true,emoji:'🍽️'},
  {id:'p11',name:'وسادة ديكور',price:42000,description:'وسادة قماشية ناعمة بلون بيج للمجالس.',image:'https://images.pexels.com/photos/6585761/pexels-photo-6585761.jpeg?auto=compress&cs=tinysrgb&w=1200',active:true,emoji:'🛋️'},
  {id:'p12',name:'علبة شوكولا هدية',price:70000,description:'علبة شوكولا مشكلة مناسبة للمناسبات والهدايا.',image:'https://images.pexels.com/photos/65882/chocolate-dark-coffee-confiserie-65882.jpeg?auto=compress&cs=tinysrgb&w=1200',active:true,emoji:'🍫'}
];

const defaultCats=['ورد وزهور','أكواب','هدايا','ديكور','شموع وعطور','نباتات','شوكولا وحلويات','قرطاسية','أدوات منزلية','إكسسوارات'];
const sampleCats=['ورد وزهور','أكواب','ديكور','شموع وعطور','قرطاسية','أكواب','نباتات','هدايا','ورد وزهور','أدوات منزلية','ديكور','شوكولا وحلويات'];
function normalizeCategories(){data.categories=Array.isArray(data.categories)?data.categories:[];for(const [i,name] of defaultCats.entries())if(!data.categories.some(c=>c.name===name))data.categories.push({id:'default-cat-'+i,name});data.products=data.products.map(p=>({...p,category:(!p.category||p.category==='هدايا')&&/^p(?:[1-9]|1[0-2])$/.test(p.id)?sampleCats[Number(p.id.slice(1))-1]:p.category||'هدايا'}));}
const categoryNames=()=>[...new Set([...data.categories.map(c=>c.name),...data.products.map(p=>p.category)].filter(Boolean))];
const customerKey=v=>String(v??'').trim().replace(/[٠-٩]/g,x=>'٠١٢٣٤٥٦٧٨٩'.indexOf(x)).replace(/[۰-۹]/g,x=>'۰۱۲۳۴۵۶۷۸۹'.indexOf(x)).replace(/[\s()-]/g,'');
const sameCustomer=o=>!!user&&(remote?o.customer===user.uid:customerKey(o.customer)===customerKey(user.uid));
function countFor(id){return new Set(data.orders.filter(o=>(remote?o.customer===id:customerKey(o.customer)===customerKey(id))&&o.status==='done').map(o=>o.id)).size;}
function toast(t,success=false){const el=$('toast');if(!el)return;el.classList.toggle('raw-toast-success',success);el.replaceChildren();if(success){const mark=document.createElement('span');mark.className='raw-toast-check';mark.textContent='✓';el.append(mark)}const label=document.createElement('span');label.textContent=t;el.append(label);el.style.display='flex';clearTimeout(toast.timer);toast.timer=setTimeout(()=>el.style.display='none',2600)}
function localLoad(){
  try{
    const saved=JSON.parse(localStorage.getItem(key));
    data=saved?{...data,...saved}:{...data,products:samples};
    admin=sessionStorage.getItem(key+'-admin')==='yes';
    user=JSON.parse(localStorage.getItem(key+'-user'));
    if(!Array.isArray(data.products))data.products=samples; delete data.posts; data.products=data.products.map(p=>({stock:20,cost:0,category:'هدايا',...p}));
  }catch{data.products=samples}
  normalizeCategories();
}
function save(){localStorage.setItem(key,JSON.stringify(data))}
function saveCart(){try{sessionStorage.setItem(key+'-cart',JSON.stringify(cart))}catch{}}
function go(p){location.href=({shop:'index',cart:'cart',loyalty:'loyalty',offers:'offers',admin:'admin'})[p]+'.html'}
const adminPages=[['dashboard','admin','نظرة عامة'],['products','admin-products','المنتجات'],['offers','admin-offers','العروض'],['orders','admin-orders','الطلبات'],['income','income','الواردات'],['expenses','expenses','الصادرات'],['customers','admin-customers','الزبائن'],['stock','admin-stock','المخزون'],['categories','admin-categories','التصنيفات'],['coupons','admin-coupons','الكوبونات'],['reports','admin-reports','التقارير'],['settings','admin-settings','الإعدادات']];
function contentView(kind){return catalogStatus()+`<h1>${'عروض رُواء'}</h1><div class="grid">${data[kind].filter(p=>p.active&&p.start<=date().slice(0,10)&&p.end>=date().slice(0,10)).map(p=>`<article class="product">${p.image?productImage(p):''}<div class="body"><h3>${esc(p.name)}</h3><p style="white-space:pre-wrap">${esc(p.description)}</p><strong>${money(p.sale)}</strong><p>حتى ${esc(p.end)} · متبقٍ ${Math.max(0,Math.ceil((new Date(p.end+'T23:59:59')-Date.now())/86400000))} يوم</p><a href="index.html">تسوّق الآن</a></div></article>`).join('')||'<p class="panel">لا يوجد محتوى منشور حالياً.</p>'}</div>`}

const fields=(name,label,type='text',value='',extra='')=>`<label><span>${label}</span><input name="${name}" type="${type}" value="${esc(value)}" ${extra}></label>`;
function modal(title,html,handler){
  form.innerHTML=`<h2>${title}</h2>${html}<div class="actions"><button type="submit">حفظ</button><button type="button" class="secondary" id="cancel">إلغاء</button></div>`;
  dialog.showModal();
  $('cancel').onclick=()=>dialog.close();
  form.onsubmit=async e=>{
    e.preventDefault();
    const b=form.querySelector('[type=submit]');
    b.disabled=true;
    try{await handler(new FormData(form),form);dialog.close();render()}catch(err){toast(err.message||'حدث خطأ')}finally{b.disabled=false}
  };
}
const completed=()=>user?Math.max(countFor(user.uid),Number(data.customers[user.uid]?.count)||0):0; const pending=()=>data.orders.filter(o=>sameCustomer(o)&&!['done','cancelled'].includes(o.status)).length; const effective=p=>{let o=data.offers.filter(o=>o.active&&o.productId===p.id&&o.end>=date().slice(0,10)&&o.start<=date().slice(0,10)&&o.sale>0&&o.sale<p.price);return Math.min(p.price,...o.map(x=>x.sale))}; const delivery=()=>Number(data.store?.delivery||0); const coupon=()=>data.coupons.find(c=>c.active&&c.code===couponCode&&c.end>=date().slice(0,10));
const card=()=>`<div class="loyalty"><div class="tag">RAWAA REWARDS</div><h2>بطاقة رُواء للولاء</h2><p>${esc(user?.name||user?.email||'ضيف رُواء')}</p><div class="stamps">${Array.from({length:8},(_,i)=>`<div class="stamp ${i<completed()%8?'filled':''}">${i<completed()%8?'✓':i===7?'★':i+1}</div>`).join('')}</div><p>${completed()%8} / 8 — ${completed()%8===7?'خصمك جاهز للطلب القادم':'كل طلب مكتمل يقرّبك من مكافأتك'}</p><strong>خصم ${data.discount}% على الشراء الثامن</strong><p>طلبات بانتظار التأكيد: ${pending()} | إجمالي المشتريات المكتملة: ${completed()}</p><small>يضاف الختم فور تأكيد التسليم، ولا يحتسب الطلب الملغى.</small></div>`;
/* RAWAA V9 — Account experience; credentials stay with Firebase Authentication. */
function accountError(error,mode){
 const code=error?.code||'';
 if(['auth/invalid-credential','auth/invalid-login-credentials','auth/wrong-password','auth/user-not-found'].includes(code))return 'البريد الإلكتروني أو كلمة المرور غير مطابقة. جرّب استعادة كلمة المرور إذا نسيتها.';
 if(code==='auth/email-already-in-use')return 'هذا البريد مسجّل من قبل. سجّل الدخول أو استعد كلمة المرور.';
 if(code==='auth/invalid-email')return 'تأكد من كتابة البريد الإلكتروني بشكل صحيح.';
 if(code==='auth/weak-password'||code==='auth/password-does-not-meet-requirements')return 'اختر كلمة مرور أقوى تتوافق مع متطلبات الحساب.';
 if(code==='auth/too-many-requests')return 'تم إجراء محاولات كثيرة. انتظر قليلاً ثم حاول مجدداً.';
 if(code==='auth/network-request-failed')return 'تعذر الاتصال. تحقق من الإنترنت وأعد المحاولة.';
 if(code==='auth/user-disabled')return 'الحساب معطّل. تواصل مع إدارة المتجر.';
 if(['auth/operation-not-allowed','auth/unauthorized-domain','auth/invalid-api-key','auth/app-not-authorized'].includes(code))return 'خدمة الحسابات غير متاحة حالياً. تواصل مع إدارة المتجر.';
 return mode==='reset'?'تعذر طلب رابط الاستعادة. حاول مجدداً بعد قليل.':'تعذر إتمام العملية. حاول مجدداً بعد قليل.';
}
function login(){
 if(!remote&&(firebaseConfig||!localDemo))return toast('انتظر اتصال المتجر بالخادم ثم حاول مجدداً.');
 if(!remote){
  return modal('تسجيل زبون تجريبي',fields('name','اسم الزبون','text','','required')+fields('phone','رقم الهاتف','tel','','required'),async fd=>{
   user={uid:customerKey(fd.get('phone')),name:String(fd.get('name')).trim()};
   localStorage.setItem(key+'-user',JSON.stringify(user));toast('تم تسجيلك بنجاح');
  });
 }
 if($('raw-account-dialog'))return;
 const adminEntry=page==='admin';
 const entry=remote;
 let mode='login',email='',busy=false;
 const el=document.createElement('dialog');el.id='raw-account-dialog';el.className='raw-account-dialog';el.setAttribute('aria-labelledby','raw-auth-heading');
 el.innerHTML=`<div class="raw-auth-layout"><aside class="raw-auth-brand"><img class="raw-auth-photo" src="${esc(brandBanner())}" alt=""><div class="raw-auth-brand-inner"><div class="raw-auth-signature"><img class="raw-auth-logo" alt="شعار رُواء" src="${esc(brandLogo())}"><span>RAWAA<small>Gifts & Décor</small></span></div><div class="raw-auth-story"><div class="raw-auth-divider"></div><h2>لكل هدية<br>حكاية.</h2><p>ورد وهدايا، ولحظات تُحفظ في الذاكرة.</p></div></div></aside><section class="raw-auth-content"><div class="raw-auth-top"><div class="raw-auth-mobile-brand"><img class="raw-auth-logo" alt="" src="${esc(brandLogo())}"><strong>RAWAA <small>رُواء</small></strong></div><button type="button" class="raw-auth-close" data-auth-close aria-label="العودة إلى المتجر">×</button></div><div class="raw-auth-form-wrap"></div><div class="raw-auth-footer">رُواء · هدايا وديكور <span>إدلب، سوريا</span></div></section></div>`;
 for(const img of el.querySelectorAll('.raw-auth-logo'))img.addEventListener('error',()=>{if(!img.dataset.fallback){img.dataset.fallback='1';img.src='./assets/logo-rawaa-r.png';}else img.hidden=true;});
 el.querySelector('.raw-auth-photo').addEventListener('error',e=>e.currentTarget.hidden=true);
 const wrap=el.querySelector('.raw-auth-form-wrap');
 const emailField=()=>`<label for="raw-auth-email">البريد الإلكتروني</label><input id="raw-auth-email" name="email" type="email" inputmode="email" autocomplete="email" dir="ltr" placeholder="name@example.com" required value="${esc(email)}">`;
 function paint(){
  const reg=mode==='register',reset=mode==='reset';
  wrap.innerHTML=`${reset?'<button type="button" data-auth-mode="login" class="raw-auth-text raw-auth-back">← العودة لتسجيل الدخول</button>':adminEntry?'<p class="raw-auth-admin-label">حساب الإدارة</p>':`<div class="raw-auth-tabs" aria-label="خيارات الحساب"><button type="button" data-auth-mode="login" aria-pressed="${!reg}" class="${!reg?'active':''}">تسجيل الدخول</button><button type="button" data-auth-mode="register" aria-pressed="${reg}" class="${reg?'active':''}">إنشاء حساب</button></div>`}
   <h1 id="raw-auth-heading">${reset?'نسيت كلمة المرور؟':reg?'أهلاً بك في رُواء':adminEntry?'تسجيل دخول المدير':'أهلاً بعودتك'}</h1>
   <p class="raw-auth-intro">${reset?'أدخل بريدك، وسنرسل رابطاً لتعيين كلمة مرور جديدة.':reg?'أنشئ حسابك وتابع هداياك وطلباتك.':'سجّل الدخول لتتابع طلباتك ومكافآت رُواء.'}</p>
   <form class="raw-auth-form">${emailField()}${reset?'':`<label for="raw-auth-password">كلمة المرور</label><div class="raw-auth-password"><input id="raw-auth-password" name="password" type="password" dir="ltr" autocomplete="${reg?'new-password':'current-password'}" placeholder="••••••••" required ${reg?'minlength="6"':''}><button type="button" data-auth-toggle="raw-auth-password" aria-label="إظهار كلمة المرور" aria-pressed="false">إظهار</button></div>${reg?`<small class="raw-auth-hint">6 أحرف على الأقل.</small><label for="raw-auth-confirm">تأكيد كلمة المرور</label><div class="raw-auth-password"><input id="raw-auth-confirm" name="confirm" type="password" autocomplete="new-password" dir="ltr" placeholder="••••••••" required minlength="6"><button type="button" data-auth-toggle="raw-auth-confirm" aria-label="إظهار تأكيد كلمة المرور" aria-pressed="false">إظهار</button></div>`:'<button type="button" data-auth-mode="reset" class="raw-auth-text raw-auth-forgot">نسيت كلمة المرور؟</button>'}`}
   <div class="raw-auth-feedback" role="status" aria-live="polite" hidden></div><button class="raw-auth-submit" type="submit">${reset?'إرسال رابط الاستعادة':reg?'إنشاء حساب':'تسجيل الدخول'} <span aria-hidden="true">←</span></button></form>${!reset&&!adminEntry?`<p class="raw-auth-switch">${reg?'لديك حساب بالفعل؟':'ليس لديك حساب؟'} <button type="button" class="raw-auth-text" data-auth-mode="${reg?'login':'register'}">${reg?'سجّل الدخول':'أنشئ حساباً'}</button></p>`:''}`;
  wrap.querySelector('form').addEventListener('submit',submit);
 }
 function showFeedback(message,success=false){
  const target=wrap.querySelector('.raw-auth-feedback');target.hidden=false;target.classList.toggle('success',success);target.textContent=message;
 }
 function setBusy(value){
  busy=value;
  for(const b of el.querySelectorAll('button'))b.disabled=value;
  const submitButton=wrap.querySelector('.raw-auth-submit');
  if(value)submitButton.textContent=mode==='reset'?'جارٍ إرسال الطلب…':'جارٍ الاتصال…';
  else submitButton.textContent=mode==='reset'?'إرسال رابط الاستعادة ←':mode==='register'?'إنشاء حساب ←':'تسجيل الدخول ←';
 }
 async function submit(event){
  event.preventDefault();if(busy)return;
  const f=new FormData(event.currentTarget);email=String(f.get('email')||'').trim();
  const password=String(f.get('password')||''); // Don't trim passwords.
  if(mode==='register'&&password!==f.get('confirm')){showFeedback('كلمتا المرور غير متطابقتين.');wrap.querySelector('#raw-auth-confirm').focus();return;}
  setBusy(true);wrap.querySelector('.raw-auth-feedback').hidden=true;
  try{
   if(mode==='reset'){
    if(typeof entry.resetPassword!=='function')throw new Error('reset unavailable');
    try{await entry.resetPassword(email);}catch(e){if(e?.code!=='auth/user-not-found')throw e;}
    showFeedback('إذا كان البريد مرتبطاً بحساب، سيصلك رابط الاستعادة. تحقق من بريدك ومن مجلد الرسائل غير المرغوب فيها.',true);
   }else{
    await entry.login({email,password,mode});
    el.close();toast(mode==='register'?'تم إنشاء حسابك بنجاح':'أهلاً بك في رُواء',true);scheduleRender();
   }
  }catch(error){showFeedback(accountError(error,mode));}
  finally{if(el.open)setBusy(false);}
 }
 el.addEventListener('click',event=>{
  const b=event.target.closest('button');if(!b||busy)return;
  if(b.hasAttribute('data-auth-close')){el.close();return;}
  if(b.dataset.authMode){email=wrap.querySelector('#raw-auth-email')?.value.trim()||email;mode=b.dataset.authMode;paint();wrap.querySelector('#raw-auth-email').focus();return;}
  if(b.dataset.authToggle){const input=el.querySelector('#'+b.dataset.authToggle);const show=input.type==='password';input.type=show?'text':'password';b.textContent=show?'إخفاء':'إظهار';b.setAttribute('aria-pressed',String(show));b.setAttribute('aria-label',show?'إخفاء كلمة المرور':'إظهار كلمة المرور');}
 });
 el.addEventListener('cancel',e=>{if(busy)e.preventDefault()});
 el.addEventListener('close',()=>{document.body.classList.remove('raw-auth-open');el.remove();},{once:true});
 document.body.append(el);paint();document.body.classList.add('raw-auth-open');el.showModal();
}

const detailsId=new URLSearchParams(location.search).get('id');
let galleryIndex=0;
function galleryImages(p){return [...new Set([p.image,...(Array.isArray(p.images)?p.images:[])].filter(Boolean))]}
function detailsView(){
 const p=data.products.find(x=>x.id===detailsId&&x.active);
 if(!p)return '<a href="index.html">← العودة للمتجر</a>'+(!catalogReady&&firebaseConfig?catalogStatus():'<p>هذا المنتج غير متاح.</p>');
 rememberProduct(p.id);const imgs=galleryImages(p),src=imgs[galleryIndex]||imgs[0];
 return `<a href="index.html">← العودة للمتجر</a>${catalogStatus()}<section class="raw-details"><div><button class="raw-zoom" data-zoom="${galleryIndex}" ${src?'':'disabled'}>${src?`<img src="${esc(src)}" alt="${esc(p.name)}">`:'لا توجد صورة'}</button><div class="raw-thumbs">${imgs.map((x,i)=>`<button data-gallery="${i}" aria-label="صورة ${i+1}" class="${i===galleryIndex?'selected':''}"><img src="${esc(x)}" alt="صورة ${i+1}"></button>`).join('')}</div><small>اضغط على الصورة لتكبيرها</small></div><div><h1>${esc(p.name)}</h1><span>${esc(p.category)}</span><p style="white-space:pre-wrap">${esc(p.description)}</p><div class="price">${effective(p)<p.price?`<del>${money(p.price)}</del> `:''}${money(effective(p))}</div><p>${stockBadge(p)} ${isNew(p)?'<span class="raw-new">وصل حديثاً</span>':''}</p><button data-add="${esc(p.id)}" ${p.stock<=0?'disabled':''}>أضف للسلة +</button> <a href="cart.html">عرض السلة</a> <button class="secondary" data-premium="share">مشاركة عبر واتساب</button></div></section><div id="raw-public-reviews">${publicReviewMarkup(p.id)}</div><h2>قد يعجبك أيضاً</h2><div class="grid">${data.products.filter(x=>x.active&&x.id!==p.id&&x.category===p.category).slice(0,4).map(premiumCard).join('')||'<p>لا توجد منتجات مشابهة حالياً.</p>'}</div>`;
}
function productImage(p){
  const src=String(p.image||'').trim();
  return src?`<img src="${esc(src)}" alt="${esc(p.name)}" loading="lazy" decoding="async">`:`<div class="placeholder">${esc(p.emoji||'🛍️')}</div>`;
}
function premiumCard(p){
 const sale=effective(p), off=sale<p.price?Math.round((1-sale/p.price)*100):0, fav=favorites.includes(p.id);
 return `<article class="product premium-product"><div class="premium-media"><a class="raw-product-link" href="product.html?id=${encodeURIComponent(p.id)}">${productImage(p)}</a>${off?`<span class="premium-discount">−${off}%</span>`:''}<button class="premium-heart ${fav?'liked':''}" data-fav="${esc(p.id)}" aria-label="المفضلة" aria-pressed="${fav}">${heartIcon(fav)}</button></div><div class="body"><div class="premium-meta"><span class="category-tag">${esc(p.category)}</span>${isNew(p)?'<span class="raw-new">وصل حديثاً</span>':''}</div><h3><a class="raw-name" href="product.html?id=${encodeURIComponent(p.id)}">${esc(p.name)}</a></h3><p class="muted premium-description">${esc(p.description)}</p><div class="price">${off?`<del>${money(p.price)}</del> `:''}${money(sale)}</div><div class="premium-stock-row">${stockBadge(p)}</div><button class="raw-quick" data-quick="${esc(p.id)}">معاينة سريعة</button><a class="raw-share-card" href="https://wa.me/?text=${encodeURIComponent(new URL('product.html?id='+encodeURIComponent(p.id),location.href).href)}" target="_blank" rel="noopener noreferrer">مشاركة ↗</a><button class="premium-add" data-add="${esc(p.id)}" ${(p.stock??20)<=0?'disabled':''}>أضف للسلة +</button></div></article>`;
}
function filteredProducts(){const result=data.products.filter(p=>{const v=effective(p)/(usdRate()||1);return p.active&&(!category||p.category===category)&&(!onlyFav||favorites.includes(p.id))&&(!stockFilter||stockState(p)===stockFilter)&& (minPrice===''||v>=Number(minPrice))&&(maxPrice===''||v<=Number(maxPrice))&&`${p.name} ${p.description}`.toLowerCase().includes(search.trim().toLowerCase())});if(sortMode==='low')result.sort((a,b)=>effective(a)-effective(b));if(sortMode==='high')result.sort((a,b)=>effective(b)-effective(a));if(sortMode==='new')result.sort((a,b)=>(Date.parse(b.createdAt)||0)-(Date.parse(a.createdAt)||0));return result;}
function productResults(list=filteredProducts()){if(firebaseConfig&&!catalogReady&&!cachedCatalog)return catalogError||connectionError?'':'<div class="raw-loading" role="status"><span></span><strong>جارٍ تجهيز المنتجات</strong></div>';return (list.slice(0,visibleLimit).map(premiumCard).join('')||'<p>لا توجد منتجات مطابقة.</p>')+(list.length>visibleLimit?'<div class="raw-more"><button id="raw-more">عرض المزيد من المنتجات</button></div>':'')}
function refreshProducts(reset=true){if(reset)visibleLimit=12;const list=filteredProducts();const grid=$('raw-results');if(grid)grid.innerHTML=productResults(list);const count=$('raw-result-count');if(count)count.textContent=resultCount(list);document.querySelectorAll('[data-cat]').forEach(b=>b.classList.toggle('selected',b.dataset.cat===category));if($('categoryFilter'))$('categoryFilter').value=category;if($('favorites'))$('favorites').textContent=onlyFav?'كل المنتجات':'♡ المفضلة';}
function shop(){
 const cats=categoryNames().filter(c=>data.products.some(p=>p.active&&p.category===c));

 const icons={gift:'<rect x="3" y="8" width="18" height="4" rx="1"/><path d="M5 12v9h14v-9M12 8v13M12 8C3 8 6 0 12 8c6-8 9 0 0 0"/>',truck:'<path d="M3 5h12v12H3zM15 9h4l3 4v4h-7"/><circle cx="7" cy="18" r="2"/><circle cx="18" cy="18" r="2"/>',wallet:'<rect x="3" y="5" width="18" height="14" rx="3"/><path d="M3 10h18M7 15h4"/>',heart:'<path d="M12 20S2 14 2 8a5 5 0 0 1 10-1 5 5 0 0 1 10 1c0 6-10 12-10 12z"/>'};
 const services=[['gift','تغليف الهدايا','لمسة أنيقة لكل مناسبة'],['truck','خدمة التوصيل','إلى العنوان المتفق عليه'],['wallet','الدفع عند الاستلام','اطلب الآن وادفع عند الاستلام'],['heart','خدمة العملاء','معك لاختيار هديتك']];
 return `<section class="raw-editorial"><div class="raw-editorial-copy"><span class="raw-kicker">R A W A A &nbsp; / &nbsp; G I F T S</span><h1>${esc(data.store?.headline||'لكل هدية حكاية')}</h1><p>${esc(data.store?.description||'ورد وهدايا وأكواب وديكور مختار بعناية.')}</p><button data-premium="browse">اكتشف المجموعة <span aria-hidden="true">←</span></button><a href="#premium-categories">استكشف الأقسام</a></div><div class="raw-editorial-art raw-photo-art"><img src="${esc(brandBanner())}" alt="هدية بتغليف أنيق وورود بألوان رُواء"><div class="raw-photo-caption"><span>RAWAA · THE ART OF GIVING</span><strong>تفاصيل صغيرة، مشاعر كبيرة</strong></div></div></section>
 <section class="raw-services" aria-label="خدمات المتجر">${services.map(([key,title,desc])=>`<div class="raw-service"><span class="raw-service-icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[key]}</svg></span><div><strong>${title}</strong><small>${desc}</small></div></div>`).join('')}</section>
 <section class="studio-banner"><div><small>RAWAA / GIFT STUDIO</small><h2>هديتك على ذوقك</h2><p>صمّم مجموعة خاصة أو اكتشف هدية تناسب ميزانيتك.</p></div><button id="openGiftStudio">ابدأ التجربة ←</button></section> ${catalogStatus()}<section id="premium-categories"><h2>تسوّق حسب القسم</h2><div class="premium-categories"><button data-cat="" class="${!category?'selected':''}"><span class="premium-cat-circle">✦</span>الكل<small>${data.products.filter(p=>p.active).length}</small></button>${cats.map(c=>{const p=data.products.find(p=>p.active&&p.category===c&&p.image);return `<button data-cat="${esc(c)}" class="${category===c?'selected':''}"><span class="premium-cat-circle">${p?`<img src="${esc(p.image)}" alt="" loading="lazy" decoding="async">`:'🎁'}</span>${esc(c)}<small>${data.products.filter(p=>p.active&&p.category===c).length}</small></button>`}).join('')}</div></section>
 <div class="bar" id="premium-products"><h2>منتجات المتجر</h2><div><div class="raw-search-box"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/></svg><input id="search" type="search" aria-label="ابحث عن منتج" placeholder="ابحث عن هديتك..." value="${esc(search)}"></div></div></div>
 <details class="raw-filters" id="raw-filters" ${advancedOpen?'open':''}><summary>البحث المتقدم</summary><div class="raw-filter-grid"><label>أدنى سعر (${priceLabel()})<input id="minPrice" type="number" min="0" step="any" value="${esc(minPrice)}" placeholder="0"></label><label>أعلى سعر (${priceLabel()})<input id="maxPrice" type="number" min="0" step="any" value="${esc(maxPrice)}" placeholder="بدون حد"></label><label>الفئة<select id="categoryFilter"><option value="">جميع التصنيفات</option>${categoryNames().map(c=>`<option value="${esc(c)}" ${category===c?'selected':''}>${esc(c)}</option>`).join('')}</select></label><label>حالة التوفر<select id="stockFilter"><option value="">الكل</option>${[['in','متوفر'],['low','كمية قليلة'],['out','غير متوفر']].map(([v,n])=>`<option value="${v}" ${stockFilter===v?'selected':''}>${n}</option>`).join('')}</select></label></div><button id="resetFilters" class="secondary">مسح الفلاتر</button></details><div class="bar"><select id="raw-sort" aria-label="ترتيب المنتجات">${[['default','الترتيب الافتراضي'],['low','السعر: الأقل أولاً'],['high','السعر: الأعلى أولاً'],['new','الأحدث']].map(([v,n])=>`<option value="${v}" ${sortMode===v?'selected':''}>${n}</option>`).join('')}</select><span id="raw-result-count">${resultCount(filteredProducts())}</span><button id="favorites" class="secondary">${onlyFav?'كل المنتجات':'♡ المفضلة'}</button></div><div class="grid" id="raw-results">${productResults()}</div>${recentSection()}`;
}
function recentSection(){const list=recent.map(id=>data.products.find(p=>p.id===id&&p.active)).filter(Boolean).slice(0,4);return list.length?`<section class="raw-featured"><h2>شاهدتها مؤخراً</h2><div class="raw-featured-grid">${list.map(p=>`<a class="raw-featured-item" href="product.html?id=${encodeURIComponent(p.id)}">${productImage(p)}<div><strong>${esc(p.name)}</strong><span>${money(effective(p))}</span></div></a>`).join('')}</div></section>`:''}
function quickView(id){const p=data.products.find(x=>x.id===id&&x.active);if(!p)return;rememberProduct(id);form.innerHTML=`<div class="raw-quick-head"><h2>${esc(p.name)}</h2><button type="button" id="cancel" class="secondary">×</button></div><div class="raw-quick-content">${productImage(p)}<div><p>${esc(p.description)}</p><h3>${money(effective(p))}</h3>${stockBadge(p)}<p><a href="product.html?id=${encodeURIComponent(id)}">كل التفاصيل والصور ←</a></p><button type="button" id="quick-add" ${(p.stock??20)<=0?'disabled':''}>أضف للسلة</button></div></div>`;dialog.showModal();$('cancel').onclick=()=>dialog.close();$('quick-add').onclick=()=>{if((cart[id]||0)>=(p.stock??20))return toast('لا توجد كمية إضافية');cart[id]=(cart[id]||0)+1;saveCart();if($('count'))$('count').textContent=Object.values(cart).reduce((a,b)=>a+b,0);premiumNav();dialog.close();toast('تمت إضافة المنتج إلى السلة',true)};}
function items(){return Object.entries(cart).map(([id,qty])=>({p:data.products.find(p=>p.id===id&&p.active),qty})).filter(x=>x.p&&x.qty>0)}
function cartView(){
  let list=items(),total=list.reduce((s,x)=>s+effective(x.p)*x.qty,0);
  return `<h1>سلة المشتريات</h1>${catalogStatus()}<div class="panel">${list.map(({p,qty})=>`<div class="bar"><div><strong>${esc(p.name)}</strong><div>${money(effective(p))} × ${qty}</div></div><div class="actions"><button data-add="${esc(p.id)}">+</button><button class="secondary" data-minus="${esc(p.id)}">−</button></div></div>`).join('')||'السلة فارغة'}<hr><h3>المجموع قبل الخصم: ${money(total)}</h3>${user&&completed()%8===7?`<p>خصم متوقع: ${money(Math.round(total*data.discount/100))}</p>`:''}<p>أجرة التوصيل: ${money(delivery())}</p><label>كوبون الخصم<input id="couponInput" value="${esc(couponCode)}"></label><button id="applyCoupon" class="secondary">تطبيق الكوبون</button><p>${coupon()?"كوبون فعال: "+coupon().percent+"%":""}</p><h3>الإجمالي المتوقع: ${money(Math.round((total-Math.round(total*(coupon()?.percent||0)/100))*(user&&completed()%8===7?1-data.discount/100:1))+delivery())}</h3><button id="checkout" ${list.length&&purchaseReady()?'':'disabled'}>إتمام الطلب وتخصيص الهدية</button><p class="muted">الدفع عند الاستلام؛ السعر والمخزون يؤكدان عند مراجعة المدير، وختم الولاء عند التسليم.</p></div>`;
}
function checkout(){
  if(!purchaseReady())return toast('انتظر تأكيد الاتصال وتحديث المنتجات قبل إرسال الطلب');
  if(!remote&&!localDemo)return toast('الطلبات غير متاحة حتى يتم ربط المتجر بقاعدة البيانات.');
  if(!user)return login();
  if(!items().length)return;
  if(remote&&items().length>20)return toast('الحد الأقصى 20 صنفاً لكل طلب');
  modal('بيانات الطلب',fields('name','الاسم','text',user.name||'','required')+fields('phone','الهاتف','tel',remote?'':user.uid,'required')+fields('region','المنطقة','text','','required')+fields('address','عنوان التسليم','text','','required maxlength=200')+giftFields(),async fd=>{
    const f={name:fd.get('name'),phone:fd.get('phone'),address:giftAddress(fd),region:fd.get('region'),coupon:couponCode};
    if(remote){if(!purchaseReady())throw new Error('تعذر تأكيد الاتصال، حاول مجدداً');await remote.order(f,items())}
    else{
      if(items().some(({p,qty})=>qty>(p.stock??20)))throw new Error("الكمية غير متوفرة"); let lines=items().map(({p,qty})=>({id:p.id,name:p.name,price:effective(p),cost:p.cost||0,qty})); for(const {p,qty} of items())p.stock=(p.stock??20)-qty; const subtotal=lines.reduce((s,l)=>s+l.price*l.qty,0); const couponDiscount=Math.round(subtotal*(coupon()?.percent||0)/100);
      data.orders.unshift({id:uid(),customer:user.uid,...f,lines,total:subtotal-couponDiscount+delivery(),subtotal,couponDiscount,delivery:delivery(),status:'pending',date:date()});
      save();
    }
    cart={};saveCart();toast('تم إرسال طلبك');go('loyalty');
  });wireGiftPreview();
}
const statuses={pending:'قيد المراجعة',preparing:'قيد التجهيز',shipping:'قيد التوصيل',done:'تم التسليم',cancelled:'ملغى'};
function table(headers,rows){return `<div class="panel scroll"><table><thead><tr>${headers.map(h=>`<th>${h}</th>`).join('')}</tr></thead><tbody>${rows.join('')}</tbody></table>${rows.length?'':'<p class="muted">لا توجد سجلات</p>'}</div>`}
function adminView(){
  if(!remote&&firebaseConfig)return `<div class="panel"><h1>جارٍ الاتصال بلوحة الإدارة</h1>${catalogStatus()}</div>`;
  if(!remote&&!localDemo)return `<div class="panel"><h1>الإدارة غير متاحة</h1><p>يلزم إعداد الاتصال الآمن بقاعدة البيانات أولاً.</p><a href="index.html">العودة للمتجر</a></div>`;
  if(!admin)return `<div class="panel"><h1>لوحة المدير</h1><p>${remote?'سجّل الدخول بحساب مدير مصرح له.':'وضع تجريبي محلي، غير محمي ولا يصلح لبيانات حقيقية.'}</p><button id="adminLogin">${remote?'تسجيل الدخول':'فتح لوحة العرض التجريبية'}</button></div>`;
  let inc=data.orders.filter(o=>o.status==='done').reduce((s,o)=>s+(o.paid||0),0),out=data.expenses.reduce((s,e)=>s+e.amount,0);
  return `<div class="admin-layout"><aside class="panel"><h3>إدارة رُواء</h3>${adminPages.map(([k,f,v])=>`<a class="side-link ${tab===k?'selected':''}" href="${f}.html">${v}</a>`).join('')}<a class="switch-view" href="index.html">← عرض المتجر</a><button id="logout" class="secondary">خروج الإدارة</button></aside><section class="admin-main"><div class="bar"><h1>${(tab==='reviews'?'تقييمات الزبائن':adminPages.find(x=>x[0]===tab)?.[2])||'لوحة الإدارة'}</h1>${tab==='products'?'<button id="newProduct">+ إضافة منتج</button>':['offers'].includes(tab)?'<button id="newContent">+ إضافة '+'عرض'+'</button>':tab==='expenses'?'<button id="newExpense">+ إضافة مصروف</button>':['income','orders'].includes(tab)?'<button id="export" class="secondary">تصدير CSV</button>':''}</div>${tab==='dashboard'?dashboard():adminTab()}</section></div>`
}
function adminTab(){
  if(tab==='reviews')return reviewAdminView();
  if(tab==='customers')return table(['الزبون','الهاتف','الطلبات','المشتريات المكتملة'],[...new Set(data.orders.map(o=>o.customer))].map(id=>{let os=data.orders.filter(o=>o.customer===id);return `<tr><td>${esc(os[0].name)}</td><td>${esc(os[0].phone)}</td><td>${os.length}</td><td>${os.filter(o=>o.status==='done').length}</td></tr>`}));
  if(tab==='stock')return table(['المنتج','الكمية','الحالة','تعديل'],data.products.map(p=>`<tr><td>${esc(p.name)}</td><td>${p.stock??20}</td><td>${stockLabel(p)}</td><td><button data-edit="${esc(p.id)}">تعديل</button></td></tr>`));
  if(['categories','coupons'].includes(tab))return `<button id="newEntry">+ إضافة</button>`+table(['الاسم / الرمز','التفاصيل','الإجراء'],data[tab].map(x=>`<tr><td>${esc(x.name||x.code)}</td><td>${esc(x.percent!=null?x.percent+'% — '+x.end:'')}</td><td><button data-entry="${esc(x.id)}">تعديل</button> <button data-delete="${esc(x.id)}" class="danger">حذف</button></td></tr>`));
  if(tab==='reports'){let done=data.orders.filter(o=>o.status==='done'),sum=os=>os.reduce((n,o)=>n+(o.paid||0),0),cost=done.reduce((n,o)=>n+o.lines.reduce((m,l)=>m+(l.cost||0)*l.qty,0),0);return `<div class="grid"><div class="stat">مبيعات اليوم<strong>${money(sum(done.filter(o=>o.completedAt?.slice(0,10)===date().slice(0,10))))}</strong></div><div class="stat">مبيعات الشهر<strong>${money(sum(done.filter(o=>o.completedAt?.slice(0,7)===date().slice(0,7))))}</strong></div><div class="stat">ربح تقديري بعد تكلفة البضاعة والمصروفات<strong>${money(sum(done)-cost-data.expenses.reduce((n,e)=>n+e.amount,0))}</strong></div></div><p>تقديري حسب التكاليف المدخلة؛ لا تدخل تكلفة البضاعة مرتين.</p>`}

  if(['offers'].includes(tab))return table(['العنوان','المحتوى','الحالة','الإجراء'],data[tab].map(p=>`<tr><td>${esc(p.name)}</td><td>${esc(p.description)}</td><td>${p.active?'منشور':'مخفي'}</td><td><button data-editcontent="${esc(p.id)}">تعديل</button> <button class="danger" data-delete="${esc(p.id)}">حذف</button></td></tr>`));
  if(tab==='orders')return table(['الزبون','الهاتف والعنوان','المنتجات','المجموع','الحالة','الإجراء'],data.orders.map(o=>`<tr><td>${esc(o.name)}</td><td>${esc(o.phone)}<div class="raw-order-address">${esc(o.address)}</div></td><td>${o.lines.map(l=>`${esc(l.name)} × ${l.qty}`).join('<br>')}</td><td>${o.status==='pending'&&o.total==null?'بانتظار تأكيد السعر':money(o.paid??o.total)}</td><td>${statuses[o.status]}</td><td>${!['done','cancelled'].includes(o.status)?`<button data-progress="${esc(o.id)}">المرحلة التالية</button> <button data-done="${esc(o.id)}">تأكيد التسليم + ختم الولاء</button> <button class="secondary" data-cancel="${esc(o.id)}">إلغاء</button>`:`<button data-invoice="${esc(o.id)}">فاتورة</button>`}</td></tr>`));
  if(tab==='products'&&remote&&!data.products.length)return '<p class="panel">قاعدة المنتجات السحابية فارغة. اضغط إضافة منتج لبدء المتجر.</p>';
  if(tab==='products')return table(['المنتج','السعر','المعلومات','الحالة','إجراء'],data.products.map(p=>`<tr><td>${esc(p.name)}</td><td>${money(p.price)}</td><td>${esc(p.description)}</td><td>${p.active?'ظاهر':'مخفي'}</td><td><button data-edit="${esc(p.id)}">تعديل</button> <button class="danger" data-delete="${esc(p.id)}">حذف</button></td></tr>`));
  if(tab==='income')return table(['التاريخ','الزبون','قبل الخصم','الخصم','المقبوض'],data.orders.filter(o=>o.status==='done').map(o=>`<tr><td>${esc((o.completedAt||'').slice(0,10))}</td><td>${esc(o.name)}</td><td>${money(o.total)}</td><td>${money((o.total||0)-(o.paid||0))}</td><td>${money(o.paid)}</td></tr>`));
  if(tab==='expenses')return table(['التاريخ','البيان','المبلغ'],data.expenses.map(e=>`<tr><td>${esc(e.date)}</td><td>${esc(e.note)}</td><td>${money(e.amount)}</td></tr>`));
  return `<div class="panel"><p>نسبة الخصم للطلب الثامن: ${data.discount}%</p><button id="discount">تعديل الخصم</button> <button id="storeSettings">إعدادات المتجر والهوية</button> <button id="backup">نسخة احتياطية JSON</button> <button id="downloadSitemap" class="secondary">تنزيل خريطة الموقع لـ Google</button></div>`
}
async function mutate(kind,obj){
  if(!admin||(!remote&&!localDemo))throw new Error("غير مصرح");
  if(remote){await remote.mutate(kind,obj);return}
  if(kind==='content'){if(obj.start>obj.end)throw new Error('تاريخ النهاية قبل البداية');data[obj.collection]=data[obj.collection].filter(p=>p.id!==obj.id);data[obj.collection].unshift(obj)}
  if(kind==='delete'&&obj.collection==='products'&&data.orders.some(o=>!['done','cancelled'].includes(o.status)&&o.lines.some(l=>l.id===obj.id)))throw new Error('يوجد طلب غير مكتمل لهذا المنتج'); if(kind==='delete')data[obj.collection]=data[obj.collection].filter(p=>p.id!==obj.id);
  if(kind==='product'){data.products=data.products.filter(p=>p.id!==obj.id);data.products.unshift(obj)}
  if(kind==='expense')data.expenses.unshift(obj); if(kind==='progress'){let o=data.orders.find(o=>o.id===obj.id);if(o&&o.status==='pending')o.status='preparing';else if(o&&o.status==='preparing')o.status='shipping'} if(kind==='store')data.store=obj; if(kind==='entry'){data[obj.collection]=data[obj.collection].filter(x=>x.id!==obj.id);data[obj.collection].push(obj)} if(kind==='restore'){data={...data,...obj};delete data.posts}
  if(kind==='discount')data.discount=obj.value
  if(kind==='cancel'||kind==='done'){
    let o=data.orders.find(o=>o.id===obj.id); if(!o||['done','cancelled'].includes(o.status))return;
    if(kind==='cancel'){o.status='cancelled'; if(o.subtotal!==undefined)for(const l of o.lines){const p=data.products.find(p=>p.id===l.id);if(p)p.stock=(p.stock??20)+l.qty}}
    else{
      let c={count:Math.max(countFor(o.customer),Number(data.customers[o.customer]?.count)||0)};
      o.paid=o.total-(c.count%8===7?Math.round((o.total-(o.delivery||0))*data.discount/100):0);
      o.status='done';o.completedAt=date();c.count++;data.customers[o.customer]=c;
    }
  }
  save();
}
async function readFileAsDataURL(file,limit=450000,format='image/jpeg'){
 if(!['image/jpeg','image/png','image/webp','image/gif'].includes(file.type))throw new Error('اختر صورة JPG أو PNG أو WebP أو GIF');
 if(file.size>15000000)throw new Error('الصورة كبيرة جداً');
 const u=URL.createObjectURL(file);try{const im=new Image();im.src=u;await im.decode();let ratio=Math.min(1,900/Math.max(im.width,im.height));const c=document.createElement('canvas');c.width=Math.max(1,Math.round(im.width*ratio));c.height=Math.max(1,Math.round(im.height*ratio));const ctx=c.getContext('2d');if(format==='image/jpeg'){ctx.fillStyle='#fff';ctx.fillRect(0,0,c.width,c.height);}ctx.drawImage(im,0,0,c.width,c.height);let result=c.toDataURL(format,format==='image/jpeg'?0.7:0.85);for(let q=0.6;result.length>limit&&q>=0.2;q-=0.1)result=c.toDataURL(format,q);if(result.length>limit)throw new Error('اختر صورة أصغر');return result;}finally{URL.revokeObjectURL(u)}
}
function contentModal(p={}){const collection=tab;modal(p.id?'تعديل المحتوى':'إضافة محتوى',fields('name','العنوان','text',p.name,'required maxlength="100"')+`<label>المنتج<select name="productId">${data.products.map(x=>`<option value="${esc(x.id)}" ${p.productId===x.id?'selected':''}>${esc(x.name)}</option>`).join('')}</select></label>`+fields('sale','سعر العرض ('+priceLabel()+')','number',priceInput(p.sale||''),`required min="${priceStep()}" step="${priceStep()}"`)+fields('start','بداية العرض','date',p.start||date().slice(0,10),'required')+fields('end','نهاية العرض','date',p.end||date().slice(0,10),'required')+`<label>المحتوى أو تفاصيل العرض<textarea name="description" required maxlength="1000">${esc(p.description)}</textarea></label>`+fields('imageUrl','رابط صورة HTTPS','url',p.image?.startsWith('https:')?p.image:'')+`<label>رفع صورة<input type="file" name="imageFile" accept="image/*"></label><div class="img-preview" id="productPreview"></div><label>الحالة<select name="active"><option value="yes">نشر</option><option value="no" ${p.active===false?'selected':''}>إخفاء</option></select></label>`,async fd=>{let image=String(fd.get('imageUrl')||'').trim()||p.image||'';if(fd.get('imageFile')?.size)image=await readFileAsDataURL(fd.get('imageFile'));await mutate('content',{collection,id:p.id||uid(),productId:fd.get('productId'),sale:fromPrice(fd.get('sale')),start:fd.get('start'),end:fd.get('end'),name:String(fd.get('name')).trim(),description:String(fd.get('description')).trim(),image,active:fd.get('active')==='yes',date:date().slice(0,10)});toast('تم الحفظ')});wirePreview(p.image||'')}
function wirePreview(initial=''){
  const preview=$('productPreview');
  const urlInput=form.querySelector('[name=imageUrl]');
  const fileInput=form.querySelector('[name=imageFile]');
  const setPreview=src=>{
    preview.innerHTML=src?`<img src="${esc(src)}" alt="معاينة الصورة">`:`<div class="preview-empty">لا توجد صورة</div>`;
  };
  setPreview(initial);
  urlInput?.addEventListener('input',()=>{if(urlInput.value.trim())setPreview(urlInput.value.trim())});
  fileInput?.addEventListener('change',()=>{
    const file=fileInput.files?.[0];
    if(!file)return;
    const reader=new FileReader();
    reader.onload=()=>setPreview(reader.result);
    reader.readAsDataURL(file);
  });
}
function productModal(p={}){
  modal(
    p.id?'تعديل المنتج':'إضافة منتج',
    fields('name','اسم المنتج','text',p.name,'required maxlength="100"')+
    `<label><span>التصنيف</span><select name="category" required><option value="" ${p.category?'':'selected'} disabled>اختر تصنيف المنتج</option>${categoryNames().map(c=>`<option value="${esc(c)}" ${p.category===c?'selected':''}>${esc(c)}</option>`).join('')}</select></label>`+fields('stock','الكمية المتوفرة','number',p.stock??20,'required min="0" step="1"')+fields('cost','تكلفة شراء القطعة ('+priceLabel()+')','number',priceInput(p.cost??0),`required min="0" step="${priceStep()}"`)+fields('price','السعر ('+priceLabel()+')','number',priceInput(p.price??''),`required min="${priceStep()}" step="${priceStep()}"`)+
    `<label><span>معلومات المنتج</span><textarea name="description" required maxlength="1000">${esc(p.description||'')}</textarea></label>`+
    `<label><span>رابط صورة (اختياري)</span><input name="imageUrl" type="url" value="${esc(p.image?.startsWith('https:')?p.image:'')}" placeholder="https://..."></label>`+
    `<label><span>أو ارفع صورة من جهازك</span><input name="imageFile" type="file" accept="image/*"></label>`+
    `<div class="img-preview" id="productPreview"></div>`+
    `<label>صورتان إضافيتان (اختياري)<input name="extraImages" type="file" multiple accept="image/jpeg,image/png,image/webp,image/gif"></label><small>اختر صورتين كحد أقصى. اختيار صور جديدة يستبدل الصور الإضافية السابقة.</small>${(p.images||[]).length?'<label><input type="checkbox" name="clearExtras"> حذف الصور الإضافية السابقة</label>':''}`+
    `<label><span>الظهور للعامة</span><select name="active"><option value="yes">ظاهر</option><option value="no" ${p.active===false?'selected':''}>مخفي</option></select></label>`,
    async fd=>{
      const imageFile=fd.get('imageFile');
      let image=String(fd.get('imageUrl')||'').trim()||p.image||'';
      if(imageFile && imageFile.size){image=await readFileAsDataURL(imageFile)}
      const files=fd.getAll('extraImages').filter(x=>x.size);
      if(files.length>2)throw new Error('اختر صورتين إضافيتين فقط');
      let images=fd.get('clearExtras')?[]:(p.images||[]);
      if(files.length)images=await Promise.all(files.map(x=>readFileAsDataURL(x,180000)));
      if([image,...images].reduce((n,x)=>n+x.length,0)>850000)throw new Error('حجم الصور كبير');
      await mutate('product',{
        id:p.id||uid(),
        name:String(fd.get('name')).trim(),
        price:fromPrice(fd.get('price')),
        ...(p.createdAt?{createdAt:p.createdAt}:!p.id?{createdAt:date()}:{}),
        description:String(fd.get('description')).trim(),
        image,images,
        emoji:p.emoji||'🛍️',category:String(fd.get('category')),stock:Number(fd.get('stock')),cost:fromPrice(fd.get('cost')),
        active:fd.get('active')==='yes'
      });
      toast(p.id?'تم تعديل المنتج':'تمت إضافة المنتج');
    }
  );
  wirePreview(p.image||'');
}
function exportCSV(){
  let rows=tab==='income'
    ? data.orders.filter(o=>o.status==='done').map(o=>[o.completedAt,o.name,o.total,(o.total-o.paid),o.paid])
    : data.orders.map(o=>[o.date,o.name,o.phone,o.status,o.total]);
  let headers=tab==='income'?['التاريخ','الزبون','المجموع (ل.س)','الخصم (ل.س)','المقبوض (ل.س)']:['التاريخ','الزبون','الهاتف','الحالة','المجموع (ل.س)'];
  let csv=[headers,...rows].map(r=>r.map(v=>'"'+String(v??'').replace(/^[=+\-@\t\r]/,"'$&").replaceAll('"','""')+'"').join(',')).join('\r\n');
  let a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['\ufeff'+csv],{type:'text/csv;charset=utf-8'}));a.download=`rawaa-${tab}.csv`;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)
}
let seenOrders=null;
function observeOrders(orders){
 if(!admin||page!=='admin'){seenOrders=null;return;}
 const ids=new Set(orders.map(o=>o.id));
 if(seenOrders){const fresh=orders.filter(o=>o.status==='pending'&&!seenOrders.has(o.id));if(fresh.length){toast('🔔 طلب جديد: '+fresh.length);if(window.Notification?.permission==='granted'){try{const n=new Notification('RAWAA — طلب جديد',{body:'افتح لوحة الطلبات لمراجعته',tag:'rawaa-order',icon:brandLogo()});n.onclick=()=>{window.focus();location.href='admin-orders.html'};}catch{}}}}
 seenOrders=ids;
}
function extrasUI(){
 let a=$('raw-wa');if(a)a.remove();
 if(page!=='admin'){let v=data.store?.whatsapp||'';try{const u=new URL(normalizeContact(v,'whatsapp'));if(u.protocol==='https:'&&['wa.me','api.whatsapp.com','web.whatsapp.com','www.whatsapp.com'].includes(u.hostname)){a=document.createElement('a');a.id='raw-wa';a.href=u.href;a.target='_blank';a.rel='noopener noreferrer';a.textContent='واتساب';document.body.append(a)}}catch{}}
 if(admin&&page==='admin'){const b=document.createElement('button');b.id='raw-notify';b.className='secondary';b.textContent='🔔 تفعيل تنبيهات الطلبات';main.prepend(b);}
}
/* V6: compact storefront navigation, live cart, order tracking and reporting */
const SITE_BASE='https://eng-mohammad202.github.io/rawaa-store/';
const navIcons={menu:'<path d="M4 6h16M4 12h16M4 18h16"/>',bag:'<path d="M5 8h14l1 13H4L5 8zM9 9V5a3 3 0 0 1 6 0v4"/>',home:'<path d="m3 10 9-7 9 7v10H3zM9 20v-7h6v7"/>',heart:'<path d="M12 20S3 15 3 9a5 5 0 0 1 9-3 5 5 0 0 1 9 3c0 6-9 11-9 11z"/>',user:'<circle cx="12" cy="8" r="4"/><path d="M4 21v-2a8 8 0 0 1 16 0v2"/>',box:'<rect x="3" y="5" width="18" height="15" rx="2"/><path d="M3 10h18M12 5v15"/>',arrow:'<path d="m15 6-6 6 6 6"/>'};
const navIcon=k=>`<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${navIcons[k]||navIcons.box}</svg>`;
const cartCount=()=>Object.values(cart).reduce((a,b)=>a+Number(b||0),0);
const reviewsTab=()=>page==='admin'&&tab==='reviews';
function makeDrawer(id,kind,title){
 const el=document.createElement('dialog');el.id=id;el.className='raw-v6-drawer raw-v6-'+kind;el.setAttribute('aria-label',title);
 el.innerHTML=`<div class="raw-drawer-head"><div><span class="raw-v6-wordmark">RAWAA</span><h2>${title}</h2></div><button class="raw-drawer-close" data-drawer-close type="button" aria-label="إغلاق">×</button></div><div class="raw-drawer-body"></div>`;
 el.addEventListener('click',e=>{
  const b=e.target.closest('button');
  if(e.target===el||b?.hasAttribute('data-drawer-close')){el.close();return;}
  if(!b)return;
  if(b.dataset.drawerAction){const action=b.dataset.drawerAction;el.close();if(action==='login')login();else if(action==='logout')customerLogoutFromDrawer();return;}
  if(b.dataset.cartId){
   const id=b.dataset.cartId,op=b.dataset.cartOp,p=data.products.find(x=>x.id===id&&x.active);
   if(op==='plus'){if(!p||(cart[id]||0)>=(p.stock??20))return;cart[id]=(cart[id]||0)+1;}
   if(op==='minus')cart[id]=Math.max(0,(cart[id]||0)-1);
   if(op==='remove')delete cart[id];
   if(!cart[id])delete cart[id];saveCart();syncShell();if(page==='cart')render();
  }
 });
 el.addEventListener('close',()=>{$('raw-open-'+kind)?.setAttribute('aria-expanded','false');});
 document.body.append(el);return el;
}
function customerLogoutFromDrawer(){Promise.resolve(remote?remote.logout():(user=null,admin=false,localStorage.removeItem(key+'-user'),sessionStorage.removeItem(key+'-admin'))).then(()=>{user=null;admin=false;if(page==='admin')go('shop');else render();}).catch(e=>toast(e.message||'تعذر تسجيل الخروج'));}
function drawerLink(href,label,icon='box',selected=false){return `<a href="${esc(href)}" class="raw-drawer-link${selected?' current':''}"${selected?' aria-current="page"':''}>${navIcon(icon)}<span>${esc(label)}</span>${navIcon('arrow')}</a>`;}
function menuMarkup(){
 const links=page==='admin'&&admin?[
   ...adminPages.map(([k,f,v])=>drawerLink(f+'.html',v,'box',tab===k)),
   drawerLink('admin.html?view=reviews','تقييمات الزبائن','heart',tab==='reviews'),
   drawerLink('index.html','العودة إلى المتجر','home')
 ]:[
  drawerLink('index.html','المتجر','home',page==='shop'&&!onlyFav),
  drawerLink('index.html#premium-categories','الأقسام','box'),
  drawerLink('offers.html','العروض','box',page==='offers'),
  drawerLink('index.html?favorites=1#premium-products','المفضلة','heart',page==='shop'&&onlyFav),
  drawerLink('cart.html','سلة المشتريات','bag',page==='cart'),
  drawerLink('loyalty.html','حسابي · الولاء وتتبع الطلبات','user',page==='loyalty'),
  ...(admin?[drawerLink('admin.html','لوحة الإدارة','box')]:[])
 ];
 return `<div class="raw-drawer-account">${navIcon('user')}<div><strong>${esc(user?.name||user?.email||'مرحباً بك في رُواء')}</strong><small>${admin?'حساب الإدارة':user?'حساب الزبون':'تسجيل الدخول لمتابعة طلباتك'}</small></div></div><div class="raw-drawer-links">${links.join('')}</div><button class="raw-drawer-login" data-drawer-action="${user||admin?'logout':'login'}" type="button">${user||admin?'تسجيل الخروج':'تسجيل الدخول / إنشاء حساب'}</button>`;
}
function cartDrawerMarkup(){
 const list=items(),subtotal=list.reduce((n,{p,qty})=>n+effective(p)*qty,0);
 return `${catalogStatus().replace(/<button[^>]*id="retryCatalog"[^>]*>.*?<\/button>/,'')}
 <div class="raw-drawer-items">${list.map(({p,qty})=>`<article class="raw-cart-item"><a href="product.html?id=${encodeURIComponent(p.id)}">${productImage(p)}</a><div><strong>${esc(p.name)}</strong><span>${money(effective(p)*qty)}</span><div class="raw-cart-controls"><button type="button" data-cart-id="${esc(p.id)}" data-cart-op="plus" aria-label="زيادة الكمية" ${qty>=(p.stock??20)?'disabled':''}>+</button><span>${qty}</span><button type="button" data-cart-id="${esc(p.id)}" data-cart-op="minus" aria-label="إنقاص الكمية">−</button><button type="button" data-cart-id="${esc(p.id)}" data-cart-op="remove" class="raw-cart-remove">حذف</button></div></div></article>`).join('')||'<p class="raw-empty-cart">لا توجد منتجات في سلتك حالياً.</p>'}</div>
 <div class="raw-cart-summary"><div><span>مجموع المنتجات</span><strong>${money(subtotal)}</strong></div><small>قبل رسوم التوصيل والخصومات. السعر النهائي يُؤكَّد عند مراجعة الطلب.</small><a class="raw-drawer-primary" href="${list.length?'cart.html':'index.html#premium-products'}">${list.length?'متابعة إتمام الطلب':'اكتشف المنتجات'}</a></div>`;
}
function syncShell(){
 const header=document.querySelector('header');if(!header)return;
 let shell=$('raw-v6-actions');
 if(!shell){
  shell=document.createElement('div');shell.id='raw-v6-actions';
  shell.innerHTML=`<button id="raw-open-menu" type="button" class="raw-header-button" aria-label="فتح القائمة" aria-controls="raw-menu-drawer" aria-expanded="false">${navIcon('menu')}<span>القائمة</span></button>${page==='admin'?'':`<button id="raw-open-cart" type="button" class="raw-header-button raw-cart-open" aria-label="فتح سلة المشتريات" aria-controls="raw-cart-drawer" aria-expanded="false">${navIcon('bag')}<b id="raw-cart-count">0</b><span>السلة</span></button>`}`;
  header.append(shell);
  const menu=makeDrawer('raw-menu-drawer','menu','القائمة');
  $('raw-open-menu').onclick=()=>{menu.querySelector('.raw-drawer-body').innerHTML=menuMarkup();menu.showModal();$('raw-open-menu').setAttribute('aria-expanded','true');};
  if(page!=='admin'){
   const cartDrawer=makeDrawer('raw-cart-drawer','cart','سلة المشتريات');
   $('raw-open-cart').onclick=()=>{cartDrawer.querySelector('.raw-drawer-body').innerHTML=cartDrawerMarkup();cartDrawer.showModal();$('raw-open-cart').setAttribute('aria-expanded','true');};
  }
  document.body.classList.add('raw-v6-ready');
 }
 if($('raw-cart-count'))$('raw-cart-count').textContent=cartCount();
 const nav=$('raw-menu-drawer'),basket=$('raw-cart-drawer');
 if(nav?.open)nav.querySelector('.raw-drawer-body').innerHTML=menuMarkup();
 if(basket?.open)basket.querySelector('.raw-drawer-body').innerHTML=cartDrawerMarkup();
}

const orderStages=[['pending','تم استلام الطلب'],['preparing','قيد التجهيز'],['shipping','قيد التوصيل'],['done','تم التسليم']];
function trackingCard(o){
 const current=orderStages.findIndex(([k])=>k===o.status);
 const labels=o.status==='cancelled'?'<p class="raw-track-cancel">الطلب ملغى</p>':`<ol class="raw-tracking" aria-label="مراحل الطلب">${orderStages.map(([k,n],i)=>`<li class="${i<current?'complete':i===current?'current':''}"${i===current?' aria-current="step"':''}><b>${i<current?'✓':i+1}</b><span>${n}</span></li>`).join('')}</ol>`;
 const amount=o.total==null?'بانتظار تأكيد السعر':money(o.paid??o.total);
 const lines=(o.lines||[]).map(l=>`<div><span>${esc(l.name||l.id)}</span><span>× ${Number(l.qty)||0}</span></div>`).join('');
 return `<article class="raw-order-card panel"><div class="raw-order-head"><div><small>رقم الطلب #${esc(String(o.id).slice(-8).toUpperCase())}</small><strong>${esc((o.date||'').slice(0,10))}</strong></div><span class="raw-order-badge ${esc(o.status)}">${esc(statuses[o.status]||'قيد المراجعة')}</span></div>${labels}<div class="raw-order-lines">${lines}</div><div class="raw-order-total"><span>المبلغ</span><strong>${amount}</strong></div>${o.status==='done'?'<small>تم احتساب الطلب ضمن برنامج الولاء.</small>':''}</article>`;
}
let ordersSynced=!firebaseConfig;
function loyaltyView(){return `<h1>حسابي ومكافآت رُواء</h1>${user?card()+'<section id="raw-order-tracking"><div class="raw-section-heading"><h2>طلباتي وتتبع الطلب</h2><span>تتحدث الحالة وفق تحديثات المتجر</span></div>'+(!ordersSynced&&firebaseConfig?'<p class="notice">جارٍ مزامنة طلباتك…</p>':data.orders.filter(sameCustomer).map(trackingCard).join('')||'<p class="panel">لا توجد طلبات مسجلة بعد.</p>')+'</section>':card()+'<button id="login">سجّل الدخول للحصول على بطاقتك ومتابعة الطلبات</button>'}`;}

function giftFields(){
 return `<fieldset class="raw-gift-form"><legend>تخصيص الهدية (اختياري)</legend><div class="raw-gift-fields">
 <label><span>نوع التغليف</span><select name="wrap" id="giftWrap"><option value="">بدون طلب خاص</option><option>تغليف كلاسيكي</option><option>تغليف فاخر</option><option>صندوق هدية</option></select></label>
 <label><span>لون الشريط</span><select name="ribbon"><option value="">اترك الاختيار للمتجر</option><option>برغندي</option><option>بيج</option><option>ذهبي</option><option>وردي</option></select></label>
 <label><span>المناسبة</span><select name="occasion"><option value="">غير محددة</option><option>عيد ميلاد</option><option>تخرج</option><option>زفاف / خطوبة</option><option>شكر وامتنان</option><option>مناسبة أخرى</option></select></label>
 <label><span>اسم المهدى إليه</span><input name="recipient" maxlength="40" placeholder="اسم الشخص (اختياري)"></label>
 </div><label><span>بطاقة الإهداء</span><textarea name="gift" id="giftNote" maxlength="120" rows="3" placeholder="اكتب رسالتك الخاصة"></textarea></label><div class="raw-gift-preview"><small>معاينة بطاقة الإهداء</small><p id="giftPreview">كلماتك الصغيرة تصنع لحظة جميلة.</p></div><p class="muted">نوع التغليف وتكلفته يؤكدان مع المتجر قبل التسليم.</p></fieldset>`;
}
function giftAddress(fd){
 const labels={wrap:'التغليف',ribbon:'الشريط',occasion:'المناسبة',recipient:'إلى',gift:'الإهداء'};
 const parts=[String(fd.get('address')||'').trim()];
 for(const [k,label] of Object.entries(labels)){const value=String(fd.get(k)||'').trim();if(value)parts.push(label+': '+value);}
 const combined=parts.join('\n');if(combined.length>500)throw Error('يرجى اختصار عنوان التسليم أو رسالة الإهداء');return combined;
}
function wireGiftPreview(){const input=$('giftNote'),preview=$('giftPreview');if(input&&preview)input.oninput=()=>preview.textContent=input.value.trim()||'كلماتك الصغيرة تصنع لحظة جميلة.';}

function dashboard(){
 const done=data.orders.filter(o=>o.status==='done'),todayKey=ms=>new Date(ms).toISOString().slice(0,10),sum=(arr,get)=>arr.reduce((n,x)=>n+(Number(get(x))||0),0);
 const day=new Date(),days=Array.from({length:7},(_,i)=>{const d=new Date(day);d.setUTCDate(day.getUTCDate()-(6-i));const key=todayKey(d);return {key,label:key.slice(5),sales:sum(done.filter(o=>(o.completedAt||'').slice(0,10)===key),o=>o.paid??o.total),expenses:sum(data.expenses.filter(e=>(e.date||'').slice(0,10)===key),e=>e.amount)}});
 const month=todayKey(day).slice(0,7),monthly=done.filter(o=>(o.completedAt||'').startsWith(month));
 const revenue=sum(monthly,o=>o.paid??o.total),expenses=sum(data.expenses.filter(e=>(e.date||'').startsWith(month)),e=>e.amount);
 const cost=sum(monthly,o=>sum(o.lines||[],l=>(l.cost||0)*l.qty));
 const pending=data.orders.filter(o=>o.status==='pending').length,stock=data.products.filter(p=>p.active&&(p.stock??20)<=5);
 const max=Math.max(1,...days.flatMap(d=>[d.sales,d.expenses]));
 const bars=days.map(d=>`<div class="raw-chart-day"><div class="raw-chart-bars"><i class="raw-bar-sales" style="height:${Math.max(0,d.sales/max*100)}%" title="${esc('المبيعات '+money(d.sales))}"></i><i class="raw-bar-expense" style="height:${Math.max(0,d.expenses/max*100)}%" title="${esc('المصاريف '+money(d.expenses))}"></i></div><small>${d.label}</small></div>`).join('');
 return `<section class="raw-dashboard-intro"><div><span class="raw-v6-wordmark">RAWAA / MANAGEMENT</span><h2>أداء المتجر</h2><p>ملخص هذا الشهر · ${month}</p></div><a href="admin-orders.html" class="raw-drawer-primary">إدارة الطلبات ${navIcon('arrow')}</a></section>
 ${firebaseConfig&&!ordersSynced?'<p class="notice">جارٍ مزامنة الطلبات؛ ستظهر الأرقام الفعلية بعد الاتصال.</p>':''}
 <div class="raw-kpi-grid">${[['مبيعات الشهر',money(revenue),'الطلبات المسلّمة فقط'],['مصروفات الشهر',money(expenses),'المصاريف المسجلة'],['صافي الشهر التقديري',money(revenue-expenses-cost),'بعد التكلفة والمصاريف'],['طلبات جديدة',pending,'تحتاج مراجعة'],['منتجات فعالة',data.products.filter(p=>p.active).length,'من الكتالوج'],['مخزون منخفض',stock.length,'5 قطع أو أقل']].map(([label,v,detail])=>`<article class="raw-kpi"><small>${label}</small><strong>${v}</strong><span>${detail}</span></article>`).join('')}</div>
 <div class="raw-dashboard-grid"><section class="panel raw-chart"><h3>المبيعات والمصاريف · آخر 7 أيام</h3><div class="raw-chart-legend"><span>■ المبيعات</span><span>■ المصاريف</span></div><div class="raw-chart-plot" aria-label="رسم المبيعات والمصاريف">${bars}</div><details><summary>عرض القيم الرقمية</summary>${table(['التاريخ','المبيعات','المصاريف'],days.map(d=>`<tr><td>${d.key}</td><td>${money(d.sales)}</td><td>${money(d.expenses)}</td></tr>`))}</details></section>
 <section class="panel raw-status-list"><h3>حالة الطلبات</h3>${Object.entries(statuses).map(([k,label])=>{const count=data.orders.filter(o=>o.status===k).length;return `<div><span>${label}</span><strong>${count}</strong><div class="raw-mini-track"><i style="width:${data.orders.length?count/data.orders.length*100:0}%"></i></div></div>`}).join('')}</section></div>
 <section class="panel"><div class="raw-section-heading"><h3>المخزون المنخفض</h3><a href="admin-stock.html">إدارة المخزون ←</a></div>${stock.length?stock.slice(0,8).map(p=>`<div class="raw-stock-line"><span>${esc(p.name)}</span>${stockBadge(p)}<strong>${p.stock??20}</strong></div>`).join(''):'<p>لا يوجد مخزون منخفض حالياً.</p>'}</section>`;
}

/* Reviews are loaded only on the relevant product/admin screen. */
const reviewCache=new Map();
let queueState=null;
const stars=n=>'★'.repeat(Math.max(0,Math.min(5,Number(n)||0)))+'☆'.repeat(5-Math.max(0,Math.min(5,Number(n)||0)));
function publicReviewMarkup(id){
 const state=reviewCache.get(id), reviews=state?.rows||[];
 const avg=reviews.length?reviews.reduce((n,r)=>n+r.rating,0)/reviews.length:0;
 return `<section class="panel raw-review-panel"><div class="raw-section-heading"><div><h2>تقييمات الزبائن</h2><small>تقييمات المشترين بعد استلام الطلب ومراجعة المتجر</small></div><button data-review-product="${esc(id)}" class="secondary">أضف تقييمك</button></div>
 ${state?.error?'<p>التقييمات غير متاحة حالياً. <button id="retryReviews" class="secondary">إعادة المحاولة</button></p>':!state||state.loading?'<p>جارٍ تحميل التقييمات…</p>':!reviews.length?'<p>لا توجد تقييمات منشورة بعد.</p>':`<div class="raw-review-summary"><strong>${avg.toFixed(1)} / 5</strong><span class="raw-stars">${stars(Math.round(avg))}</span><span>${reviews.length} من أحدث التقييمات</span></div>${reviews.map(r=>`<article class="raw-review"><div><strong>${esc(r.name)}</strong><span class="raw-stars" aria-label="${r.rating} من 5">${stars(r.rating)}</span></div><p>${esc(r.text)}</p></article>`).join('')}`}</section>`;
}
function ensureReviewLoad(){
 if(page!=='details'||!detailsId||reviewCache.has(detailsId)||!data.products.some(p=>p.id===detailsId&&p.active))return;
 if(!remote){if(!firebaseConfig){reviewCache.set(detailsId,{rows:[]});const el=$('raw-public-reviews');if(el)el.innerHTML=publicReviewMarkup(detailsId);}return;}
 reviewCache.set(detailsId,{loading:true});
 remote.publicReviews(detailsId).then(rows=>reviewCache.set(detailsId,{rows})).catch(()=>reviewCache.set(detailsId,{error:true})).finally(()=>{const el=$('raw-public-reviews');if(el)el.innerHTML=publicReviewMarkup(detailsId);});
}
function reviewModal(id){
 if(!user)return login();
 if(!remote)return toast('التقييمات تحتاج اتصالاً بقاعدة البيانات');
 if(!ordersSynced)return toast('انتظر مزامنة طلباتك أولاً');
 if(admin)return toast('استخدم حساب زبون لإضافة تقييم');
 const eligible=data.orders.filter(o=>sameCustomer(o)&&o.status==='done').flatMap(o=>(o.lines||[]).map((l,i)=>({o,l,i})).filter(x=>x.l.id===id));
 if(!eligible.length)return toast('يمكنك تقييم المنتج بعد استلام طلب يحتوي عليه');
 modal('تقييم المنتج',`<label>الطلب<select name="purchase">${eligible.map(({o},i)=>`<option value="${i}">${esc(String(o.date||'').slice(0,10))} · #${esc(o.id.slice(-8))}</option>`).join('')}</select></label><label>اسم العرض (لا تكتب بيانات شخصية)<input name="name" maxlength="60" value="زبون رُواء" required></label><label>التقييم<select name="rating" required><option value="5">★★★★★ ممتاز</option><option value="4">★★★★☆ جيد جداً</option><option value="3">★★★☆☆ جيد</option><option value="2">★★☆☆☆ مقبول</option><option value="1">★☆☆☆☆ ضعيف</option></select></label><label>تجربتك<textarea name="text" required maxlength="500" rows="4"></textarea></label><small>سيظهر التقييم باسم العرض فقط بعد مراجعة المدير.</small>`,async fd=>{
  const picked=eligible[Number(fd.get('purchase'))];if(!picked)throw Error('اختر الطلب');
  try{await remote.submitReview({orderId:picked.o.id,productId:id,lineIndex:picked.i,rating:Number(fd.get('rating')),text:fd.get('text'),name:fd.get('name')});}catch(e){if(e.code==='permission-denied')throw Error('قد يكون التقييم قد أُرسل سابقاً أو لم تُفعّل قواعد التقييمات');throw e;}
  toast('تم إرسال تقييمك للمراجعة',true);
 });
}
function reviewAdminView(){
 if(!remote)return '<p class="panel">التقييمات متاحة عند الاتصال بقاعدة البيانات.</p>';
 if(!queueState||queueState.loading)return '<p class="panel">جارٍ مزامنة التقييمات…</p>';
 if(queueState.error)return '<p class="panel">تعذر تحميل التقييمات. تحقق من قواعد Firebase. <button id="refreshReviewQueue">إعادة المحاولة</button></p>';
 const rows=queueState.rows||[];
 return `<div class="panel raw-review-admin"><div class="raw-section-heading"><div><h2>مراجعة التقييمات</h2><small>حتى 60 تقييماً منتظراً و60 تقييماً منشوراً.</small></div><button id="refreshReviewQueue" class="secondary">تحديث</button></div>${['pending','approved'].map(st=>`<h3>${st==='pending'?'بانتظار الموافقة':'منشورة'}</h3>${rows.filter(r=>r.status===st).map(r=>`<article class="raw-review"><div><strong>${esc(data.products.find(p=>p.id===r.productId)?.name||r.productId)}</strong><span class="raw-stars">${stars(r.rating)}</span></div><small>${esc(r.name)}</small><p>${esc(r.text)}</p><div class="actions">${st==='pending'?`<button data-review-id="${esc(r.id)}" data-review-action="approve">نشر التقييم</button><button class="secondary" data-review-id="${esc(r.id)}" data-review-action="reject">رفض</button>`:`<button class="secondary" data-review-id="${esc(r.id)}" data-review-action="hide">إخفاء من المتجر</button>`}</div></article>`).join('')||'<p>لا توجد تقييمات.</p>'}`).join('')}</div>`;
}
function ensureAdminReviewLoad(){
 if(!reviewsTab()||!remote||!admin||queueState)return;
 const who=user?.uid;queueState={loading:true};
 remote.reviewQueue().then(rows=>{if(admin&&user?.uid===who)queueState={rows};}).catch(()=>{if(admin&&user?.uid===who)queueState={error:true};}).finally(()=>{if(admin&&user?.uid===who&&reviewsTab())scheduleRender()});
}
function setMeta(k,v,kind='name'){
 let node=document.head.querySelector(`meta[${kind}="${k}"]`);if(!node){node=document.createElement('meta');node.setAttribute(kind,k);document.head.append(node);}node.content=v;
}
function applySEO(){
 const p=page==='details'&&data.products.find(p=>p.id===detailsId&&p.active);
 const canonical=page==='details'&&detailsId?SITE_BASE+'product.html?id='+encodeURIComponent(detailsId):page==='offers'?SITE_BASE+'offers.html':SITE_BASE;
 let link=document.head.querySelector('link[rel="canonical"]');if(!link){link=document.createElement('link');link.rel='canonical';document.head.append(link);}link.href=canonical;
 const publicPage=['shop','details','offers'].includes(page),title=(p?p.name+' | ':page==='offers'?'العروض | ':'')+'رُواء RAWAA – هدايا وورد وديكور في إدلب';
 const desc=String(p?.description||data.store?.description||'رُواء للهدايا والورد والأكواب والديكور في إدلب، اكتشف المنتجات والعروض واختر هديتك.').replace(/\s+/g,' ').slice(0,160);
 if(publicPage){document.title=title;setMeta('description',desc);setMeta('og:title',title,'property');setMeta('og:description',desc,'property');setMeta('og:url',canonical,'property');setMeta('og:type',p?'product':'website','property');}
 setMeta('robots',publicPage&&!onlyFav&&(!localDemo)&&(page!=='details'||p||(!catalogReady&&!catalogError))?'index,follow':'noindex,follow');
 document.getElementById('raw-seo-json')?.remove();
 if(p&&catalogReady&&Number(p.price)>0&&usdRate()>0){
  const schema={'@context':'https://schema.org','@type':'Product',name:p.name,description:desc,sku:p.id,offers:{'@type':'Offer',url:canonical,priceCurrency:'USD',price:(effective(p)/usdRate()).toFixed(2),availability:'https://schema.org/'+((p.stock??20)>0?'InStock':'OutOfStock')}};
  if(/^https:\/\//i.test(p.image||''))schema.image=p.image;
  const script=document.createElement('script');script.type='application/ld+json';script.id='raw-seo-json';script.textContent=JSON.stringify(schema);document.head.append(script);
 }
}
function downloadSitemap(){
 if(!admin||!catalogReady)return toast('انتظر مزامنة المنتجات');
 const urls=[SITE_BASE,SITE_BASE+'offers.html',...data.products.filter(p=>p.active).map(p=>SITE_BASE+'product.html?id='+encodeURIComponent(p.id))];
 const xml='<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+urls.map(u=>'  <url><loc>'+esc(u)+'</loc></url>').join('\n')+'\n</urlset>\n';
 const url=URL.createObjectURL(new Blob([xml],{type:'application/xml'}));const a=document.createElement('a');a.href=url;a.download='sitemap.xml';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
}

function premiumNav(){syncShell();
 if(page==='admin')return;
 let nav=$('raw-mobile-nav');if(!nav){nav=document.createElement('nav');nav.id='raw-mobile-nav';nav.setAttribute('aria-label','التنقل السريع');document.body.append(nav);}
 nav.innerHTML=`<a href="index.html" class="${page==='shop'&&!onlyFav?'current':''}">${navIcon('home')}<span>الرئيسية</span></a><a href="index.html#premium-categories">${navIcon('box')}<span>الأقسام</span></a><a href="index.html?favorites=1#premium-products" class="${onlyFav&&page==='shop'?'current':''}">${navIcon('heart')}<span>المفضلة</span></a><button type="button" id="raw-mobile-cart">${navIcon('bag')}<span>السلة (${cartCount()})</span></button><a href="loyalty.html" class="${page==='loyalty'?'current':''}">${navIcon('user')}<span>حسابي</span></a>`;
 $('raw-mobile-cart').onclick=()=> $('raw-open-cart')?.click();
}
function render(){
  if($('accountLink'))$('accountLink').innerHTML=page==='admin'?'<a class="switch-view" href="index.html">← العودة للمتجر</a>':`${admin?'<a class="switch-view" href="admin.html">⚙ لوحة الإدارة</a>':''}<button id="${user?'customerLogout':'login'}" class="secondary">${user?'خروج الزبون':'حسابي'}</button>`; if($('contactLinks'))$('contactLinks').innerHTML=contactMarkup(); if($('count'))$('count').textContent=Object.values(cart).reduce((a,b)=>a+b,0);
  main.innerHTML=(!firebaseConfig&&!remote&&!localDemo&&page!=='admin'?'<p class="notice">المتجر للعرض حالياً؛ استقبال الطلبات متوقف حتى تفعيل الاتصال بالخادم.</p>':'')+(!firebaseConfig&&!remote&&page==='admin'?'<p class="notice">وضع تجريبي محلي — البيانات لا تتزامن بين الأجهزة.</p>':'')+
  ({shop,details:detailsView,offers:()=>contentView('offers'),cart:cartView,admin:adminView,loyalty:loyaltyView}[page])();
  applyBrand(); extrasUI(); premiumNav(); applySEO(); ensureReviewLoad(); ensureAdminReviewLoad();
  if($('categoryFilter'))$('categoryFilter').onchange=e=>{category=e.target.value;refreshProducts()};
  if($('search'))$('search').oninput=e=>{search=e.target.value;clearTimeout(filterTimer);filterTimer=setTimeout(refreshProducts,220)};
  if($('raw-sort'))$('raw-sort').onchange=e=>{sortMode=e.target.value;refreshProducts()};
  for(const [id,fn] of [['minPrice',v=>minPrice=v],['maxPrice',v=>maxPrice=v],['stockFilter',v=>stockFilter=v]])if($(id))$(id).oninput=e=>{fn(e.target.value);refreshProducts()};
  if($('raw-filters'))$('raw-filters').ontoggle=e=>{advancedOpen=e.target.open};
}
document.addEventListener('click',async e=>{
  let b=e.target.closest('button'); if(!b||b.closest('dialog'))return;
  let d=b.dataset;
  try{
    if(['raw-open-menu','raw-open-cart','raw-mobile-cart'].includes(b.id))return;
    if(b.id==='retryReviews'){reviewCache.delete(detailsId);ensureReviewLoad();return;}
    if(d.reviewProduct)return reviewModal(d.reviewProduct);
    if(b.id==='refreshReviewQueue'&&admin){queueState=null;render();return;}
    if(d.reviewId&&admin&&remote){b.disabled=true;try{await remote.moderateReview(d.reviewId,d.reviewAction);queueState=null;toast('تم تحديث التقييم',true);render();}finally{b.disabled=false;}return;}
    if(b.id==='downloadSitemap'&&admin)return downloadSitemap();
    if(b.id==='retryCatalog'){location.reload();return;}
    if(b.id==='openGiftStudio')return giftStudio();
    if(d.quick)return quickView(d.quick);
    if(b.id==='raw-more'){visibleLimit+=12;refreshProducts(false);return;}
    if(d.budget){sortMode=d.budget;if($('raw-sort'))$('raw-sort').value=sortMode;refreshProducts();$('premium-products')?.scrollIntoView();return;}
    if(d.cat!==undefined){category=d.cat;onlyFav=false;refreshProducts();$('premium-products')?.scrollIntoView({behavior:'smooth'});return;}
    if(d.premium==='browse'){$('premium-products')?.scrollIntoView({behavior:'smooth'});return;}
    if(d.premium==='share'){window.open('https://wa.me/?text='+encodeURIComponent(location.href),'_blank','noopener,noreferrer');return;}
    if(b.id==='raw-notify'){if(!window.Notification)return toast('المتصفح لا يدعم التنبيهات');const permission=await Notification.requestPermission();return toast(permission==='granted'?'تم تفعيل التنبيهات أثناء فتح الإدارة':'لم يتم السماح بالتنبيهات');}
    if(d.gallery!==undefined){galleryIndex=Number(d.gallery);render();return;}
    if(d.zoom!==undefined){const p=data.products.find(x=>x.id===detailsId&&x.active);const src=p&&galleryImages(p)[Number(d.zoom)];if(!src)return;form.innerHTML=`<button type="button" id="cancel" class="secondary">إغلاق ×</button><img class="raw-full-image" src="${esc(src)}" alt="${esc(p.name)}">`;dialog.classList.add('raw-lightbox');dialog.addEventListener('close',()=>dialog.classList.remove('raw-lightbox'),{once:true});dialog.showModal();$('cancel').onclick=()=>dialog.close();return;}
    if(d.page||d.go){go(d.page||d.go);return}
    if(d.tab)tab=d.tab;
    if(b.id==='resetFilters'){minPrice=maxPrice=stockFilter=category=search='';for(const id of ['minPrice','maxPrice','stockFilter','categoryFilter','search'])if($(id))$(id).value='';refreshProducts();return;}
    if(d.add){let p=data.products.find(p=>p.id===d.add&&p.active);if(!p||(cart[d.add]||0)>=(p.stock??20))throw new Error('لا توجد كمية إضافية');cart[d.add]=(cart[d.add]||0)+1;saveCart();if($('count'))$('count').textContent=Object.values(cart).reduce((a,b)=>a+b,0);premiumNav();if(page==='cart')render();toast('تمت إضافة المنتج إلى السلة',true);return;}
    if(d.fav){const liked=!favorites.includes(d.fav);favorites=liked?[...favorites,d.fav]:favorites.filter(x=>x!==d.fav);try{localStorage.setItem('rawaa-favorites',JSON.stringify(favorites))}catch{};if(onlyFav&&page==='shop'){refreshProducts()}else{b.classList.toggle('liked',liked);b.setAttribute('aria-pressed',String(liked));b.setAttribute('aria-label',liked?'إزالة من المفضلة':'إضافة للمفضلة');b.innerHTML=heartIcon(liked)}return;}
    if(b.id==='favorites'){onlyFav=!onlyFav;refreshProducts();return;} if(b.id==='applyCoupon'){couponCode=$('couponInput').value.trim().toUpperCase();toast(coupon()?'تم تطبيق الكوبون':'كوبون غير صالح')} if(d.progress&&admin)await mutate('progress',{id:d.progress}); if(d.invoice&&admin)return invoice(d.invoice); if(b.id==='newEntry'&&admin)return entryModal(); if(d.entry&&admin)return entryModal(data[tab].find(x=>x.id===d.entry)); if(b.id==='storeSettings'&&admin)return storeModal(); if(b.id==='backup'&&admin)return backup();
    if(d.minus)cart[d.minus]=Math.max(0,(cart[d.minus]||0)-1);
    if(d.add||d.minus)saveCart();if(d.add)toast('تمت الإضافة للسلة');
    if(b.id==='login')return login();
    if(b.id==='checkout')return checkout();
    if(b.id==='adminLogin'){if(remote)return login();if(firebaseConfig||!localDemo)return;admin=true;sessionStorage.setItem(key+'-admin','yes')}
    if(b.id==='customerLogout'){if(remote)await remote.logout();else{user=null;localStorage.removeItem(key+'-user')}render();return}
    if(b.id==='logout'){if(remote)await remote.logout();else{if(page!=='admin'){user=null;localStorage.removeItem(key+'-user')}admin=false;sessionStorage.removeItem(key+'-admin')}go('shop');return}
    if(b.id==='newContent'&&admin)return contentModal();
    if(d.editcontent&&admin)return contentModal(data[tab].find(p=>p.id===d.editcontent));
    if(d.delete&&admin&&['products','offers','categories','coupons'].includes(tab)&&confirm('هل تريد حذف هذا العنصر نهائياً؟')){await mutate('delete',{collection:tab,id:d.delete});toast('تم الحذف')}
    if(b.id==='newProduct'&&admin)return productModal();
    if(d.edit&&admin)return productModal(data.products.find(p=>p.id===d.edit));
    if(b.id==='newExpense'&&admin)return modal('إضافة مصروف',fields('note','البيان','text','','required')+fields('amount','المبلغ ('+priceLabel()+')','number','',`required min="${priceStep()}" step="${priceStep()}"`)+fields('date','التاريخ','date',date().slice(0,10),'required'),async fd=>mutate('expense',{id:uid(),note:fd.get('note'),amount:fromPrice(fd.get('amount')),date:fd.get('date')}));
    if(b.id==='discount'&&admin)return modal('نسبة الخصم',fields('value','النسبة %','number',data.discount,'required min="0" max="100" step="1"'),async fd=>mutate('discount',{value:Number(fd.get('value'))}));
    if(d.done&&admin&&remote&&data.orders.find(o=>o.id===d.done)?.status==='pending')return toast('اضغط المرحلة التالية أولاً لتأكيد السعر والمخزون');
    if(d.done&&admin&&confirm('تأكيد التسليم واحتساب المبلغ والولاء؟')){await mutate('done',{id:d.done});toast('تم التسليم واحتساب ختم الولاء');}
    if(d.cancel&&admin&&confirm('إلغاء الطلب؟'))await mutate('cancel',{id:d.cancel});
    if(b.id==='export'&&admin)exportCSV();
    render();
  }catch(err){toast(err.message||'حدث خطأ')}
});
let renderFrame=0;
function scheduleRender(){
 if(renderFrame)return;
 renderFrame=setTimeout(()=>{
  renderFrame=0;
  const active=document.activeElement,id=active?.id;
  let start,end;try{start=active?.selectionStart;end=active?.selectionEnd}catch{}
  const draft=$('couponInput')?.value;
  render();
  if(draft!==undefined&&$('couponInput'))$('couponInput').value=draft;
  if(['search','minPrice','maxPrice','categoryFilter','stockFilter','raw-sort','couponInput'].includes(id)&&$(id)){const input=$(id);input.focus({preventScroll:true});try{if(start!=null)input.setSelectionRange(start,end)}catch{}}
 },70);
}
function receiveUpdate({nextData,nextUser,nextAdmin,orderSnapshot,catalogState,publicSnapshot,authResolved}){
 const wasReady=catalogReady;
 if(catalogState==='ready'){catalogReady=true;catalogError=false;catalogSlow=false;cachedCatalog=false;}
 if(catalogState==='error'){catalogError=true;catalogReady=false;cachedCatalog=cachedCatalog||data.products.length>0;}
 if(catalogState==='waiting'){catalogReady=false;cachedCatalog=cachedCatalog||data.products.length>0;}
 if(authResolved!==undefined)authReady=authResolved;
 if(nextData){data={...data,...nextData};if('products' in nextData||'categories' in nextData)normalizeCategories();}
 const authChanged=nextUser!==undefined||nextAdmin!==undefined||authResolved!==undefined;
 if(nextUser!==undefined){if(user?.uid!==nextUser?.uid){ordersSynced=false;queueState=null;}user=nextUser;}
 if(nextAdmin!==undefined){admin=nextAdmin;if(!admin)seenOrders=null;else snapshots.delete('products');}
 if(publicSnapshot)snapshots.add(publicSnapshot);
 const keys=Object.keys(nextData||{});
 if(publicSnapshot)queueCatalogCache();
 const relevant=page==='admin'||page==='loyalty'||page==='cart'||authChanged||wasReady!==catalogReady||catalogState==='error'||keys.some(k=>publicKeys.includes(k));
 if(relevant)scheduleRender();
 if(orderSnapshot){ordersSynced=true;observeOrders(data.orders);}
}
function mountUnifiedFooter(){
 const old=document.querySelector('footer');
 const footer=document.createElement('footer');footer.className='store-footer raw-unified-footer';
 footer.innerHTML=`<div class="footer-grid"><section class="footer-brand"><img src="assets/logo-rawaa-r.png" class="footer-logo" alt="شعار رُواء" width="72" height="72"><h2>RAWAA | رُواء</h2><p>تفاصيل صغيرة تصنع لحظات جميلة.</p><p>متجر للهدايا والورد والأكواب والديكور.</p></section><section><h3>روابط سريعة</h3><a href="index.html">الرئيسية</a><a href="offers.html">العروض والخصومات</a><a href="loyalty.html">بطاقة الولاء وطلباتي</a><a href="cart.html">سلة المشتريات</a></section><section><h3>تواصل معنا</h3><p>إدلب – سوريا</p><div id="contactLinks"></div></section><section><h3>خدماتنا</h3><p>تغليف الهدايا</p><p>خدمة التوصيل</p><p>الدفع عند الاستلام</p><p>عروض ومكافآت الولاء</p></section></div><div class="footer-bottom">© 2026 RAWAA — جميع الحقوق محفوظة</div>`;
 if(old)old.replaceWith(footer);else document.body.append(footer);
 applyBrand();document.getElementById('contactLinks').innerHTML=contactMarkup();
}

async function boot(){
 const extra=document.createElement('link');extra.rel='stylesheet';extra.href='features.css?v=19-account';document.head.append(extra);
  mountUnifiedFooter();
  try{cart=JSON.parse(sessionStorage.getItem(key+'-cart'))||{}}catch{}
  if(firebaseConfig){
    cacheLoad();
    if(cataloguePage())render();else main.innerHTML='<div class="raw-loading" role="status"><span></span><strong>جارٍ الاتصال بالمتجر</strong></div>';
    setTimeout(()=>{if(!catalogReady){catalogSlow=true;scheduleRender();}},10000);
    window.addEventListener('offline',()=>{if(cataloguePage()){catalogReady=false;catalogSlow=true;cachedCatalog=data.products.length>0;scheduleRender();}});
    window.addEventListener('online',()=>{if(cataloguePage()&&!catalogReady)scheduleRender();});
    try{
      const {connect}=await import('./firebase.js?v=19-account');
      remote=await connect(firebaseConfig,receiveUpdate,toast);
    }catch(e){connectionError=true;catalogError=true;console.error(e);if(cataloguePage()){render();}else main.innerHTML='<div class="panel"><h2>تعذر الاتصال بالمتجر</h2><button id="retryCatalog">إعادة المحاولة</button></div>';return}
  }else if(localDemo)localLoad();else {data.products=samples.map(p=>({...p,stock:20,cost:0}));normalizeCategories();admin=false;user=null;}
  if(firebaseConfig)scheduleRender();else render();
}
window.addEventListener('storage',e=>{if(localDemo&&!remote&&(e.key===key||e.key===key+'-user')){localLoad();render()}});window.addEventListener('pageshow',()=>{if(localDemo&&!firebaseConfig){localLoad();render()}}); boot();

function entryModal(x={}){let c=tab;modal('إدارة '+(c==='coupons'?'الكوبون':'التصنيف'),c==='categories'?fields('name','اسم التصنيف','text',x.name,'required'):fields('code','الرمز','text',x.code,'required')+fields('percent','الخصم %','number',x.percent||10,'required min="1" max="100"')+fields('end','نهاية الصلاحية','date',x.end||date().slice(0,10),'required'),async f=>mutate('entry',c==='categories'?{collection:c,id:x.id||uid(),name:f.get('name')}:{collection:c,id:x.id||uid(),code:String(f.get('code')).trim().toUpperCase(),percent:Number(f.get('percent')),end:f.get('end'),active:true}))}
function storeModal(){
 const x=data.store||{};
 const imageFields=(name,label,src,custom)=>`<fieldset style="border:1px solid #e5d8ce;border-radius:12px;padding:12px;margin:10px 0"><legend>${label}</legend><img id="${name}Preview" src="${esc(src)}" alt="معاينة ${label}" style="display:block;width:100%;height:${name==='logo'?100:175}px;object-fit:contain;background:#f6f0e9;border-radius:10px;margin-bottom:8px"><label>رفع صورة جديدة<input type="file" name="${name}File" accept="image/jpeg,image/png,image/webp,image/gif"></label><label><input type="checkbox" name="reset${name}" ${custom?'':'disabled'}> العودة للصورة الأصلية</label></fieldset>`;
 modal('إعدادات المتجر والهوية',
   '<h3>الهوية البصرية</h3>'+imageFields('logo','اللوغو (الهيدر والفوتر وأيقونة المتصفح)',brandLogo(),x.logo)+imageFields('banner','صورة الواجهة',brandBanner(),x.banner)+
   '<h3>النصوص</h3>'+fields('headline','عنوان الواجهة','text',x.headline||'لكل هدية حكاية','maxlength="150"')+fields('description','وصف الواجهة','text',x.description||'ورد وهدايا وأكواب وديكور مختار بعناية.','maxlength="500"')+fields('footerText','عبارة الفوتر','text',x.footerText||document.querySelector('.footer-brand p')?.textContent||'','maxlength="300"')+
   '<h3>التواصل</h3>'+fields('phone','رقم الاتصال مع رمز الدولة','tel',x.phone,'placeholder="+963..."')+fields('whatsapp','رقم أو رابط واتساب','text',x.whatsapp,'placeholder="+963..."')+fields('instagram','اسم حساب أو رابط إنستغرام','text',x.instagram,'placeholder="@rawaa"')+
   '<h3>الأسعار والتوصيل</h3>'+fields('usdRate','سعر صرف الدولار (ليرة لكل 1 دولار)','number',x.usdRate||'','min="1" max="100000000" step="1"')+
   '<small>اترك الحقل فارغاً لعرض الليرة. الحسابات الأصلية محفوظة بالليرة.</small>'+fields('delivery','أجرة التوصيل (ل.س)','number',x.delivery||0,'min="0" step="1"')+
   '<p class="muted">إذا لم تختَر صورة جديدة، تبقى الحالية كما هي. تحفظ الإعدادات على Firebase عند الاتصال.</p>',
   async f=>{
    const obj={...x};
    for(const k of ['headline','description','footerText'])obj[k]=String(f.get(k)||'').trim();
    for(const k of ['phone','whatsapp','instagram'])obj[k]=normalizeContact(f.get(k),k);
    for(const k of ['logo','banner']){
     const file=f.get(k+'File');
     if(file?.size)obj[k]=await readFileAsDataURL(file,k==='logo'?180000:450000,k==='logo'?'image/webp':'image/jpeg');
     else if(f.get('reset'+k))obj[k]='';
     else obj[k]=x[k]||'';
    }
    obj.delivery=Number(f.get('delivery')||0);obj.usdRate=Number(f.get('usdRate')||0);
    await mutate('store',obj);
    data.store={...data.store,...obj};toast('تم حفظ إعدادات المتجر',true);
   });
 for(const k of ['logo','banner']){
  const fileInput=form.querySelector('[name='+k+'File]'), reset=form.querySelector('[name=reset'+k+']'), preview=$(k+'Preview');
  const original=k==='logo'?defaultLogo:defaultBanner, current=k==='logo'?brandLogo():brandBanner();
  let url='';
  const release=()=>{if(url){URL.revokeObjectURL(url);url='';}};
  fileInput.addEventListener('change',()=>{release();const file=fileInput.files[0];if(file){url=URL.createObjectURL(file);reset.checked=false;preview.src=url;}else preview.src=reset.checked?original:current;});
  reset.addEventListener('change',()=>{release();fileInput.value='';preview.src=reset.checked?original:current;});
  dialog.addEventListener('close',release,{once:true});
 }
}
function backup(){let a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}));a.download='rawaa-backup.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)}
function invoice(id){let o=data.orders.find(o=>o.id===id);if(!o)return;let w=window.open('','_blank');if(!w)return toast('اسمح بالنوافذ المنبثقة');w.document.write(`<html dir="rtl"><title>فاتورة RAWAA</title><h1>فاتورة رُواء</h1><p>${esc(o.id)} — ${esc(o.name)}</p>${o.lines.map(l=>`<p>${esc(l.name)} × ${l.qty} — ${money(l.price*l.qty)}</p>`).join('')}<h3>الإجمالي: ${o.status==='pending'&&o.total==null?'بانتظار تأكيد السعر':money(o.paid??o.total)}</h3><p>${statuses[o.status]}</p></html>`);w.document.close();w.print()}

/* V8: local gift studio; no new database permissions */
function giftStudio(){
 const box=document.createElement('dialog');box.className='raw-studio';document.body.append(box);
 const selected=new Map();let mode='build';
 const available=()=>data.products.filter(p=>p.active&&(p.stock??20)>0);
 box.innerHTML=`<div class="studio-head"><div><small>RAWAA · GIFT STUDIO</small><h2>اصنع حكايتك</h2></div><button type="button" data-close>×</button></div><div class="studio-tabs"><button data-mode="build">صمّم هديتك</button><button data-mode="advisor">مستشار الهدايا</button><button data-mode="card">بطاقة إلكترونية</button></div><div class="studio-body"></div>`;
 const body=box.querySelector('.studio-body');
 const cards=list=>list.map(p=>`<article class="studio-item">${productImage(p)}<strong>${esc(p.name)}</strong><span>${money(effective(p))}</span><button data-pick="${esc(p.id)}" type="button">إضافة +</button></article>`).join('')||'<p>لا توجد منتجات متوفرة ضمن الاختيار.</p>';
 function summary(){const el=box.querySelector('.studio-summary');if(!el)return;let total=0;el.innerHTML=[...selected].map(([id,q])=>{const p=available().find(x=>x.id===id);if(!p)return '';total+=effective(p)*q;return `<div>${esc(p.name)} × ${q} <button data-remove="${esc(id)}">−</button></div>`}).join('')+`<strong>المجموع: ${money(total)}</strong><button data-transfer ${!selected.size?'disabled':''}>إضافة المجموعة للسلة</button><small>التغليف والتوصيل يُختاران عند إتمام الطلب.</small>`;}
 function paint(){box.querySelectorAll('[data-mode]').forEach(b=>b.classList.toggle('active',b.dataset.mode===mode));if(mode==='build'){body.innerHTML=`<p>اختر قطع هديتك من المنتجات المتوفرة فعلياً.</p><div class="studio-grid">${cards(available())}</div><div class="studio-summary"></div>`;summary();}else if(mode==='advisor'){body.innerHTML=`<p>اقتراحات حسب ميزانيتك والقسم، من كتالوج رُواء.</p><label>الميزانية (${esc(priceLabel())})<input id="studio-budget" type="number" min="0" step="any"></label><label>القسم<select id="studio-cat"><option value="">الكل</option>${[...new Set(available().map(p=>p.category))].map(c=>`<option>${esc(c)}</option>`).join('')}</select></label><button data-suggest>اقترح هدايا</button><div class="studio-grid" id="studio-suggestions"></div><div class="studio-summary"></div>`;summary();}else{body.innerHTML=`<p>اكتب بطاقة مفاجأة وشارك رابطها. لا تدخل معلومات خاصة؛ الرسالة موجودة في الرابط نفسه.</p><label>إلى<input id="studio-to" maxlength="60"></label><label>رسالتك<textarea id="studio-message" maxlength="300"></textarea></label><button data-sharegift>إنشاء رابط البطاقة</button><div id="studio-link"></div>`;}}
 box.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset;if('close'in d)return box.close();if(d.mode){mode=d.mode;paint();return;}if(d.pick){const p=available().find(x=>x.id===d.pick);if(p&&(selected.get(p.id)||0)+(cart[p.id]||0)<(p.stock??20)){selected.set(p.id,(selected.get(p.id)||0)+1);summary();}else toast('لا توجد كمية إضافية');}if(d.remove){const q=selected.get(d.remove)||0;if(q<=1)selected.delete(d.remove);else selected.set(d.remove,q-1);summary();}if('suggest'in d){const v=box.querySelector('#studio-budget').value,c=box.querySelector('#studio-cat').value;box.querySelector('#studio-suggestions').innerHTML=cards(available().filter(p=>(!c||p.category===c)&&(v===''||effective(p)/(usdRate()||1)<=Number(v))).sort((a,b)=>effective(b)-effective(a)).slice(0,8));}if('transfer'in d){for(const [id,q] of selected){const p=available().find(x=>x.id===id);if(!p||q+(cart[id]||0)>(p.stock??20))return toast('تغيرت الكمية المتوفرة، راجع اختيارك');}for(const [id,q] of selected)cart[id]=(cart[id]||0)+q;saveCart();premiumNav();box.close();toast('تمت إضافة المجموعة للسلة',true);}if('sharegift'in d){const to=box.querySelector('#studio-to').value.trim(),message=box.querySelector('#studio-message').value.trim();if(!message)return toast('اكتب رسالة أولاً');const u=new URL('index.html',location.href);u.hash='gift='+encodeURIComponent(JSON.stringify({to,message}));const el=box.querySelector('#studio-link');el.innerHTML=`<input readonly value="${esc(u.href)}" aria-label="رابط البطاقة"><a target="_blank" rel="noopener noreferrer" href="https://wa.me/?text=${encodeURIComponent(u.href)}">مشاركة عبر واتساب</a>`;}});
 box.addEventListener('close',()=>box.remove(),{once:true});paint();box.showModal();
}
function revealGift(){if(!location.hash.startsWith('#gift='))return;try{const g=JSON.parse(decodeURIComponent(location.hash.slice(6)));if(typeof g.message!=='string'||g.message.length>300)return;const el=document.createElement('dialog');el.className='raw-studio studio-reveal';el.innerHTML=`<small>RAWAA · بطاقة إهداء</small><h2>مفاجأة خاصة لك</h2><button data-unseal>🎁 افتح البطاقة</button><div hidden><h3>${esc(String(g.to||'').slice(0,60))}</h3><p>${esc(g.message)}</p></div><button data-exit>إغلاق</button>`;document.body.append(el);el.querySelector('[data-unseal]').onclick=e=>{e.currentTarget.hidden=true;el.querySelector('div').hidden=false;};el.querySelector('[data-exit]').onclick=()=>el.close();el.addEventListener('close',()=>el.remove(),{once:true});el.showModal();}catch{}}

if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',revealGift,{once:true});else revealGift();
