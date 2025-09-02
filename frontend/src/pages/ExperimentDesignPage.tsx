/**
 * 实验设计页面 - 基于经验书生成实验方案
 * 包括实验方案设计、参数优化、风险评估
 */

import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Flask,
  Settings,
  AlertTriangle,
  Download,
  Share2,
  BookOpen,
  Target,
  Zap,
  Shield,
  Clock,
  DollarSign,
  TrendingUp,
  CheckCircle2,
  XCircle,
  Info
} from 'lucide-react';
import { Button } from '../components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card';
import { Input } from '../components/ui/input';
import { Textarea } from '../components/ui/textarea';
import { Badge } from '../components/ui/badge';
import { Progress } from '../components/ui/progress';
import { Separator } from '../components/ui/separator';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select';
import { Switch } from '../components/ui/switch';
import { useToast } from '../hooks/useToast';
import { experimentDesignService } from '../services/experimentDesignService';
import { useProject } from '../hooks/useProject';

interface ExperimentScheme {
  success: boolean;
  experiment_info?: any;
  requirements_analysis?: any;
  detailed_scheme?: any;
  optimization_suggestions?: any;
  risk_assessment?: any;
  experience_sources?: any;
}

interface OptimizationResult {
  success: boolean;
  optimization_analysis?: any;
  selected_strategy?: any;
  optimization_design?: any;
  effect_prediction?: any;
  implementation_plan?: any;
}

