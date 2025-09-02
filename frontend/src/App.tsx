import React from 'react'
import { Routes, Route, Navigate } from 'react-router-dom'
import { Toaster } from '@/components/ui/toaster'
import { useAuthStore } from '@/stores/authStore'

// 页面组件
import LandingPage from '@/pages/LandingPage'
import LoginPage from '@/pages/LoginPage'
import RegisterPage from '@/pages/RegisterPage'
import DashboardPage from '@/pages/DashboardPage'
import ProjectPage from '@/pages/ProjectPage'
import LiteraturePage from '@/pages/LiteraturePage'
import AnalysisPage from '@/pages/AnalysisPage'
import ProfilePage from '@/pages/ProfilePage'
import ResearchDirectionPage from '@/pages/ResearchDirectionPage'
import ExperimentDesignPage from '@/pages/ExperimentDesignPage'

// 布局组件
import MainLayout from '@/components/layout/MainLayout'
import MobileLayout from '@/components/layout/MobileLayout'
import AuthLayout from '@/components/layout/AuthLayout'
import PWAInstallPrompt from '@/components/features/PWAInstallPrompt'
import OfflineIndicator from '@/components/features/OfflineIndicator'

// PWA工具
import { initializePWA } from '@/utils/pwa'
import { useResponsive } from '@/hooks/useResponsive'

function App() {
  const { isAuthenticated, isLoading } = useAuthStore()
  const { isMobile } = useResponsive()
  const [pwaFeatures, setPwaFeatures] = React.useState<any>(null)

  // 初始化PWA功能
  React.useEffect(() => {
    initializePWA().then(setPwaFeatures)
  }, [])

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-primary"></div>
      </div>
    )
  }

  // 选择布局组件
  const LayoutComponent = isMobile ? MobileLayout : MainLayout

  return (
    <>
      <Routes>
        {/* 公共路由 */}
        <Route path="/" element={<LandingPage />} />
        
        {/* 认证路由 */}
        <Route path="/auth" element={<AuthLayout />}>
          <Route path="login" element={<LoginPage />} />
          <Route path="register" element={<RegisterPage />} />
        </Route>
        
        {/* 受保护的路由 */}
        {isAuthenticated ? (
          <Route path="/app" element={<LayoutComponent />}>
            <Route index element={<DashboardPage />} />
            <Route path="dashboard" element={<DashboardPage />} />
            <Route path="research-direction" element={<ResearchDirectionPage />} />
            <Route path="project/:projectId" element={<ProjectPage />} />
            <Route path="project/:projectId/literature" element={<LiteraturePage />} />
            <Route path="project/:projectId/analysis" element={<AnalysisPage />} />
            <Route path="project/:projectId/experiment-design" element={<ExperimentDesignPage />} />
            <Route path="profile" element={<ProfilePage />} />
          </Route>
        ) : (
          <Route path="/app/*" element={<Navigate to="/auth/login" replace />} />
        )}
        
        {/* 404重定向 */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      
      {/* PWA功能组件 */}
      {pwaFeatures && (
        <>
          <PWAInstallPrompt installPrompt={pwaFeatures.installPrompt} />
          <OfflineIndicator offlineDetector={pwaFeatures.offlineDetector} />
        </>
      )}
      
      <Toaster />
    </>
  )
}

export default App