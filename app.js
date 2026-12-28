const M='https://cdn.jsdelivr.net/npm/@vladmandic/face-api@1.7.15/model/';
let S=[],H=[],C={t:0.45,pin:''},ready=false,cur=null,tab='Take';
const $=id=>document.getElementById(id),esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const say=t=>{$('msg').textContent=t;$('msg').hidden=!t};
const db=new Promise((ok,no)=>{const r=indexedDB.open('fa',1);r.onupgradeneeded=()=>r.result.createObjectStore('kv');r.onsuccess=()=>ok(r.result);r.onerror=no});
const io=async(k,v)=>{const d=await db;return new Promise((ok,no)=>{const t=d.transaction('kv',v===undefined?'readonly':'readwrite'),s=t.objectStore('kv'),r=v===undefined?s.get(k):s.put(v,k);t.oncomplete=()=>ok(r.result);t.onerror=no})};
const save=async()=>{await io('S',S);await io('H',H);await io('C',C)};
const hash=async p=>[...new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(p)))].join('.');
const today=()=>{const d=new Date();return new Date(d-d.getTimezoneOffset()*6e4).toISOString().slice(0,10)};
async function canvasOf(f){const b=await createImageBitmap(f,{imageOrientation:'from-image'}),k=Math.min(1,2000/Math.max(b.width,b.height)),c=document.createElement('canvas');c.width=b.width*k;c.height=b.height*k;c.getContext('2d').drawImage(b,0,0,c.width,c.height);return c}
const find=c=>faceapi.detectAllFaces(c,new faceapi.SsdMobilenetv1Options({minConfidence:0.5})).withFaceLandmarks().withFaceDescriptors();
const iou=(a,b)=>{const w=Math.max(0,Math.min(a.x+a.width,b.x+b.width)-Math.max(a.x,b.x)),h=Math.max(0,Math.min(a.y+a.height,b.y+b.height)-Math.max(a.y,b.y));return w*h/Math.min(a.width*a.height,b.width*b.height)};
// full photo + 4 overlapping tiles, so small faces at the back are found
async function faces(c){const out=[],W=c.width,H_=c.height;
 for(const [x,y,w,h] of [[0,0,1,1],[0,0,.6,.6],[.4,0,.6,.6],[0,.4,.6,.6],[.4,.4,.6,.6]]){
  const t=document.createElement('canvas');t.width=w*W;t.height=h*H_;t.getContext('2d').drawImage(c,x*W,y*H_,t.width,t.height,0,0,t.width,t.height);
  for(const f of await find(t)){const b=f.detection.box,box={x:b.x+x*W,y:b.y+y*H_,width:b.width,height:b.height};if(!out.some(o=>iou(o.box,box)>.5))out.push({box,d:f.descriptor})}}
 return out}
// closest pairs first; one student can match only one face
function match(fs){const p=[];fs.forEach((f,i)=>S.forEach(s=>{const d=Math.min(...s.d.map(v=>faceapi.euclideanDistance(f.d,v)));if(d<=C.t)p.push([d,i,s.id])}));
 const F={},used=new Set();p.sort((a,b)=>a[0]-b[0]).forEach(([d,i,id])=>{if(!F[i]&&!used.has(id)){F[i]=id;used.add(id)}});return F}
async function enroll(files){const name=$('nm').value.trim(),id=$('rl').value.trim();if(!name||!id)return say('Enter name and roll number first');if(!ready)return say('Models are still loading');
 const old=S.find(s=>s.id===id);if(old&&old.name!==name)return say('This roll number belongs to '+old.name);
 const s=old||{id,name,d:[],img:''};let n=0;say('Reading photos…');
 for(const f of files){const c=await canvasOf(f),r=await find(c);if(r.length!==1)continue;const b=r[0].detection.box,t=document.createElement('canvas');t.width=t.height=96;t.getContext('2d').drawImage(c,b.x,b.y,b.width,b.height,0,0,96,96);s.img=s.img||t.toDataURL('image/jpeg');s.d.push(Array.from(r[0].descriptor));n++}
 if(!n)return say('Not saved: each photo must show exactly one clear face');if(!old)S.push(s);await save();draw();say(`${name}: ${n} photo(s) saved, ${s.d.length} total`)}
async function take(files){if(!ready)return say('Models are still loading');if(!S.length)return say('Add students first');
 const sub=$('sb').value.trim()||'General',date=$('dt').value||today();cur={sub,date,p:{},pics:[]};S.forEach(s=>cur.p[s.id]='A');let n=0;
 for(const f of files){say('Scanning photo… please wait');const c=await canvasOf(f),fs=await faces(c),F=match(fs),g=c.getContext('2d');n+=fs.length;g.lineWidth=c.width/300;g.font=`bold ${c.width/55}px sans-serif`;
  fs.forEach((x,i)=>{const s=S.find(v=>v.id===F[i]),b=x.box;if(s)cur.p[s.id]='P';g.strokeStyle=g.fillStyle=s?'#22c55e':'#ef4444';g.strokeRect(b.x,b.y,b.width,b.height);g.fillText(s?s.name:'Unknown',b.x,b.y-6)});cur.pics.push(c)}
 draw();say(n?`${n} face detections. Check the list, correct if needed, then save.`:'No face found. Use a brighter, sharper photo.')}
