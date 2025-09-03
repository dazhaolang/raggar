/**
 * 加载状态管理Hook
 * 提供统一的加载状态管理和进度跟踪
 */

import { useState, useCallback, useRef, useEffect } from 'react'

export interface LoadingState {
  isLoading: boolean
  progress: number
  message: string
  error: string | null
}

export interface LoadingActions {
  startLoading: (message?: string) => void
  updateProgress: (progress: number, message?: string) => void
  finishLoading: () => void
  setError: (error: string) => void
  reset: () => void
}

const initialState: LoadingState = {
  isLoading: false,
  progress: 0,
  message: '',
  error: null
}

export const useLoadingState = (): LoadingState & LoadingActions => {
  const [state, setState] = useState<LoadingState>(initialState)
  const timeoutRef = useRef<NodeJS.Timeout | null>(null)

  const startLoading = useCallback((message = '加载中...') => {
    setState({
      isLoading: true,
      progress: 0,
      message,
      error: null
    })
  }, [])

  const updateProgress = useCallback((progress: number, message?: string) => {
    setState(prev => ({
      ...prev,
      progress: Math.min(100, Math.max(0, progress)),
      message: message || prev.message
    }))
  }, [])

  const finishLoading = useCallback(() => {
    setState(prev => ({
      ...prev,
      isLoading: false,
      progress: 100
    }))

    // 延迟重置状态，让用户看到完成状态
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current)
    }
    timeoutRef.current = setTimeout(() => {
      setState(initialState)
    }, 1000)
  }, [])

  const setError = useCallback((error: string) => {
    setState(prev => ({
      ...prev,
      isLoading: false,
      error
    }))
  }, [])

  const reset = useCallback(() => {
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current)
    }
    setState(initialState)
  }, [])

  // 清理定时器
  useEffect(() => {
    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current)
      }
    }
  }, [])

  return {
    ...state,
    startLoading,
    updateProgress,
    finishLoading,
    setError,
    reset
  }
}

/**
 * 多任务加载状态管理Hook
 */
export interface TaskLoadingState {
  [taskId: string]: LoadingState
}

export const useMultiTaskLoading = () => {
  const [tasks, setTasks] = useState<TaskLoadingState>({})

  const startTask = useCallback((taskId: string, message = '加载中...') => {
    setTasks(prev => ({
      ...prev,
      [taskId]: {
        isLoading: true,
        progress: 0,
        message,
        error: null
      }
    }))
  }, [])

  const updateTask = useCallback((taskId: string, progress: number, message?: string) => {
    setTasks(prev => {
      const currentTask = prev[taskId]
      if (!currentTask) return prev

      return {
        ...prev,
        [taskId]: {
          ...currentTask,
          progress: Math.min(100, Math.max(0, progress)),
          message: message || currentTask.message
        }
      }
    })
  }, [])

  const finishTask = useCallback((taskId: string) => {
    setTasks(prev => {
      const currentTask = prev[taskId]
      if (!currentTask) return prev

      return {
        ...prev,
        [taskId]: {
          ...currentTask,
          isLoading: false,
          progress: 100
        }
      }
    })

    // 延迟删除任务
    setTimeout(() => {
      setTasks(prev => {
        const newTasks = { ...prev }
        delete newTasks[taskId]
        return newTasks
      })
    }, 2000)
  }, [])

  const setTaskError = useCallback((taskId: string, error: string) => {
    setTasks(prev => {
      const currentTask = prev[taskId]
      if (!currentTask) return prev

      return {
        ...prev,
        [taskId]: {
          ...currentTask,
          isLoading: false,
          error
        }
      }
    })
  }, [])

  const removeTask = useCallback((taskId: string) => {
    setTasks(prev => {
      const newTasks = { ...prev }
      delete newTasks[taskId]
      return newTasks
    })
  }, [])

  const isAnyTaskLoading = Object.values(tasks).some(task => task.isLoading)
  const completedTasksCount = Object.values(tasks).filter(task => !task.isLoading && !task.error).length
  const failedTasksCount = Object.values(tasks).filter(task => task.error).length

  return {
    tasks,
    startTask,
    updateTask,
    finishTask,
    setTaskError,
    removeTask,
    isAnyTaskLoading,
    completedTasksCount,
    failedTasksCount,
    totalTasksCount: Object.keys(tasks).length
  }
}