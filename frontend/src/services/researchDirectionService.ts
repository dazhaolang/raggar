/**
 * 研究方向确定服务
 */

import { api } from './api';

export interface ConversationMessage {
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
}

export interface ResearchDirectionResult {
  success: boolean;
  conversation_history?: ConversationMessage[];
  analysis_result?: any;
  guidance_result?: any;
  is_complete?: boolean;
  error?: string;
}

export interface FileAnalysisResult {
  success: boolean;
  file_info?: any;
  analysis_result?: any;
  research_direction?: any;
  project_suggestions?: any;
  error?: string;
}

export interface DisciplineMenuResult {
  success: boolean;
  current_path?: string[];
  options?: Array<{
    name: string;
    path: string[];
    has_children: boolean;
    children_count?: number;
    keywords?: string[];
    description?: string;
  }>;
  is_leaf?: boolean;
  ready_for_project?: boolean;
  error?: string;
}

export interface FinalDirectionResult {
  success: boolean;
  research_direction?: any;
  project_config?: any;
  literature_config?: any;
  structure_template?: any;
  ready_to_create?: boolean;
  error?: string;
}

class ResearchDirectionService {
  /**
   * 交互式确定研究方向
   */
  async determineResearchDirectionInteractive(
    initialInput?: string,
    conversationHistory?: ConversationMessage[],
    progressCallback?: (message: string, progress: number) => void
  ): Promise<ResearchDirectionResult> {
    try {
      const response = await api.post('/research-direction/interactive', {
        initial_input: initialInput,
        conversation_history: conversationHistory
      });
      
      // 模拟进度更新
      if (progressCallback) {
        progressCallback('分析用户输入', 30);
        await new Promise(resolve => setTimeout(resolve, 500));
        progressCallback('生成回复', 70);
        await new Promise(resolve => setTimeout(resolve, 500));
        progressCallback('完成分析', 100);
      }
      
      return response.data;
    } catch (error: any) {
      console.error('交互式研究方向确定失败:', error);
      return {
        success: false,
        error: error.response?.data?.detail || error.message || '确定研究方向失败'
      };
    }
  }

  /**
   * 基于文件分析研究方向
   */
  async analyzeFileForResearchDirection(
    file: File,
    progressCallback?: (message: string, progress: number) => void
  ): Promise<FileAnalysisResult> {
    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('analysis_type', 'research_direction');
      
      // 模拟进度更新
      if (progressCallback) {
        progressCallback('上传文件', 10);
        await new Promise(resolve => setTimeout(resolve, 300));
        progressCallback('解析文件内容', 30);
        await new Promise(resolve => setTimeout(resolve, 800));
        progressCallback('AI分析研究方向', 70);
        await new Promise(resolve => setTimeout(resolve, 1200));
        progressCallback('生成项目建议', 90);
        await new Promise(resolve => setTimeout(resolve, 500));
        progressCallback('分析完成', 100);
      }
      
      const response = await api.post('/research-direction/file-analysis', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });
      
      return response.data;
    } catch (error: any) {
      console.error('文件分析失败:', error);
      return {
        success: false,
        error: error.response?.data?.detail || error.message || '文件分析失败'
      };
    }
  }

  /**
   * 获取学科分类菜单建议
   */
  async getDisciplineMenuSuggestions(
    selectedPath: string[] = []
  ): Promise<DisciplineMenuResult> {
    try {
      const response = await api.post('/research-direction/discipline-menu', {
        selected_path: selectedPath
      });
      
      return response.data;
    } catch (error: any) {
      console.error('获取学科菜单失败:', error);
      return {
        success: false,
        error: error.response?.data?.detail || error.message || '获取菜单失败'
      };
    }
  }

  /**
   * 基于菜单选择最终确定
   */
  async finalizeFromMenuSelection(
    selectedOption: any
  ): Promise<FinalDirectionResult> {
    try {
      const response = await api.post('/research-direction/finalize-menu', {
        selected_option: selectedOption
      });
      
      return response.data;
    } catch (error: any) {
      console.error('菜单选择确定失败:', error);
      return {
        success: false,
        error: error.response?.data?.detail || error.message || '确定失败'
      };
    }
  }

  /**
   * 最终确定研究方向
   */
  async finalizeResearchDirection(
    researchData: any,
    sourceType: string
  ): Promise<FinalDirectionResult> {
    try {
      const response = await api.post('/research-direction/finalize', {
        research_data: researchData,
        source_type: sourceType
      });
      
      return response.data;
    } catch (error: any) {
      console.error('最终确定研究方向失败:', error);
      return {
        success: false,
        error: error.response?.data?.detail || error.message || '最终确定失败'
      };
    }
  }

  /**
   * 获取研究方向建议
   */
  async getResearchDirectionSuggestions(
    keywords: string[],
    researchField?: string
  ): Promise<any> {
    try {
      const response = await api.post('/research-direction/suggestions', {
        keywords,
        research_field: researchField
      });
      
      return response.data;
    } catch (error: any) {
      console.error('获取研究方向建议失败:', error);
      return {
        success: false,
        error: error.response?.data?.detail || error.message || '获取建议失败'
      };
    }
  }

  /**
   * 验证研究方向
   */
  async validateResearchDirection(
    researchDirection: any
  ): Promise<any> {
    try {
      const response = await api.post('/research-direction/validate', {
        research_direction: researchDirection
      });
      
      return response.data;
    } catch (error: any) {
      console.error('验证研究方向失败:', error);
      return {
        success: false,
        error: error.response?.data?.detail || error.message || '验证失败'
      };
    }
  }
}

export const researchDirectionService = new ResearchDirectionService();