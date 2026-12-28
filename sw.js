const B='https://cdn.jsdelivr.net/npm/@vladmandic/face-api@1.7.15/';
const F=['./','index.html','app.js','manifest.json','icon.png',B+'dist/face-api.js',...['ssd_mobilenetv1','face_landmark_68','face_recognition'].flatMap(n=>[B+'model/'+n+'_model-weights_manifest.json',B+'model/'+n+'_model.bin'])];
self.oninstall=e=>e.waitUntil(caches.open('fa1').then(c=>c.addAll(F)).then(()=>skipWaiting()));
self.onactivate=e=>e.waitUntil(clients.claim());
self.onfetch=e=>e.respondWith(caches.match(e.request,{ignoreSearch:true}).then(r=>r||fetch(e.request)));
