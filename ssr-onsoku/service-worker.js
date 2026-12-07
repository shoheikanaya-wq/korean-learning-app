// 古いSSR温測のコピーを片づけるための後始末。保存データを消して登録を外し、新しい場所へ移す
self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil((async()=>{const ks=await caches.keys();await Promise.all(ks.filter(k=>k.startsWith('ssr-onsoku-')).map(k=>caches.delete(k)));await self.registration.unregister();const cs=await self.clients.matchAll({type:'window'});cs.forEach(c=>c.navigate('https://shoheikanaya-wq.github.io/ssr-temperature-app-public/'))})()));
