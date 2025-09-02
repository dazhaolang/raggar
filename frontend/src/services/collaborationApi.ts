/**
 * 团队协作API服务
 */

import apiClient from './api'

export const collaborationAPI = {
  // 团队管理
  createTeam: (teamData: any) =>
    apiClient.post('/api/collaboration/teams', teamData),
  
  getUserTeams: () =>
    apiClient.get('/api/collaboration/teams'),
  
  getTeam: (teamId: number) =>
    apiClient.get(`/api/collaboration/teams/${teamId}`),
  
  updateTeam: (teamId: number, teamData: any) =>
    apiClient.put(`/api/collaboration/teams/${teamId}`, teamData),
  
  deleteTeam: (teamId: number) =>
    apiClient.delete(`/api/collaboration/teams/${teamId}`),

  // 邀请管理
  sendInvitation: (invitationData: any) =>
    apiClient.post('/api/collaboration/invitations', invitationData),
  
  getUserInvitations: () =>
    apiClient.get('/api/collaboration/invitations'),
  
  respondToInvitation: (invitationId: number, accept: boolean) =>
    apiClient.post(`/api/collaboration/invitations/${invitationId}/respond`, { accept }),

  // 项目协作
  getProjectCollaborators: (projectId: number) =>
    apiClient.get(`/api/collaboration/projects/${projectId}/collaborators`),
  
  removeCollaborator: (projectId: number, userId: number) =>
    apiClient.delete(`/api/collaboration/projects/${projectId}/collaborators/${userId}`),
  
  updateCollaboratorRole: (projectId: number, userId: number, roleData: any) =>
    apiClient.put(`/api/collaboration/projects/${projectId}/collaborators/${userId}`, roleData),

  // 评论系统
  getProjectComments: (projectId: number) =>
    apiClient.get(`/api/collaboration/projects/${projectId}/comments`),
  
  addComment: (projectId: number, commentData: any) =>
    apiClient.post(`/api/collaboration/projects/${projectId}/comments`, commentData),
  
  updateComment: (commentId: number, commentData: any) =>
    apiClient.put(`/api/collaboration/comments/${commentId}`, commentData),
  
  deleteComment: (commentId: number) =>
    apiClient.delete(`/api/collaboration/comments/${commentId}`),
  
  resolveComment: (commentId: number) =>
    apiClient.post(`/api/collaboration/comments/${commentId}/resolve`),

  // 活动日志
  getProjectActivity: (projectId: number, limit: number = 50) =>
    apiClient.get(`/api/collaboration/projects/${projectId}/activity?limit=${limit}`),
  
  getTeamActivity: (teamId: number, limit: number = 50) =>
    apiClient.get(`/api/collaboration/teams/${teamId}/activity?limit=${limit}`),

  // 权限管理
  getAvailablePermissions: () =>
    apiClient.get('/api/collaboration/permissions'),
  
  updatePermissions: (collaborationId: number, permissions: any) =>
    apiClient.put(`/api/collaboration/permissions/${collaborationId}`, permissions),

  // 实时通知
  getNotifications: () =>
    apiClient.get('/api/collaboration/notifications'),
  
  markNotificationAsRead: (notificationId: number) =>
    apiClient.post(`/api/collaboration/notifications/${notificationId}/read`),

  // 协作统计
  getCollaborationStats: (projectId: number) =>
    apiClient.get(`/api/collaboration/projects/${projectId}/stats`),
  
  getTeamStats: (teamId: number) =>
    apiClient.get(`/api/collaboration/teams/${teamId}/stats`)
}