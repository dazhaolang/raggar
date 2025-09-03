/**
 * 实时协作组件
 * 提供实时编辑、评论、版本控制等协作功能
 */

import React, { useState, useEffect, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  Users,
  MessageSquare,
  Edit3,
  Eye,
  Share2,
  GitBranch,
  Clock,
  CheckCircle,
  AlertCircle,
  MoreVertical,
  Send,
  Reply
} from 'lucide-react'

interface CollaboratorCursor {
  userId: string
  username: string
  color: string
  position: { x: number; y: number }
  selection?: { start: number; end: number }
  lastActive: string
}

interface InlineComment {
  id: string
  userId: string
  username: string
  content: string
  position: { start: number; end: number }
  resolved: boolean
  replies: CommentReply[]
  createdAt: string
  updatedAt: string
}

interface CommentReply {
  id: string
  userId: string
  username: string
  content: string
  createdAt: string
}

interface ChangeSet {
  id: string
  userId: string
  username: string
  type: 'insert' | 'delete' | 'modify'
  position: number
  content: string
  timestamp: string
  applied: boolean
}

interface RealTimeCollaborationProps {
  projectId: string
  documentId: string
  currentUserId: string
  onContentChange: (content: string) => void
  readOnly?: boolean
}

const RealTimeCollaboration: React.FC<RealTimeCollaborationProps> = ({
  projectId,
  documentId,
  currentUserId,
  onContentChange,
  readOnly = false
}) => {
  const [collaborators, setCollaborators] = useState<CollaboratorCursor[]>([])
  const [comments, setComments] = useState<InlineComment[]>([])
  const [changes, setChanges] = useState<ChangeSet[]>([])
  const [isConnected, setIsConnected] = useState(false)
  const [showCommentDialog, setShowCommentDialog] = useState(false)
  const [selectedText, setSelectedText] = useState<{ start: number; end: number; text: string } | null>(null)
  const [newComment, setNewComment] = useState('')
  const [activeUsers, setActiveUsers] = useState<number>(0)
  
  const wsRef = useRef<WebSocket | null>(null)
  const editorRef = useRef<HTMLDivElement>(null)

  // WebSocket连接
  useEffect(() => {
    connectWebSocket()
    
    return () => {
      if (wsRef.current) {
        wsRef.current.close()
      }
    }
  }, [projectId, documentId])

  const connectWebSocket = () => {
    const wsUrl = `ws://localhost:8000/ws/collaboration/${projectId}/${documentId}?user_id=${currentUserId}`
    wsRef.current = new WebSocket(wsUrl)

    wsRef.current.onopen = () => {
      setIsConnected(true)
      console.log('协作WebSocket连接已建立')
    }

    wsRef.current.onmessage = (event) => {
      const message = JSON.parse(event.data)
      handleWebSocketMessage(message)
    }

    wsRef.current.onclose = () => {
      setIsConnected(false)
      console.log('协作WebSocket连接已断开')
      
      // 重连机制
      setTimeout(() => {
        if (!isConnected) {
          connectWebSocket()
        }
      }, 3000)
    }

    wsRef.current.onerror = (error) => {
      console.error('WebSocket错误:', error)
    }
  }

  const handleWebSocketMessage = (message: any) => {
    switch (message.type) {
      case 'cursor_update':
        updateCollaboratorCursor(message.data)
        break
      case 'content_change':
        applyContentChange(message.data)
        break
      case 'comment_added':
        addComment(message.data)
        break
      case 'comment_resolved':
        resolveComment(message.data.commentId)
        break
      case 'user_joined':
        handleUserJoined(message.data)
        break
      case 'user_left':
        handleUserLeft(message.data)
        break
      case 'active_users_count':
        setActiveUsers(message.data.count)
        break
    }
  }

  const updateCollaboratorCursor = (cursorData: CollaboratorCursor) => {
    setCollaborators(prev => {
      const filtered = prev.filter(c => c.userId !== cursorData.userId)
      if (cursorData.userId !== currentUserId) {
        return [...filtered, cursorData]
      }
      return filtered
    })
  }

  const sendCursorUpdate = (position: { x: number; y: number }, selection?: { start: number; end: number }) => {
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({
        type: 'cursor_update',
        data: {
          userId: currentUserId,
          position,
          selection,
          timestamp: new Date().toISOString()
        }
      }))
    }
  }

  const addInlineComment = async () => {
    if (!selectedText || !newComment.trim()) return

    const comment: InlineComment = {
      id: `comment_${Date.now()}`,
      userId: currentUserId,
      username: 'Current User', // 应该从用户状态获取
      content: newComment,
      position: { start: selectedText.start, end: selectedText.end },
      resolved: false,
      replies: [],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    }

    try {
      const response = await fetch(`/api/collaboration/comments`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        },
        body: JSON.stringify({
          projectId,
          documentId,
          comment
        })
      })

      if (response.ok) {
        setComments(prev => [...prev, comment])
        
        // 通过WebSocket通知其他用户
        if (wsRef.current) {
          wsRef.current.send(JSON.stringify({
            type: 'comment_added',
            data: comment
          }))
        }
        
        setNewComment('')
        setShowCommentDialog(false)
        setSelectedText(null)
      }
    } catch (error) {
      console.error('添加评论失败:', error)
    }
  }

  const addComment = (comment: InlineComment) => {
    setComments(prev => [...prev, comment])
  }

  const resolveComment = (commentId: string) => {
    setComments(prev => 
      prev.map(comment => 
        comment.id === commentId 
          ? { ...comment, resolved: true }
          : comment
      )
    )
  }

  const handleUserJoined = (userData: any) => {
    console.log(`用户 ${userData.username} 加入协作`)
  }

  const handleUserLeft = (userData: any) => {
    setCollaborators(prev => prev.filter(c => c.userId !== userData.userId))
    console.log(`用户 ${userData.username} 离开协作`)
  }

  const applyContentChange = (changeData: ChangeSet) => {
    // 应用其他用户的内容变更
    setChanges(prev => [...prev, changeData])
    
    if (changeData.applied) {
      // 通知父组件内容已变更
      // onContentChange(newContent)
    }
  }

  const handleTextSelection = () => {
    const selection = window.getSelection()
    if (selection && selection.toString().length > 0) {
      const range = selection.getRangeAt(0)
      setSelectedText({
        start: range.startOffset,
        end: range.endOffset,
        text: selection.toString()
      })
    }
  }

  const getCollaboratorColor = (userId: string) => {
    const colors = [
      '#ef4444', '#f97316', '#eab308', '#22c55e', 
      '#06b6d4', '#3b82f6', '#8b5cf6', '#ec4899'
    ]
    const index = parseInt(userId) % colors.length
    return colors[index]
  }

  return (
    <div className="space-y-4">
      {/* 协作状态栏 */}
      <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
        <div className="flex items-center space-x-4">
          <div className="flex items-center space-x-2">
            <div className={`w-2 h-2 rounded-full ${isConnected ? 'bg-green-500' : 'bg-red-500'}`} />
            <span className="text-sm text-gray-600">
              {isConnected ? '实时协作已连接' : '连接断开'}
            </span>
          </div>
          
          <div className="flex items-center space-x-2">
            <Users className="h-4 w-4 text-gray-600" />
            <span className="text-sm text-gray-600">{activeUsers} 人在线</span>
          </div>
        </div>
        
        <div className="flex items-center space-x-2">
          {/* 在线协作者头像 */}
          <div className="flex -space-x-2">
            {collaborators.slice(0, 5).map((collaborator) => (
              <Avatar
                key={collaborator.userId}
                className="h-8 w-8 border-2 border-white"
                style={{ borderColor: collaborator.color }}
              >
                <AvatarFallback style={{ backgroundColor: collaborator.color + '20' }}>
                  {collaborator.username.charAt(0).toUpperCase()}
                </AvatarFallback>
              </Avatar>
            ))}
            {collaborators.length > 5 && (
              <div className="h-8 w-8 rounded-full bg-gray-200 border-2 border-white flex items-center justify-center">
                <span className="text-xs font-medium">+{collaborators.length - 5}</span>
              </div>
            )}
          </div>
          
          <Button variant="outline" size="sm">
            <Share2 className="h-4 w-4 mr-1" />
            邀请
          </Button>
        </div>
      </div>

      {/* 协作工具栏 */}
      <div className="flex items-center space-x-2">
        <Button
          variant="outline"
          size="sm"
          onClick={() => setShowCommentDialog(true)}
          disabled={!selectedText}
        >
          <MessageSquare className="h-4 w-4 mr-1" />
          添加评论
        </Button>
        
        <Button variant="outline" size="sm">
          <GitBranch className="h-4 w-4 mr-1" />
          版本历史
        </Button>
        
        <Button variant="outline" size="sm">
          <Eye className="h-4 w-4 mr-1" />
          预览模式
        </Button>
        
        <div className="flex-1" />
        
        {/* 未读评论提示 */}
        {comments.filter(c => !c.resolved).length > 0 && (
          <Badge variant="secondary">
            {comments.filter(c => !c.resolved).length} 条待处理评论
          </Badge>
        )}
      </div>

      {/* 编辑器区域（带协作者光标） */}
      <div className="relative">
        <div
          ref={editorRef}
          className="min-h-[400px] p-4 border rounded-lg bg-white relative"
          onMouseUp={handleTextSelection}
          contentEditable={!readOnly}
          suppressContentEditableWarning={true}
        >
          {/* 协作者光标显示 */}
          {collaborators.map((collaborator) => (
            <motion.div
              key={collaborator.userId}
              className="absolute pointer-events-none z-10"
              style={{
                left: collaborator.position.x,
                top: collaborator.position.y,
                color: collaborator.color
              }}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
            >
              <div className="flex items-center space-x-1">
                <div
                  className="w-0.5 h-6"
                  style={{ backgroundColor: collaborator.color }}
                />
                <div
                  className="px-2 py-1 rounded text-xs text-white font-medium"
                  style={{ backgroundColor: collaborator.color }}
                >
                  {collaborator.username}
                </div>
              </div>
            </motion.div>
          ))}
          
          {/* 内联评论标记 */}
          {comments.map((comment) => (
            <span
              key={comment.id}
              className={`relative cursor-pointer ${
                comment.resolved ? 'bg-green-100' : 'bg-yellow-100'
              }`}
              title={`${comment.username}: ${comment.content}`}
            >
              <MessageSquare className="h-3 w-3 inline ml-1" />
            </span>
          ))}
        </div>

        {/* 评论侧边栏 */}
        {comments.length > 0 && (
          <div className="absolute right-0 top-0 w-80 h-full bg-white border-l p-4 overflow-y-auto">
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="font-medium">评论 ({comments.length})</h3>
                <Button variant="ghost" size="sm">
                  <MoreVertical className="h-4 w-4" />
                </Button>
              </div>
              
              {comments.map((comment) => (
                <motion.div
                  key={comment.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className={`p-3 rounded-lg border ${
                    comment.resolved ? 'bg-green-50 border-green-200' : 'bg-yellow-50 border-yellow-200'
                  }`}
                >
                  <div className="flex items-start justify-between">
                    <div className="flex items-center space-x-2">
                      <Avatar className="h-6 w-6">
                        <AvatarFallback className="text-xs">
                          {comment.username.charAt(0).toUpperCase()}
                        </AvatarFallback>
                      </Avatar>
                      <div>
                        <span className="text-sm font-medium">{comment.username}</span>
                        <span className="text-xs text-gray-500 ml-2">
                          {new Date(comment.createdAt).toLocaleString()}
                        </span>
                      </div>
                    </div>
                    
                    {comment.resolved ? (
                      <CheckCircle className="h-4 w-4 text-green-600" />
                    ) : (
                      <AlertCircle className="h-4 w-4 text-yellow-600" />
                    )}
                  </div>
                  
                  <p className="text-sm mt-2">{comment.content}</p>
                  
                  {/* 评论回复 */}
                  {comment.replies.length > 0 && (
                    <div className="mt-3 space-y-2 border-l-2 border-gray-200 pl-3">
                      {comment.replies.map((reply) => (
                        <div key={reply.id} className="text-sm">
                          <span className="font-medium">{reply.username}:</span>
                          <span className="ml-1">{reply.content}</span>
                          <span className="text-xs text-gray-500 ml-2">
                            {new Date(reply.createdAt).toLocaleString()}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                  
                  <div className="flex items-center space-x-2 mt-3">
                    <Button variant="ghost" size="sm">
                      <Reply className="h-3 w-3 mr-1" />
                      回复
                    </Button>
                    
                    {!comment.resolved && comment.userId === currentUserId && (
                      <Button variant="ghost" size="sm" onClick={() => resolveComment(comment.id)}>
                        <CheckCircle className="h-3 w-3 mr-1" />
                        解决
                      </Button>
                    )}
                  </div>
                </motion.div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* 变更历史 */}
      {changes.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center space-x-2">
              <Clock className="h-5 w-5" />
              <span>最近变更</span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2 max-h-32 overflow-y-auto">
              {changes.slice(-5).map((change) => (
                <div key={change.id} className="flex items-center justify-between text-sm">
                  <div className="flex items-center space-x-2">
                    <Avatar className="h-6 w-6">
                      <AvatarFallback className="text-xs">
                        {change.username.charAt(0).toUpperCase()}
                      </AvatarFallback>
                    </Avatar>
                    <span>{change.username}</span>
                    <Badge variant="outline" className="text-xs">
                      {change.type}
                    </Badge>
                  </div>
                  <span className="text-xs text-gray-500">
                    {new Date(change.timestamp).toLocaleTimeString()}
                  </span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* 添加评论对话框 */}
      <Dialog open={showCommentDialog} onOpenChange={setShowCommentDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>添加评论</DialogTitle>
            <DialogDescription>
              对选中的文本添加评论: "{selectedText?.text.slice(0, 50)}..."
            </DialogDescription>
          </DialogHeader>
          
          <Textarea
            value={newComment}
            onChange={(e) => setNewComment(e.target.value)}
            placeholder="输入您的评论..."
            rows={4}
          />
          
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowCommentDialog(false)}>
              取消
            </Button>
            <Button onClick={addInlineComment} disabled={!newComment.trim()}>
              <Send className="h-4 w-4 mr-1" />
              添加评论
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

export default RealTimeCollaboration