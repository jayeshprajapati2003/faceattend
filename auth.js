let K,SALT,me=null,last=Date.now();
const TE=new TextEncoder(),rnd=n=>crypto.getRandomValues(new Uint8Array(n));
const derive=async(pw,salt)=>crypto.subtle.deriveKey({name:'PBKDF2',salt:new Uint8Array(salt),iterations:310000,hash:'SHA-256'},await crypto.subtle.importKey('raw',TE.encode(pw),'PBKDF2',false,['deriveKey']),{name:'AES-GCM',length:256},true,['encrypt','decrypt']);
const seal=async(k,o)=>{const iv=rnd(12);return{iv,data:await crypto.subtle.encrypt({name:'AES-GCM',iv},k,TE.encode(JSON.stringify(o)))}};
const unseal=async(k,b)=>JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:b.iv},k,b.data)));
const b64=u=>{let s='';for(const c of new Uint8Array(u))s+=String.fromCharCode(c);return btoa(s)},un=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
const strong=p=>p.length>=6||(say('Password needs at least 6 characters'),false);
async function setAuth(s,pw){const salt=rnd(16);s.auth={salt:[...salt],key:[...new Uint8Array(await crypto.subtle.exportKey('raw',await derive(pw,salt)))]}}
const report=s=>({id:s.id,name:s.name,r:H.filter(h=>h.p[s.id]).map(h=>({date:h.date,sub:h.sub,st:h.p[s.id]}))});
// teacher vault holds everything; each student gets only their own record, under their own password
async function save(){const U={};for(const s of S)if(s.auth){const k=await crypto.subtle.importKey('raw',new Uint8Array(s.auth.key),'AES-GCM',false,['encrypt']);U[s.id]={salt:s.auth.salt,...await seal(k,report(s))}}await io('V',{salt:SALT,...await seal(K,{S,H,C})});await io('U',U)}
async function newPin(s){s.pin=String(100000+crypto.getRandomValues(new Uint32Array(1))[0]%900000);await setAuth(s,s.pin)}
const pass=(id,label,num)=>`<input id="${id}" type="password" placeholder="${label}" autocomplete="off"${num?' inputmode="numeric"':''}>`;
function screen(html){$('n').hidden=true;$('lo').hidden=true;$('m').innerHTML=`<div class="card">${html}</div><p class="empty">🔒 Data stays encrypted on this phone</p>`}
async function login(role){const v=await io('V'),back='<button class="alt" data-l="role" data-r="">← Back</button>';
 if(!role)return screen(`<h3>Welcome! Who are you?</h3><button class="big" data-l="role" data-r="t">👩‍🏫 Teacher Login</button><button class="big alt" data-l="role" data-r="s">🎓 Student Login</button>`);
 if(role==='s')return screen(v?`<h3>🎓 Student Login</h3><input id="lr" placeholder="Roll number">${pass('lp','6-digit PIN',1)}<button data-l="in" data-r="s">Log in</button><small>Ask your teacher for your PIN.</small>${back}`:`<h3>🎓 Student Login</h3><p>Your teacher has to set up the app first.</p>${back}`);
 if(v)return screen(`<h3>👩‍🏫 Teacher Login</h3>${pass('lp','Password')}<button data-l="in" data-r="t">Log in</button>${back}`);
 const old=await io('C');screen(`<h3>👩‍🏫 Create teacher password</h3><small>Only needed the first time.</small>${old?.pin?pass('op','Current app PIN'):''}${pass('p1','New password (6+ characters)')}${pass('p2','Repeat password')}<button data-l="setup">Create and continue</button><small>If forgotten, the data cannot be recovered.</small>${back}`)}
