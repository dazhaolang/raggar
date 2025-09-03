/**
 * TypeScript类型定义
 */

// 用户相关类型 - 与后端模型完全对齐
export type MembershipType = 'free' | 'premium' | 'enterprise'

export interface User {
  id: number
  email: string
  username: string
  hashed_password?: string  // 前端通常不需要，但保持类型完整性
  full_name?: string
  institution?: string
  research_field?: string
  is_active: boolean
  is_verified: boolean
  created_at: string
  updated_at?: string
  last_login?: string
  // 关联数据
  membership?: UserMembership
  projects?: Project[]
}

export interface UserMembership {
  id: number
  user_id: number
  membership_type: MembershipType
  monthly_literature_used: number
  monthly_queries_used: number
  total_projects: number
  subscription_start?: string
  subscription_end?: string
  auto_renewal: boolean
  created_at: string
  updated_at?: string
}

// 项目相关类型 - 与后端模型完全对齐
export interface Project {
  id: number
  name: string
  description?: string
  
  // 研究方向和关键词
  research_direction?: string
  keywords: string[]
  research_categories?: string[]
  
  // 项目状态
  status: 'active' | 'completed' | 'archived'
  
  // 文献采集配置
  literature_sources?: string[]
  max_literature_count: number
  
  // 轻结构化配置
  structure_template?: any
  extraction_prompts?: any
  
  // 用户关联
  owner_id: number
  
  // 时间戳
  created_at: string
  updated_at?: string
  
  // 关联数据
  owner?: User
  literature?: Literature[]
  tasks?: Task[]
  experience_books?: ExperienceBook[]
  main_experiences?: MainExperience[]
  
  // 前端扩展字段
  literature_count?: number  // 计算字段
  progress_percentage?: number  // 项目进度
}

export interface ProjectCreate {
  name: string
  description?: string
  research_direction?: string
  keywords: string[]
}

// 文献相关类型 - 与后端模型完全对齐
export interface Literature {
  id: number
  // 基础信息
  title: string
  authors: string[]
  abstract?: string
  keywords?: string[]
  
  // 发表信息
  journal?: string
  publication_year?: number
  volume?: string
  issue?: string
  pages?: string
  doi?: string
  
  // 来源信息
  source_platform?: string
  source_url?: string
  pdf_url?: string
  
  // 文献质量评估
  citation_count: number
  impact_factor?: number
  quality_score?: number
  
  // 处理状态
  is_downloaded: boolean
  is_parsed: boolean
  parsing_status: 'pending' | 'processing' | 'completed' | 'failed'
  
  // 文件信息
  file_path?: string
  file_size?: number
  file_hash?: string
  
  // 时间戳
  created_at: string
  updated_at?: string
  
  // 关联数据
  segments?: LiteratureSegment[]
  projects?: Project[]
  
  // 前端扩展字段
  relevance_score?: number  // 用于搜索结果排序
  is_selected?: boolean     // 用于批量操作
}

export interface LiteratureSegment {
  id: number
  literature_id: number
  // 分段信息
  segment_type: string
  section_title?: string
  content: string
  original_text?: string
  // 位置信息
  page_number?: number
  paragraph_index?: number
  // 结构化元数据
  structured_data?: any
  extraction_confidence: number
  // 时间戳
  created_at: string
  // 关联数据
  literature?: Literature
}

// 任务相关类型 - 与后端模型完全对齐
export type TaskType = 
  | 'literature_collection'
  | 'literature_screening' 
  | 'structure_extraction'
  | 'experience_generation'
  | 'main_experience_update'
  | 'question_analysis'

export type TaskStatus = 'pending' | 'running' | 'completed' | 'failed' | 'cancelled'

export interface Task {
  id: number
  project_id: number
  // 任务基础信息
  task_type: TaskType
  title: string
  description?: string
  // 任务配置
  config?: Record<string, any>
  input_data?: Record<string, any>
  // 执行状态
  status: TaskStatus
  progress_percentage: number
  current_step?: string
  // 执行结果
  result?: any
  error_message?: string
  // 时间统计
  estimated_duration?: number
  actual_duration?: number
  started_at?: string
  completed_at?: string
  created_at: string
  updated_at?: string
  // 关联数据
  project?: Project
  progress_logs?: TaskProgress[]
}