function csv(){const q=v=>'"'+String(v).replace(/^[=+\-@]/,"'$&").replace(/"/g,'""')+'"';const rows=[['Roll','Name',...H.map(h=>h.date+' '+h.sub),'Present %']];
 S.forEach(s=>rows.push([s.id,s.name,...H.map(h=>h.p[s.id]||'-'),pct(s.id)]));dl('attendance.csv','\ufeff'+rows.map(r=>r.map(q).join(',')).join('\n'))}
const pct=id=>{const a=H.filter(h=>h.p[id]);return a.length?Math.round(100*a.filter(h=>h.p[id]==='P').length/a.length):0};
const dl=(n,t)=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([t]));a.download=n;a.click()};
const list=()=>S.map(s=>`<div class="row"><img src="${esc(s.img)}" alt=""><span>${esc(s.id)} · ${esc(s.name)}</span><button class="${cur.p[s.id]||'A'}" data-a="flip" data-i="${esc(s.id)}">${cur.p[s.id]==='P'?'Present':'Absent'}</button></div>`).join('');
const file=(id,label,cam)=>`<label class="file${cam?'':' alt'}">${label}<input hidden type="file" accept="image/*" data-f="${id}" ${cam?'capture="environment"':'multiple'}></label>`;
function draw(){$('n').innerHTML=['Take','Students','History','Settings'].map(t=>`<button data-a="tab" data-i="${t}" class="${t===tab?'on':''}">${t}</button>`).join('');const m=$('m');
 if(tab==='Take'){m.innerHTML=`<div class="card"><input id="sb" placeholder="Subject" value="${esc(cur?.sub||'')}"><input id="dt" type="date" value="${cur?.date||today()}">${file('take','Take class photo',1)}${file('take','Choose from gallery (one or more)')}</div>`+(cur?`<div class="card" id="pv"></div><div class="card"><b>Present ${Object.values(cur.p).filter(v=>v==='P').length} / ${S.length}</b>${list()}<button data-a="keep">Save attendance</button></div>`:'');cur?.pics.forEach(c=>$('pv').append(c));if(cur&&!cur.pics.length)$('pv').remove()}
 else if(tab==='Students')m.innerHTML=`<div class="card"><input id="rl" placeholder="Roll number"><input id="nm" placeholder="Student name">${file('add','Take face photo',1)}${file('add','Choose 3–5 photos')}<small>Use the same roll number again to add more photos.</small></div><div class="card"><b>${S.length} students</b>${S.map(s=>`<div class="row"><img src="${esc(s.img)}" alt=""><span>${esc(s.id)} · ${esc(s.name)}<br><small>${s.d.length} photo(s) · ${pct(s.id)}% present</small></span><button class="red" data-a="del" data-i="${esc(s.id)}">Delete</button></div>`).join('')}</div>`;
 else if(tab==='History')m.innerHTML=`<div class="card"><button data-a="csv">Export CSV (Excel)</button>${H.map((h,i)=>`<div class="row"><span>${esc(h.date)} · ${esc(h.sub)}<br><small>${Object.values(h.p).filter(v=>v==='P').length} present</small></span><button class="alt" data-a="open" data-i="${i}">Edit</button><button class="red" data-a="rm" data-i="${i}">Delete</button></div>`).join('')||'<p>No records yet.</p>'}</div>`;
 else m.innerHTML=`<div class="card"><label>Match strictness: <b>${C.t}</b> (lower is stricter)<input type="range" min="0.35" max="0.6" step="0.01" value="${C.t}" data-f="tol"></label></div><div class="card"><input id="pn" type="password" inputmode="numeric" placeholder="New teacher PIN (empty = no lock)"><button data-a="pin">Set PIN</button></div><div class="card"><button data-a="bak">Backup data</button><label class="file alt">Restore backup<input hidden type="file" accept=".json" data-f="res"></label><button class="red" data-a="wipe">Delete all data</button></div>`}
document.onclick=async e=>{const b=e.target.closest('[data-a]');if(!b)return;const a=b.dataset.a,i=b.dataset.i;
 if(a==='tab'){tab=i;cur=null}
 if(a==='flip'){cur.p[i]=cur.p[i]==='P'?'A':'P'}
 if(a==='keep'){const k=H.findIndex(h=>h.date===cur.date&&h.sub===cur.sub);if(k>=0&&!confirm('Replace the saved record for this date and subject?'))return;const r={date:cur.date,sub:cur.sub,p:cur.p};k>=0?H[k]=r:H.push(r);await save();cur=null;say('Attendance saved')}
 if(a==='del'&&confirm('Delete this student?')){S=S.filter(s=>s.id!==i);await save()}
 if(a==='open'){cur={...H[i],p:{...H[i].p},pics:[]};tab='Take'}
 if(a==='rm'&&confirm('Delete this record?')){H.splice(i,1);await save()}
 if(a==='csv')return csv();if(a==='bak')return dl('faceattend-backup.json',JSON.stringify({S,H}));
 if(a==='pin'){C.pin=$('pn').value?await hash($('pn').value):'';await save();say('PIN updated')}
 if(a==='wipe'&&confirm('Delete ALL students and records?')){S=[];H=[];await save()}
 draw()};
document.onchange=async e=>{const t=e.target,k=t.dataset.f;if(!k)return;try{
 if(k==='tol'){C.t=+t.value;await save();draw()}else if(k==='res'){const d=JSON.parse(await t.files[0].text());if(!Array.isArray(d.S)||!Array.isArray(d.H))throw Error('Not a backup file');S=d.S;H=d.H;await save();draw();say('Backup restored')}
 else await(k==='add'?enroll:take)([...t.files])}catch(x){say('Error: '+x.message)}t.value=''};
(async()=>{S=await io('S')||[];H=await io('H')||[];C=await io('C')||C;
 if(C.pin){let p;do{p=prompt('Teacher PIN')}while(p===null||await hash(p)!==C.pin)}draw();
 navigator.serviceWorker?.register('sw.js');
 try{for(const n of ['ssdMobilenetv1','faceLandmark68Net','faceRecognitionNet'])await faceapi.nets[n].loadFromUri(M);ready=true;say('')}catch(x){say('Models could not load. Connect to internet once and reopen.')}})();
