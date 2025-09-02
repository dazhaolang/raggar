import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { 
  Play, 
  MessageCircle, 
  BarChart3, 
  FileText, 
  Settings,
  CheckCircle,
  Clock,
  AlertCircle,
  TrendingUp,
  Users,
  Database
} from 'lucide-react';
import RealTimeFeedback from './RealTimeFeedback';

interface WorkflowSession {
  sessionId: string;
  userId: string;
  createdAt: string;
  currentStage: string;
  overallProgress: number;
  interactionsCount: number;
}

interface StartWorkflowRequest {
  userId: string;
  researchTopic: string;
  researchDomain: string;
  userExpertise: string;
  targetLiteratureCount: number;
  customRequirements?: Record<string, any>;
}

interface AIInteractionResponse {
  response: string;
  suggestions: string[];
  nextActions: Array<{
    action: string;
    label: string;
  }>;
  requiresConfirmation: boolean;
  estimatedTime?: number;
  confidenceScore: number;
}

export const WorkflowDashboard: React.FC = () => {
  const [activeTab, setActiveTab] = useState('start');
  const [currentSession, setCurrentSession] = useState<string | null>(null);
  const [activeSessions, setActiveSessions] = useState<WorkflowSession[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  // 启动工作流表单状态
  const [startForm, setStartForm] = useState<StartWorkflowRequest>({
    userId: 'user123', // 默认用户ID
    researchTopic: '',
    researchDomain: 'materials_science',
    userExpertise: 'intermediate',
    targetLiteratureCount: 1000
  });

  // AI交互状态
  const [chatMessages, setChatMessages] = useState<Array<{
    id: string;
    type: 'user' | 'ai';
    content: string;
    timestamp: Date;
    suggestions?: string[];
    nextActions?: Array<{ action: string; label: string }>;
  }>>([]);
  const [currentMessage, setCurrentMessage] = useState('');
  const [isAIResponding, setIsAIResponding] = useState(false);

  // 获取活跃会话
  const fetchActiveSessions = async () => {
    try {
      const response = await fetch('/api/workflow/sessions/active');
      if (response.ok) {
        const data = await response.json();
        setActiveSessions(data.sessions || []);
      }
    } catch (err) {
      console.error('获取活跃会话失败:', err);
    }
  };

  // 启动工作流
  const startWorkflow = async () => {
    if (!startForm.researchTopic.trim()) {
      setError('请输入研究主题');
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      const response = await fetch('/api/workflow/start', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(startForm),
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      const result = await response.json();
      setCurrentSession(result.sessionId);
      
      // 添加初始AI响应到聊天记录
      setChatMessages([{
        id: Date.now().toString(),
        type: 'ai',
        content: result.aiResponse.message,
        timestamp: new Date(),
        suggestions: result.aiResponse.suggestions,
        nextActions: result.aiResponse.nextActions
      }]);

      setActiveTab('monitor');
      await fetchActiveSessions();
      
    } catch (err) {
      console.error('启动工作流失败:', err);
      setError(err instanceof Error ? err.message : '启动工作流失败');
    } finally {
      setIsLoading(false);
    }
  };

  // 发送AI交互消息
  const sendAIMessage = async () => {
    if (!currentMessage.trim() || !currentSession || isAIResponding) return;

    const userMessage = {
      id: Date.now().toString(),
      type: 'user' as const,
      content: currentMessage,
      timestamp: new Date()
    };

    setChatMessages(prev => [...prev, userMessage]);
    setCurrentMessage('');
    setIsAIResponding(true);

    try {
      const response = await fetch(`/api/workflow/interact/${currentSession}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          message: currentMessage,
          context: {}
        }),
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      const aiResponse: AIInteractionResponse = await response.json();
      
      const aiMessage = {
        id: (Date.now() + 1).toString(),
        type: 'ai' as const,
        content: aiResponse.response,
        timestamp: new Date(),
        suggestions: aiResponse.suggestions,
        nextActions: aiResponse.nextActions
      };

      setChatMessages(prev => [...prev, aiMessage]);
      
    } catch (err) {
      console.error('AI交互失败:', err);
      const errorMessage = {
        id: (Date.now() + 1).toString(),
        type: 'ai' as const,
        content: `抱歉，AI交互出现错误: ${err instanceof Error ? err.message : '未知错误'}`,
        timestamp: new Date()
      };
      setChatMessages(prev => [...prev, errorMessage]);
    } finally {
      setIsAIResponding(false);
    }
  };

  // 处理快速操作
  const handleQuickAction = async (action: string) => {
    if (!currentSession) return;

    try {
      let endpoint = '';
      let payload = {};

      switch (action) {
        case 'collect_literature':
          endpoint = `/api/workflow/literature/collect/${currentSession}`;
          payload = {
            keywords: [startForm.researchTopic],
            targetCount: startForm.targetLiteratureCount
          };
          break;
        case 'start_structuring':
          endpoint = `/api/workflow/structure/process/${currentSession}`;
          payload = {};
          break;
        case 'enhance_experience':
          endpoint = `/api/workflow/enhance/experience/${currentSession}`;
          payload = { targetQuality: 0.9 };
          break;
        default:
          return;
      }

      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      });

      if (response.ok) {
        const result = await response.json();
        const message = {
          id: Date.now().toString(),
          type: 'ai' as const,
          content: `操作完成: ${action}. 状态: ${result.status}`,
          timestamp: new Date()
        };
        setChatMessages(prev => [...prev, message]);
      }
    } catch (err) {
      console.error(`执行操作 ${action} 失败:`, err);
    }
  };

  // 清理会话
  const cleanupSession = async (sessionId: string) => {
    try {
      const response = await fetch(`/api/workflow/session/${sessionId}`, {
        method: 'DELETE',
      });

      if (response.ok) {
        await fetchActiveSessions();
        if (currentSession === sessionId) {
          setCurrentSession(null);
          setChatMessages([]);
          setActiveTab('start');
        }
      }
    } catch (err) {
      console.error('清理会话失败:', err);
    }
  };

  // 初始化时获取活跃会话
  useEffect(() => {
    fetchActiveSessions();
  }, []);

  return (
    <div className="max-w-7xl mx-auto p-6">
      <div className="mb-6">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">
          文献轻结构化数据库系统
        </h1>
        <p className="text-gray-600">
          智能文献处理与经验增强平台
        </p>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="grid w-full grid-cols-5">
          <TabsTrigger value="start" className="flex items-center gap-2">
            <Play className="h-4 w-4" />
            启动工作流
          </TabsTrigger>
          <TabsTrigger value="monitor" className="flex items-center gap-2">
            <BarChart3 className="h-4 w-4" />
            实时监控
          </TabsTrigger>
          <TabsTrigger value="chat" className="flex items-center gap-2">
            <MessageCircle className="h-4 w-4" />
            AI助手
          </TabsTrigger>
          <TabsTrigger value="sessions" className="flex items-center gap-2">
            <Database className="h-4 w-4" />
            会话管理
          </TabsTrigger>
          <TabsTrigger value="analytics" className="flex items-center gap-2">
            <TrendingUp className="h-4 w-4" />
            分析报告
          </TabsTrigger>
        </TabsList>

        {/* 启动工作流 */}
        <TabsContent value="start" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Play className="h-5 w-5" />
                启动新的文献处理工作流
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {error && (
                <Alert>
                  <AlertCircle className="h-4 w-4" />
                  <AlertDescription>{error}</AlertDescription>
                </Alert>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-2">
                    研究主题 *
                  </label>
                  <Input
                    placeholder="例如: 氮化硼纳米片的制备与应用"
                    value={startForm.researchTopic}
                    onChange={(e) => setStartForm(prev => ({
                      ...prev,
                      researchTopic: e.target.value
                    }))}
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium mb-2">
                    研究领域
                  </label>
                  <select
                    className="w-full p-2 border border-gray-300 rounded-md"
                    value={startForm.researchDomain}
                    onChange={(e) => setStartForm(prev => ({
                      ...prev,
                      researchDomain: e.target.value
                    }))}
                  >
                    <option value="materials_science">材料科学</option>
                    <option value="chemistry">化学</option>
                    <option value="physics">物理</option>
                    <option value="engineering">工程</option>
                    <option value="biology">生物</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium mb-2">
                    专业水平
                  </label>
                  <select
                    className="w-full p-2 border border-gray-300 rounded-md"
                    value={startForm.userExpertise}
                    onChange={(e) => setStartForm(prev => ({
                      ...prev,
                      userExpertise: e.target.value
                    }))}
                  >
                    <option value="undergraduate">本科生</option>
                    <option value="graduate">研究生</option>
                    <option value="postdoc">博士后</option>
                    <option value="junior_researcher">初级研究员</option>
                    <option value="senior_researcher">高级研究员</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium mb-2">
                    目标文献数量
                  </label>
                  <Input
                    type="number"
                    min="100"
                    max="10000"
                    value={startForm.targetLiteratureCount}
                    onChange={(e) => setStartForm(prev => ({
                      ...prev,
                      targetLiteratureCount: parseInt(e.target.value) || 1000
                    }))}
                  />
                </div>
              </div>

              <Button
                onClick={startWorkflow}
                disabled={isLoading}
                className="w-full"
                size="lg"
              >
                {isLoading ? (
                  <div className="flex items-center gap-2">
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                    启动中...
                  </div>
                ) : (
                  <div className="flex items-center gap-2">
                    <Play className="h-4 w-4" />
                    启动工作流
                  </div>
                )}
              </Button>
            </CardContent>
          </Card>
        </TabsContent>

        {/* 实时监控 */}
        <TabsContent value="monitor">
          <RealTimeFeedback
            sessionId={currentSession || ''}
            isActive={!!currentSession}
            onActionClick={handleQuickAction}
          />
        </TabsContent>

        {/* AI助手聊天 */}
        <TabsContent value="chat" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <MessageCircle className="h-5 w-5" />
                AI智能助手
              </CardTitle>
            </CardHeader>
            <CardContent>
              {!currentSession ? (
                <div className="text-center py-8 text-gray-500">
                  <MessageCircle className="h-12 w-12 mx-auto mb-4 opacity-50" />
                  <p>请先启动工作流以开始与AI助手对话</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {/* 聊天记录 */}
                  <div className="h-96 overflow-y-auto border border-gray-200 rounded-lg p-4 space-y-4">
                    {chatMessages.map((message) => (
                      <div
                        key={message.id}
                        className={`flex ${message.type === 'user' ? 'justify-end' : 'justify-start'}`}
                      >
                        <div
                          className={`max-w-xs lg:max-w-md px-4 py-2 rounded-lg ${
                            message.type === 'user'
                              ? 'bg-blue-500 text-white'
                              : 'bg-gray-100 text-gray-900'
                          }`}
                        >
                          <p className="text-sm">{message.content}</p>
                          {message.suggestions && message.suggestions.length > 0 && (
                            <div className="mt-2 space-y-1">
                              {message.suggestions.map((suggestion, index) => (
                                <Badge key={index} variant="secondary" className="text-xs">
                                  {suggestion}
                                </Badge>
                              ))}
                            </div>
                          )}
                          {message.nextActions && message.nextActions.length > 0 && (
                            <div className="mt-2 space-y-1">
                              {message.nextActions.map((action, index) => (
                                <Button
                                  key={index}
                                  size="sm"
                                  variant="outline"
                                  onClick={() => handleQuickAction(action.action)}
                                  className="text-xs"
                                >
                                  {action.label}
                                </Button>
                              ))}
                            </div>
                          )}
                          <p className="text-xs mt-1 opacity-70">
                            {message.timestamp.toLocaleTimeString()}
                          </p>
                        </div>
                      </div>
                    ))}
                    {isAIResponding && (
                      <div className="flex justify-start">
                        <div className="bg-gray-100 px-4 py-2 rounded-lg">
                          <div className="flex items-center gap-2">
                            <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-gray-600"></div>
                            <span className="text-sm">AI正在思考...</span>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* 消息输入 */}
                  <div className="flex gap-2">
                    <Input
                      placeholder="输入您的问题或需求..."
                      value={currentMessage}
                      onChange={(e) => setCurrentMessage(e.target.value)}
                      onKeyPress={(e) => e.key === 'Enter' && sendAIMessage()}
                      disabled={isAIResponding}
                    />
                    <Button
                      onClick={sendAIMessage}
                      disabled={!currentMessage.trim() || isAIResponding}
                    >
                      发送
                    </Button>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* 会话管理 */}
        <TabsContent value="sessions" className="space-y-4">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle className="flex items-center gap-2">
                  <Database className="h-5 w-5" />
                  活跃会话管理
                </CardTitle>
                <Button onClick={fetchActiveSessions} variant="outline" size="sm">
                  刷新
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              {activeSessions.length === 0 ? (
                <div className="text-center py-8 text-gray-500">
                  <Database className="h-12 w-12 mx-auto mb-4 opacity-50" />
                  <p>暂无活跃会话</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {activeSessions.map((session) => (
                    <div
                      key={session.sessionId}
                      className="flex items-center justify-between p-4 border border-gray-200 rounded-lg"
                    >
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-2">
                          <Badge variant="outline">{session.sessionId}</Badge>
                          <Badge>{session.currentStage}</Badge>
                        </div>
                        <div className="text-sm text-gray-600">
                          <p>用户: {session.userId}</p>
                          <p>创建时间: {new Date(session.createdAt).toLocaleString()}</p>
                          <p>进度: {session.overallProgress.toFixed(1)}%</p>
                          <p>交互次数: {session.interactionsCount}</p>
                        </div>
                      </div>
                      <div className="flex gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            setCurrentSession(session.sessionId);
                            setActiveTab('monitor');
                          }}
                        >
                          监控
                        </Button>
                        <Button
                          variant="destructive"
                          size="sm"
                          onClick={() => cleanupSession(session.sessionId)}
                        >
                          清理
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* 分析报告 */}
        <TabsContent value="analytics" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <TrendingUp className="h-5 w-5" />
                系统分析报告
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-center py-8 text-gray-500">
                <TrendingUp className="h-12 w-12 mx-auto mb-4 opacity-50" />
                <p>分析报告功能开发中...</p>
                <p className="text-sm mt-2">将提供详细的使用统计和性能分析</p>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default WorkflowDashboard;