const ExperimentDesignPage: React.FC = () => {
  const { projectId } = useParams<{ projectId: string }>();
  const navigate = useNavigate();
  const { toast } = useToast();
  const { project, loading: projectLoading } = useProject(projectId);
  
  // 状态管理
  const [isLoading, setIsLoading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [progressMessage, setProgressMessage] = useState('');
  
  // 实验设计状态
  const [researchQuestion, setResearchQuestion] = useState('');
  const [experimentType, setExperimentType] = useState('材料制备');
  const [useMainExperience, setUseMainExperience] = useState(true);
  const [experimentScheme, setExperimentScheme] = useState<ExperimentScheme | null>(null);
  
  // 参数优化状态
  const [optimizationObjectives, setOptimizationObjectives] = useState<string[]>([]);
  const [newObjective, setNewObjective] = useState('');
  const [constraints, setConstraints] = useState<Record<string, string>>({});
  const [optimizationResult, setOptimizationResult] = useState<OptimizationResult | null>(null);
  
  // 实验操作规程状态
  const [protocolDetailLevel, setProtocolDetailLevel] = useState<'basic' | 'detailed' | 'expert'>('detailed');
  const [experimentalProtocol, setExperimentalProtocol] = useState<any>(null);

  // 设计实验方案
  const handleDesignExperiment = async () => {
    if (!researchQuestion.trim()) {
      toast({
        title: "请输入研究问题",
        description: "需要明确的研究问题才能设计实验方案",
        variant: "destructive"
      });
      return;
    }
    
    setIsLoading(true);
    setProgress(0);
    
    try {
      const result = await experimentDesignService.designExperimentScheme(
        projectId!,
        researchQuestion,
        experimentType,
        useMainExperience,
        (message: string, progress: number) => {
          setProgressMessage(message);
          setProgress(progress);
        }
      );
      
      setExperimentScheme(result);
      
      if (result.success) {
        toast({
          title: "实验方案设计完成",
          description: "已生成详细的实验方案",
        });
      } else {
        toast({
          title: "设计失败",
          description: result.error || "无法生成实验方案",
          variant: "destructive"
        });
      }
    } catch (error) {
      console.error('实验设计失败:', error);
      toast({
        title: "设计失败",
        description: "系统错误，请稍后重试",
        variant: "destructive"
      });
    } finally {
      setIsLoading(false);
      setProgress(0);
      setProgressMessage('');
    }
  };

  // 优化实验参数
  const handleOptimizeParameters = async () => {
    if (!experimentScheme || optimizationObjectives.length === 0) {
      toast({
        title: "请先设计实验方案并设置优化目标",
        variant: "destructive"
      });
      return;
    }
    
    setIsLoading(true);
    setProgress(0);
    
    try {
      const result = await experimentDesignService.optimizeExperimentParameters(
        projectId!,
        experimentScheme,
        optimizationObjectives,
        constraints,
        (message: string, progress: number) => {
          setProgressMessage(message);
          setProgress(progress);
        }
      );
      
      setOptimizationResult(result);
      
      if (result.success) {
        toast({
          title: "参数优化完成",
          description: `已生成优化方案，预计需要 ${result.estimated_experiments} 个实验`,
        });
      } else {
        toast({
          title: "优化失败",
          description: result.error || "无法优化实验参数",
          variant: "destructive"
        });
      }
    } catch (error) {
      console.error('参数优化失败:', error);
      toast({
        title: "优化失败",
        description: "系统错误，请稍后重试",
        variant: "destructive"
      });
    } finally {
      setIsLoading(false);
      setProgress(0);
      setProgressMessage('');
    }
  };

  // 生成实验操作规程
  const handleGenerateProtocol = async () => {
    if (!experimentScheme) {
      toast({
        title: "请先设计实验方案",
        variant: "destructive"
      });
      return;
    }
    
    setIsLoading(true);
    
    try {
      const result = await experimentDesignService.generateExperimentalProtocol(
        experimentScheme,
        protocolDetailLevel
      );
      
      setExperimentalProtocol(result);
      
      if (result.success) {
        toast({
          title: "操作规程生成完成",
          description: `已生成${protocolDetailLevel}级别的实验操作规程`,
        });
      } else {
        toast({
          title: "生成失败",
          description: result.error || "无法生成操作规程",
          variant: "destructive"
        });
      }
    } catch (error) {
      console.error('生成操作规程失败:', error);
      toast({
        title: "生成失败",
        description: "系统错误，请稍后重试",
        variant: "destructive"
      });
    } finally {
      setIsLoading(false);
    }
  };

  // 添加优化目标
  const addOptimizationObjective = () => {
    if (newObjective.trim() && !optimizationObjectives.includes(newObjective.trim())) {
      setOptimizationObjectives([...optimizationObjectives, newObjective.trim()]);
      setNewObjective('');
    }
  };

  // 移除优化目标
  const removeOptimizationObjective = (index: number) => {
    setOptimizationObjectives(optimizationObjectives.filter((_, i) => i !== index));
  };

  if (projectLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500 mx-auto mb-4"></div>
          <p className="text-gray-600">加载项目信息...</p>
        </div>
      </div>
    );
  }

  if (!project) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <XCircle className="w-12 h-12 text-red-500 mx-auto mb-4" />
          <p className="text-gray-600">项目不存在或无权访问</p>
          <Button onClick={() => navigate('/dashboard')} className="mt-4">
            返回首页
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 to-pink-100">
      <div className="container mx-auto px-4 py-8">
        {/* 页面标题 */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8"
        >
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-gray-900 mb-2">
                实验方案设计
              </h1>
              <p className="text-gray-600">
                项目：{project.name} | 基于经验书生成精确的实验参数和操作方案
              </p>
            </div>
            <div className="flex space-x-2">
              <Button variant="outline" onClick={() => navigate(`/projects/${projectId}`)}>
                返回项目
              </Button>
            </div>
          </div>
        </motion.div>

        {/* 进度指示器 */}
        {isLoading && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="mb-6"
          >
            <Card>
              <CardContent className="pt-6">
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium">{progressMessage}</span>
                    <span className="text-sm text-gray-500">{progress.toFixed(0)}%</span>
                  </div>
                  <Progress value={progress} className="w-full" />
                </div>
              </CardContent>
            </Card>
          </motion.div>
        )}

        {/* 主要内容 */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* 左侧：实验设计配置 */}
          <div className="lg:col-span-1 space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center">
                  <Flask className="w-5 h-5 mr-2" />
                  实验配置
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {/* 研究问题 */}
                <div>
                  <label className="block text-sm font-medium mb-2">研究问题</label>
                  <Textarea
                    value={researchQuestion}
                    onChange={(e) => setResearchQuestion(e.target.value)}
                    placeholder="例如：采用球磨法制备氮化硼纳米片时，如何使其尺寸更小"
                    rows={3}
                  />
                </div>

                {/* 实验类型 */}
                <div>
                  <label className="block text-sm font-medium mb-2">实验类型</label>
                  <Select value={experimentType} onValueChange={setExperimentType}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="材料制备">材料制备</SelectItem>
                      <SelectItem value="性能测试">性能测试</SelectItem>
                      <SelectItem value="机理研究">机理研究</SelectItem>
                      <SelectItem value="工艺优化">工艺优化</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                {/* 使用主经验 */}
                <div className="flex items-center justify-between">
                  <label className="text-sm font-medium">使用主经验库</label>
                  <Switch
                    checked={useMainExperience}
                    onCheckedChange={setUseMainExperience}
                  />
                </div>

                {/* 设计按钮 */}
                <Button 
                  onClick={handleDesignExperiment}
                  disabled={!researchQuestion.trim() || isLoading}
                  className="w-full"
                >
                  <Flask className="w-4 h-4 mr-2" />
                  设计实验方案
                </Button>
              </CardContent>
            </Card>

            {/* 参数优化配置 */}
            {experimentScheme?.success && (
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center">
                    <Settings className="w-5 h-5 mr-2" />
                    参数优化
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  {/* 优化目标 */}
                  <div>
                    <label className="block text-sm font-medium mb-2">优化目标</label>
                    <div className="flex space-x-2">
                      <Input
                        value={newObjective}
                        onChange={(e) => setNewObjective(e.target.value)}
                        placeholder="例如：提高产率"
                        onKeyPress={(e) => {
                          if (e.key === 'Enter') {
                            addOptimizationObjective();
                          }
                        }}
                      />
                      <Button onClick={addOptimizationObjective} size="sm">
                        添加
                      </Button>
                    </div>
                    
                    {/* 目标列表 */}
                    <div className="flex flex-wrap gap-1 mt-2">
                      {optimizationObjectives.map((objective, index) => (
                        <Badge 
                          key={index} 
                          variant="secondary"
                          className="cursor-pointer"
                          onClick={() => removeOptimizationObjective(index)}
                        >
                          {objective} ×
                        </Badge>
                      ))}
                    </div>
                  </div>

                  {/* 约束条件 */}
                  <div>
                    <label className="block text-sm font-medium mb-2">约束条件</label>
                    <div className="space-y-2">
                      <Input
                        placeholder="温度范围"
                        value={constraints.temperature || ''}
                        onChange={(e) => setConstraints({...constraints, temperature: e.target.value})}
                      />
                      <Input
                        placeholder="时间限制"
                        value={constraints.time || ''}
                        onChange={(e) => setConstraints({...constraints, time: e.target.value})}
                      />
                      <Input
                        placeholder="成本限制"
                        value={constraints.cost || ''}
                        onChange={(e) => setConstraints({...constraints, cost: e.target.value})}
                      />
                    </div>
                  </div>

                  {/* 优化按钮 */}
                  <Button 
                    onClick={handleOptimizeParameters}
                    disabled={optimizationObjectives.length === 0 || isLoading}
                    className="w-full"
                    variant="outline"
                  >
                    <Zap className="w-4 h-4 mr-2" />
                    优化参数
                  </Button>
                </CardContent>
              </Card>
            )}
          </div>

          {/* 右侧：实验方案结果 */}
          <div className="lg:col-span-2">
            {experimentScheme?.success ? (
              <Tabs defaultValue="scheme" className="space-y-6">
                <TabsList className="grid w-full grid-cols-4">
                  <TabsTrigger value="scheme">实验方案</TabsTrigger>
                  <TabsTrigger value="optimization">参数优化</TabsTrigger>
                  <TabsTrigger value="protocol">操作规程</TabsTrigger>
                  <TabsTrigger value="risk">风险评估</TabsTrigger>
                </TabsList>

                {/* 实验方案详情 */}
                <TabsContent value="scheme">
                  <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="space-y-6"
                  >
                    {/* 方案概览 */}
                    <Card>
                      <CardHeader>
                        <CardTitle className="flex items-center">
                          <Target className="w-5 h-5 mr-2" />
                          实验方案概览
                        </CardTitle>
                      </CardHeader>
                      <CardContent>
                        {experimentScheme.detailed_scheme?.scheme_overview && (
                          <div className="space-y-3">
                            <div>
                              <strong>实验目标：</strong>
                              <p className="mt-1 text-gray-700">
                                {experimentScheme.detailed_scheme.scheme_overview.objective}
                              </p>
                            </div>
                            
                            {experimentScheme.detailed_scheme.scheme_overview.innovation_points && (
                              <div>
                                <strong>创新点：</strong>
                                <ul className="list-disc list-inside mt-1 space-y-1">
                                  {experimentScheme.detailed_scheme.scheme_overview.innovation_points.map((point: string, index: number) => (
                                    <li key={index} className="text-gray-700">{point}</li>
                                  ))}
                                </ul>
                              </div>
                            )}
                          </div>
                        )}
                      </CardContent>
                    </Card>

                    {/* 详细方案部分 */}
                    {experimentScheme.detailed_scheme?.detailed_sections && (
                      <div className="space-y-4">
                        {Object.entries(experimentScheme.detailed_scheme.detailed_sections).map(([sectionName, sectionData]: [string, any]) => (
                          <Card key={sectionName}>
                            <CardHeader>
                              <CardTitle className="text-lg">{sectionName}</CardTitle>
                              {sectionData.description && (
                                <CardDescription>{sectionData.description}</CardDescription>
                              )}
                            </CardHeader>
                            <CardContent>
                              {sectionData.content && (
                                <div className="space-y-2">
                                  {Object.entries(sectionData.content).map(([field, value]: [string, any]) => (
                                    <div key={field}>
                                      <strong>{field}：</strong>
                                      <span className="ml-2 text-gray-700">{String(value)}</span>
                                    </div>
                                  ))}
                                </div>
                              )}
                              
                              {sectionData.key_points && (
                                <div className="mt-3">
                                  <strong>关键要点：</strong>
                                  <ul className="list-disc list-inside mt-1 space-y-1">
                                    {sectionData.key_points.map((point: string, index: number) => (
                                      <li key={index} className="text-gray-700">{point}</li>
                                    ))}
                                  </ul>
                                </div>
                              )}
                            </CardContent>
                          </Card>
                        ))}
                      </div>
                    )}

                    {/* 实验流程 */}
                    {experimentScheme.detailed_scheme?.experimental_workflow && (
                      <Card>
                        <CardHeader>
                          <CardTitle>实验流程</CardTitle>
                        </CardHeader>
                        <CardContent>
                          <div className="space-y-4">
                            {experimentScheme.detailed_scheme.experimental_workflow.map((phase: any, index: number) => (
                              <div key={index} className="flex items-start space-x-4">
                                <div className="flex-shrink-0 w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center">
                                  <span className="text-sm font-medium text-blue-600">{index + 1}</span>
                                </div>
                                <div className="flex-1">
                                  <h4 className="font-medium">{phase.phase}</h4>
                                  <p className="text-sm text-gray-600 mt-1">预估时间：{phase.duration}</p>
                                  {phase.steps && (
                                    <ul className="list-disc list-inside mt-2 text-sm text-gray-700 space-y-1">
                                      {phase.steps.map((step: string, stepIndex: number) => (
                                        <li key={stepIndex}>{step}</li>
                                      ))}
                                    </ul>
                                  )}
                                </div>
                              </div>
                            ))}
                          </div>
                        </CardContent>
                      </Card>
                    )}
                  </motion.div>
                </TabsContent>

                {/* 参数优化结果 */}
                <TabsContent value="optimization">
                  <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="space-y-6"
                  >
                    {optimizationResult?.success ? (
                      <div className="space-y-6">
                        {/* 优化策略 */}
                        {optimizationResult.selected_strategy && (
                          <Card>
                            <CardHeader>
                              <CardTitle>选择的优化策略</CardTitle>
                            </CardHeader>
                            <CardContent>
                              <div className="space-y-3">
                                <div>
                                  <strong>策略名称：</strong>
                                  <span className="ml-2">{optimizationResult.selected_strategy.strategy_name}</span>
                                </div>
                                <div>
                                  <strong>策略描述：</strong>
                                  <p className="mt-1 text-gray-700">
                                    {optimizationResult.selected_strategy.strategy_info?.description}
                                  </p>
                                </div>
                                <div>
                                  <strong>选择理由：</strong>
                                  <p className="mt-1 text-gray-700">
                                    {optimizationResult.selected_strategy.selection_reason}
                                  </p>
                                </div>
                              </div>
                            </CardContent>
                          </Card>
                        )}

                        {/* 优化设计 */}
                        {optimizationResult.optimization_design && (
                          <Card>
                            <CardHeader>
                              <CardTitle>优化实验设计</CardTitle>
                            </CardHeader>
                            <CardContent>
                              <div className="grid grid-cols-2 gap-4 mb-4">
                                <div className="text-center p-3 bg-blue-50 rounded-lg">
                                  <div className="text-2xl font-bold text-blue-600">
                                    {optimizationResult.optimization_design.design_overview?.total_experiments || 0}
                                  </div>
                                  <div className="text-sm text-gray-600">实验次数</div>
                                </div>
                                <div className="text-center p-3 bg-green-50 rounded-lg">
                                  <div className="text-2xl font-bold text-green-600">
                                    {optimizationResult.optimization_design.design_overview?.estimated_duration || '未知'}
                                  </div>
                                  <div className="text-sm text-gray-600">预估时间</div>
                                </div>
                              </div>
                              
                              {optimizationResult.optimization_design.experimental_matrix && (
                                <div>
                                  <strong>实验矩阵：</strong>
                                  <div className="mt-2 space-y-2 max-h-40 overflow-y-auto">
                                    {optimizationResult.optimization_design.experimental_matrix.slice(0, 5).map((exp: any, index: number) => (
                                      <div key={index} className="p-2 bg-gray-50 rounded text-sm">
                                        <strong>{exp.experiment_id}：</strong>
                                        {Object.entries(exp.parameters || {}).map(([param, value]: [string, any]) => (
                                          <span key={param} className="ml-2">
                                            {param}={String(value)}
                                          </span>
                                        ))}
                                      </div>
                                    ))}
                                  </div>
                                </div>
                              )}
                            </CardContent>
                          </Card>
                        )}

                        {/* 效果预测 */}
                        {optimizationResult.effect_prediction && (
                          <Card>
                            <CardHeader>
                              <CardTitle className="flex items-center">
                                <TrendingUp className="w-5 h-5 mr-2" />
                                优化效果预测
                              </CardTitle>
                            </CardHeader>
                            <CardContent>
                              {optimizationResult.effect_prediction.performance_predictions && (
                                <div className="space-y-3">
                                  {optimizationResult.effect_prediction.performance_predictions.map((pred: any, index: number) => (
                                    <div key={index} className="p-3 bg-gray-50 rounded-lg">
                                      <div className="flex justify-between items-center">
                                        <strong>{pred.metric}</strong>
                                        <Badge variant={pred.confidence_level === 'high' ? 'default' : 'secondary'}>
                                          {pred.confidence_level}
                                        </Badge>
                                      </div>
                                      <div className="mt-1 text-sm text-gray-600">
                                        预期改进：{pred.predicted_improvement} ({pred.improvement_percentage}%)
                                      </div>
                                    </div>
                                  ))}
                                </div>
                              )}
                              
                              {optimizationResult.effect_prediction.success_probability && (
                                <div className="mt-4 p-3 bg-blue-50 rounded-lg">
                                  <strong>成功概率：</strong>
                                  <div className="mt-2 grid grid-cols-3 gap-2 text-sm">
                                    <div className="text-center">
                                      <div className="font-bold text-green-600">
                                        {(optimizationResult.effect_prediction.success_probability.overall_success * 100).toFixed(0)}%
                                      </div>
                                      <div className="text-gray-600">整体成功</div>
                                    </div>
                                    <div className="text-center">
                                      <div className="font-bold text-yellow-600">
                                        {(optimizationResult.effect_prediction.success_probability.partial_success * 100).toFixed(0)}%
                                      </div>
                                      <div className="text-gray-600">部分成功</div>
                                    </div>
                                    <div className="text-center">
                                      <div className="font-bold text-red-600">
                                        {(optimizationResult.effect_prediction.success_probability.failure_risk * 100).toFixed(0)}%
                                      </div>
                                      <div className="text-gray-600">失败风险</div>
                                    </div>
                                  </div>
                                </div>
                              )}
                            </CardContent>
                          </Card>
                        )}
                      </div>
                    ) : (
                      <Card>
                        <CardContent className="pt-6">
                          <div className="text-center py-8">
                            <Settings className="w-12 h-12 mx-auto mb-4 text-gray-400" />
                            <p className="text-gray-600">请先设计实验方案，然后进行参数优化</p>
                            <Button 
                              onClick={handleOptimizeParameters}
                              disabled={!experimentScheme?.success || optimizationObjectives.length === 0}
                              className="mt-4"
                            >
                              开始参数优化
                            </Button>
                          </div>
                        </CardContent>
                      </Card>
                    )}
                  </motion.div>
                </TabsContent>

                {/* 实验操作规程 */}
                <TabsContent value="protocol">
                  <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="space-y-6"
                  >
                    <Card>
                      <CardHeader>
                        <CardTitle className="flex items-center">
                          <BookOpen className="w-5 h-5 mr-2" />
                          实验操作规程
                        </CardTitle>
                        <CardDescription>
                          生成详细的实验操作步骤和注意事项
                        </CardDescription>
                      </CardHeader>
                      <CardContent className="space-y-4">
                        {/* 详细程度选择 */}
                        <div className="flex items-center space-x-4">
                          <label className="text-sm font-medium">详细程度：</label>
                          <Select value={protocolDetailLevel} onValueChange={(value: any) => setProtocolDetailLevel(value)}>
                            <SelectTrigger className="w-32">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="basic">基础版</SelectItem>
                              <SelectItem value="detailed">详细版</SelectItem>
                              <SelectItem value="expert">专家版</SelectItem>
                            </SelectContent>
                          </Select>
                          <Button 
                            onClick={handleGenerateProtocol}
                            disabled={isLoading}
                          >
                            生成规程
                          </Button>
                        </div>

                        {/* 操作规程内容 */}
                        {experimentalProtocol?.success && experimentalProtocol.protocol && (
                          <div className="space-y-4">
                            {/* 规程信息 */}
                            <div className="p-4 bg-blue-50 rounded-lg">
                              <h4 className="font-semibold mb-2">
                                {experimentalProtocol.protocol.protocol_info?.title}
                              </h4>
                              <div className="grid grid-cols-2 gap-4 text-sm">
                                <div>
                                  <strong>版本：</strong> {experimentalProtocol.protocol.protocol_info?.version}
                                </div>
                                <div>
                                  <strong>预估时间：</strong> {experimentalProtocol.protocol.protocol_info?.estimated_duration}
                                </div>
                              </div>
                            </div>

                            {/* 安全注意事项 */}
                            {experimentalProtocol.protocol.safety_precautions && (
                              <Card>
                                <CardHeader>
                                  <CardTitle className="flex items-center text-red-600">
                                    <Shield className="w-4 h-4 mr-2" />
                                    安全注意事项
                                  </CardTitle>
                                </CardHeader>
                                <CardContent>
                                  <ul className="list-disc list-inside space-y-1">
                                    {experimentalProtocol.protocol.safety_precautions.map((precaution: string, index: number) => (
                                      <li key={index} className="text-gray-700">{precaution}</li>
                                    ))}
                                  </ul>
                                </CardContent>
                              </Card>
                            )}

                            {/* 实验步骤 */}
                            {experimentalProtocol.protocol.experimental_procedure && (
                              <Card>
                                <CardHeader>
                                  <CardTitle>实验步骤</CardTitle>
                                </CardHeader>
                                <CardContent>
                                  <div className="space-y-4">
                                    {experimentalProtocol.protocol.experimental_procedure.map((step: any, index: number) => (
                                      <div key={index} className="border-l-4 border-blue-200 pl-4">
                                        <h4 className="font-medium">步骤 {step.step}: {step.title}</h4>
                                        <p className="text-gray-700 mt-1">{step.description}</p>
                                        
                                        {step.parameters && (
                                          <div className="mt-2">
                                            <strong className="text-sm">参数：</strong>
                                            <div className="flex flex-wrap gap-2 mt-1">
                                              {Object.entries(step.parameters).map(([param, value]: [string, any]) => (
                                                <Badge key={param} variant="outline">
                                                  {param}: {String(value)}
                                                </Badge>
                                              ))}
                                            </div>
                                          </div>
                                        )}
                                        
                                        {step.expected_result && (
                                          <div className="mt-2 text-sm">
                                            <strong>预期结果：</strong> {step.expected_result}
                                          </div>
                                        )}
                                      </div>
                                    ))}
                                  </div>
                                </CardContent>
                              </Card>
                            )}
                          </div>
                        )}
                      </CardContent>
                    </Card>
                  </motion.div>
                </TabsContent>

                {/* 风险评估 */}
                <TabsContent value="risk">
                  <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="space-y-6"
                  >
                    {experimentScheme.risk_assessment && (
                      <div className="space-y-4">
                        {/* 整体风险等级 */}
                        <Card>
                          <CardHeader>
                            <CardTitle className="flex items-center">
                              <AlertTriangle className="w-5 h-5 mr-2" />
                              风险评估总览
                            </CardTitle>
                          </CardHeader>
                          <CardContent>
                            <div className="flex items-center justify-between">
                              <span>整体风险等级：</span>
                              <Badge 
                                variant={
                                  experimentScheme.risk_assessment.overall_risk_level === 'high' ? 'destructive' :
                                  experimentScheme.risk_assessment.overall_risk_level === 'medium' ? 'default' : 'secondary'
                                }
                              >
                                {experimentScheme.risk_assessment.overall_risk_level}
                              </Badge>
                            </div>
                          </CardContent>
                        </Card>

                        {/* 各类风险 */}
                        {['safety_risks', 'technical_risks', 'quality_risks', 'resource_risks'].map((riskType) => {
                          const risks = experimentScheme.risk_assessment[riskType];
                          if (!risks || risks.length === 0) return null;

                          const riskTypeNames = {
                            safety_risks: '安全风险',
                            technical_risks: '技术风险', 
                            quality_risks: '质量风险',
                            resource_risks: '资源风险'
                          };

                          return (
                            <Card key={riskType}>
                              <CardHeader>
                                <CardTitle className="text-lg">
                                  {riskTypeNames[riskType as keyof typeof riskTypeNames]}
                                </CardTitle>
                              </CardHeader>
                              <CardContent>
                                <div className="space-y-3">
                                  {risks.map((risk: any, index: number) => (
                                    <div key={index} className="p-3 border rounded-lg">
                                      <div className="flex items-center justify-between mb-2">
                                        <strong>{risk.risk_type}</strong>
                                        <div className="flex space-x-2">
                                          {risk.severity && (
                                            <Badge variant={risk.severity === 'high' ? 'destructive' : 'secondary'}>
                                              {risk.severity}
                                            </Badge>
                                          )}
                                          {risk.probability && (
                                            <Badge variant="outline">
                                              概率: {risk.probability}
                                            </Badge>
                                          )}
                                        </div>
                                      </div>
                                      <p className="text-gray-700 text-sm mb-2">{risk.description}</p>
                                      
                                      {(risk.mitigation_measures || risk.prevention_methods || risk.control_measures) && (
                                        <div className="mt-2">
                                          <strong className="text-sm">缓解措施：</strong>
                                          <ul className="list-disc list-inside mt-1 text-sm text-gray-600">
                                            {(risk.mitigation_measures || risk.prevention_methods || risk.control_measures || []).map((measure: string, idx: number) => (
                                              <li key={idx}>{measure}</li>
                                            ))}
                                          </ul>
                                        </div>
                                      )}
                                    </div>
                                  ))}
                                </div>
                              </CardContent>
                            </Card>
                          );
                        })}
                      </div>
                    )}
                  </motion.div>
                </TabsContent>
              </Tabs>
            ) : (
              <Card>
                <CardContent className="pt-6">
                  <div className="text-center py-12">
                    <Flask className="w-16 h-16 mx-auto mb-4 text-gray-400" />
                    <h3 className="text-xl font-semibold text-gray-900 mb-2">
                      开始设计实验方案
                    </h3>
                    <p className="text-gray-600 mb-6">
                      请在左侧配置实验参数，然后点击"设计实验方案"开始
                    </p>
                    <div className="max-w-md mx-auto text-left space-y-2">
                      <div className="flex items-center text-sm text-gray-600">
                        <CheckCircle2 className="w-4 h-4 mr-2 text-green-500" />
                        基于经验书智能生成方案
                      </div>
                      <div className="flex items-center text-sm text-gray-600">
                        <CheckCircle2 className="w-4 h-4 mr-2 text-green-500" />
                        提供详细的实验步骤
                      </div>
                      <div className="flex items-center text-sm text-gray-600">
                        <CheckCircle2 className="w-4 h-4 mr-2 text-green-500" />
                        包含风险评估和安全建议
                      </div>
                      <div className="flex items-center text-sm text-gray-600">
                        <CheckCircle2 className="w-4 h-4 mr-2 text-green-500" />
                        支持参数优化和效果预测
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}
          </div>
        </div>

        {/* 操作按钮 */}
        {experimentScheme?.success && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="mt-8 flex justify-center space-x-4"
          >
            <Button variant="outline">
              <Download className="w-4 h-4 mr-2" />
              导出方案
            </Button>
            <Button variant="outline">
              <Share2 className="w-4 h-4 mr-2" />
              分享方案
            </Button>
          </motion.div>
        )}
      </div>
    </div>
  );
};

export default ExperimentDesignPage;