export interface TaskProgress {
  id: number
  task_id: number
  // 进度信息
  step_name: string
  step_description?: string
  progress_percentage: number
  // 步骤结果
  step_result?: any
  step_metrics?: Record<string, any>
  // 时间信息
  started_at: string
  completed_at?: string
  // 关联数据
  task?: Task
}

// 经验书相关类型 - 与后端模型完全对齐
export type ExperienceBookStatus = 'generating' | 'completed' | 'archived'

export interface ExperienceBook {
  id: number
  project_id: number
  // 基础信息
  title: string
  research_question: string
  // 迭代信息
  iteration_round: number
  total_literature_count: number
  current_batch_count: number
  // 内容
  content: string
  summary?: string
  key_insights?: Record<string, any>
  // 质量评估
  content_richness_score?: number
  novelty_score?: number
  information_gain: number
  // 状态
  is_final: boolean
  status: ExperienceBookStatus
  // 时间戳
  created_at: string
  updated_at?: string
  // 关联数据
  project?: Project
}

export interface MainExperience {
  id: number
  project_id: number
  // 基础信息
  title: string
  research_domain?: string
  coverage_scope?: string[]
  // 内容
  content: string
  structured_knowledge?: Record<string, any>
  methodology_summary?: Record<string, any>
  // 统计信息
  source_literature_count: number
  last_update_round: number
  usage_count: number
  // 质量指标
  completeness_score?: number
  accuracy_score?: number
  usefulness_score?: number
  // 版本控制
  version: string
  is_current: boolean
  // 时间戳
  created_at: string
  updated_at?: string
  // 关联数据
  project?: Project
  
  // 前端计算字段
  quality_scores?: {
    completeness: number
    accuracy: number
    usefulness: number
  }
}

// 分析相关类型
export interface QuestionRequest {
  project_id: number
  question: string
  use_main_experience: boolean
}

export interface QuestionResponse {
  answer: string
  confidence: number
  sources_used: {
    main_experience: boolean
    literature_segments: number
    rag_search?: boolean
  }
  suggestions: string[]
}

export interface ResearchIdea {
  title: string
  description: string
  novelty: string
  feasibility: string
  potential_impact: string
}

export interface IdeaGenerationResponse {
  ideas: ResearchIdea[]
  research_gaps: string[]
  innovation_opportunities: string[]
}

// 通用类型
export interface APIResponse<T = any> {
  success: boolean
  data?: T
  message?: string
  error?: string
}

export interface PaginationParams {
  page: number
  page_size: number
}

export interface PaginationResponse<T> {
  items: T[]
  total: number
  page: number
  page_size: number
  total_pages: number
}

// 文件上传类型
export interface FileUploadProgress {
  filename: string
  progress: number
  status: 'uploading' | 'processing' | 'completed' | 'failed'
  error?: string
}

// 研究方向确定类型
export interface ResearchDirectionRequest {
  user_input: string
  conversation_history: Array<{
    role: 'user' | 'assistant'
    content: string
  }>
}

export interface ResearchDirectionResponse {
  suggested_direction: string
  keywords: string[]
  research_categories: string[]
  confidence: number
  follow_up_questions: string[]
}

// 统计数据类型
export interface LiteratureStatistics {
  total_literature: number
  processed_literature: number
  processing_progress: number
  total_segments: number
  year_distribution: Array<{ year: number; count: number }>
  top_journals: Array<{ journal: string; count: number }>
}

export interface UsageStatistics {
  membership_type: string
  usage: {
    total_projects: number
    total_literature: number
    total_tasks: number
    completed_tasks: number
    monthly_literature_used: number
    monthly_queries_used: number
  }
  limits: {
    literature: number
    projects: number
  }
  usage_percentage: {
    literature: number
    projects: number
  }
}