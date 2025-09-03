/**
 * 研究方向确定页面 - 支持多种确定方式
 * 包括对话式交互、文件上传、预设菜单选择
 */

import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Upload, 
  MessageCircle, 
  Menu, 
  FileText, 
  Brain,
  ChevronRight,
  CheckCircle,
  AlertCircle,
  Lightbulb,
  Target,
  BookOpen,
  ArrowRight
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Separator } from '@/components/ui/separator';
import { useToast } from '@/components/ui/use-toast';
import { researchDirectionService } from '@/services/researchDirectionService';
import { ErrorHandler } from '@/utils/errorHandling';

interface ConversationMessage {
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
}

interface FileAnalysisResult {
  success: boolean;
  file_info?: any;
  analysis_result?: any;
  research_direction?: any;
  project_suggestions?: any;
}

interface DisciplineOption {
  name: string;
  path: string[];
  has_children: boolean;
  children_count?: number;
  keywords?: string[];
  description?: string;
}

const ResearchDirectionPage: React.FC = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  
  // 状态管理
  const [activeTab, setActiveTab] = useState<'conversation' | 'file' | 'menu'>('conversation');
  const [isLoading, setIsLoading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [progressMessage, setProgressMessage] = useState('');
  
  // 对话式确定状态
  const [conversationHistory, setConversationHistory] = useState<ConversationMessage[]>([]);
  const [currentInput, setCurrentInput] = useState('');
  const [analysisResult, setAnalysisResult] = useState<any>(null);
  const [isComplete, setIsComplete] = useState(false);
  
  // 文件上传状态
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [fileAnalysisResult, setFileAnalysisResult] = useState<FileAnalysisResult | null>(null);
  const [dragActive, setDragActive] = useState(false);
  
  // 菜单选择状态
  const [selectedPath, setSelectedPath] = useState<string[]>([]);
  const [menuOptions, setMenuOptions] = useState<DisciplineOption[]>([]);
  const [isLeafNode, setIsLeafNode] = useState(false);
  
  // 最终结果状态
  const [finalDirection, setFinalDirection] = useState<any>(null);

  // 初始化菜单选项
  useEffect(() => {
    if (activeTab === 'menu') {
      loadMenuOptions();
    }
  }, [activeTab, selectedPath]);

  const loadMenuOptions = async () => {
    try {
      const result = await researchDirectionService.getDisciplineMenuSuggestions(selectedPath);
      if (result.success) {
        setMenuOptions(result.options || []);
        setIsLeafNode(result.is_leaf || false);
      }
    } catch (error) {
      console.error('加载菜单选项失败:', error);
    }
  };

  // 对话式确定研究方向
  const handleConversationSubmit = async () => {
    if (!currentInput.trim()) return;
    
    setIsLoading(true);
    setProgress(0);
    
    try {
      const newMessage: ConversationMessage = {
        role: 'user',
        content: currentInput,
        timestamp: new Date().toISOString()
      };
      
      const updatedHistory = [...conversationHistory, newMessage];
      setConversationHistory(updatedHistory);
      setCurrentInput('');
      
      const result = await researchDirectionService.determineResearchDirectionInteractive(
        currentInput,
        updatedHistory,
        (message: string, progress: number) => {
          setProgressMessage(message);
          setProgress(progress);
        }
      );
      
      if (result.success) {
        setConversationHistory(result.conversation_history);
        setAnalysisResult(result.analysis_result);
        setIsComplete(result.is_complete);
        
        if (result.is_complete) {
          toast({
            title: "研究方向确定完成",
            description: "已成功确定您的研究方向",
          });
        } else {
          // 添加助手回复
          const assistantMessage: ConversationMessage = {
            role: 'assistant',
            content: result.guidance_result?.next_questions?.join('\n') || '请提供更多信息',
            timestamp: new Date().toISOString()
          };
          setConversationHistory(prev => [...prev, assistantMessage]);
        }
      } else {
        toast({
          title: "分析失败",
          description: result.error || "无法分析研究方向",
          variant: "destructive"
        });
      }
    } catch (error) {
      console.error('对话分析失败:', error);
      toast({
        title: "分析失败", 
        description: "系统错误，请稍后重试",
        variant: "destructive"
      });
    } finally {
      setIsLoading(false);
      setProgress(0);
      setProgressMessage('');
    }
  };

  // 文件上传处理
  const handleFileUpload = async (file: File) => {
    setIsLoading(true);
    setProgress(0);
    setSelectedFile(file);
    
    try {
      const result = await researchDirectionService.analyzeFileForResearchDirection(
        file,
        (message: string, progress: number) => {
          setProgressMessage(message);
          setProgress(progress);
        }
      );
      
      setFileAnalysisResult(result);
      
      if (result.success) {
        toast({
          title: "文件分析完成",
          description: `已成功分析文件 ${file.name}`,
        });
      } else {
        toast({
          title: "文件分析失败",
          description: result.error || "无法分析文件内容",
          variant: "destructive"
        });
      }
    } catch (error) {
      console.error('文件分析失败:', error);
      toast({
        title: "文件分析失败",
        description: "系统错误，请稍后重试", 
        variant: "destructive"
      });
    } finally {
      setIsLoading(false);
      setProgress(0);
      setProgressMessage('');
    }
  };

  // 菜单选择处理
  const handleMenuSelection = async (option: DisciplineOption) => {
    if (option.has_children) {
      setSelectedPath(option.path);
    } else {
      // 叶子节点，完成选择
      setIsLoading(true);
      try {
        const result = await researchDirectionService.finalizeFromMenuSelection(option);
        if (result.success) {
          setFinalDirection(result);
          setIsComplete(true);
          toast({
            title: "研究方向确定完成",
            description: `已选择: ${option.path.join(' > ')}`,
          });
        }
      } catch (error) {
        console.error('菜单选择失败:', error);
      } finally {
        setIsLoading(false);
      }
    }
  };

  // 最终确定研究方向
  const handleFinalizeDirection = async (sourceData: any, sourceType: string) => {
    setIsLoading(true);
    
    try {
      const result = await researchDirectionService.finalizeResearchDirection(
        sourceData,
        sourceType
      );
      
      if (result.success) {
        setFinalDirection(result);
        toast({
          title: "研究方向最终确定",
          description: "可以开始创建项目了",
        });
      } else {
        toast({
          title: "确定失败",
          description: result.error || "无法最终确定研究方向",
          variant: "destructive"
        });
      }
    } catch (error) {
      console.error('最终确定失败:', error);
      toast({
        title: "确定失败",
        description: "系统错误，请稍后重试",
        variant: "destructive"
      });
    } finally {
      setIsLoading(false);
    }
  };

  // 创建项目
  const handleCreateProject = () => {
    if (finalDirection) {
      navigate('/projects/create', { 
        state: { researchDirection: finalDirection } 
      });
    }
  };

  // 文件拖拽处理
  const handleDrag = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFileUpload(e.dataTransfer.files[0]);
    }
  }, []);

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
      <div className="container mx-auto px-4 py-8">
        {/* 页面标题 */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center mb-8"
        >
          <h1 className="text-4xl font-bold text-gray-900 mb-4">
            确定研究方向
          </h1>
          <p className="text-xl text-gray-600 max-w-2xl mx-auto">
            通过多种方式智能确定您的研究方向，为文献分析做好准备
          </p>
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

        {/* 选择方式标签 */}
        <div className="flex justify-center mb-8">
          <div className="bg-white rounded-lg p-1 shadow-md">
            {[
              { key: 'conversation', label: '对话确定', icon: MessageCircle },
              { key: 'file', label: '文件上传', icon: Upload },
              { key: 'menu', label: '菜单选择', icon: Menu }
            ].map(({ key, label, icon: Icon }) => (
              <Button
                key={key}
                variant={activeTab === key ? "default" : "ghost"}
                onClick={() => setActiveTab(key as any)}
                className="mx-1"
              >
                <Icon className="w-4 h-4 mr-2" />
                {label}
              </Button>
            ))}
          </div>
        </div>

        {/* 主要内容区域 */}
        <div className="max-w-4xl mx-auto">
          <AnimatePresence mode="wait">
            {/* 对话式确定 */}
            {activeTab === 'conversation' && (
              <motion.div
                key="conversation"
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 20 }}
                className="space-y-6"
              >
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center">
                      <MessageCircle className="w-5 h-5 mr-2" />
                      智能对话确定研究方向
                    </CardTitle>
                    <CardDescription>
                      通过与AI助手对话，逐步明确您的研究方向和目标
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    {/* 对话历史 */}
                    <div className="bg-gray-50 rounded-lg p-4 max-h-96 overflow-y-auto">
                      {conversationHistory.length === 0 ? (
                        <div className="text-center text-gray-500 py-8">
                          <Brain className="w-12 h-12 mx-auto mb-4 text-gray-400" />
                          <p>开始描述您的研究方向，AI助手将帮助您完善细节</p>
                        </div>
                      ) : (
                        <div className="space-y-4">
                          {conversationHistory.map((message, index) => (
                            <div
                              key={index}
                              className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}
                            >
                              <div
                                className={`max-w-xs lg:max-w-md px-4 py-2 rounded-lg ${
                                  message.role === 'user'
                                    ? 'bg-blue-500 text-white'
                                    : 'bg-white text-gray-900 border'
                                }`}
                              >
                                <p className="text-sm">{message.content}</p>
                                <p className="text-xs opacity-70 mt-1">
                                  {new Date(message.timestamp).toLocaleTimeString()}
                                </p>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* 输入区域 */}
                    {!isComplete && (
                      <div className="flex space-x-2">
                        <Textarea
                          value={currentInput}
                          onChange={(e) => setCurrentInput(e.target.value)}
                          placeholder="请描述您的研究方向、研究目标或相关信息..."
                          className="flex-1"
                          onKeyPress={(e) => {
                            if (e.key === 'Enter' && !e.shiftKey) {
                              e.preventDefault();
                              handleConversationSubmit();
                            }
                          }}
                        />
                        <Button 
                          onClick={handleConversationSubmit}
                          disabled={!currentInput.trim() || isLoading}
                        >
                          发送
                        </Button>
                      </div>
                    )}

                    {/* 分析结果 */}
                    {analysisResult && (
                      <div className="mt-4 p-4 bg-blue-50 rounded-lg">
                        <h4 className="font-semibold mb-2">当前分析结果：</h4>
                        <div className="space-y-2">
                          <p><strong>完整度：</strong> {(analysisResult.completeness * 100).toFixed(0)}%</p>
                          {analysisResult.extracted_info && (
                            <div>
                              <p><strong>研究主题：</strong> {analysisResult.extracted_info.research_topic || '待确定'}</p>
                              {analysisResult.extracted_info.keywords && (
                                <div>
                                  <strong>关键词：</strong>
                                  <div className="flex flex-wrap gap-1 mt-1">
                                    {analysisResult.extracted_info.keywords.map((keyword: string, index: number) => (
                                      <Badge key={index} variant="secondary">{keyword}</Badge>
                                    ))}
                                  </div>
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      </div>
                    )}

                    {/* 完成状态 */}
                    {isComplete && analysisResult && (
                      <motion.div
                        initial={{ opacity: 0, scale: 0.95 }}
                        animate={{ opacity: 1, scale: 1 }}
                        className="mt-4 p-4 bg-green-50 border border-green-200 rounded-lg"
                      >
                        <div className="flex items-center mb-3">
                          <CheckCircle className="w-5 h-5 text-green-500 mr-2" />
                          <h4 className="font-semibold text-green-800">研究方向确定完成</h4>
                        </div>
                        <Button 
                          onClick={() => handleFinalizeDirection(analysisResult, 'interactive')}
                          className="w-full"
                        >
                          最终确定并创建项目
                        </Button>
                      </motion.div>
                    )}
                  </CardContent>
                </Card>
              </motion.div>
            )}

            {/* 文件上传确定 */}
            {activeTab === 'file' && (
              <motion.div
                key="file"
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 20 }}
                className="space-y-6"
              >
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center">
                      <Upload className="w-5 h-5 mr-2" />
                      文件上传确定研究方向
                    </CardTitle>
                    <CardDescription>
                      上传项目书、申请书、PPT等文件，AI将自动分析并确定研究方向
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    {/* 文件上传区域 */}
                    <div
                      className={`border-2 border-dashed rounded-lg p-8 text-center transition-colors ${
                        dragActive 
                          ? 'border-blue-400 bg-blue-50' 
                          : 'border-gray-300 hover:border-gray-400'
                      }`}
                      onDragEnter={handleDrag}
                      onDragLeave={handleDrag}
                      onDragOver={handleDrag}
                      onDrop={handleDrop}
                    >
                      {selectedFile ? (
                        <div className="space-y-2">
                          <FileText className="w-12 h-12 mx-auto text-blue-500" />
                          <p className="font-medium">{selectedFile.name}</p>
                          <p className="text-sm text-gray-500">
                            {(selectedFile.size / 1024 / 1024).toFixed(2)} MB
                          </p>
                          <Button
                            variant="outline"
                            onClick={() => setSelectedFile(null)}
                          >
                            重新选择
                          </Button>
                        </div>
                      ) : (
                        <div className="space-y-4">
                          <Upload className="w-12 h-12 mx-auto text-gray-400" />
                          <div>
                            <p className="text-lg font-medium">拖拽文件到此处或点击上传</p>
                            <p className="text-sm text-gray-500 mt-1">
                              支持 PDF, DOCX, PPTX, TXT 等格式
                            </p>
                          </div>
                          <input
                            type="file"
                            id="file-upload"
                            className="hidden"
                            accept=".pdf,.docx,.pptx,.txt,.doc,.ppt"
                            onChange={(e) => {
                              if (e.target.files && e.target.files[0]) {
                                handleFileUpload(e.target.files[0]);
                              }
                            }}
                          />
                          <Button
                            onClick={() => document.getElementById('file-upload')?.click()}
                            variant="outline"
                          >
                            选择文件
                          </Button>
                        </div>
                      )}
                    </div>

                    {/* 文件分析结果 */}
                    {fileAnalysisResult && (
                      <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="mt-6"
                      >
                        {fileAnalysisResult.success ? (
                          <div className="space-y-4">
                            <div className="p-4 bg-green-50 border border-green-200 rounded-lg">
                              <div className="flex items-center mb-3">
                                <CheckCircle className="w-5 h-5 text-green-500 mr-2" />
                                <h4 className="font-semibold text-green-800">文件分析完成</h4>
                              </div>
                              
                              {fileAnalysisResult.research_direction && (
                                <div className="space-y-3">
                                  <div>
                                    <strong>研究方向：</strong>
                                    <p className="mt-1">{fileAnalysisResult.research_direction.research_direction}</p>
                                  </div>
                                  
                                  {fileAnalysisResult.research_direction.keywords && (
                                    <div>
                                      <strong>关键词：</strong>
                                      <div className="flex flex-wrap gap-1 mt-1">
                                        {fileAnalysisResult.research_direction.keywords.map((keyword: string, index: number) => (
                                          <Badge key={index} variant="secondary">{keyword}</Badge>
                                        ))}
                                      </div>
                                    </div>
                                  )}
                                  
                                  <div>
                                    <strong>置信度：</strong>
                                    <span className="ml-2 text-blue-600 font-medium">
                                      {(fileAnalysisResult.research_direction.confidence_score || 0).toFixed(1)}/10
                                    </span>
                                  </div>
                                </div>
                              )}
                              
                              <Button 
                                onClick={() => handleFinalizeDirection(fileAnalysisResult, 'file')}
                                className="w-full mt-4"
                              >
                                确定此研究方向
                              </Button>
                            </div>
                          </div>
                        ) : (
                          <div className="p-4 bg-red-50 border border-red-200 rounded-lg">
                            <div className="flex items-center">
                              <AlertCircle className="w-5 h-5 text-red-500 mr-2" />
                              <span className="text-red-800">文件分析失败：{fileAnalysisResult.error}</span>
                            </div>
                          </div>
                        )}
                      </motion.div>
                    )}
                  </CardContent>
                </Card>
              </motion.div>
            )}

            {/* 菜单选择确定 */}
            {activeTab === 'menu' && (
              <motion.div
                key="menu"
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 20 }}
                className="space-y-6"
              >
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center">
                      <Menu className="w-5 h-5 mr-2" />
                      学科分类选择
                    </CardTitle>
                    <CardDescription>
                      通过学科分类菜单逐步定位您的具体研究领域
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    {/* 当前路径 */}
                    {selectedPath.length > 0 && (
                      <div className="flex items-center space-x-2 text-sm text-gray-600">
                        <span>当前位置：</span>
                        {selectedPath.map((path, index) => (
                          <React.Fragment key={index}>
                            <span className="font-medium">{path}</span>
                            {index < selectedPath.length - 1 && <ChevronRight className="w-4 h-4" />}
                          </React.Fragment>
                        ))}
                      </div>
                    )}

                    {/* 返回按钮 */}
                    {selectedPath.length > 0 && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setSelectedPath(selectedPath.slice(0, -1))}
                      >
                        返回上级
                      </Button>
                    )}

                    {/* 选项列表 */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {menuOptions.map((option, index) => (
                        <motion.div
                          key={index}
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ delay: index * 0.1 }}
                        >
                          <Card 
                            className="cursor-pointer hover:shadow-md transition-shadow"
                            onClick={() => handleMenuSelection(option)}
                          >
                            <CardContent className="p-4">
                              <div className="flex items-center justify-between">
                                <div>
                                  <h4 className="font-medium">{option.name}</h4>
                                  {option.description && (
                                    <p className="text-sm text-gray-500 mt-1">{option.description}</p>
                                  )}
                                  {option.keywords && (
                                    <div className="flex flex-wrap gap-1 mt-2">
                                      {option.keywords.slice(0, 3).map((keyword, idx) => (
                                        <Badge key={idx} variant="outline" className="text-xs">
                                          {keyword}
                                        </Badge>
                                      ))}
                                    </div>
                                  )}
                                </div>
                                {option.has_children && (
                                  <ChevronRight className="w-5 h-5 text-gray-400" />
                                )}
                              </div>
                            </CardContent>
                          </Card>
                        </motion.div>
                      ))}
                    </div>

                    {/* 叶子节点确认 */}
                    {isLeafNode && menuOptions.length > 0 && (
                      <motion.div
                        initial={{ opacity: 0, scale: 0.95 }}
                        animate={{ opacity: 1, scale: 1 }}
                        className="mt-6 p-4 bg-blue-50 border border-blue-200 rounded-lg"
                      >
                        <div className="flex items-center mb-3">
                          <Target className="w-5 h-5 text-blue-500 mr-2" />
                          <h4 className="font-semibold text-blue-800">已到达具体研究方向</h4>
                        </div>
                        <p className="text-blue-700 mb-3">
                          当前选择：{selectedPath.join(' > ')}
                        </p>
                        <div className="flex flex-wrap gap-1 mb-3">
                          {menuOptions[0]?.keywords?.map((keyword, index) => (
                            <Badge key={index} variant="secondary">{keyword}</Badge>
                          ))}
                        </div>
                        <Button 
                          onClick={() => handleMenuSelection(menuOptions[0])}
                          className="w-full"
                        >
                          确定此研究方向
                        </Button>
                      </motion.div>
                    )}
                  </CardContent>
                </Card>
              </motion.div>
            )}
          </AnimatePresence>

          {/* 最终确定结果 */}
          {finalDirection && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="mt-8"
            >
              <Card className="border-green-200 bg-green-50">
                <CardHeader>
                  <CardTitle className="flex items-center text-green-800">
                    <CheckCircle className="w-6 h-6 mr-2" />
                    研究方向确定完成
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {/* 研究方向信息 */}
                    <div className="space-y-3">
                      <h4 className="font-semibold flex items-center">
                        <BookOpen className="w-4 h-4 mr-2" />
                        研究方向信息
                      </h4>
                      <div className="space-y-2">
                        <p><strong>研究方向：</strong> {finalDirection.research_direction?.research_direction}</p>
                        <p><strong>学科领域：</strong> {finalDirection.research_direction?.research_field}</p>
                        {finalDirection.research_direction?.keywords && (
                          <div>
                            <strong>关键词：</strong>
                            <div className="flex flex-wrap gap-1 mt-1">
                              {finalDirection.research_direction.keywords.map((keyword: string, index: number) => (
                                <Badge key={index} variant="secondary">{keyword}</Badge>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* 项目建议 */}
                    <div className="space-y-3">
                      <h4 className="font-semibold flex items-center">
                        <Lightbulb className="w-4 h-4 mr-2" />
                        项目建议
                      </h4>
                      {finalDirection.project_suggestions?.project_names && (
                        <div>
                          <strong>建议项目名称：</strong>
                          <ul className="list-disc list-inside mt-1 space-y-1">
                            {finalDirection.project_suggestions.project_names.slice(0, 3).map((name: string, index: number) => (
                              <li key={index} className="text-sm">{name}</li>
                            ))}
                          </ul>
                        </div>
                      )}
                      {finalDirection.literature_config && (
                        <div>
                          <strong>预估文献数量：</strong>
                          <span className="ml-2 text-blue-600 font-medium">
                            {finalDirection.literature_config.total_estimated} 篇
                          </span>
                        </div>
                      )}
                    </div>
                  </div>

                  <Separator />

                  {/* 操作按钮 */}
                  <div className="flex space-x-3">
                    <Button 
                      onClick={handleCreateProject}
                      className="flex-1"
                    >
                      <ArrowRight className="w-4 h-4 mr-2" />
                      创建项目
                    </Button>
                    <Button 
                      variant="outline"
                      onClick={() => {
                        setFinalDirection(null);
                        setIsComplete(false);
                        setAnalysisResult(null);
                        setFileAnalysisResult(null);
                        setSelectedFile(null);
                        setSelectedPath([]);
                      }}
                    >
                      重新确定
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          )}
        </div>
      </div>
    </div>
  );
};

export default ResearchDirectionPage;