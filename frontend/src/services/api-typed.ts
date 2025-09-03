/**
 * 类型安全的API服务层
 * 确保前后端接口完全一致
 */

import axios, { AxiosInstance, AxiosResponse } from 'axios'
import { 
  User, 
  UserMembership, 
  Project, 
  Literature, 
  LiteratureSegment,
  Task,
  TaskProgress,
  ExperienceBook,
  MainExperience,
  APIResponse,
  PaginationResponse,
  MembershipType
} from '@/types'
import { ErrorHandler } from '@/utils/errorHandling'
import { useToast } from '@/components/ui/use-toast'

// ============================================
// 请求/响应类型定义
// ============================================

// 认证相关
interface LoginRequest {
  email: string
  password: string
}

interface RegisterRequest {
  email: string
  username: string
  password: string
  full_name?: string
  institution?: string
  research_field?: string
}

interface TokenResponse {
  access_token: string
  token_type: string
  expires_in: number
  user_info: User
}

// 项目相关
interface ProjectCreateRequest {
  name: string
  description?: string
  research_direction?: string
  keywords: string[]
  research_categories?: string[]
  max_literature_count?: number
}

interface ProjectUpdateRequest {
  name?: string
  description?: string
  research_direction?: string
  keywords?: string[]
  status?: 'active' | 'completed' | 'archived'
}

// 文献相关
interface LiteratureCreateRequest {
  title: string
  authors: string[]
  abstract?: string
  keywords?: string[]
  journal?: string
  publication_year?: number
  volume?: string
  issue?: string
  pages?: string
  doi?: string
  source_url?: string
  pdf_url?: string
  project_id: number
}

interface LiteratureSearchRequest {
  query: string
  project_id?: number
  filters?: Record<string, any>
  sort_by?: string
  sort_order?: 'asc' | 'desc'
  page?: number
  page_size?: number
  search_mode?: 'keyword' | 'semantic' | 'hybrid'
}

interface LiteratureCollectionRequest {
  project_id: number
  keywords: string[]
  max_count?: number
  sources?: string[]
  enable_ai_screening?: boolean
  quality_threshold?: number
}

// 分析相关
interface QuestionRequest {
  project_id: number
  question: string
  use_main_experience?: boolean
  context?: Record<string, any>
}

interface QuestionResponse {
  answer: string
  confidence: number
  sources_used: {
    main_experience: boolean
    literature_segments: number
    rag_search?: boolean
  }
  suggestions: string[]
  reasoning?: string
}

// ============================================
// API客户端类
// ============================================

class TypedAPIClient {
  private client: AxiosInstance
  private toast: any

  constructor() {
    this.client = axios.create({
      baseURL: import.meta.env.VITE_API_URL || 'http://localhost:8000',
      timeout: 30000,
      headers: {
        'Content-Type': 'application/json',
      },
    })

    this.setupInterceptors()
  }

