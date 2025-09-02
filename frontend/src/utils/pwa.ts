/**
 * PWA工具函数
 */

// 注册Service Worker
export const registerServiceWorker = async (): Promise<boolean> => {
  if ('serviceWorker' in navigator) {
    try {
      const registration = await navigator.serviceWorker.register('/sw.js', {
        scope: '/'
      })
      
      console.log('Service Worker registered successfully:', registration)
      
      // 监听更新
      registration.addEventListener('updatefound', () => {
        const newWorker = registration.installing
        if (newWorker) {
          newWorker.addEventListener('statechange', () => {
            if (newWorker.state === 'installed' && navigator.serviceWorker.controller) {
              // 新版本可用
              showUpdateNotification()
            }
          })
        }
      })
      
      return true
    } catch (error) {
      console.error('Service Worker registration failed:', error)
      return false
    }
  }
  
  console.log('Service Worker not supported')
  return false
}

// 显示更新通知
const showUpdateNotification = () => {
  if (window.confirm('发现新版本，是否立即更新？')) {
    window.location.reload()
  }
}

// 检查PWA安装状态
export const checkPWAInstallStatus = (): {
  isInstallable: boolean
  isInstalled: boolean
  isStandalone: boolean
} => {
  const isStandalone = window.matchMedia('(display-mode: standalone)').matches ||
                      (window.navigator as any).standalone ||
                      document.referrer.includes('android-app://')
  
  const isInstalled = isStandalone || 
                     localStorage.getItem('pwa-installed') === 'true'
  
  return {
    isInstallable: 'beforeinstallprompt' in window,
    isInstalled,
    isStandalone
  }
}

// PWA安装提示
export class PWAInstallPrompt {
  private deferredPrompt: any = null
  private isInstalled = false

  constructor() {
    this.setupEventListeners()
  }

  private setupEventListeners() {
    // 监听安装提示事件
    window.addEventListener('beforeinstallprompt', (e) => {
      console.log('PWA install prompt available')
      e.preventDefault()
      this.deferredPrompt = e
    })

    // 监听安装完成事件
    window.addEventListener('appinstalled', () => {
      console.log('PWA installed successfully')
      this.isInstalled = true
      localStorage.setItem('pwa-installed', 'true')
      this.deferredPrompt = null
    })
  }

  // 显示安装提示
  async showInstallPrompt(): Promise<boolean> {
    if (!this.deferredPrompt) {
      return false
    }

    try {
      this.deferredPrompt.prompt()
      const { outcome } = await this.deferredPrompt.userChoice
      
      console.log('PWA install outcome:', outcome)
      
      if (outcome === 'accepted') {
        this.isInstalled = true
        localStorage.setItem('pwa-installed', 'true')
      }
      
      this.deferredPrompt = null
      return outcome === 'accepted'
    } catch (error) {
      console.error('PWA install prompt failed:', error)
      return false
    }
  }

  // 检查是否可以安装
  canInstall(): boolean {
    return !!this.deferredPrompt && !this.isInstalled
  }

  // 检查是否已安装
  isAppInstalled(): boolean {
    return this.isInstalled || checkPWAInstallStatus().isInstalled
  }
}

// 离线状态检测
export class OfflineDetector {
  private callbacks: Array<(isOnline: boolean) => void> = []

  constructor() {
    this.setupEventListeners()
  }

  private setupEventListeners() {
    window.addEventListener('online', () => {
      console.log('Network connection restored')
      this.notifyCallbacks(true)
    })

    window.addEventListener('offline', () => {
      console.log('Network connection lost')
      this.notifyCallbacks(false)
    })
  }

  private notifyCallbacks(isOnline: boolean) {
    this.callbacks.forEach(callback => callback(isOnline))
  }

  // 添加状态变化监听器
  onStatusChange(callback: (isOnline: boolean) => void) {
    this.callbacks.push(callback)
    
    // 返回取消监听的函数
    return () => {
      const index = this.callbacks.indexOf(callback)
      if (index > -1) {
        this.callbacks.splice(index, 1)
      }
    }
  }

  // 获取当前网络状态
  isOnline(): boolean {
    return navigator.onLine
  }
}

// 推送通知管理
export class PushNotificationManager {
  private registration: ServiceWorkerRegistration | null = null

  constructor(registration?: ServiceWorkerRegistration) {
    this.registration = registration || null
  }

  // 请求通知权限
  async requestPermission(): Promise<boolean> {
    if (!('Notification' in window)) {
      console.log('This browser does not support notifications')
      return false
    }

    if (Notification.permission === 'granted') {
      return true
    }

    if (Notification.permission === 'denied') {
      return false
    }

    const permission = await Notification.requestPermission()
    return permission === 'granted'
  }

  // 订阅推送通知
  async subscribeToPush(): Promise<PushSubscription | null> {
    if (!this.registration) {
      console.error('Service Worker not registered')
      return null
    }

    try {
      const subscription = await this.registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: this.urlBase64ToUint8Array(
          // 这里应该是您的VAPID公钥
          'BEl62iUYgUivxIkv69yViEuiBIa40HI8YlOu_RgZbJSzrqWH3SjOjRqVLKP1nRWo1qzZE9QjOxLFyFZO_8MoJOQ'
        )
      })

      console.log('Push subscription successful:', subscription)
      return subscription
    } catch (error) {
      console.error('Failed to subscribe to push notifications:', error)
      return null
    }
  }

  // 显示本地通知
  showLocalNotification(title: string, options?: NotificationOptions) {
    if (Notification.permission === 'granted') {
      new Notification(title, {
        icon: '/icons/icon-192x192.png',
        badge: '/icons/icon-72x72.png',
        ...options
      })
    }
  }

  private urlBase64ToUint8Array(base64String: string): Uint8Array {
    const padding = '='.repeat((4 - base64String.length % 4) % 4)
    const base64 = (base64String + padding)
      .replace(/-/g, '+')
      .replace(/_/g, '/')

    const rawData = window.atob(base64)
    const outputArray = new Uint8Array(rawData.length)

    for (let i = 0; i < rawData.length; ++i) {
      outputArray[i] = rawData.charCodeAt(i)
    }
    return outputArray
  }
}

// 初始化PWA功能
export const initializePWA = async () => {
  console.log('Initializing PWA features...')
  
  // 注册Service Worker
  const swRegistered = await registerServiceWorker()
  
  // 初始化离线检测
  const offlineDetector = new OfflineDetector()
  
  // 初始化推送通知
  const registration = await navigator.serviceWorker.ready
  const pushManager = new PushNotificationManager(registration)
  
  // 初始化安装提示
  const installPrompt = new PWAInstallPrompt()
  
  return {
    swRegistered,
    offlineDetector,
    pushManager,
    installPrompt
  }
}