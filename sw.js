/* ============================================================
 * sw.js - Service Worker（课程笔记站点）
 *
 * 策略说明:
 *   1. 应用骨架（index.html / JS / CSS / 图标 / manifest）
 *      → Stale While Revalidate：先给缓存保证秒开，后台更新
 *   2. 数据与课件（data/courses.json + notes/**）
 *      → Network First：优先拿最新，联网失败才回退缓存（保证离线可读）
 *   3. 图片资源
 *      → Cache First：图片基本不变，缓存优先
 *
 * 版本号: 改动本文件或缓存策略时递增 VERSION，
 *         用户下次打开站点会自动清理旧缓存。
 * ============================================================ */

const VERSION = 'v1';
const SHELL_CACHE = `course-shell-${VERSION}`;
const DATA_CACHE = `course-data-${VERSION}`;
const IMG_CACHE = `course-img-${VERSION}`;

const ALL_CACHES = [SHELL_CACHE, DATA_CACHE, IMG_CACHE];

/* 应用骨架：安装时预缓存，保证首次离线也能打开首页 */
const PRECACHE_URLS = [
  './',
  './index.html',
  './manifest.webmanifest',
  './assets/style.css',
  './assets/highlight-theme.css',
  './assets/marked.min.js',
  './assets/highlight.min.js',
  './data/courses.json',
  './icons/icon-192.png',
  './icons/icon-512.png',
];

/* ---------- 安装：预缓存骨架 ---------- */
self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(SHELL_CACHE)
      .then(cache => cache.addAll(PRECACHE_URLS))
      .then(() => self.skipWaiting())   // 立即激活，不等旧 SW 释放
      .catch(err => console.warn('[SW] 预缓存部分失败:', err))
  );
});

/* ---------- 激活：清理旧版本缓存 ---------- */
self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(
        keys
          .filter(k => ALL_CACHES.includes(k) === false && k.startsWith('course-'))
          .map(k => caches.delete(k))
      ))
      .then(() => self.clients.claim())  // 立即接管所有页面
  );
});

/* ---------- 工具函数 ---------- */

/** Stale While Revalidate：立即返回缓存，同时后台刷新 */
async function staleWhileRevalidate(request, cacheName) {
  const cache = await caches.open(cacheName);
  const cached = await cache.match(request);

  // 后台更新（不阻塞返回）
  const networkPromise = fetch(request)
    .then(res => {
      if (res && res.ok) cache.put(request, res.clone());
      return res;
    })
    .catch(() => null);

  // 有缓存就立即给，没有就等网络
  return cached || (await networkPromise) || new Response('离线且无缓存', { status: 504 });
}

/** Network First：优先网络，失败回退缓存 */
async function networkFirst(request, cacheName) {
  const cache = await caches.open(cacheName);
  try {
    const res = await fetch(request);
    if (res && res.ok) cache.put(request, res.clone());
    return res;
  } catch (err) {
    const cached = await cache.match(request);
    if (cached) return cached;
    // 课件请求失败时返回可读提示（而非原始错误页）
    return new Response(
      '离线且该课件尚未缓存，请联网后重新打开。',
      { status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8' } }
    );
  }
}

/** Cache First：缓存优先，未命中再联网 */
async function cacheFirst(request, cacheName) {
  const cache = await caches.open(cacheName);
  const cached = await cache.match(request);
  if (cached) return cached;
  try {
    const res = await fetch(request);
    if (res && res.ok) cache.put(request, res.clone());
    return res;
  } catch (err) {
    return new Response('', { status: 504 });
  }
}

/* ---------- 拦截请求 ---------- */
self.addEventListener('fetch', event => {
  const { request } = event;

  // 只处理 GET，且只处理同源请求
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  const path = url.pathname;

  // 1) 图片：Cache First
  if (/\.(png|jpe?g|gif|webp|svg|ico)$/i.test(path)) {
    event.respondWith(cacheFirst(request, IMG_CACHE));
    return;
  }

  // 2) 数据与课件：Network First（保证内容最新，断网可读）
  if (path.includes('/notes/') || path.includes('/data/')) {
    event.respondWith(networkFirst(request, DATA_CACHE));
    return;
  }

  // 3) 应用骨架（HTML/JS/CSS/manifest/图标）：Stale While Revalidate
  event.respondWith(staleWhileRevalidate(request, SHELL_CACHE));
});

/* ---------- 消息：支持手动触发更新 ---------- */
self.addEventListener('message', event => {
  if (event.data === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});
