/**
 * 实验设计服务
 */

import { api } from './api';

export interface ExperimentSchemeResult {
  success: boolean;
  experiment_info?: any;
  requirements_analysis?: any;
  detailed_scheme?: any;
  optimization_suggestions?: any;
  risk_assessment?: any;
  experience_sources?: any;
  error?: string;
}

export interface ParameterOptimizationResult {
  success: boolean;
  optimization_analysis?: any;
  selected_strategy?: any;
  optimization_design?: any;
  effect_prediction?: any;
  implementation_plan?: any;
  estimated_experiments?: number;
  estimated_duration?: string;
  error?: string;
}

export interface ExperimentalProtocolResult {
  success: boolean;
  protocol?: any;
  generated_at?: string;
  error?: string;
}

class ExperimentDesignService {
  /**
   * 设计实验方案
   */
  async designExperimentScheme(
    projectId: string,
    researchQuestion: string,
    experimentType: string = '材料制备',
    useMainExperience: boolean = true,
    progressCallback?: (message: string, progress: number) => void
  ): Promise<ExperimentSchemeResult> {
    try {
      // 模拟进度更新
      if (progressCallback) {
        progressCallback('获取经验知识', 10);
        await new Promise(resolve => setTimeout(resolve, 500));
        progressCallback('分析实验需求', 25);
        await new Promise(resolve => setTimeout(resolve, 800));
        progressCallback('生成实验方案', 50);
        await new Promise(resolve => setTimeout(resolve, 1200));
        progressCallback('参数优化建议', 70);
        await new Promise(resolve => setTimeout(resolve, 600));
        progressCallback('风险评估', 85);
        await new Promise(resolve => setTimeout(resolve, 400));
        progressCallback('方案完成', 100);
      }

      const response = await api.post(`/projects/${projectId}/experiment-design`, {
        research_question: researchQuestion,
        experiment_type: experimentType,
        use_main_experience: useMainExperience
      });
      
      return response.data;
    } catch (error: any) {
      console.error('实验方案设计失败:', error);
      return {
        success: false,
        error: error.response?.data?.detail || error.message || '实验方案设计失败'
      };
    }
  }

  /**
   * 优化实验参数
   */
  async optimizeExperimentParameters(
    projectId: string,
    baseScheme: any,
    optimizationObjectives: string[],
    constraints: Record<string, string> = {},
    progressCallback?: (message: string, progress: number) => void
  ): Promise<ParameterOptimizationResult> {
    try {
      // 模拟进度更新
      if (progressCallback) {
        progressCallback('分析优化目标', 15);
        await new Promise(resolve => setTimeout(resolve, 400));
        progressCallback('选择优化策略', 30);
        await new Promise(resolve => setTimeout(resolve, 600));
        progressCallback('生成实验设计', 55);
        await new Promise(resolve => setTimeout(resolve, 1000));
        progressCallback('预测优化效果', 75);
        await new Promise(resolve => setTimeout(resolve, 800));
        progressCallback('生成实施计划', 90);
        await new Promise(resolve => setTimeout(resolve, 400));
        progressCallback('优化完成', 100);
      }

      const response = await api.post(`/projects/${projectId}/parameter-optimization`, {
        base_scheme: baseScheme,
        optimization_objectives: optimizationObjectives,
        constraints: constraints
      });
      
      return response.data;
    } catch (error: any) {
      console.error('参数优化失败:', error);
      return {
        success: false,
        error: error.response?.data?.detail || error.message || '参数优化失败'
      };
    }
  }

  /**
   * 生成实验操作规程
   */
  async generateExperimentalProtocol(
    experimentScheme: any,
    detailLevel: 'basic' | 'detailed' | 'expert' = 'detailed'
  ): Promise<ExperimentalProtocolResult> {
    try {
      const response = await api.post('/experiment-design/protocol', {
        experiment_scheme: experimentScheme,
        detail_level: detailLevel
      });
      
      return response.data;
    } catch (error: any) {
      console.error('生成实验操作规程失败:', error);
      return {
        success: false,
        error: error.response?.data?.detail || error.message || '生成操作规程失败'
      };
    }
  }

  /**
   * 获取实验模板
   */
  async getExperimentTemplates(): Promise<any> {
    try {
      const response = await api.get('/experiment-design/templates');
      return response.data;
    } catch (error: any) {
      console.error('获取实验模板失败:', error);
      return {
        success: false,
        error: error.response?.data?.detail || error.message || '获取模板失败'
      };
    }
  }

  /**
   * 保存实验方案
   */
  async saveExperimentScheme(
    projectId: string,
    scheme: any,
    schemeName: string
  ): Promise<any> {
    try {
      const response = await api.post(`/projects/${projectId}/experiment-schemes`, {
        scheme: scheme,
        scheme_name: schemeName
      });
      
      return response.data;
    } catch (error: any) {
      console.error('保存实验方案失败:', error);
      return {
        success: false,
        error: error.response?.data?.detail || error.message || '保存方案失败'
      };
    }
  }

  /**
   * 获取项目的实验方案列表
   */
  async getProjectExperimentSchemes(projectId: string): Promise<any> {
    try {
      const response = await api.get(`/projects/${projectId}/experiment-schemes`);
      return response.data;
    } catch (error: any) {
      console.error('获取实验方案列表失败:', error);
      return {
        success: false,
        error: error.response?.data?.detail || error.message || '获取方案列表失败'
      };
    }
  }

  /**
   * 导出实验方案
   */
  async exportExperimentScheme(
    scheme: any,
    format: 'pdf' | 'docx' | 'json' = 'pdf'
  ): Promise<Blob | null> {
    try {
      const response = await api.post('/experiment-design/export', {
        scheme: scheme,
        format: format
      }, {
        responseType: 'blob'
      });
      
      return response.data;
    } catch (error: any) {
      console.error('导出实验方案失败:', error);
      return null;
    }
  }

  /**
   * 分享实验方案
   */
  async shareExperimentScheme(
    scheme: any,
    shareOptions: {
      recipients?: string[];
      message?: string;
      permissions?: string[];
    }
  ): Promise<any> {
    try {
      const response = await api.post('/experiment-design/share', {
        scheme: scheme,
        share_options: shareOptions
      });
      
      return response.data;
    } catch (error: any) {
      console.error('分享实验方案失败:', error);
      return {
        success: false,
        error: error.response?.data?.detail || error.message || '分享失败'
      };
    }
  }
}

export const experimentDesignService = new ExperimentDesignService();