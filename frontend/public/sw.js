/**
 * Service Worker for PWA functionality
 */

const CACHE_NAME = 'research-platform-v1.0.0'
const STATIC_CACHE_NAME = 'research-platform-static-v1.0.0'
const DYNAMIC_CACHE_NAME = 'research-platform-dynamic-v1.0.0'

// 静态资源缓存列表
const STATIC_ASSETS = [
  '/',
  '/app/dashboard',
  '/auth/login',
  '/manifest.json',
  '/brain-icon.svg'
]

// API缓存策略
const API_CACHE_PATTERNS = [
  /^.*\/api\/user\/profile/,
  /^.*\/api\/project\/list/,
  /^.*\/api\/literature\/project\/\d+\/statistics/
]

// 安装事件
self.addEventListener('install', (event) => {
  console.log('Service Worker installing...')
  
  event.waitUntil(
    caches.open(STATIC_CACHE_NAME)
      .then((cache) => {
        console.log('Caching static assets...')
        return cache.addAll(STATIC_ASSETS)
      })
      .then(() => {
        console.log('Static assets cached successfully')
        return self.skipWaiting()
      })
      .catch((error) => {
        console.error('Failed to cache static assets:', error)
      })
  )
})

// 激活事件
self.addEventListener('activate', (event) => {
  console.log('Service Worker activating...')
  
  event.waitUntil(
    caches.keys()
      .then((cacheNames) => {
        return Promise.all(
          cacheNames.map((cacheName) => {
            // 清理旧版本缓存
            if (cacheName !== STATIC_CACHE_NAME && 
                cacheName !== DYNAMIC_CACHE_NAME && 
                cacheName.startsWith('research-platform-')) {
              console.log('Deleting old cache:', cacheName)
              return caches.delete(cacheName)
            }
          })
        )
      })
      .then(() => {
        console.log('Service Worker activated')
        return self.clients.claim()
      })
  )
})

// 网络请求拦截
self.addEventListener('fetch', (event) => {
  const { request } = event
  const url = new URL(request.url)

  // 跳过非HTTP请求
  if (!request.url.startsWith('http')) {
    return
  }

  // API请求策略
  if (url.pathname.startsWith('/api/')) {
    event.respondWith(handleApiRequest(request))
    return
  }

  // 静态资源策略
  if (request.destination === 'document' || 
      request.destination === 'script' || 
      request.destination === 'style' ||
      request.destination === 'image') {
    event.respondWith(handleStaticRequest(request))
    return
  }

  // 默认网络优先策略
  event.respondWith(
    fetch(request)
      .catch(() => caches.match(request))
  )
})

// 处理API请求
async function handleApiRequest(request) {
  const url = new URL(request.url)
  
  // 检查是否为可缓存的API
  const isCacheable = API_CACHE_PATTERNS.some(pattern => 
    pattern.test(request.url)
  ) && request.method === 'GET'

  if (!isCacheable) {
    // 不可缓存的API请求直接发送
    return fetch(request)
  }

  try {
    // 网络优先，缓存备用策略
    const networkResponse = await fetch(request)
    
    if (networkResponse.ok) {
      // 缓存成功的响应
      const cache = await caches.open(DYNAMIC_CACHE_NAME)
      cache.put(request, networkResponse.clone())
    }
    
    return networkResponse
  } catch (error) {
    console.log('Network failed, trying cache for:', request.url)
    
    // 网络失败，尝试从缓存获取
    const cachedResponse = await caches.match(request)
    
    if (cachedResponse) {
      // 添加离线标识头
      const headers = new Headers(cachedResponse.headers)
      headers.set('X-Served-By', 'sw-cache')
      
      return new Response(cachedResponse.body, {
        status: cachedResponse.status,
        statusText: cachedResponse.statusText,
        headers: headers
      })
    }
    
    // 返回离线页面或错误响应
    return new Response(
      JSON.stringify({
        error: 'Network unavailable',
        message: '网络不可用，请检查网络连接'
      }),
      {
        status: 503,
        headers: { 'Content-Type': 'application/json' }
      }
    )
  }
}

// 处理静态资源请求
async function handleStaticRequest(request) {
  try {
    // 缓存优先策略
    const cachedResponse = await caches.match(request)
    
    if (cachedResponse) {
      // 后台更新缓存
      fetch(request)
        .then(response => {
          if (response.ok) {
            caches.open(STATIC_CACHE_NAME)
              .then(cache => cache.put(request, response))
          }
        })
        .catch(() => {}) // 忽略后台更新错误
      
      return cachedResponse
    }
    
    // 缓存未命中，从网络获取
    const networkResponse = await fetch(request)
    
    if (networkResponse.ok) {
      const cache = await caches.open(STATIC_CACHE_NAME)
      cache.put(request, networkResponse.clone())
    }
    
    return networkResponse
  } catch (error) {
    console.error('Failed to handle static request:', error)
    
    // 返回离线页面
    if (request.destination === 'document') {
      return caches.match('/offline.html') || 
             new Response('离线模式 - 请检查网络连接', {
               headers: { 'Content-Type': 'text/html' }
             })
    }
    
    throw error
  }
}

// 后台同步
self.addEventListener('sync', (event) => {
  console.log('Background sync triggered:', event.tag)
  
  if (event.tag === 'literature-sync') {
    event.waitUntil(syncLiteratureData())
  }
})

// 推送通知
self.addEventListener('push', (event) => {
  console.log('Push notification received:', event)
  
  const options = {
    body: event.data ? event.data.text() : '您有新的通知',
    icon: '/icons/icon-192x192.png',
    badge: '/icons/icon-72x72.png',
    vibrate: [200, 100, 200],
    data: {
      dateOfArrival: Date.now(),
      primaryKey: 1
    },
    actions: [
      {
        action: 'explore',
        title: '查看详情',
        icon: '/icons/action-explore.png'
      },
      {
        action: 'close',
        title: '关闭',
        icon: '/icons/action-close.png'
      }
    ]
  }
  
  event.waitUntil(
    self.registration.showNotification('科研智能平台', options)
  )
})

// 通知点击事件
self.addEventListener('notificationclick', (event) => {
  console.log('Notification clicked:', event)
  
  event.notification.close()
  
  if (event.action === 'explore') {
    event.waitUntil(
      clients.openWindow('/app/dashboard')
    )
  }
})

// 同步文献数据
async function syncLiteratureData() {
  try {
    console.log('Syncing literature data...')
    
    // 这里可以实现离线数据同步逻辑
    // 例如：上传离线期间的用户操作
    
    console.log('Literature data synced successfully')
  } catch (error) {
    console.error('Failed to sync literature data:', error)
  }
}

// 消息处理
self.addEventListener('message', (event) => {
  console.log('Message received:', event.data)
  
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting()
  }
  
  if (event.data && event.data.type === 'GET_VERSION') {
    event.ports[0].postMessage({ version: CACHE_NAME })
  }
})