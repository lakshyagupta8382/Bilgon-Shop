// Storage for the app. With config.js filled: Firebase (login + sync). Without: this device only.
{
const cfg=(window.SHOP||{}).firebase,PRE='bilgonshop/',COLS=['products','ledger'];
const copy=x=>JSON.parse(JSON.stringify(x)),isMap=v=>v&&typeof v==='object'&&!Array.isArray(v);
const merge=(a,b)=>{for(const k in b)if(isMap(b[k])){if(!isMap(a[k]))a[k]={};merge(a[k],b[k])}else a[k]=b[k];return a};
let api,auth=null;

// ---- device only ----
function deviceDb(){
  const subs=[],key=p=>PRE+'data/'+p;
  const read=p=>{const s=localStorage.getItem(key(p));return s===null?undefined:JSON.parse(s)};
  const snap=p=>{const d=read(p);return{id:p.split('/').pop(),exists:d!==undefined,data:()=>d,metadata:{fromCache:false}}};
  const list=c=>Object.keys(localStorage).filter(k=>k.startsWith(key(c+'/'))).map(k=>snap(k.slice(key('').length)));
  const fire=c=>subs.forEach(s=>s.c===c&&s.f());
  const put=(p,d)=>{try{localStorage.setItem(key(p),JSON.stringify(d))}catch{throw{code:'quota_exceeded'}}fire(p.split('/')[0])};
  addEventListener('storage',e=>{if(e.key?.startsWith(key('')))fire(e.key.slice(key('').length).split('/')[0])});
  navigator.storage?.persist?.().catch(()=>{});
  return{
    doc:p=>({get:async()=>snap(p),set:async d=>put(p,copy(d)),update:async d=>put(p,merge(read(p)||{},copy(d)))}),
    collection:c=>({onSnapshot(next){const f=()=>next({docs:list(c),metadata:{fromCache:false}});subs.push({c,f});setTimeout(f)}})
  };
}

// ---- Firebase ----
const load=src=>new Promise((ok,no)=>{const s=document.createElement('script');s.src=src;s.onload=ok;s.onerror=no;document.head.append(s)});
const code=e=>({code:({'permission-denied':'invalid_argument','resource-exhausted':'quota_exceeded'})[e?.code]||'unavailable',message:e?.message});
async function cloudDb(){
  for(const n of['app','auth','firestore'])await load('lib/firebase-'+n+'-compat.js');
  firebase.initializeApp(cfg);auth=firebase.auth();const fs=firebase.firestore();
  if(window.SHOP.emulator){auth.useEmulator('http://127.0.0.1:9099');fs.useEmulator('127.0.0.1',8080)}
  try{await fs.enablePersistence({synchronizeTabs:true})}catch{/* private window: works online only */}
  await signedIn();
  // Offline, Firebase keeps the write on the device and sends it later, so don't wait for the server for ever.
  const write=(p,d)=>new Promise((ok,no)=>{let late=false;const t=setTimeout(()=>{late=true;ok()},navigator.onLine?6000:300);
    fs.doc(p).set(copy(d),{merge:true}).then(()=>{clearTimeout(t);ok()},e=>{clearTimeout(t);late?note('A saved entry was refused by the server. Check firestore.rules and enter it again.'):no(code(e))})});
  const wrap=d=>({id:d.id,exists:d.exists,data:()=>d.data(),metadata:d.metadata});
  return{
    doc:p=>({get:async()=>{try{return wrap(await fs.doc(p).get())}catch(e){if(e.code==='unavailable')return{exists:false,data:()=>undefined};throw code(e)}},set:d=>write(p,d),update:d=>write(p,d)}),
    collection:c=>({onSnapshot(next,err){fs.collection(c).onSnapshot({includeMetadataChanges:true},s=>next({docs:s.docs.map(wrap),metadata:{fromCache:s.metadata.fromCache&&s.empty}}),e=>e.code==='permission-denied'?(note('This email is not allowed. Add it in firestore.rules, then publish the rules.'),err?.(code(e))):err?.(code(e)))}})
  };
}
function signedIn(){
  return new Promise(done=>{
    const box=document.getElementById('login'),form=box.querySelector('form'),err=box.querySelector('.err'),btn=form.querySelector('button');
    auth.onAuthStateChanged(u=>{if(u){box.hidden=true;done()}else box.hidden=false});
    form.addEventListener('submit',async e=>{e.preventDefault();err.textContent='';btn.disabled=true;
      try{await auth.signInWithEmailAndPassword(document.getElementById('l-mail').value.trim(),document.getElementById('l-pass').value);form.reset()}
      catch(x){err.textContent=x.code==='auth/network-request-failed'?'No internet. Connect and try again.':x.code==='auth/too-many-requests'?'Too many tries. Wait a few minutes.':/invalid|wrong|not-found|credential/.test(x.code)&&!/api-key/.test(x.code)?'Email or password is wrong.':'Login is not set up correctly: '+x.code}
      btn.disabled=false});
  });
}

// ---- files, backup ----
function save({filename,data}){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([data]));a.download=filename;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),9000)}
const note=m=>{document.getElementById('b-note').textContent=m;document.getElementById('tools').hidden=false};
const latest={};
const db=()=>api||(api=(cfg?cloudDb():Promise.resolve(deviceDb())).then(d=>{const on=d.collection;d.collection=c=>{const r=on(c);return{onSnapshot:(n,e)=>r.onSnapshot(s=>{if(!s.metadata.fromCache)latest[c]=s.docs;n(s)},e)}};
  document.getElementById('tools').hidden=false;document.getElementById('b-out').hidden=!cfg;
  if(!cfg)note('Data is saved on this device only. Download a backup often, or connect Firebase (see README) to use it on many phones.');return d}).catch(e=>{console.error(e);return null}));
window.claude={use:async n=>n==='db'?db():n==='downloads'?{save:async f=>save(f)}:null};
document.getElementById('b-save').onclick=()=>{if(!COLS.every(c=>latest[c]))return note('Data is still loading.');const o={app:'bilgon-shop',saved:new Date().toISOString()};for(const c of COLS)o[c]=Object.fromEntries(latest[c].map(d=>[d.id,d.data()]));save({filename:'bilgon-shop-backup.json',data:JSON.stringify(o)})};
document.getElementById('b-file').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;
  let o;try{o=JSON.parse(await f.text())}catch{}if(o?.app!=='bilgon-shop')return note('This is not a Bilgon shop backup file.');
  try{const d=await db(),L=COLS.flatMap(c=>Object.entries(o[c]||{}).map(([id,v])=>[c+'/'+id,v]));let n=0;for(const[p,v]of L){await d.doc(p).update(v);if(++n%20===0)note(`Restoring ${n} of ${L.length}`)}note(`Backup restored: ${L.length} records.`)}catch{note('Restore stopped before finishing. Choose the same file again; nothing is added twice.')}};
document.getElementById('b-out').onclick=()=>auth?.signOut().then(()=>location.reload());
if('serviceWorker'in navigator&&location.protocol.startsWith('http'))navigator.serviceWorker.register('sw.js').catch(()=>{});
}
