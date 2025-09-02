/**
 * TypeScript类型定义
 */

// 用户相关类型
export interface User {
  id: number
  email: string
  username: string
  full_name?: string
  institution?: string
  research_field?: string
  membership_type: 'free' | 'premium' | 'enterprise'
  is_active: boolean
  is_verified: boolean
  created_at: string
  last_login?: string
}

export interface UserMembership {
  type: 'free' | 'premium' | 'enterprise'
  monthly_literature_used: number
  monthly_queries_used: number
  total_projects: number
  subscription_end?: string
}

// 项目相关类型
export interface Project {
  id: number
  name: string
  description?: string
  research_direction?: string
  keywords: string[]
  status: string
  literature_count: number
  created_at: string
}

export interface ProjectCreate {
  name: string
  description?: string
  research_direction?: string
  keywords: string[]
}

// 文献相关类型
export interface Literature {
  id: number
  title: string
  authors: string[]
  abstract?: string
  journal?: string
  publication_year?: number
  citation_count: number
  quality_score: number
  relevance_score?: number
  is_processed: boolean
}

export interface LiteratureSegment {
  id: number
  segment_type: string
  section_title?: string
  content: string
  page_number?: number
  extraction_confidence: number
  structured_data?: any
}

// 任务相关类型
export interface Task {
  id: number
  title: string
  task_type: string
  status: 'pending' | 'running' | 'completed' | 'failed' | 'cancelled'
  progress_percentage: number
  current_step: string
  created_at: string
  estimated_duration?: number
  result?: any
  error_message?: string
}

export interface TaskProgress {
  id: number
  step_name: string
  step_description?: string
  progress_percentage: number
  step_result?: any
  started_at: string
  completed_at?: string
}

// 经验书相关类型
export interface ExperienceBook {
  id: number
  title: string
  research_question: string
  iteration_round: number
  content: string
  summary?: string
  key_insights?: any
  information_gain: number
  is_final: boolean
  status: string
  created_at: string
}

export interface MainExperience {
  id: number
  title: string
  research_domain: string
  content: string
  coverage_scope: string[]
  source_literature_count: number
  usage_count: number
  quality_scores: {
    completeness: number
    accuracy: number
    usefulness: number
  }
  version: string
  created_at: string
  updated_at: string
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