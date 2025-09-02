/**
 * 用户认证状态管理
 */

import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { authAPI } from '@/services/api'

interface User {
  id: number
  email: string
  username: string
  full_name?: string
  institution?: string
  research_field?: string
  membership_type: string
}

interface AuthState {
  user: User | null
  token: string | null
  isAuthenticated: boolean
  isLoading: boolean
  
  // Actions
  login: (email: string, password: string) => Promise<boolean>
  register: (userData: any) => Promise<boolean>
  logout: () => void
  updateUser: (userData: Partial<User>) => void
  checkAuth: () => Promise<void>
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      user: null,
      token: null,
      isAuthenticated: false,
      isLoading: true,
      
      login: async (email: string, password: string) => {
        try {
          const response = await authAPI.login({ email, password })
          
          if (response.access_token) {
            set({
              user: response.user_info,
              token: response.access_token,
              isAuthenticated: true,
              isLoading: false
            })
            
            // 设置API请求头
            authAPI.setAuthToken(response.access_token)
            
            return true
          }
          
          return false
        } catch (error) {
          console.error('登录失败:', error)
          set({ isLoading: false })
          return false
        }
      },
      
      register: async (userData: any) => {
        try {
          const response = await authAPI.register(userData)
          
          if (response.access_token) {
            set({
              user: response.user_info,
              token: response.access_token,
              isAuthenticated: true,
              isLoading: false
            })
            
            authAPI.setAuthToken(response.access_token)
            return true
          }
          
          return false
        } catch (error) {
          console.error('注册失败:', error)
          set({ isLoading: false })
          return false
        }
      },
      
      logout: () => {
        set({
          user: null,
          token: null,
          isAuthenticated: false,
          isLoading: false
        })
        
        authAPI.setAuthToken(null)
      },
      
      updateUser: (userData: Partial<User>) => {
        const currentUser = get().user
        if (currentUser) {
          set({
            user: { ...currentUser, ...userData }
          })
        }
      },
      
      checkAuth: async () => {
        const token = get().token
        
        if (!token) {
          set({ isLoading: false })
          return
        }
        
        try {
          authAPI.setAuthToken(token)
          const userInfo = await authAPI.getCurrentUser()
          
          set({
            user: userInfo,
            isAuthenticated: true,
            isLoading: false
          })
        } catch (error) {
          console.error('认证检查失败:', error)
          set({
            user: null,
            token: null,
            isAuthenticated: false,
            isLoading: false
          })
        }
      }
    }),
    {
      name: 'auth-storage',
      partialize: (state) => ({
        token: state.token,
        user: state.user,
        isAuthenticated: state.isAuthenticated
      })
    }
  )
)

// 应用启动时检查认证状态
useAuthStore.getState().checkAuth()