const enter=()=>{$('n').hidden=false;$('lo').hidden=false;tab='Home';last=Date.now();draw()};
function studentView(){$('lo').hidden=false;const n=me.r.filter(x=>x.st==='P').length,p=me.r.length?Math.round(100*n/me.r.length):0,subs=[...new Set(me.r.map(x=>x.sub))];
 $('m').innerHTML=`<div class="card"><h3>${esc(me.name)} · Roll ${esc(me.id)}</h3><div class="ring" style="background:conic-gradient(var(--ok) ${p}%,var(--no) 0)"><b>${p}%</b></div><p class="empty">${n} of ${me.r.length} sessions present${me.r.length&&p<75?' · below 75%':''}</p></div>
 <div class="card"><h3>Subject wise</h3>${subs.map(s=>{const a=me.r.filter(x=>x.sub===s),v=Math.round(100*a.filter(x=>x.st==='P').length/a.length);return `<div class="row"><div>${esc(s)} <small>${v}%</small>${bar(v)}</div></div>`}).join('')||'<div class="empty">No records yet.</div>'}</div>
 <div class="card"><h3>History</h3>${me.r.map(x=>`<div class="row"><div>${esc(x.date)}<br><small>${esc(x.sub)}</small></div><b>${x.st==='P'?'✅ Present':'❌ Absent'}</b></div>`).reverse().join('')}<button data-l="mycsv">⬇ Download my record</button><button class="alt" data-l="out">Log out</button></div>`}
async function act(b){const a=b.dataset.l,v=id=>$(id)?.value||'';
 if(a==='out')return location.reload();
 if(a==='role')return login(b.dataset.r);
 if(a==='setup'){const old=await io('C');if(old?.pin&&await hash(v('op'))!==old.pin)return say('Wrong app PIN');if(!strong(v('p1')))return;if(v('p1')!==v('p2'))return say('Passwords do not match');
  SALT=rnd(16);K=await derive(v('p1'),SALT);S=await io('S')||[];H=await io('H')||[];C={t:old?.t||.45};await save();for(const k of ['S','H','C'])await io(k,null);return enter()}
 if(a==='in'){const wait=+localStorage.lock-Date.now();if(wait>0)return say(`Too many attempts. Wait ${Math.ceil(wait/1000)} s`);
  try{if(b.dataset.r==='t'){const x=await io('V'),k=await derive(v('lp'),x.salt),d=await unseal(k,x);K=k;SALT=x.salt;({S,H,C}=d)}
   else{const U=await io('U')||{},id=v('lr').trim();if(!Object.hasOwn(U,id))throw 0;me=await unseal(await derive(v('lp'),U[id].salt),U[id])}}
  catch{localStorage.fails=+(localStorage.fails||0)+1;if(+localStorage.fails>=5){localStorage.lock=Date.now()+60000;localStorage.fails=0}return say('Wrong login details')}
  localStorage.fails=0;last=Date.now();return me?studentView():enter()}
 if(a==='mycsv')return dl('my-attendance.csv','\ufeffDate,Subject,Status\n'+me.r.map(x=>`${x.date},"${x.sub.replace(/^[=+\-@]/,"'$&").replace(/"/g,'""')}",${x.st}`).join('\n'));
 if(a==='sp'){const s=S.find(x=>x.id===b.dataset.i);if(!s.pin){await newPin(s);await save()}return alert(`${s.name}\nRoll: ${s.id}\nPIN: ${s.pin}`)}
 if(a==='pw'){if(!strong(v('np')))return;K=await derive(v('np'),SALT=rnd(16));await save();say('Password changed')}
 if(a==='bak'){const x=await io('V');dl('faceattend-backup.json',JSON.stringify({salt:b64(x.salt),iv:b64(x.iv),data:b64(x.data)}))}}
async function restore(file){const x=JSON.parse(await file.text()),p=prompt('Password of this backup');if(!p)return;const salt=un(x.salt),k=await derive(p,salt),d=await unseal(k,{iv:un(x.iv),data:un(x.data)});K=k;SALT=salt;({S,H,C}=d);await save();draw();say('Backup restored')}
document.addEventListener('click',e=>{const b=e.target.closest('[data-l]');if(b)act(b).catch(x=>say('Error: '+x.message))});
for(const t of ['click','input','change'])document.addEventListener(t,()=>last=Date.now(),true);
setInterval(()=>{if((K||me)&&Date.now()-last>3e5)location.reload()},15000);
(async()=>{await login();navigator.serviceWorker?.register('sw.js');
 try{for(const n of ['ssdMobilenetv1','faceLandmark68Net','faceRecognitionNet'])await faceapi.nets[n].loadFromUri(M);ready=true;$('st').textContent='● Ready'}catch{$('st').textContent='Offline';say('Models could not load. Connect to internet once and reopen.')}})();
document.addEventListener('keydown',e=>{if(e.key==='Enter')document.querySelector('[data-l=in],[data-l=setup]')?.click()});
