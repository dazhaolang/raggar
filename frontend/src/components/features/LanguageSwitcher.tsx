/**
 * 语言切换组件
 */

import React from 'react'
import { useTranslation } from 'react-i18next'
import { motion } from 'framer-motion'
import { Languages, Check } from 'lucide-react'

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu'
import { Button } from '@/components/ui/button'

import { 
  changeLanguage, 
  getCurrentLanguage, 
  getAvailableLanguages,
  SupportedLanguage 
} from '@/utils/i18n'

interface LanguageSwitcherProps {
  variant?: 'button' | 'icon' | 'text'
  size?: 'sm' | 'md' | 'lg'
  showFlag?: boolean
  showText?: boolean
}

const LanguageSwitcher: React.FC<LanguageSwitcherProps> = ({
  variant = 'button',
  size = 'md',
  showFlag = true,
  showText = true
}) => {
  const { t } = useTranslation()
  const currentLanguage = getCurrentLanguage()
  const availableLanguages = getAvailableLanguages()

  const handleLanguageChange = async (language: SupportedLanguage) => {
    try {
      await changeLanguage(language)
      
      // 可以添加成功提示
      console.log(`Language changed to: ${language}`)
    } catch (error) {
      console.error('Failed to change language:', error)
    }
  }

  const currentLangInfo = availableLanguages.find(lang => lang.code === currentLanguage)

  const getButtonSize = () => {
    switch (size) {
      case 'sm': return 'sm'
      case 'lg': return 'lg'
      default: return 'default'
    }
  }

  const renderTrigger = () => {
    switch (variant) {
      case 'icon':
        return (
          <Button variant="ghost" size={getButtonSize()}>
            <Languages className="h-4 w-4" />
          </Button>
        )
      
      case 'text':
        return (
          <Button variant="ghost" size={getButtonSize()}>
            {showFlag && currentLangInfo?.flag}
            {showText && (
              <span className={showFlag ? 'ml-2' : ''}>
                {currentLangInfo?.nativeName}
              </span>
            )}
          </Button>
        )
      
      default: // button
        return (
          <Button variant="outline" size={getButtonSize()}>
            <Languages className="h-4 w-4 mr-2" />
            {showFlag && currentLangInfo?.flag}
            {showText && (
              <span className={showFlag ? 'ml-1' : 'ml-2'}>
                {currentLangInfo?.nativeName}
              </span>
            )}
          </Button>
        )
    }
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        {renderTrigger()}
      </DropdownMenuTrigger>
      
      <DropdownMenuContent align="end" className="w-48">
        {availableLanguages.map((language) => (
          <DropdownMenuItem
            key={language.code}
            onClick={() => handleLanguageChange(language.code)}
            className="cursor-pointer"
          >
            <div className="flex items-center justify-between w-full">
              <div className="flex items-center space-x-3">
                <span className="text-lg">{language.flag}</span>
                <div>
                  <div className="font-medium">{language.nativeName}</div>
                  <div className="text-xs text-gray-500">{language.name}</div>
                </div>
              </div>
              
              {currentLanguage === language.code && (
                <motion.div
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{ type: "spring", stiffness: 500, damping: 30 }}
                >
                  <Check className="h-4 w-4 text-primary" />
                </motion.div>
              )}
            </div>
          </DropdownMenuItem>
        ))}
        
        {/* 语言设置说明 */}
        <div className="px-2 py-1 border-t border-gray-100 mt-1">
          <p className="text-xs text-gray-500">
            {t('common.languageWillBeSaved', '语言设置将自动保存')}
          </p>
        </div>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

export default LanguageSwitcher