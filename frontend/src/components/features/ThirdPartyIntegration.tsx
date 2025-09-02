/**
 * 第三方集成组件
 */

import React, { useState } from 'react'
import { motion } from 'framer-motion'
import { useDropzone } from 'react-dropzone'
import {
  ExternalLink,
  Upload,
  Download,
  Sync,
  CheckCircle,
  AlertCircle,
  FileText,
  Database,
  Users,
  Key,
  Settings
} from 'lucide-react'

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger
} from '@/components/ui/dialog'

import { useToast } from '@/hooks/use-toast'

interface ThirdPartyIntegrationProps {
  projectId: number
}

interface IntegrationPlatform {
  platform: string
  name: string
  description: string
  features: string[]
  auth_type: string
  status: 'active' | 'beta' | 'coming_soon'
  icon: React.ReactNode
  color: string
}

const ThirdPartyIntegration: React.FC<ThirdPartyIntegrationProps> = ({
  projectId
}) => {
  const [zoteroUserId, setZoteroUserId] = useState('')
  const [zoteroApiKey, setZoteroApiKey] = useState('')
  const [isConnecting, setIsConnecting] = useState(false)
  const [syncProgress, setSyncProgress] = useState(0)
  const [showZoteroDialog, setShowZoteroDialog] = useState(false)
  
  const { toast } = useToast()

  // 支持的平台配置
  const platforms: IntegrationPlatform[] = [
    {
      platform: 'zotero',
      name: 'Zotero',
      description: '开源文献管理工具，支持双向同步',
      features: ['双向同步', '集合管理', '标签支持', '自动备份'],
      auth_type: 'api_key',
      status: 'active',
      icon: <Database className="h-6 w-6" />,
      color: 'from-red-500 to-red-600'
    },
    {
      platform: 'mendeley',
      name: 'Mendeley',
      description: '学术社交网络和文献管理平台',
      features: ['文献导入', '社交功能', 'PDF注释'],
      auth_type: 'oauth',
      status: 'beta',
      icon: <Users className="h-6 w-6" />,
      color: 'from-blue-500 to-blue-600'
    },
    {
      platform: 'endnote',
      name: 'EndNote',
      description: '专业文献管理软件',
      features: ['文件导入', '多格式支持', '引用样式'],
      auth_type: 'file_upload',
      status: 'active',
      icon: <FileText className="h-6 w-6" />,
      color: 'from-green-500 to-green-600'
    }
  ]

  // 文件上传配置
  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    accept: {
      'text/plain': ['.ris', '.bib'],
      'application/x-research-info-systems': ['.ris'],
      'application/x-bibtex': ['.bib']
    },
    maxFiles: 5,
    maxSize: 10 * 1024 * 1024, // 10MB
    onDrop: handleFileUpload
  })

  // 处理文件上传
  async function handleFileUpload(acceptedFiles: File[]) {
    console.log('Files uploaded:', acceptedFiles)
    
    for (const file of acceptedFiles) {
      try {
        const content = await file.text()
        const format = file.name.split('.').pop()?.toLowerCase()
        
        // 模拟文件解析
        const parsedData = await parseImportFile(content, format || '')
        
        toast({
          title: "文件导入成功",
          description: `从 ${file.name} 导入了 ${parsedData.length} 篇文献`
        })
        
      } catch (error) {
        toast({
          title: "文件导入失败",
          description: `${file.name} 解析失败`,
          variant: "destructive"
        })
      }
    }
  }

  // 解析导入文件
  const parseImportFile = async (content: string, format: string): Promise<any[]> => {
    // 模拟文件解析逻辑
    await new Promise(resolve => setTimeout(resolve, 1000))
    
    if (format === 'ris') {
      // 模拟RIS解析
      const records = content.split('\n\nER  -').length - 1
      return Array.from({ length: records }, (_, i) => ({
        id: i + 1,
        title: `Imported Paper ${i + 1}`,
        source: 'ris_import'
      }))
    } else if (format === 'bib') {
      // 模拟BibTeX解析
      const matches = content.match(/@\w+\s*\{/g) || []
      return Array.from({ length: matches.length }, (_, i) => ({
        id: i + 1,
        title: `BibTeX Paper ${i + 1}`,
        source: 'bibtex_import'
      }))
    }
    
    return []
  }

  // 连接Zotero
  const handleZoteroConnect = async () => {
    if (!zoteroUserId.trim() || !zoteroApiKey.trim()) {
      toast({
        title: "请填写完整信息",
        description: "请输入Zotero用户ID和API密钥",
        variant: "destructive"
      })
      return
    }

    setIsConnecting(true)
    setSyncProgress(0)

    try {
      // 模拟连接过程
      for (let i = 0; i <= 100; i += 20) {
        setSyncProgress(i)
        await new Promise(resolve => setTimeout(resolve, 300))
      }

      toast({
        title: "Zotero连接成功",
        description: "已成功连接到您的Zotero文献库"
      })
      
      setShowZoteroDialog(false)
      
    } catch (error) {
      toast({
        title: "连接失败",
        description: "无法连接到Zotero，请检查用户ID和API密钥",
        variant: "destructive"
      })
    } finally {
      setIsConnecting(false)
      setSyncProgress(0)
    }
  }

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'active':
        return <Badge className="bg-green-100 text-green-800">可用</Badge>
      case 'beta':
        return <Badge className="bg-yellow-100 text-yellow-800">测试版</Badge>
      case 'coming_soon':
        return <Badge className="bg-gray-100 text-gray-800">即将推出</Badge>
      default:
        return null
    }
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center">
            <ExternalLink className="mr-2 h-5 w-5" />
            第三方集成
          </CardTitle>
          <CardDescription>
            连接您常用的文献管理工具，实现数据同步和协作
          </CardDescription>
        </CardHeader>
      </Card>

      <Tabs defaultValue="platforms" className="space-y-4">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="platforms">集成平台</TabsTrigger>
          <TabsTrigger value="import">文件导入</TabsTrigger>
        </TabsList>

        {/* 集成平台 */}
        <TabsContent value="platforms" className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {platforms.map((platform) => (
              <motion.div
                key={platform.platform}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                whileHover={{ y: -2 }}
                transition={{ duration: 0.2 }}
              >
                <Card className="h-full hover:shadow-lg transition-shadow">
                  <CardContent className="p-6">
                    <div className={`w-12 h-12 rounded-lg bg-gradient-to-r ${platform.color} flex items-center justify-center text-white mb-4`}>
                      {platform.icon}
                    </div>
                    
                    <div className="flex items-center justify-between mb-2">
                      <h3 className="text-lg font-semibold">{platform.name}</h3>
                      {getStatusBadge(platform.status)}
                    </div>
                    
                    <p className="text-gray-600 text-sm mb-4">
                      {platform.description}
                    </p>
                    
                    <div className="space-y-2 mb-4">
                      <h4 className="text-sm font-medium text-gray-700">功能特性:</h4>
                      <div className="flex flex-wrap gap-1">
                        {platform.features.map((feature) => (
                          <Badge key={feature} variant="secondary" className="text-xs">
                            {feature}
                          </Badge>
                        ))}
                      </div>
                    </div>
                    
                    <div className="space-y-2">
                      {platform.platform === 'zotero' && (
                        <Dialog open={showZoteroDialog} onOpenChange={setShowZoteroDialog}>
                          <DialogTrigger asChild>
                            <Button className="w-full">
                              <Key className="mr-2 h-4 w-4" />
                              连接Zotero
                            </Button>
                          </DialogTrigger>
                          
                          <DialogContent>
                            <DialogHeader>
                              <DialogTitle>连接Zotero账户</DialogTitle>
                              <DialogDescription>
                                输入您的Zotero用户ID和API密钥来连接文献库
                              </DialogDescription>
                            </DialogHeader>
                            
                            <div className="space-y-4">
                              <div>
                                <Label htmlFor="zoteroUserId">Zotero用户ID</Label>
                                <Input
                                  id="zoteroUserId"
                                  placeholder="例如: 123456"
                                  value={zoteroUserId}
                                  onChange={(e) => setZoteroUserId(e.target.value)}
                                />
                                <p className="text-xs text-gray-500 mt-1">
                                  在Zotero网站的设置页面可以找到您的用户ID
                                </p>
                              </div>
                              
                              <div>
                                <Label htmlFor="zoteroApiKey">API密钥</Label>
                                <Input
                                  id="zoteroApiKey"
                                  type="password"
                                  placeholder="输入Zotero API密钥"
                                  value={zoteroApiKey}
                                  onChange={(e) => setZoteroApiKey(e.target.value)}
                                />
                                <p className="text-xs text-gray-500 mt-1">
                                  <a 
                                    href="https://www.zotero.org/settings/keys" 
                                    target="_blank" 
                                    rel="noopener noreferrer"
                                    className="text-blue-600 hover:underline"
                                  >
                                    点击这里创建API密钥
                                  </a>
                                </p>
                              </div>
                              
                              {isConnecting && (
                                <div className="space-y-2">
                                  <div className="flex justify-between text-sm">
                                    <span>连接进度</span>
                                    <span>{syncProgress}%</span>
                                  </div>
                                  <Progress value={syncProgress} />
                                </div>
                              )}
                              
                              <div className="flex justify-end space-x-2">
                                <Button 
                                  variant="outline"
                                  onClick={() => setShowZoteroDialog(false)}
                                  disabled={isConnecting}
                                >
                                  取消
                                </Button>
                                <Button 
                                  onClick={handleZoteroConnect}
                                  disabled={isConnecting}
                                >
                                  {isConnecting ? '连接中...' : '连接'}
                                </Button>
                              </div>
                            </div>
                          </DialogContent>
                        </Dialog>
                      )}
                      
                      {platform.platform === 'mendeley' && (
                        <Button className="w-full" disabled>
                          <Users className="mr-2 h-4 w-4" />
                          连接Mendeley (测试版)
                        </Button>
                      )}
                      
                      {platform.platform === 'endnote' && (
                        <Button className="w-full" variant="outline">
                          <FileText className="mr-2 h-4 w-4" />
                          导入EndNote文件
                        </Button>
                      )}
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </div>

          {/* 已连接的集成 */}
          <Card>
            <CardHeader>
              <CardTitle>已连接的集成</CardTitle>
              <CardDescription>管理您已连接的第三方服务</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="text-center py-8">
                <Settings className="h-12 w-12 text-gray-400 mx-auto mb-3" />
                <h3 className="text-lg font-semibold text-gray-600 mb-2">
                  还没有连接任何服务
                </h3>
                <p className="text-gray-500">
                  连接第三方服务来同步和管理您的文献库
                </p>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* 文件导入 */}
        <TabsContent value="import" className="space-y-4">
          {/* 拖拽上传区域 */}
          <Card>
            <CardHeader>
              <CardTitle>文件导入</CardTitle>
              <CardDescription>
                支持导入RIS、BibTeX等格式的文献文件
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div
                {...getRootProps()}
                className={`
                  border-2 border-dashed rounded-lg p-8 text-center cursor-pointer transition-colors
                  ${isDragActive 
                    ? 'border-primary bg-primary/5' 
                    : 'border-gray-300 hover:border-gray-400'
                  }
                `}
              >
                <input {...getInputProps()} />
                
                <Upload className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                
                {isDragActive ? (
                  <div>
                    <h3 className="text-lg font-semibold text-primary mb-2">
                      拖放文件到这里
                    </h3>
                    <p className="text-gray-600">
                      松开鼠标即可开始导入
                    </p>
                  </div>
                ) : (
                  <div>
                    <h3 className="text-lg font-semibold text-gray-700 mb-2">
                      拖拽文件或点击选择
                    </h3>
                    <p className="text-gray-600 mb-4">
                      支持 RIS、BibTeX 格式文件，最大10MB
                    </p>
                    
                    <Button variant="outline">
                      <Upload className="mr-2 h-4 w-4" />
                      选择文件
                    </Button>
                  </div>
                )}
              </div>

              {/* 支持的格式说明 */}
              <div className="mt-6 grid grid-cols-1 md:grid-cols-3 gap-4">
                {[
                  {
                    format: 'RIS',
                    description: 'Research Information Systems格式',
                    extension: '.ris',
                    sources: ['EndNote', 'RefWorks', 'Mendeley']
                  },
                  {
                    format: 'BibTeX',
                    description: 'LaTeX参考文献格式',
                    extension: '.bib',
                    sources: ['LaTeX', 'JabRef', 'Zotero']
                  },
                  {
                    format: 'CSV',
                    description: '逗号分隔值格式',
                    extension: '.csv',
                    sources: ['Excel', 'Google Sheets']
                  }
                ].map((format) => (
                  <div key={format.format} className="p-4 border rounded-lg">
                    <h4 className="font-semibold text-sm mb-1">{format.format}</h4>
                    <p className="text-xs text-gray-600 mb-2">{format.description}</p>
                    <div className="flex flex-wrap gap-1">
                      {format.sources.map((source) => (
                        <Badge key={source} variant="outline" className="text-xs">
                          {source}
                        </Badge>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* 导入历史 */}
          <Card>
            <CardHeader>
              <CardTitle>导入历史</CardTitle>
              <CardDescription>查看最近的文件导入记录</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="text-center py-8">
                <FileText className="h-12 w-12 text-gray-400 mx-auto mb-3" />
                <h3 className="text-lg font-semibold text-gray-600 mb-2">
                  还没有导入记录
                </h3>
                <p className="text-gray-500">
                  导入文献文件后，记录将在这里显示
                </p>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}

export default ThirdPartyIntegration