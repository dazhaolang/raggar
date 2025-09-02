/**
 * 团队协作面板
 */

import React, { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Users,
  UserPlus,
  MessageSquare,
  Activity,
  Settings,
  Crown,
  Shield,
  Eye,
  Edit,
  Trash2,
  Mail,
  Clock,
  CheckCircle,
  XCircle
} from 'lucide-react'

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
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
import { collaborationAPI } from '@/services/api'

interface TeamCollaborationPanelProps {
  projectId: number
}

interface Collaborator {
  user_id: number
  username: string
  full_name: string
  email: string
  role: 'owner' | 'admin' | 'editor' | 'viewer' | 'commentator'
  permissions: any
  joined_at: string
}

interface Comment {
  id: number
  content: string
  comment_type: string
  author: {
    id: number
    username: string
    full_name: string
  }
  parent_comment_id?: number
  is_resolved: boolean
  is_pinned: boolean
  created_at: string
}

interface Activity {
  id: number
  user: {
    username: string
    full_name: string
  }
  action: string
  target_type: string
  description: string
  created_at: string
}

const TeamCollaborationPanel: React.FC<TeamCollaborationPanelProps> = ({
  projectId
}) => {
  const [showInviteDialog, setShowInviteDialog] = useState(false)
  const [newComment, setNewComment] = useState('')
  const [inviteEmail, setInviteEmail] = useState('')
  const [inviteRole, setInviteRole] = useState<string>('viewer')
  const [inviteMessage, setInviteMessage] = useState('')

  const { toast } = useToast()
  const queryClient = useQueryClient()

  // 获取协作者列表
  const { data: collaboratorsData } = useQuery({
    queryKey: ['project-collaborators', projectId],
    queryFn: () => collaborationAPI.getProjectCollaborators(projectId)
  })

  // 获取评论列表
  const { data: commentsData } = useQuery({
    queryKey: ['project-comments', projectId],
    queryFn: () => collaborationAPI.getProjectComments(projectId)
  })

  // 获取活动日志
  const { data: activitiesData } = useQuery({
    queryKey: ['project-activity', projectId],
    queryFn: () => collaborationAPI.getProjectActivity(projectId)
  })

  // 发送邀请
  const inviteMutation = useMutation({
    mutationFn: (inviteData: any) => collaborationAPI.sendInvitation(inviteData),
    onSuccess: () => {
      toast({
        title: "邀请已发送",
        description: "协作邀请已发送到指定邮箱"
      })
      setShowInviteDialog(false)
      setInviteEmail('')
      setInviteMessage('')
      queryClient.invalidateQueries({ queryKey: ['project-collaborators', projectId] })
    },
    onError: (error: any) => {
      toast({
        title: "邀请发送失败",
        description: error.response?.data?.detail || "请重试",
        variant: "destructive"
      })
    }
  })

  // 添加评论
  const commentMutation = useMutation({
    mutationFn: (commentData: any) => collaborationAPI.addComment(projectId, commentData),
    onSuccess: () => {
      setNewComment('')
      queryClient.invalidateQueries({ queryKey: ['project-comments', projectId] })
      queryClient.invalidateQueries({ queryKey: ['project-activity', projectId] })
    }
  })

  const collaborators = collaboratorsData?.collaborators || []
  const comments = commentsData?.comments || []
  const activities = activitiesData?.activities || []

  const getRoleIcon = (role: string) => {
    switch (role) {
      case 'owner': return <Crown className="h-4 w-4 text-yellow-500" />
      case 'admin': return <Shield className="h-4 w-4 text-blue-500" />
      case 'editor': return <Edit className="h-4 w-4 text-green-500" />
      default: return <Eye className="h-4 w-4 text-gray-500" />
    }
  }

  const getRoleColor = (role: string) => {
    switch (role) {
      case 'owner': return 'bg-yellow-100 text-yellow-800'
      case 'admin': return 'bg-blue-100 text-blue-800'
      case 'editor': return 'bg-green-100 text-green-800'
      default: return 'bg-gray-100 text-gray-800'
    }
  }

  const getRoleName = (role: string) => {
    switch (role) {
      case 'owner': return '所有者'
      case 'admin': return '管理员'
      case 'editor': return '编辑者'
      case 'viewer': return '查看者'
      case 'commentator': return '评论者'
      default: return '未知'
    }
  }

  const handleSendInvite = () => {
    if (!inviteEmail.trim()) {
      toast({
        title: "请输入邮箱",
        description: "请输入要邀请的用户邮箱地址",
        variant: "destructive"
      })
      return
    }

    inviteMutation.mutate({
      project_id: projectId,
      invitee_email: inviteEmail,
      role: inviteRole,
      message: inviteMessage
    })
  }

  const handleAddComment = () => {
    if (!newComment.trim()) return

    commentMutation.mutate({
      content: newComment,
      comment_type: 'general'
    })
  }

  return (
    <div className="space-y-6">
      {/* 协作概览 */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center justify-between">
            <div className="flex items-center">
              <Users className="mr-2 h-5 w-5" />
              团队协作
            </div>
            
            <Dialog open={showInviteDialog} onOpenChange={setShowInviteDialog}>
              <DialogTrigger asChild>
                <Button size="sm">
                  <UserPlus className="mr-2 h-4 w-4" />
                  邀请协作
                </Button>
              </DialogTrigger>
              
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>邀请团队协作</DialogTitle>
                  <DialogDescription>
                    邀请其他研究者加入此项目的协作
                  </DialogDescription>
                </DialogHeader>
                
                <div className="space-y-4">
                  <div>
                    <label className="text-sm font-medium">邮箱地址</label>
                    <Input
                      placeholder="输入要邀请的用户邮箱"
                      value={inviteEmail}
                      onChange={(e) => setInviteEmail(e.target.value)}
                    />
                  </div>
                  
                  <div>
                    <label className="text-sm font-medium">协作角色</label>
                    <select
                      className="w-full p-2 border border-gray-300 rounded-md"
                      value={inviteRole}
                      onChange={(e) => setInviteRole(e.target.value)}
                    >
                      <option value="viewer">查看者</option>
                      <option value="commentator">评论者</option>
                      <option value="editor">编辑者</option>
                      <option value="admin">管理员</option>
                    </select>
                  </div>
                  
                  <div>
                    <label className="text-sm font-medium">邀请消息（可选）</label>
                    <Textarea
                      placeholder="添加个人邀请消息..."
                      value={inviteMessage}
                      onChange={(e) => setInviteMessage(e.target.value)}
                      rows={3}
                    />
                  </div>
                  
                  <div className="flex justify-end space-x-2">
                    <Button 
                      variant="outline"
                      onClick={() => setShowInviteDialog(false)}
                    >
                      取消
                    </Button>
                    <Button 
                      onClick={handleSendInvite}
                      disabled={inviteMutation.isPending}
                    >
                      {inviteMutation.isPending ? '发送中...' : '发送邀请'}
                    </Button>
                  </div>
                </div>
              </DialogContent>
            </Dialog>
          </CardTitle>
          <CardDescription>
            管理项目协作者，实时沟通和协同工作
          </CardDescription>
        </CardHeader>
      </Card>

      {/* 协作标签页 */}
      <Tabs defaultValue="members" className="space-y-4">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="members">成员管理</TabsTrigger>
          <TabsTrigger value="comments">讨论区</TabsTrigger>
          <TabsTrigger value="activity">活动日志</TabsTrigger>
        </TabsList>

        {/* 成员管理 */}
        <TabsContent value="members">
          <Card>
            <CardHeader>
              <CardTitle>项目成员 ({collaborators.length})</CardTitle>
              <CardDescription>管理项目协作成员和权限</CardDescription>
            </CardHeader>
            <CardContent>
              {collaborators.length > 0 ? (
                <div className="space-y-4">
                  {collaborators.map((collaborator: Collaborator) => (
                    <motion.div
                      key={collaborator.user_id}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="flex items-center justify-between p-4 border rounded-lg"
                    >
                      <div className="flex items-center space-x-3">
                        <Avatar>
                          <AvatarImage src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${collaborator.username}`} />
                          <AvatarFallback>
                            {collaborator.username.charAt(0).toUpperCase()}
                          </AvatarFallback>
                        </Avatar>
                        
                        <div>
                          <div className="font-medium">
                            {collaborator.full_name || collaborator.username}
                          </div>
                          <div className="text-sm text-gray-600">
                            {collaborator.email}
                          </div>
                          <div className="text-xs text-gray-500">
                            加入时间: {new Date(collaborator.joined_at).toLocaleDateString('zh-CN')}
                          </div>
                        </div>
                      </div>
                      
                      <div className="flex items-center space-x-2">
                        <Badge className={getRoleColor(collaborator.role)}>
                          <div className="flex items-center space-x-1">
                            {getRoleIcon(collaborator.role)}
                            <span>{getRoleName(collaborator.role)}</span>
                          </div>
                        </Badge>
                        
                        {collaborator.role !== 'owner' && (
                          <Button size="sm" variant="ghost">
                            <Settings className="h-4 w-4" />
                          </Button>
                        )}
                      </div>
                    </motion.div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8">
                  <Users className="h-12 w-12 text-gray-400 mx-auto mb-3" />
                  <h3 className="text-lg font-semibold text-gray-600 mb-2">
                    还没有协作成员
                  </h3>
                  <p className="text-gray-500 mb-4">
                    邀请其他研究者加入项目协作
                  </p>
                  <Button onClick={() => setShowInviteDialog(true)}>
                    <UserPlus className="mr-2 h-4 w-4" />
                    邀请成员
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* 讨论区 */}
        <TabsContent value="comments">
          <Card>
            <CardHeader>
              <CardTitle>项目讨论</CardTitle>
              <CardDescription>与团队成员交流想法和建议</CardDescription>
            </CardHeader>
            <CardContent>
              {/* 添加评论 */}
              <div className="mb-6">
                <Textarea
                  placeholder="分享您的想法、建议或问题..."
                  value={newComment}
                  onChange={(e) => setNewComment(e.target.value)}
                  rows={3}
                />
                <div className="flex justify-end mt-2">
                  <Button
                    onClick={handleAddComment}
                    disabled={!newComment.trim() || commentMutation.isPending}
                  >
                    <MessageSquare className="mr-2 h-4 w-4" />
                    {commentMutation.isPending ? '发送中...' : '发送评论'}
                  </Button>
                </div>
              </div>

              {/* 评论列表 */}
              {comments.length > 0 ? (
                <div className="space-y-4">
                  {comments.map((comment: Comment) => (
                    <motion.div
                      key={comment.id}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      className={`p-4 border rounded-lg ${
                        comment.is_pinned ? 'border-yellow-300 bg-yellow-50' : ''
                      }`}
                    >
                      <div className="flex items-start space-x-3">
                        <Avatar className="h-8 w-8">
                          <AvatarImage src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${comment.author.username}`} />
                          <AvatarFallback>
                            {comment.author.username.charAt(0).toUpperCase()}
                          </AvatarFallback>
                        </Avatar>
                        
                        <div className="flex-1">
                          <div className="flex items-center space-x-2 mb-2">
                            <span className="font-medium text-sm">
                              {comment.author.full_name || comment.author.username}
                            </span>
                            
                            <Badge variant="secondary" className="text-xs">
                              {comment.comment_type === 'suggestion' ? '建议' :
                               comment.comment_type === 'question' ? '问题' :
                               comment.comment_type === 'issue' ? '问题' : '讨论'}
                            </Badge>
                            
                            {comment.is_pinned && (
                              <Badge className="text-xs bg-yellow-100 text-yellow-800">
                                置顶
                              </Badge>
                            )}
                            
                            <span className="text-xs text-gray-500">
                              {new Date(comment.created_at).toLocaleString('zh-CN')}
                            </span>
                          </div>
                          
                          <p className="text-gray-700 mb-2">{comment.content}</p>
                          
                          <div className="flex items-center space-x-2 text-xs">
                            <Button size="sm" variant="ghost" className="h-6 px-2">
                              回复
                            </Button>
                            
                            {!comment.is_resolved && comment.comment_type !== 'general' && (
                              <Button size="sm" variant="ghost" className="h-6 px-2">
                                <CheckCircle className="h-3 w-3 mr-1" />
                                标记已解决
                              </Button>
                            )}
                            
                            {comment.is_resolved && (
                              <Badge className="text-xs bg-green-100 text-green-800">
                                已解决
                              </Badge>
                            )}
                          </div>
                        </div>
                      </div>
                    </motion.div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8">
                  <MessageSquare className="h-12 w-12 text-gray-400 mx-auto mb-3" />
                  <h3 className="text-lg font-semibold text-gray-600 mb-2">
                    还没有讨论
                  </h3>
                  <p className="text-gray-500">
                    开始第一个讨论，与团队成员分享想法
                  </p>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* 活动日志 */}
        <TabsContent value="activity">
          <Card>
            <CardHeader>
              <CardTitle>项目活动</CardTitle>
              <CardDescription>查看项目的所有协作活动</CardDescription>
            </CardHeader>
            <CardContent>
              {activities.length > 0 ? (
                <div className="space-y-3">
                  {activities.map((activity: Activity) => (
                    <motion.div
                      key={activity.id}
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      className="flex items-start space-x-3 p-3 hover:bg-gray-50 rounded-lg"
                    >
                      <div className="w-2 h-2 bg-primary rounded-full mt-2 flex-shrink-0"></div>
                      
                      <div className="flex-1 min-w-0">
                        <p className="text-sm">
                          <span className="font-medium">
                            {activity.user.full_name || activity.user.username}
                          </span>
                          <span className="text-gray-600 ml-1">
                            {activity.description}
                          </span>
                        </p>
                        
                        <div className="flex items-center space-x-2 mt-1">
                          <span className="text-xs text-gray-500">
                            {new Date(activity.created_at).toLocaleString('zh-CN')}
                          </span>
                          
                          <Badge variant="outline" className="text-xs">
                            {activity.action}
                          </Badge>
                        </div>
                      </div>
                    </motion.div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8">
                  <Activity className="h-12 w-12 text-gray-400 mx-auto mb-3" />
                  <h3 className="text-lg font-semibold text-gray-600 mb-2">
                    还没有活动记录
                  </h3>
                  <p className="text-gray-500">
                    项目活动将在这里显示
                  </p>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}

export default TeamCollaborationPanel