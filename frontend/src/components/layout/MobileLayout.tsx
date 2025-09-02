/**
 * 移动端专用布局组件
 */

import React, { useState, useEffect } from 'react'
import { Outlet, Link, useLocation, useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Brain,
  Home,
  FolderOpen,
  BookOpen,
  BarChart3,
  User,
  Menu,
  X,
  Bell,
  Search,
  Plus
} from 'lucide-react'

import { Button } from '@/components/ui/button'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { useAuthStore } from '@/stores/authStore'

const MobileLayout: React.FC = () => {
  const [showBottomNav, setShowBottomNav] = useState(true)
  const [lastScrollY, setLastScrollY] = useState(0)
  const [showMenu, setShowMenu] = useState(false)
  
  const { user, logout } = useAuthStore()
  const location = useLocation()
  const navigate = useNavigate()

  // 滚动时隐藏/显示底部导航
  useEffect(() => {
    const handleScroll = () => {
      const currentScrollY = window.scrollY
      
      if (currentScrollY > lastScrollY && currentScrollY > 100) {
        setShowBottomNav(false)
      } else {
        setShowBottomNav(true)
      }
      
      setLastScrollY(currentScrollY)
    }

    window.addEventListener('scroll', handleScroll, { passive: true })
    return () => window.removeEventListener('scroll', handleScroll)
  }, [lastScrollY])

  const navigation = [
    { name: '首页', href: '/app/dashboard', icon: Home },
    { name: '项目', href: '/app/projects', icon: FolderOpen },
    { name: '文献', href: '/app/literature', icon: BookOpen },
    { name: '分析', href: '/app/analytics', icon: BarChart3 },
  ]

  const isActivePath = (path: string) => {
    return location.pathname === path || location.pathname.startsWith(path + '/')
  }

  const handleLogout = () => {
    logout()
    navigate('/auth/login')
  }

  return (
    <div className="min-h-screen bg-gray-50 pb-20">
      {/* 顶部导航栏 */}
      <header className="sticky top-0 z-40 bg-white border-b border-gray-200 shadow-sm">
        <div className="flex items-center justify-between h-14 px-4">
          <Link to="/app/dashboard" className="flex items-center space-x-2">
            <Brain className="h-6 w-6 text-primary" />
            <span className="text-lg font-bold text-gray-900">科研智能</span>
          </Link>
          
          <div className="flex items-center space-x-2">
            <Button variant="ghost" size="sm">
              <Search className="h-5 w-5" />
            </Button>
            
            <Button variant="ghost" size="sm">
              <Bell className="h-5 w-5" />
            </Button>
            
            <Button 
              variant="ghost" 
              size="sm"
              onClick={() => setShowMenu(true)}
            >
              <Menu className="h-5 w-5" />
            </Button>
          </div>
        </div>
      </header>

      {/* 主内容区域 */}
      <main className="p-4">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3 }}
        >
          <Outlet />
        </motion.div>
      </main>

      {/* 底部导航栏 */}
      <AnimatePresence>
        {showBottomNav && (
          <motion.nav
            initial={{ y: 100 }}
            animate={{ y: 0 }}
            exit={{ y: 100 }}
            transition={{ type: "spring", damping: 25, stiffness: 300 }}
            className="fixed bottom-0 left-0 right-0 z-40 bg-white border-t border-gray-200 shadow-lg"
          >
            <div className="grid grid-cols-4 h-16">
              {navigation.map((item) => (
                <Link
                  key={item.name}
                  to={item.href}
                  className={`
                    flex flex-col items-center justify-center space-y-1 transition-colors
                    ${isActivePath(item.href)
                      ? 'text-primary bg-primary/5'
                      : 'text-gray-600 hover:text-gray-900'
                    }
                  `}
                >
                  <item.icon className={`h-5 w-5 ${
                    isActivePath(item.href) ? 'text-primary' : 'text-gray-600'
                  }`} />
                  <span className="text-xs font-medium">{item.name}</span>
                  
                  {isActivePath(item.href) && (
                    <motion.div
                      layoutId="activeTab"
                      className="absolute bottom-0 left-1/2 transform -translate-x-1/2 w-1 h-1 bg-primary rounded-full"
                    />
                  )}
                </Link>
              ))}
            </div>
          </motion.nav>
        )}
      </AnimatePresence>

      {/* 浮动操作按钮 */}
      <motion.div
        animate={{
          scale: showBottomNav ? 1 : 0.8,
          y: showBottomNav ? 0 : 10
        }}
        className="fixed bottom-20 right-4 z-30"
      >
        <Button
          size="lg"
          className="rounded-full w-14 h-14 shadow-lg"
          onClick={() => navigate('/app/dashboard?action=create')}
        >
          <Plus className="h-6 w-6" />
        </Button>
      </motion.div>

      {/* 侧边菜单 */}
      <AnimatePresence>
        {showMenu && (
          <>
            {/* 遮罩 */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-50 bg-black bg-opacity-50"
              onClick={() => setShowMenu(false)}
            />
            
            {/* 菜单内容 */}
            <motion.div
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: "spring", damping: 25, stiffness: 300 }}
              className="fixed top-0 right-0 bottom-0 z-50 w-80 bg-white shadow-2xl"
            >
              <div className="flex flex-col h-full">
                {/* 菜单头部 */}
                <div className="flex items-center justify-between p-4 border-b">
                  <h3 className="text-lg font-semibold">菜单</h3>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setShowMenu(false)}
                  >
                    <X className="h-5 w-5" />
                  </Button>
                </div>

                {/* 用户信息 */}
                <div className="p-4 border-b">
                  <div className="flex items-center space-x-3">
                    <Avatar className="h-12 w-12">
                      <AvatarImage src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${user?.username}`} />
                      <AvatarFallback>
                        {user?.username?.charAt(0).toUpperCase()}
                      </AvatarFallback>
                    </Avatar>
                    
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-gray-900 truncate">
                        {user?.full_name || user?.username}
                      </p>
                      <p className="text-sm text-gray-500 truncate">
                        {user?.email}
                      </p>
                      <Badge className="mt-1 text-xs">
                        {user?.membership_type === 'free' ? '免费版' : 
                         user?.membership_type === 'premium' ? '专业版' : '企业版'}
                      </Badge>
                    </div>
                  </div>
                </div>

                {/* 菜单项 */}
                <nav className="flex-1 p-4">
                  <ul className="space-y-2">
                    {[
                      { name: '个人资料', href: '/app/profile', icon: User },
                      { name: '使用统计', href: '/app/usage', icon: BarChart3 },
                      { name: '设置', href: '/app/settings', icon: Menu },
                    ].map((item) => (
                      <li key={item.name}>
                        <Link
                          to={item.href}
                          className="flex items-center space-x-3 p-3 rounded-lg hover:bg-gray-100 transition-colors"
                          onClick={() => setShowMenu(false)}
                        >
                          <item.icon className="h-5 w-5 text-gray-600" />
                          <span className="font-medium text-gray-900">{item.name}</span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                </nav>

                {/* 菜单底部 */}
                <div className="p-4 border-t">
                  <Button
                    variant="outline"
                    className="w-full"
                    onClick={handleLogout}
                  >
                    退出登录
                  </Button>
                  
                  <div className="mt-3 text-center text-xs text-gray-500">
                    版本 1.0.0
                  </div>
                </div>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  )
}

export default MobileLayout