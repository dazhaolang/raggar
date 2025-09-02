/**
 * 懒加载图片组件
 */

import React from 'react'
import { motion } from 'framer-motion'
import { ImageIcon, AlertCircle } from 'lucide-react'
import { useLazyImage } from '@/hooks/useVirtualizedData'
import { cn } from '@/utils/cn'

interface LazyImageProps {
  src: string
  alt: string
  className?: string
  placeholderClassName?: string
  errorClassName?: string
  width?: number
  height?: number
  threshold?: number
  fallbackSrc?: string
}

const LazyImage: React.FC<LazyImageProps> = ({
  src,
  alt,
  className,
  placeholderClassName,
  errorClassName,
  width,
  height,
  threshold = 0.1,
  fallbackSrc
}) => {
  const { imgRef, imageSrc, isLoading, hasError } = useLazyImage(src, threshold)

  const containerStyle = {
    width: width ? `${width}px` : undefined,
    height: height ? `${height}px` : undefined
  }

  // 错误状态
  if (hasError && !fallbackSrc) {
    return (
      <div
        ref={imgRef}
        style={containerStyle}
        className={cn(
          "flex items-center justify-center bg-gray-100 rounded-lg border-2 border-dashed border-gray-300",
          errorClassName,
          className
        )}
      >
        <div className="text-center text-gray-500">
          <AlertCircle className="h-8 w-8 mx-auto mb-2" />
          <p className="text-sm">图片加载失败</p>
        </div>
      </div>
    )
  }

  // 加载中状态
  if (isLoading || !imageSrc) {
    return (
      <div
        ref={imgRef}
        style={containerStyle}
        className={cn(
          "flex items-center justify-center bg-gray-100 rounded-lg animate-pulse",
          placeholderClassName,
          className
        )}
      >
        <div className="text-center text-gray-400">
          <ImageIcon className="h-8 w-8 mx-auto mb-2" />
          <p className="text-sm">加载中...</p>
        </div>
      </div>
    )
  }

  // 正常显示图片
  return (
    <motion.img
      ref={imgRef}
      src={imageSrc}
      alt={alt}
      style={containerStyle}
      className={cn("object-cover rounded-lg", className)}
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.3 }}
      onError={() => {
        // 如果有fallback图片，尝试加载
        if (fallbackSrc && imageSrc !== fallbackSrc) {
          const img = imgRef.current
          if (img) {
            img.src = fallbackSrc
          }
        }
      }}
    />
  )
}

export default LazyImage