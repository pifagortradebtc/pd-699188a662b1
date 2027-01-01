/* До 24.12.2026 книга лежала на сайте под паролем, и расшифровывал её воркер с этим адресом. Пароля больше нет.
   Этот воркер приходит прежнему на смену только затем, чтобы снять себя и показать открытую книгу.
   Файл не удалять и не переносить: у родных в браузере ещё стоит прежний, он обновляется сам, пока адрес тот же. */
'use strict';
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil((async () => {
  const root = self.registration.scope, list = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
  await self.registration.unregister();
  for (const c of list) {   // фильм на первой странице не прерываем, перезагружаем только книгу и вход
    if (!c.url.startsWith(root + 'book/') && !c.url.startsWith(root + 'vhod/')) continue;
    const u = new URL(c.url); u.search = '?o';
    try { await c.navigate(u.href.replace(root + 'vhod/', root + 'book/')); } catch (err) { /* вкладка закрыта */ }
  }
})()));
