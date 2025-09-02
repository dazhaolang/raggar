import React, { useState, useEffect, useRef } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { 
  Activity, 
  Clock, 
  CheckCircle, 
  AlertTriangle, 
  Zap, 
  TrendingUp,
  Eye,
  Settings,
  Pause,
  Play,
  RefreshCw
} from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, AreaChart, Area } from 'recharts';

interface WorkflowStatus {
  sessionId: string;
  currentStage: string;
  progressPercentage: number;
  estimatedRemainingMinutes: number;
  qualityScore?: number;
  nextActions: Array<{
    action: string;
    label: string;
  }>;
  aiRecommendations: string[];
}

interface QualityMetrics {
  currentQualityScore: number;
  qualityLevel: string;
  qualityTrend: string;
  activeIssues: number;
  pendingRecommendations: number;
  confidence: number;
  lastUpdated: string;
}

interface ProgressData {
  timestamp: string;
  progress: number;
  quality: number;
  stage: string;
}

interface RealTimeFeedbackProps {
  sessionId: string;
  isActive: boolean;
  onActionClick: (action: string) => void;
}

const STAGE_NAMES = {
  'research_direction': '研究方向确定',
  'literature_collection': '文献采集',
  'lightweight_structuring': '轻结构化处理',
  'experience_enhancement': '经验增强',
  'solution_generation': '方案生成'
};

const STAGE_COLORS = {
  'research_direction': 'bg-blue-500',
  'literature_collection': 'bg-yellow-500',
  'lightweight_structuring': 'bg-purple-500',
  'experience_enhancement': 'bg-green-500',
  'solution_generation': 'bg-orange-500'
};

