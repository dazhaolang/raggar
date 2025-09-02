/**
 * 高级搜索对话框
 */

import React, { useState } from 'react'
import { useForm } from 'react-hook-form'
import { motion } from 'framer-motion'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Checkbox } from '@/components/ui/checkbox'
import { 
  Search, 
  Filter, 
  Calendar,
  BookOpen,
  Users,
  Star,
  X,
  Plus,
  RotateCcw
} from 'lucide-react'

interface AdvancedSearchDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onSearch: (filters: SearchFilters) => void
  currentFilters?: SearchFilters
}

export interface SearchFilters {
  // 基础搜索
  keywords: string[]
  title: string
  authors: string[]
  abstract: string
  
  // 发表信息
  journals: string[]
  yearRange: {
    start?: number
    end?: number
  }
  
  // 质量筛选
  minCitations: number
  maxCitations?: number
  minQualityScore: number
  
  // 处理状态
  processingStatus: ('processed' | 'unprocessed' | 'failed')[]
  
  // 排序方式
  sortBy: 'relevance' | 'year' | 'citations' | 'quality' | 'title'
  sortOrder: 'asc' | 'desc'
}

const AdvancedSearchDialog: React.FC<AdvancedSearchDialogProps> = ({
  open,
  onOpenChange,
  onSearch,
  currentFilters
}) => {
  const [keywords, setKeywords] = useState<string[]>(currentFilters?.keywords || [])
  const [newKeyword, setNewKeyword] = useState('')
  const [authors, setAuthors] = useState<string[]>(currentFilters?.authors || [])
  const [newAuthor, setNewAuthor] = useState('')
  const [journals, setJournals] = useState<string[]>(currentFilters?.journals || [])
  const [newJournal, setNewJournal] = useState('')
  
  const { register, handleSubmit, reset, watch, setValue } = useForm<SearchFilters>({
    defaultValues: {
      title: currentFilters?.title || '',
      abstract: currentFilters?.abstract || '',
      yearRange: currentFilters?.yearRange || {},
      minCitations: currentFilters?.minCitations || 0,
      maxCitations: currentFilters?.maxCitations,
      minQualityScore: currentFilters?.minQualityScore || 0,
      processingStatus: currentFilters?.processingStatus || [],
      sortBy: currentFilters?.sortBy || 'relevance',
      sortOrder: currentFilters?.sortOrder || 'desc'
    }
  })

  // 添加关键词
  const addKeyword = () => {
    if (newKeyword.trim() && !keywords.includes(newKeyword.trim())) {
      setKeywords([...keywords, newKeyword.trim()])
      setNewKeyword('')
    }
  }

  // 移除关键词
  const removeKeyword = (keyword: string) => {
    setKeywords(keywords.filter(k => k !== keyword))
  }

  // 添加作者
  const addAuthor = () => {
    if (newAuthor.trim() && !authors.includes(newAuthor.trim())) {
      setAuthors([...authors, newAuthor.trim()])
      setNewAuthor('')
    }
  }

  // 移除作者
  const removeAuthor = (author: string) => {
    setAuthors(authors.filter(a => a !== author))
  }

  // 添加期刊
  const addJournal = () => {
    if (newJournal.trim() && !journals.includes(newJournal.trim())) {
      setJournals([...journals, newJournal.trim()])
      setNewJournal('')
    }
  }

  // 移除期刊
  const removeJournal = (journal: string) => {
    setJournals(journals.filter(j => j !== journal))
  }

  // 重置所有筛选条件
  const resetFilters = () => {
    setKeywords([])
    setAuthors([])
    setJournals([])
    setNewKeyword('')
    setNewAuthor('')
    setNewJournal('')
    reset()
  }

  // 应用搜索
  const onSubmit = (data: SearchFilters) => {
    const filters: SearchFilters = {
      ...data,
      keywords,
      authors,
      journals
    }
    
    onSearch(filters)
    onOpenChange(false)
  }

  const currentYear = new Date().getFullYear()

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center">
            <Filter className="mr-2 h-5 w-5" />
            高级搜索
          </DialogTitle>
          <DialogDescription>
            使用多种条件精确筛选文献，找到最相关的研究内容
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
          {/* 关键词搜索 */}
          <div className="space-y-3">
            <Label className="text-base font-semibold">关键词搜索</Label>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="title">标题包含</Label>
                <Input
                  id="title"
                  placeholder="搜索标题中的关键词"
                  {...register('title')}
                />
              </div>
              
              <div>
                <Label htmlFor="abstract">摘要包含</Label>
                <Input
                  id="abstract"
                  placeholder="搜索摘要中的关键词"
                  {...register('abstract')}
                />
              </div>
            </div>

            {/* 关键词标签 */}
            <div>
              <Label>研究关键词</Label>
              <div className="flex space-x-2 mb-2">
                <Input
                  placeholder="添加关键词"
                  value={newKeyword}
                  onChange={(e) => setNewKeyword(e.target.value)}
                  onKeyPress={(e) => e.key === 'Enter' && (e.preventDefault(), addKeyword())}
                />
                <Button type="button" onClick={addKeyword}>
                  <Plus className="h-4 w-4" />
                </Button>
              </div>
              
              {keywords.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {keywords.map((keyword) => (
                    <Badge key={keyword} variant="secondary" className="px-3 py-1">
                      {keyword}
                      <X 
                        className="h-3 w-3 ml-2 cursor-pointer"
                        onClick={() => removeKeyword(keyword)}
                      />
                    </Badge>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* 作者和期刊 */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* 作者筛选 */}
            <div className="space-y-3">
              <Label className="text-base font-semibold flex items-center">
                <Users className="mr-2 h-4 w-4" />
                作者筛选
              </Label>
              
              <div className="flex space-x-2">
                <Input
                  placeholder="添加作者姓名"
                  value={newAuthor}
                  onChange={(e) => setNewAuthor(e.target.value)}
                  onKeyPress={(e) => e.key === 'Enter' && (e.preventDefault(), addAuthor())}
                />
                <Button type="button" onClick={addAuthor}>
                  <Plus className="h-4 w-4" />
                </Button>
              </div>
              
              {authors.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {authors.map((author) => (
                    <Badge key={author} variant="outline" className="px-3 py-1">
                      {author}
                      <X 
                        className="h-3 w-3 ml-2 cursor-pointer"
                        onClick={() => removeAuthor(author)}
                      />
                    </Badge>
                  ))}
                </div>
              )}
            </div>

            {/* 期刊筛选 */}
            <div className="space-y-3">
              <Label className="text-base font-semibold flex items-center">
                <BookOpen className="mr-2 h-4 w-4" />
                期刊筛选
              </Label>
              
              <div className="flex space-x-2">
                <Input
                  placeholder="添加期刊名称"
                  value={newJournal}
                  onChange={(e) => setNewJournal(e.target.value)}
                  onKeyPress={(e) => e.key === 'Enter' && (e.preventDefault(), addJournal())}
                />
                <Button type="button" onClick={addJournal}>
                  <Plus className="h-4 w-4" />
                </Button>
              </div>
              
              {journals.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {journals.map((journal) => (
                    <Badge key={journal} variant="outline" className="px-3 py-1">
                      {journal}
                      <X 
                        className="h-3 w-3 ml-2 cursor-pointer"
                        onClick={() => removeJournal(journal)}
                      />
                    </Badge>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* 时间和质量筛选 */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* 发表年份 */}
            <div className="space-y-3">
              <Label className="text-base font-semibold flex items-center">
                <Calendar className="mr-2 h-4 w-4" />
                发表年份
              </Label>
              
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <Label htmlFor="yearStart" className="text-sm">起始年份</Label>
                  <Input
                    id="yearStart"
                    type="number"
                    placeholder="2000"
                    min={1900}
                    max={currentYear}
                    {...register('yearRange.start', { 
                      valueAsNumber: true,
                      min: 1900,
                      max: currentYear
                    })}
                  />
                </div>
                <div>
                  <Label htmlFor="yearEnd" className="text-sm">结束年份</Label>
                  <Input
                    id="yearEnd"
                    type="number"
                    placeholder={currentYear.toString()}
                    min={1900}
                    max={currentYear}
                    {...register('yearRange.end', { 
                      valueAsNumber: true,
                      min: 1900,
                      max: currentYear
                    })}
                  />
                </div>
              </div>
            </div>

            {/* 质量筛选 */}
            <div className="space-y-3">
              <Label className="text-base font-semibold flex items-center">
                <Star className="mr-2 h-4 w-4" />
                质量筛选
              </Label>
              
              <div className="space-y-3">
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <Label htmlFor="minCitations" className="text-sm">最少引用数</Label>
                    <Input
                      id="minCitations"
                      type="number"
                      placeholder="0"
                      min={0}
                      {...register('minCitations', { valueAsNumber: true, min: 0 })}
                    />
                  </div>
                  <div>
                    <Label htmlFor="maxCitations" className="text-sm">最多引用数</Label>
                    <Input
                      id="maxCitations"
                      type="number"
                      placeholder="不限"
                      min={0}
                      {...register('maxCitations', { valueAsNumber: true, min: 0 })}
                    />
                  </div>
                </div>
                
                <div>
                  <Label htmlFor="minQualityScore" className="text-sm">最低质量评分</Label>
                  <Input
                    id="minQualityScore"
                    type="number"
                    placeholder="0"
                    min={0}
                    max={100}
                    step={5}
                    {...register('minQualityScore', { valueAsNumber: true, min: 0, max: 100 })}
                  />
                </div>
              </div>
            </div>
          </div>

          {/* 处理状态和排序 */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* 处理状态 */}
            <div className="space-y-3">
              <Label className="text-base font-semibold">处理状态</Label>
              
              <div className="space-y-2">
                {[
                  { id: 'processed', label: '已处理', color: 'bg-green-100 text-green-800' },
                  { id: 'unprocessed', label: '未处理', color: 'bg-yellow-100 text-yellow-800' },
                  { id: 'failed', label: '处理失败', color: 'bg-red-100 text-red-800' }
                ].map((status) => (
                  <label key={status.id} className="flex items-center space-x-2 cursor-pointer">
                    <Checkbox
                      defaultChecked={currentFilters?.processingStatus?.includes(status.id as any)}
                      onCheckedChange={(checked) => {
                        const currentStatus = watch('processingStatus') || []
                        if (checked) {
                          setValue('processingStatus', [...currentStatus, status.id as any])
                        } else {
                          setValue('processingStatus', currentStatus.filter(s => s !== status.id))
                        }
                      }}
                    />
                    <Badge className={status.color}>
                      {status.label}
                    </Badge>
                  </label>
                ))}
              </div>
            </div>

            {/* 排序选项 */}
            <div className="space-y-3">
              <Label className="text-base font-semibold">排序方式</Label>
              
              <div className="space-y-3">
                <div>
                  <Label htmlFor="sortBy" className="text-sm">排序字段</Label>
                  <select
                    id="sortBy"
                    className="w-full p-2 border border-gray-300 rounded-md text-sm"
                    {...register('sortBy')}
                  >
                    <option value="relevance">相关性</option>
                    <option value="year">发表年份</option>
                    <option value="citations">引用数量</option>
                    <option value="quality">质量评分</option>
                    <option value="title">标题字母序</option>
                  </select>
                </div>
                
                <div>
                  <Label className="text-sm">排序顺序</Label>
                  <div className="flex space-x-4 mt-1">
                    <label className="flex items-center space-x-2 cursor-pointer">
                      <input
                        type="radio"
                        value="desc"
                        {...register('sortOrder')}
                        defaultChecked
                      />
                      <span className="text-sm">降序（高到低）</span>
                    </label>
                    <label className="flex items-center space-x-2 cursor-pointer">
                      <input
                        type="radio"
                        value="asc"
                        {...register('sortOrder')}
                      />
                      <span className="text-sm">升序（低到高）</span>
                    </label>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* 预设筛选条件 */}
          <div className="space-y-3">
            <Label className="text-base font-semibold">快速筛选</Label>
            
            <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
              {[
                { 
                  label: '高质量文献', 
                  action: () => {
                    setValue('minCitations', 50)
                    setValue('minQualityScore', 80)
                  }
                },
                { 
                  label: '近5年文献', 
                  action: () => {
                    setValue('yearRange.start', currentYear - 5)
                    setValue('yearRange.end', currentYear)
                  }
                },
                { 
                  label: '顶级期刊', 
                  action: () => {
                    setJournals(['Nature', 'Science', 'Cell'])
                  }
                },
                { 
                  label: '高引用文献', 
                  action: () => {
                    setValue('minCitations', 100)
                    setValue('sortBy', 'citations')
                  }
                }
              ].map((preset, index) => (
                <Button
                  key={index}
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={preset.action}
                  className="text-xs"
                >
                  {preset.label}
                </Button>
              ))}
            </div>
          </div>

          {/* 搜索预览 */}
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
            <h4 className="font-semibold text-blue-800 mb-2">搜索条件预览</h4>
            <div className="text-sm text-blue-700 space-y-1">
              {keywords.length > 0 && (
                <div>关键词: {keywords.join(', ')}</div>
              )}
              {authors.length > 0 && (
                <div>作者: {authors.join(', ')}</div>
              )}
              {journals.length > 0 && (
                <div>期刊: {journals.join(', ')}</div>
              )}
              {watch('yearRange.start') && (
                <div>年份: {watch('yearRange.start')} - {watch('yearRange.end') || currentYear}</div>
              )}
              {watch('minCitations') > 0 && (
                <div>引用数: ≥{watch('minCitations')}</div>
              )}
              {watch('minQualityScore') > 0 && (
                <div>质量评分: ≥{watch('minQualityScore')}</div>
              )}
            </div>
          </div>

          {/* 操作按钮 */}
          <div className="flex justify-between pt-4">
            <Button 
              type="button" 
              variant="outline"
              onClick={resetFilters}
            >
              <RotateCcw className="mr-2 h-4 w-4" />
              重置条件
            </Button>
            
            <div className="space-x-2">
              <Button 
                type="button" 
                variant="outline"
                onClick={() => onOpenChange(false)}
              >
                取消
              </Button>
              <Button type="submit">
                <Search className="mr-2 h-4 w-4" />
                应用搜索
              </Button>
            </div>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}

export default AdvancedSearchDialog