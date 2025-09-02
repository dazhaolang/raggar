/**
 * API服务层
 */

import axios from 'axios'

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000'

// 创建axios实例
const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json',
  },
})

// 请求拦截器
apiClient.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('auth-token')
    if (token) {
      config.headers.Authorization = `Bearer ${token}`
    }
    return config
  },
  (error) => Promise.reject(error)
)

// 响应拦截器
apiClient.interceptors.response.use(
  (response) => response.data,
  (error) => {
    if (error.response?.status === 401) {
      // 清除认证信息并重定向到登录页
      localStorage.removeItem('auth-token')
      window.location.href = '/auth/login'
    }
    return Promise.reject(error)
  }
)

// 认证API
export const authAPI = {
  login: (credentials: { email: string; password: string }) =>
    apiClient.post('/api/auth/login', credentials),
  
  register: (userData: any) =>
    apiClient.post('/api/auth/register', userData),
  
  getCurrentUser: () =>
    apiClient.get('/api/auth/me'),
  
  logout: () =>
    apiClient.post('/api/auth/logout'),
  
  setAuthToken: (token: string | null) => {
    if (token) {
      localStorage.setItem('auth-token', token)
      apiClient.defaults.headers.common['Authorization'] = `Bearer ${token}`
    } else {
      localStorage.removeItem('auth-token')
      delete apiClient.defaults.headers.common['Authorization']
    }
  }
}

// 用户API
export const userAPI = {
  getProfile: () =>
    apiClient.get('/api/user/profile'),
  
  updateProfile: (userData: any) =>
    apiClient.put('/api/user/profile', userData),
  
  updatePassword: (passwordData: any) =>
    apiClient.put('/api/user/password', passwordData),
  
  getUsageStatistics: () =>
    apiClient.get('/api/user/usage-statistics'),
  
  upgradeMembership: (upgradeData: any) =>
    apiClient.post('/api/user/upgrade-membership', upgradeData)
}

// 项目API
export const projectAPI = {
  create: (projectData: any) =>
    apiClient.post('/api/project/create', projectData),
  
  list: () =>
    apiClient.get('/api/project/list'),
  
  get: (projectId: number) =>
    apiClient.get(`/api/project/${projectId}`),
  
  determineDirection: (requestData: any) =>
    apiClient.post('/api/project/determine-direction', requestData),
  
  uploadFiles: (projectId: number, files: FormData) =>
    apiClient.post(`/api/project/${projectId}/upload-files`, files, {
      headers: { 'Content-Type': 'multipart/form-data' }
    }),
  
  getTasks: (projectId: number) =>
    apiClient.get(`/api/project/${projectId}/tasks`)
}

// 文献API
export const literatureAPI = {
  startCollection: (collectionData: any) =>
    apiClient.post('/api/literature/collect', collectionData),
  
  getProjectLiterature: (projectId: number, page: number = 1, pageSize: number = 20) =>
    apiClient.get(`/api/literature/project/${projectId}?page=${page}&page_size=${pageSize}`),
  
  startProcessing: (projectId: number) =>
    apiClient.post(`/api/literature/project/${projectId}/start-processing`),
  
  getLiteratureSegments: (literatureId: number) =>
    apiClient.get(`/api/literature/${literatureId}/segments`),
  
  getStatistics: (projectId: number) =>
    apiClient.get(`/api/literature/project/${projectId}/statistics`)
}

// 分析API
export const analysisAPI = {
  askQuestion: (questionData: any) =>
    apiClient.post('/api/analysis/ask-question', questionData),
  
  generateExperience: (experienceData: any) =>
    apiClient.post('/api/analysis/generate-experience', experienceData),
  
  generateMainExperience: (projectId: number, researchDomain: string) =>
    apiClient.post(`/api/analysis/generate-main-experience?project_id=${projectId}&research_domain=${encodeURIComponent(researchDomain)}`),
  
  generateIdeas: (ideaData: any) =>
    apiClient.post('/api/analysis/generate-ideas', ideaData),
  
  getExperienceBooks: (projectId: number) =>
    apiClient.get(`/api/analysis/project/${projectId}/experience-books`),
  
  getExperienceBookDetail: (bookId: number) =>
    apiClient.get(`/api/analysis/experience-book/${bookId}`),
  
  getMainExperience: (projectId: number) =>
    apiClient.get(`/api/analysis/project/${projectId}/main-experience`)
}

// 任务API
export const taskAPI = {
  getTask: (taskId: number) =>
    apiClient.get(`/api/task/${taskId}`),
  
  getTaskProgress: (taskId: number) =>
    apiClient.get(`/api/task/${taskId}/progress`)
}

export default apiClient