export const RealTimeFeedback: React.FC<RealTimeFeedbackProps> = ({
  sessionId,
  isActive,
  onActionClick
}) => {
  const [workflowStatus, setWorkflowStatus] = useState<WorkflowStatus | null>(null);
  const [qualityMetrics, setQualityMetrics] = useState<QualityMetrics | null>(null);
  const [progressHistory, setProgressHistory] = useState<ProgressData[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isPaused, setIsPaused] = useState(false);
  const [showDetails, setShowDetails] = useState(false);
  
  const intervalRef = useRef<NodeJS.Timeout | null>(null);
  const retryCountRef = useRef(0);

  // 获取工作流状态
  const fetchWorkflowStatus = async () => {
    if (!sessionId || isPaused) return;

    try {
      const response = await fetch(`/api/workflow/status/${sessionId}`);
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }
      
      const status = await response.json();
      setWorkflowStatus(status);
      
      // 更新进度历史
      const newProgressData: ProgressData = {
        timestamp: new Date().toLocaleTimeString(),
        progress: status.progressPercentage,
        quality: status.qualityScore || 0,
        stage: status.currentStage
      };
      
      setProgressHistory(prev => {
        const updated = [...prev, newProgressData];
        return updated.slice(-20); // 保留最近20个数据点
      });
      
      setError(null);
      retryCountRef.current = 0;
    } catch (err) {
      console.error('获取工作流状态失败:', err);
      retryCountRef.current += 1;
      
      if (retryCountRef.current > 3) {
        setError(`连接失败，已重试${retryCountRef.current}次`);
      }
    }
  };

  // 获取质量指标
  const fetchQualityMetrics = async () => {
    if (!sessionId || isPaused) return;

    try {
      const response = await fetch(`/api/workflow/quality/metrics/${sessionId}`);
      if (response.ok) {
        const metrics = await response.json();
        setQualityMetrics(metrics);
      }
    } catch (err) {
      console.error('获取质量指标失败:', err);
    }
  };

  // 启动实时更新
  useEffect(() => {
    if (!isActive || !sessionId) return;

    const startPolling = () => {
      fetchWorkflowStatus();
      fetchQualityMetrics();
      
      intervalRef.current = setInterval(() => {
        fetchWorkflowStatus();
        fetchQualityMetrics();
      }, 2000); // 每2秒更新一次
    };

    startPolling();

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    };
  }, [sessionId, isActive, isPaused]);

  // 切换暂停/恢复
  const togglePause = () => {
    setIsPaused(!isPaused);
    if (!isPaused && intervalRef.current) {
      clearInterval(intervalRef.current);
    }
  };

  // 手动刷新
  const handleRefresh = async () => {
    setIsLoading(true);
    await Promise.all([fetchWorkflowStatus(), fetchQualityMetrics()]);
    setIsLoading(false);
  };

  // 格式化时间
  const formatTime = (minutes: number): string => {
    if (minutes < 1) return '不到1分钟';
    if (minutes < 60) return `${Math.round(minutes)}分钟`;
    const hours = Math.floor(minutes / 60);
    const mins = Math.round(minutes % 60);
    return `${hours}小时${mins}分钟`;
  };

  // 获取质量等级颜色
  const getQualityLevelColor = (level: string): string => {
    switch (level.toLowerCase()) {
      case 'excellent': return 'text-green-600 bg-green-50';
      case 'good': return 'text-blue-600 bg-blue-50';
      case 'fair': return 'text-yellow-600 bg-yellow-50';
      case 'poor': return 'text-orange-600 bg-orange-50';
      default: return 'text-gray-600 bg-gray-50';
    }
  };

  // 获取趋势图标
  const getTrendIcon = (trend: string) => {
    switch (trend) {
      case 'improving': return <TrendingUp className="h-4 w-4 text-green-500" />;
      case 'declining': return <TrendingUp className="h-4 w-4 text-red-500 transform rotate-180" />;
      default: return <Activity className="h-4 w-4 text-gray-500" />;
    }
  };

  if (!isActive) {
    return (
      <Card className="w-full">
        <CardContent className="p-6 text-center text-gray-500">
          <Activity className="h-12 w-12 mx-auto mb-4 opacity-50" />
          <p>实时反馈系统未激活</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      {/* 控制面板 */}
      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <CardTitle className="text-lg flex items-center gap-2">
              <Activity className="h-5 w-5" />
              实时进度监控
            </CardTitle>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={togglePause}
                className="flex items-center gap-1"
              >
                {isPaused ? <Play className="h-4 w-4" /> : <Pause className="h-4 w-4" />}
                {isPaused ? '恢复' : '暂停'}
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={handleRefresh}
                disabled={isLoading}
                className="flex items-center gap-1"
              >
                <RefreshCw className={`h-4 w-4 ${isLoading ? 'animate-spin' : ''}`} />
                刷新
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setShowDetails(!showDetails)}
                className="flex items-center gap-1"
              >
                <Eye className="h-4 w-4" />
                {showDetails ? '简化' : '详情'}
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {error && (
            <Alert className="mb-4">
              <AlertTriangle className="h-4 w-4" />
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}
          
          {workflowStatus && (
            <div className="space-y-4">
              {/* 总体进度 */}
              <div>
                <div className="flex justify-between items-center mb-2">
                  <span className="text-sm font-medium">总体进度</span>
                  <span className="text-sm text-gray-600">
                    {workflowStatus.progressPercentage.toFixed(1)}%
                  </span>
                </div>
                <Progress value={workflowStatus.progressPercentage} className="h-3" />
              </div>

              {/* 当前阶段 */}
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className={`w-3 h-3 rounded-full ${STAGE_COLORS[workflowStatus.currentStage as keyof typeof STAGE_COLORS] || 'bg-gray-500'}`} />
                  <span className="font-medium">
                    {STAGE_NAMES[workflowStatus.currentStage as keyof typeof STAGE_NAMES] || workflowStatus.currentStage}
                  </span>
                </div>
                <div className="flex items-center gap-1 text-sm text-gray-600">
                  <Clock className="h-4 w-4" />
                  预计剩余: {formatTime(workflowStatus.estimatedRemainingMinutes)}
                </div>
              </div>

              {/* 质量指标 */}
              {qualityMetrics && (
                <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                  <div className="flex items-center gap-2">
                    <Zap className="h-4 w-4 text-blue-500" />
                    <span className="font-medium">质量评分</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge className={getQualityLevelColor(qualityMetrics.qualityLevel)}>
                      {qualityMetrics.currentQualityScore.toFixed(1)}%
                    </Badge>
                    {getTrendIcon(qualityMetrics.qualityTrend)}
                  </div>
                </div>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      {/* 详细信息 */}
      {showDetails && workflowStatus && (
        <>
          {/* 进度图表 */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">进度趋势</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={progressHistory}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="timestamp" />
                    <YAxis domain={[0, 100]} />
                    <Tooltip 
                      formatter={(value, name) => [
                        `${Number(value).toFixed(1)}%`, 
                        name === 'progress' ? '进度' : '质量'
                      ]}
                    />
                    <Area 
                      type="monotone" 
                      dataKey="progress" 
                      stroke="#3b82f6" 
                      fill="#3b82f6" 
                      fillOpacity={0.3}
                    />
                    <Line 
                      type="monotone" 
                      dataKey="quality" 
                      stroke="#10b981" 
                      strokeWidth={2}
                      dot={{ fill: '#10b981', strokeWidth: 2, r: 4 }}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>

          {/* AI建议和下一步操作 */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* AI建议 */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2">
                  <Zap className="h-5 w-5 text-blue-500" />
                  AI建议
                </CardTitle>
              </CardHeader>
              <CardContent>
                {workflowStatus.aiRecommendations.length > 0 ? (
                  <ul className="space-y-2">
                    {workflowStatus.aiRecommendations.map((recommendation, index) => (
                      <li key={index} className="flex items-start gap-2 text-sm">
                        <CheckCircle className="h-4 w-4 text-green-500 mt-0.5 flex-shrink-0" />
                        <span>{recommendation}</span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-gray-500 text-sm">暂无AI建议</p>
                )}
              </CardContent>
            </Card>

            {/* 下一步操作 */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2">
                  <Settings className="h-5 w-5 text-purple-500" />
                  建议操作
                </CardTitle>
              </CardHeader>
              <CardContent>
                {workflowStatus.nextActions.length > 0 ? (
                  <div className="space-y-2">
                    {workflowStatus.nextActions.map((action, index) => (
                      <Button
                        key={index}
                        variant="outline"
                        size="sm"
                        onClick={() => onActionClick(action.action)}
                        className="w-full justify-start text-sm"
                      >
                        {action.label}
                      </Button>
                    ))}
                  </div>
                ) : (
                  <p className="text-gray-500 text-sm">暂无建议操作</p>
                )}
              </CardContent>
            </Card>
          </div>

          {/* 质量详情 */}
          {qualityMetrics && (
            <Card>
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2">
                  <Activity className="h-5 w-5 text-green-500" />
                  质量监控详情
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <div className="text-center">
                    <div className="text-2xl font-bold text-blue-600">
                      {qualityMetrics.currentQualityScore.toFixed(1)}%
                    </div>
                    <div className="text-sm text-gray-600">当前评分</div>
                  </div>
                  <div className="text-center">
                    <div className="text-2xl font-bold text-green-600">
                      {qualityMetrics.confidence.toFixed(0)}%
                    </div>
                    <div className="text-sm text-gray-600">置信度</div>
                  </div>
                  <div className="text-center">
                    <div className="text-2xl font-bold text-orange-600">
                      {qualityMetrics.activeIssues}
                    </div>
                    <div className="text-sm text-gray-600">待处理问题</div>
                  </div>
                  <div className="text-center">
                    <div className="text-2xl font-bold text-purple-600">
                      {qualityMetrics.pendingRecommendations}
                    </div>
                    <div className="text-sm text-gray-600">待处理建议</div>
                  </div>
                </div>
                
                <div className="mt-4 p-3 bg-gray-50 rounded-lg">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-gray-600">最后更新:</span>
                    <span className="font-medium">
                      {new Date(qualityMetrics.lastUpdated).toLocaleString()}
                    </span>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}
        </>
      )}
    </div>
  );
};

export default RealTimeFeedback;