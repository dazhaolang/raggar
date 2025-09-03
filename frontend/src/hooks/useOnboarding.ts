/**
 * 新手引导状态管理Hook
 */

import { useState, useEffect } from 'react'
import { OnboardingStep } from '@/components/features/OnboardingTour'

interface OnboardingState {
  isActive: boolean
  currentTour: string | null
  completedTours: Set<string>
  skipCount: number
}

const STORAGE_KEY = 'onboarding_state'
const MAX_SKIP_COUNT = 3 // 最多跳过3次后不再显示

export const useOnboarding = () => {
  const [state, setState] = useState<OnboardingState>(() => {
    // 从localStorage恢复状态
    try {
      const saved = localStorage.getItem(STORAGE_KEY)
      if (saved) {
        const parsed = JSON.parse(saved)
        return {
          ...parsed,
          completedTours: new Set(parsed.completedTours || []),
          isActive: false // 启动时不自动激活
        }
      }
    } catch (error) {
      console.error('Failed to load onboarding state:', error)
    }
    
    return {
      isActive: false,
      currentTour: null,
      completedTours: new Set<string>(),
      skipCount: 0
    }
  })

  // 保存状态到localStorage
  const saveState = (newState: OnboardingState) => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({
        ...newState,
        completedTours: Array.from(newState.completedTours)
      }))
    } catch (error) {
      console.error('Failed to save onboarding state:', error)
    }
  }

  // 启动引导
  const startTour = (tourId: string) => {
    if (state.completedTours.has(tourId) || state.skipCount >= MAX_SKIP_COUNT) {
      return false // 已完成或跳过次数过多
    }
    
    const newState = {
      ...state,
      isActive: true,
      currentTour: tourId
    }
    setState(newState)
    saveState(newState)
    return true
  }

  // 完成引导
  const completeTour = () => {
    if (!state.currentTour) return
    
    const newState = {
      ...state,
      isActive: false,
      completedTours: new Set([...state.completedTours, state.currentTour]),
      currentTour: null
    }
    setState(newState)
    saveState(newState)
  }

  // 跳过引导
  const skipTour = () => {
    const newState = {
      ...state,
      isActive: false,
      currentTour: null,
      skipCount: state.skipCount + 1
    }
    setState(newState)
    saveState(newState)
  }

  // 关闭引导
  const closeTour = () => {
    const newState = {
      ...state,
      isActive: false,
      currentTour: null
    }
    setState(newState)
    saveState(newState)
  }

  // 重置所有引导状态
  const resetOnboarding = () => {
    const newState = {
      isActive: false,
      currentTour: null,
      completedTours: new Set<string>(),
      skipCount: 0
    }
    setState(newState)
    saveState(newState)
  }

  // 检查是否应该显示引导
  const shouldShowTour = (tourId: string) => {
    return !state.completedTours.has(tourId) && state.skipCount < MAX_SKIP_COUNT
  }

  // 检查是否是新用户（没有完成任何引导）
  const isNewUser = state.completedTours.size === 0 && state.skipCount === 0

  return {
    isActive: state.isActive,
    currentTour: state.currentTour,
    completedTours: state.completedTours,
    skipCount: state.skipCount,
    isNewUser,
    startTour,
    completeTour,
    skipTour,
    closeTour,
    resetOnboarding,
    shouldShowTour
  }
}

/**
 * 自动触发引导的Hook
 */
export const useAutoOnboarding = (
  tourId: string, 
  steps: OnboardingStep[],
  trigger: 'immediate' | 'delay' | 'manual' = 'delay',
  delay: number = 2000
) => {
  const onboarding = useOnboarding()
  const [hasTriggered, setHasTriggered] = useState(false)

  useEffect(() => {
    if (hasTriggered || !onboarding.shouldShowTour(tourId)) {
      return
    }

    const triggerTour = () => {
      const success = onboarding.startTour(tourId)
      if (success) {
        setHasTriggered(true)
      }
    }

    if (trigger === 'immediate') {
      triggerTour()
    } else if (trigger === 'delay') {
      const timer = setTimeout(triggerTour, delay)
      return () => clearTimeout(timer)
    }
  }, [tourId, trigger, delay, hasTriggered, onboarding])

  return {
    ...onboarding,
    steps,
    triggerManually: () => {
      if (!hasTriggered && onboarding.shouldShowTour(tourId)) {
        const success = onboarding.startTour(tourId)
        if (success) {
          setHasTriggered(true)
        }
        return success
      }
      return false
    }
  }
}