  private setupInterceptors() {
    // 请求拦截器
    this.client.interceptors.request.use(
      (config) => {
        const token = localStorage.getItem('auth-token')
        if (token) {
          config.headers.Authorization = `Bearer ${token}`
        }
        
        // 添加请求ID用于追踪
        config.headers['X-Request-ID'] = `req_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
        
        return config
      },
      (error) => {
        console.error('API请求配置错误:', error)
        return Promise.reject(error)
      }
    )

    // 响应拦截器
    this.client.interceptors.response.use(
      (response: AxiosResponse) => {
        // 记录成功的API调用
        console.debug(`API调用成功: ${response.config.method?.toUpperCase()} ${response.config.url}`)
        return response.data
      },
      (error) => {
        // 统一错误处理
        if (error.response?.status === 401) {
          this.handleUnauthorized()
        }
        
        // 使用ErrorHandler显示错误
        if (this.toast) {
          ErrorHandler.showError(error, this.toast)
        }
        
        console.error('API调用失败:', {
          url: error.config?.url,
          method: error.config?.method,
          status: error.response?.status,
          data: error.response?.data
        })
        
        return Promise.reject(error)
      }
    )
  }

  private handleUnauthorized() {
    localStorage.removeItem('auth-token')
    window.location.href = '/auth/login'
  }

  setToast(toast: any) {
    this.toast = toast
  }

  // ============================================
  // 认证API
  // ============================================

  async login(credentials: LoginRequest): Promise<TokenResponse> {
    return this.client.post('/api/auth/login', credentials)
  }

  async register(userData: RegisterRequest): Promise<TokenResponse> {
    return this.client.post('/api/auth/register', userData)
  }

  async getCurrentUser(): Promise<User> {
    return this.client.get('/api/auth/me')
  }

  async logout(): Promise<void> {
    return this.client.post('/api/auth/logout')
  }

  // ============================================
  // 用户API
  // ============================================

  async getUserProfile(): Promise<User> {
    return this.client.get('/api/user/profile')
  }

  async updateUserProfile(userData: Partial<User>): Promise<User> {
    return this.client.put('/api/user/profile', userData)
  }

  async changePassword(passwordData: { current_password: string; new_password: string }): Promise<void> {
    return this.client.put('/api/user/password', passwordData)
  }

  async getUserStats(): Promise<any> {
    return this.client.get('/api/user/stats')
  }

  async upgradeMembership(membershipType: MembershipType): Promise<any> {
    return this.client.post('/api/user/upgrade-membership', { membership_type: membershipType })
  }

  // ============================================
  // 项目API
  // ============================================

  async createProject(projectData: ProjectCreateRequest): Promise<Project> {
    return this.client.post('/api/project/create', projectData)
  }

  async getProjects(): Promise<Project[]> {
    return this.client.get('/api/project/list')
  }

  async getProject(projectId: number): Promise<Project> {
    return this.client.get(`/api/project/${projectId}`)
  }

  async updateProject(projectId: number, projectData: ProjectUpdateRequest): Promise<Project> {
    return this.client.put(`/api/project/${projectId}`, projectData)
  }

  async deleteProject(projectId: number): Promise<void> {
    return this.client.delete(`/api/project/${projectId}`)
  }

  async getProjectTasks(projectId: number): Promise<Task[]> {
    return this.client.get(`/api/project/${projectId}/tasks`)
  }

  // ============================================
  // 文献API
  // ============================================

  async createLiterature(literatureData: LiteratureCreateRequest): Promise<Literature> {
    return this.client.post('/api/literature/create', literatureData)
  }

  async getProjectLiterature(
    projectId: number, 
    page: number = 1, 
    pageSize: number = 20
  ): Promise<PaginationResponse<Literature>> {
    return this.client.get(`/api/literature/project/${projectId}`, {
      params: { page, page_size: pageSize }
    })
  }

  async getLiterature(literatureId: number): Promise<Literature> {
    return this.client.get(`/api/literature/${literatureId}`)
  }

  async updateLiterature(literatureId: number, literatureData: Partial<Literature>): Promise<Literature> {
    return this.client.put(`/api/literature/${literatureId}`, literatureData)
  }

  async deleteLiterature(literatureId: number): Promise<void> {
    return this.client.delete(`/api/literature/${literatureId}`)
  }

  async searchLiterature(searchRequest: LiteratureSearchRequest): Promise<PaginationResponse<Literature>> {
    return this.client.post('/api/literature/search', searchRequest)
  }

  async startLiteratureCollection(collectionRequest: LiteratureCollectionRequest): Promise<{ task_id: number }> {
    return this.client.post('/api/literature/collect', collectionRequest)
  }

  async getLiteratureStatistics(projectId: number): Promise<any> {
    return this.client.get(`/api/literature/project/${projectId}/statistics`)
  }

  async getLiteratureSegments(literatureId: number): Promise<LiteratureSegment[]> {
    return this.client.get(`/api/literature/${literatureId}/segments`)
  }

  // ============================================
  // 分析API
  // ============================================

  async askQuestion(questionRequest: QuestionRequest): Promise<QuestionResponse> {
    return this.client.post('/api/analysis/ask-question', questionRequest)
  }

  async generateExperience(projectId: number, researchQuestion: string): Promise<{ task_id: number }> {
    return this.client.post('/api/analysis/generate-experience', {
      project_id: projectId,
      research_question: researchQuestion
    })
  }

  async generateMainExperience(projectId: number, researchDomain: string): Promise<{ task_id: number }> {
    return this.client.post('/api/analysis/generate-main-experience', {
      project_id: projectId,
      research_domain: researchDomain
    })
  }

  async generateInnovationIdeas(projectId: number): Promise<any> {
    return this.client.post('/api/analysis/generate-ideas', { project_id: projectId })
  }

  async getExperienceBooks(projectId: number): Promise<ExperienceBook[]> {
    return this.client.get(`/api/analysis/project/${projectId}/experience-books`)
  }

  async getExperienceBook(bookId: number): Promise<ExperienceBook> {
    return this.client.get(`/api/analysis/experience-book/${bookId}`)
  }

  async getMainExperience(projectId: number): Promise<MainExperience[]> {
    return this.client.get(`/api/analysis/project/${projectId}/main-experience`)
  }

  // ============================================
  // 任务API
  // ============================================

  async getTask(taskId: number): Promise<Task> {
    return this.client.get(`/api/tasks/${taskId}`)
  }

  async getTaskProgress(taskId: number): Promise<TaskProgress[]> {
    return this.client.get(`/api/tasks/${taskId}/progress`)
  }

  async cancelTask(taskId: number): Promise<void> {
    return this.client.post(`/api/tasks/${taskId}/cancel`)
  }

  // ============================================
  // 批量操作API
  // ============================================

  async batchTagLiterature(request: {
    literature_ids: number[]
    tags: string[]
    action: 'add' | 'remove' | 'replace'
  }): Promise<any> {
    return this.client.post('/api/literature/batch-tag', request)
  }

  async batchCategorizeLiterature(request: {
    literature_ids: number[]
    category: string
  }): Promise<any> {
    return this.client.post('/api/literature/batch-categorize', request)
  }

  async batchMoveLiterature(request: {
    literature_ids: number[]
    target_project_id: number
  }): Promise<any> {
    return this.client.post('/api/literature/batch-move', request)
  }

  async batchExportLiterature(request: {
    literature_ids: number[]
    format: 'json' | 'csv' | 'bibtex' | 'ris' | 'excel'
    include_options?: Record<string, boolean>
  }): Promise<any> {
    return this.client.post('/api/literature/batch-export', request)
  }

  async batchDeleteLiterature(literatureIds: number[]): Promise<any> {
    return this.client.delete('/api/literature/batch-delete', { data: literatureIds })
  }

  // ============================================
  // 监控API
  // ============================================

  async getSystemHealth(): Promise<any> {
    return this.client.get('/api/metrics/system-health')
  }

  async getPerformanceMetrics(): Promise<any> {
    return this.client.get('/api/metrics/overview')
  }

  async getPerformanceReport(): Promise<any> {
    return this.client.get('/api/metrics/performance-report')
  }

  // ============================================
  // 工具方法
  // ============================================

  setAuthToken(token: string | null) {
    if (token) {
      localStorage.setItem('auth-token', token)
      this.client.defaults.headers.common['Authorization'] = `Bearer ${token}`
    } else {
      localStorage.removeItem('auth-token')
      delete this.client.defaults.headers.common['Authorization']
    }
  }

  // 文件上传专用方法
  async uploadFile(
    url: string, 
    file: File, 
    onProgress?: (progress: number) => void
  ): Promise<any> {
    const formData = new FormData()
    formData.append('file', file)

    return this.client.post(url, formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
      onUploadProgress: (progressEvent) => {
        if (onProgress && progressEvent.total) {
          const progress = Math.round((progressEvent.loaded * 100) / progressEvent.total)
          onProgress(progress)
        }
      }
    })
  }

  // 下载文件专用方法
  async downloadFile(url: string, filename: string): Promise<void> {
    const response = await this.client.get(url, {
      responseType: 'blob'
    })

    const blob = new Blob([response.data])
    const downloadUrl = window.URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = downloadUrl
    link.download = filename
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    window.URL.revokeObjectURL(downloadUrl)
  }
}

// ============================================
// API服务实例
// ============================================

export const apiClient = new TypedAPIClient()

// 兼容性导出（逐步迁移旧代码）
export const authAPI = {
  login: (credentials: LoginRequest) => apiClient.login(credentials),
  register: (userData: RegisterRequest) => apiClient.register(userData),
  getCurrentUser: () => apiClient.getCurrentUser(),
  logout: () => apiClient.logout(),
  setAuthToken: (token: string | null) => apiClient.setAuthToken(token)
}

export const userAPI = {
  getProfile: () => apiClient.getUserProfile(),
  updateProfile: (userData: Partial<User>) => apiClient.updateUserProfile(userData),
  changePassword: (passwordData: { current_password: string; new_password: string }) => 
    apiClient.changePassword(passwordData),
  getStats: () => apiClient.getUserStats(),
  upgradeMembership: (membershipType: MembershipType) => apiClient.upgradeMembership(membershipType)
}

export const projectAPI = {
  create: (projectData: ProjectCreateRequest) => apiClient.createProject(projectData),
  list: () => apiClient.getProjects(),
  get: (projectId: number) => apiClient.getProject(projectId),
  update: (projectId: number, projectData: ProjectUpdateRequest) => 
    apiClient.updateProject(projectId, projectData),
  delete: (projectId: number) => apiClient.deleteProject(projectId),
  getTasks: (projectId: number) => apiClient.getProjectTasks(projectId)
}

export const literatureAPI = {
  create: (literatureData: LiteratureCreateRequest) => apiClient.createLiterature(literatureData),
  get: (literatureId: number) => apiClient.getLiterature(literatureId),
  update: (literatureId: number, literatureData: Partial<Literature>) => 
    apiClient.updateLiterature(literatureId, literatureData),
  delete: (literatureId: number) => apiClient.deleteLiterature(literatureId),
  getProjectLiterature: (projectId: number, page?: number, pageSize?: number) => 
    apiClient.getProjectLiterature(projectId, page, pageSize),
  search: (searchRequest: LiteratureSearchRequest) => apiClient.searchLiterature(searchRequest),
  startCollection: (collectionRequest: LiteratureCollectionRequest) => 
    apiClient.startLiteratureCollection(collectionRequest),
  getStatistics: (projectId: number) => apiClient.getLiteratureStatistics(projectId),
  getSegments: (literatureId: number) => apiClient.getLiteratureSegments(literatureId)
}

export const analysisAPI = {
  askQuestion: (questionRequest: QuestionRequest) => apiClient.askQuestion(questionRequest),
  generateExperience: (projectId: number, researchQuestion: string) => 
    apiClient.generateExperience(projectId, researchQuestion),
  generateMainExperience: (projectId: number, researchDomain: string) => 
    apiClient.generateMainExperience(projectId, researchDomain),
  generateIdeas: (projectId: number) => apiClient.generateInnovationIdeas(projectId),
  getExperienceBooks: (projectId: number) => apiClient.getExperienceBooks(projectId),
  getExperienceBook: (bookId: number) => apiClient.getExperienceBook(bookId),
  getMainExperience: (projectId: number) => apiClient.getMainExperience(projectId)
}

export const taskAPI = {
  get: (taskId: number) => apiClient.getTask(taskId),
  getProgress: (taskId: number) => apiClient.getTaskProgress(taskId),
  cancel: (taskId: number) => apiClient.cancelTask(taskId)
}

export const batchAPI = {
  tagLiterature: (request: { literature_ids: number[]; tags: string[]; action: 'add' | 'remove' | 'replace' }) =>
    apiClient.batchTagLiterature(request),
  categorizeLiterature: (request: { literature_ids: number[]; category: string }) =>
    apiClient.batchCategorizeLiterature(request),
  moveLiterature: (request: { literature_ids: number[]; target_project_id: number }) =>
    apiClient.batchMoveLiterature(request),
  exportLiterature: (request: { literature_ids: number[]; format: string; include_options?: Record<string, boolean> }) =>
    apiClient.batchExportLiterature(request),
  deleteLiterature: (literatureIds: number[]) => apiClient.batchDeleteLiterature(literatureIds)
}

export const monitoringAPI = {
  getSystemHealth: () => apiClient.getSystemHealth(),
  getPerformanceMetrics: () => apiClient.getPerformanceMetrics(),
  getPerformanceReport: () => apiClient.getPerformanceReport()
}

export default apiClient