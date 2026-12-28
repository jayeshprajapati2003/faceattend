const B='https://cdn.jsdelivr.net/npm/@vladmandic/face-api@1.7.15/';
const F=['./','index.html','app.js','auth.js','manifest.json','icon.png',B+'dist/face-api.js',...['ssd_mobilenetv1','face_landmark_68','face_recognition'].flatMap(n=>[B+'model/'+n+'_model-weights_manifest.json',B+'model/'+n+'_model.bin'])];
self.oninstall=e=>e.waitUntil(caches.open('fa3').then(c=>c.addAll(F.map(u=>new Request(u,{cache:'reload'})))).then(()=>skipWaiting()));
self.onactivate=e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>n!=='fa3').map(n=>caches.delete(n)))).then(()=>clients.claim()));
self.onfetch=e=>e.respondWith(caches.match(e.request,{ignoreSearch:true}).then(r=>r||fetch(e.request)));
