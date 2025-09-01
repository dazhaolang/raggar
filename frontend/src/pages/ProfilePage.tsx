/**
 * 个人资料页面
 */

import React, { useState } from 'react'
import { useForm } from 'react-hook-form'
import { motion } from 'framer-motion'
import { useQuery } from '@tanstack/react-query'
import {
  User,
  Mail,
  Building,
  GraduationCap,
  Crown,
  Shield,
  Calendar,
  Edit,
  Save,
  X
} from 'lucide-react'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'

import { useAuthStore } from '@/stores/authStore'
import { userAPI } from '@/services/api'
import { useToast } from '@/hooks/use-toast'

interface ProfileForm {
  full_name?: string
  institution?: string
  research_field?: string
}

const ProfilePage: React.FC = () => {
  const [isEditing, setIsEditing] = useState(false)
  const [isUpdating, setIsUpdating] = useState(false)
  
  const { user, updateUser } = useAuthStore()
  const { toast } = useToast()
  
  const { register, handleSubmit, reset, formState: { errors } } = useForm<ProfileForm>({
    defaultValues: {
      full_name: user?.full_name || '',
      institution: user?.institution || '',
      research_field: user?.research_field || ''
    }
  })

  // 获取用户详细资料
  const { data: userProfile } = useQuery({
    queryKey: ['user-profile'],
    queryFn: userAPI.getProfile
  })

  // 获取使用统计
  const { data: usageStats } = useQuery({
    queryKey: ['usage-statistics'],
    queryFn: userAPI.getUsageStatistics
  })

  // 更新资料
  const onSubmit = async (data: ProfileForm) => {
    setIsUpdating(true)
    
    try {
      await userAPI.updateProfile(data)
      
      // 更新本地用户状态
      updateUser(data)
      
      toast({
        title: "资料更新成功",
        description: "您的个人资料已更新"
      })
      
      setIsEditing(false)
      
    } catch (error: any) {
      toast({
        title: "更新失败",
        description: error.response?.data?.detail || "更新个人资料失败",
        variant: "destructive"
      })
    } finally {
      setIsUpdating(false)
    }
  }

  // 取消编辑
  const cancelEdit = () => {
    reset({
      full_name: user?.full_name || '',
      institution: user?.institution || '',
      research_field: user?.research_field || ''
    })
    setIsEditing(false)
  }

  const getMembershipInfo = () => {
    switch (user?.membership_type) {
      case 'free':
        return {
          name: '免费版',
          icon: User,
          color: 'bg-gray-100 text-gray-800',
          description: '基础功能，适合个人研究'
        }
      case 'premium':
        return {
          name: '专业版',
          icon: Crown,
          color: 'bg-yellow-100 text-yellow-800',
          description: '高级功能，适合专业科研人员'
        }
      case 'enterprise':
        return {
          name: '企业版',
          icon: Shield,
          color: 'bg-purple-100 text-purple-800',
          description: '完整功能，适合企业和研究机构'
        }
      default:
        return {
          name: '未知',
          icon: User,
          color: 'bg-gray-100 text-gray-800',
          description: ''
        }
    }
  }

  const membershipInfo = getMembershipInfo()

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      {/* 页面头部 */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex justify-between items-center"
      >
        <div>
          <h1 className="text-3xl font-bold text-gray-900 mb-2">个人资料</h1>
          <p className="text-gray-600">管理您的账户信息和偏好设置</p>
        </div>
        
        {!isEditing && (
          <Button onClick={() => setIsEditing(true)}>
            <Edit className="mr-2 h-4 w-4" />
            编辑资料
          </Button>
        )}
      </motion.div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* 左侧：基本信息 */}
        <div className="lg:col-span-2 space-y-6">
          {/* 个人信息卡片 */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
          >
            <Card>
              <CardHeader>
                <CardTitle>基本信息</CardTitle>
                <CardDescription>您的个人基本信息</CardDescription>
              </CardHeader>
              
              <CardContent>
                <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
                  <div className="flex items-center space-x-6 mb-6">
                    <Avatar className="h-20 w-20">
                      <AvatarImage src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${user?.username}`} />
                      <AvatarFallback className="text-xl">
                        {user?.username?.charAt(0).toUpperCase()}
                      </AvatarFallback>
                    </Avatar>
                    
                    <div>
                      <h3 className="text-xl font-semibold">{user?.full_name || user?.username}</h3>
                      <p className="text-gray-600">{user?.email}</p>
                      <Badge className={membershipInfo.color}>
                        <membershipInfo.icon className="mr-1 h-3 w-3" />
                        {membershipInfo.name}
                      </Badge>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="full_name">真实姓名</Label>
                      <Input
                        id="full_name"
                        placeholder="请输入真实姓名"
                        disabled={!isEditing}
                        {...register('full_name')}
                      />
                    </div>
                    
                    <div>
                      <Label htmlFor="email">邮箱地址</Label>
                      <Input
                        id="email"
                        value={user?.email || ''}
                        disabled
                        className="bg-gray-50"
                      />
                    </div>
                  </div>

                  <div>
                    <Label htmlFor="institution">所属机构</Label>
                    <Input
                      id="institution"
                      placeholder="如：清华大学、中科院等"
                      disabled={!isEditing}
                      {...register('institution')}
                    />
                  </div>

                  <div>
                    <Label htmlFor="research_field">研究领域</Label>
                    <Textarea
                      id="research_field"
                      placeholder="请描述您的研究领域和兴趣方向"
                      disabled={!isEditing}
                      rows={4}
                      {...register('research_field')}
                    />
                  </div>

                  {isEditing && (
                    <div className="flex justify-end space-x-2">
                      <Button 
                        type="button" 
                        variant="outline"
                        onClick={cancelEdit}
                      >
                        <X className="mr-2 h-4 w-4" />
                        取消
                      </Button>
                      
                      <Button type="submit" disabled={isUpdating}>
                        {isUpdating ? (
                          <div className="flex items-center">
                            <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                            保存中...
                          </div>
                        ) : (
                          <>
                            <Save className="mr-2 h-4 w-4" />
                            保存
                          </>
                        )}
                      </Button>
                    </div>
                  )}
                </form>
              </CardContent>
            </Card>
          </motion.div>

          {/* 账户统计 */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
          >
            <Card>
              <CardHeader>
                <CardTitle>使用统计</CardTitle>
                <CardDescription>您的平台使用情况</CardDescription>
              </CardHeader>
              
              <CardContent>
                {usageStats ? (
                  <div className="space-y-6">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div>
                        <h4 className="font-semibold mb-3">项目统计</h4>
                        <div className="space-y-2 text-sm">
                          <div className="flex justify-between">
                            <span>总项目数</span>
                            <span className="font-medium">{usageStats.usage.total_projects}</span>
                          </div>
                          <div className="flex justify-between">
                            <span>处理文献</span>
                            <span className="font-medium">{usageStats.usage.total_literature}</span>
                          </div>
                          <div className="flex justify-between">
                            <span>完成任务</span>
                            <span className="font-medium">{usageStats.usage.completed_tasks}</span>
                          </div>
                        </div>
                      </div>
                      
                      <div>
                        <h4 className="font-semibold mb-3">本月使用</h4>
                        <div className="space-y-3">
                          <div>
                            <div className="flex justify-between text-sm mb-1">
                              <span>文献处理</span>
                              <span>
                                {usageStats.usage.monthly_literature_used} / 
                                {usageStats.limits.literature === -1 ? '无限制' : usageStats.limits.literature}
                              </span>
                            </div>
                            <Progress value={usageStats.usage_percentage.literature} />
                          </div>
                          
                          <div>
                            <div className="flex justify-between text-sm mb-1">
                              <span>项目数量</span>
                              <span>
                                {usageStats.usage.total_projects} / 
                                {usageStats.limits.projects === -1 ? '无限制' : usageStats.limits.projects}
                              </span>
                            </div>
                            <Progress value={usageStats.usage_percentage.projects} />
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="text-center py-6">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
                    <p className="text-gray-600">加载统计数据中...</p>
                  </div>
                )}
              </CardContent>
            </Card>
          </motion.div>
        </div>

        {/* 右侧：会员信息和快捷操作 */}
        <div className="space-y-6">
          {/* 会员信息 */}
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.1 }}
          >
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center">
                  <membershipInfo.icon className="mr-2 h-5 w-5" />
                  会员信息
                </CardTitle>
              </CardHeader>
              
              <CardContent className="space-y-4">
                <div className="text-center">
                  <Badge className={`${membershipInfo.color} text-base px-4 py-2`}>
                    {membershipInfo.name}
                  </Badge>
                  <p className="text-sm text-gray-600 mt-2">
                    {membershipInfo.description}
                  </p>
                </div>

                {userProfile?.membership?.subscription_end && (
                  <div className="text-center text-sm text-gray-600">
                    <Calendar className="h-4 w-4 inline mr-1" />
                    到期时间：{new Date(userProfile.membership.subscription_end).toLocaleDateString('zh-CN')}
                  </div>
                )}

                {user?.membership_type === 'free' && (
                  <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                    <h4 className="font-semibold text-blue-800 mb-2">升级专业版</h4>
                    <p className="text-sm text-blue-700 mb-3">
                      解锁更多高级功能，提升研究效率
                    </p>
                    <ul className="text-xs text-blue-600 space-y-1 mb-3">
                      <li>• 2000篇文献处理额度</li>
                      <li>• 高级AI分析功能</li>
                      <li>• 自定义模板</li>
                      <li>• 优先技术支持</li>
                    </ul>
                    <Button size="sm" className="w-full">
                      立即升级
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>
          </motion.div>

          {/* 账户安全 */}
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.2 }}
          >
            <Card>
              <CardHeader>
                <CardTitle>账户安全</CardTitle>
                <CardDescription>管理您的账户安全设置</CardDescription>
              </CardHeader>
              
              <CardContent className="space-y-3">
                <Button variant="outline" className="w-full justify-start">
                  <Shield className="mr-2 h-4 w-4" />
                  修改密码
                </Button>
                
                <Button variant="outline" className="w-full justify-start">
                  <Mail className="mr-2 h-4 w-4" />
                  邮箱验证
                </Button>
              </CardContent>
            </Card>
          </motion.div>

          {/* 账户活动 */}
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.3 }}
          >
            <Card>
              <CardHeader>
                <CardTitle>账户活动</CardTitle>
              </CardHeader>
              
              <CardContent className="space-y-3 text-sm">
                <div className="flex justify-between">
                  <span className="text-gray-600">注册时间</span>
                  <span>{userProfile ? new Date(userProfile.created_at).toLocaleDateString('zh-CN') : '-'}</span>
                </div>
                
                <div className="flex justify-between">
                  <span className="text-gray-600">最后登录</span>
                  <span>{userProfile?.last_login ? new Date(userProfile.last_login).toLocaleDateString('zh-CN') : '首次登录'}</span>
                </div>
                
                <div className="flex justify-between">
                  <span className="text-gray-600">账户状态</span>
                  <Badge variant={userProfile?.is_verified ? "default" : "secondary"}>
                    {userProfile?.is_verified ? '已验证' : '未验证'}
                  </Badge>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        </div>
      </div>
    </div>
  )
}

export default ProfilePage