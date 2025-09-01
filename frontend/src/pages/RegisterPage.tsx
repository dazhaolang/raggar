/**
 * 注册页面
 */

import React, { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { motion } from 'framer-motion'
import { 
  Brain, 
  Mail, 
  Lock, 
  User, 
  Building, 
  GraduationCap,
  Eye, 
  EyeOff,
  CheckCircle
} from 'lucide-react'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { useToast } from '@/hooks/use-toast'
import { useAuthStore } from '@/stores/authStore'

interface RegisterForm {
  email: string
  username: string
  password: string
  confirmPassword: string
  full_name?: string
  institution?: string
  research_field?: string
}

const RegisterPage: React.FC = () => {
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  
  const { register, handleSubmit, formState: { errors }, watch } = useForm<RegisterForm>()
  const { register: registerUser } = useAuthStore()
  const { toast } = useToast()
  const navigate = useNavigate()

  const password = watch('password')

  const onSubmit = async (data: RegisterForm) => {
    if (data.password !== data.confirmPassword) {
      toast({
        title: "密码不匹配",
        description: "请确认两次输入的密码一致",
        variant: "destructive"
      })
      return
    }

    setIsLoading(true)
    
    try {
      const { confirmPassword, ...registerData } = data
      const success = await registerUser(registerData)
      
      if (success) {
        toast({
          title: "注册成功",
          description: "欢迎加入科研智能平台！"
        })
        navigate('/app/dashboard')
      } else {
        toast({
          title: "注册失败",
          description: "注册过程中出现错误，请重试",
          variant: "destructive"
        })
      }
    } catch (error: any) {
      toast({
        title: "注册失败",
        description: error.response?.data?.detail || "注册过程中出现错误",
        variant: "destructive"
      })
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 via-white to-purple-50 p-4">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
        className="w-full max-w-2xl"
      >
        <Card className="shadow-xl">
          <CardHeader className="text-center space-y-4">
            <div className="flex justify-center">
              <div className="w-16 h-16 bg-primary rounded-full flex items-center justify-center">
                <Brain className="h-8 w-8 text-white" />
              </div>
            </div>
            
            <div>
              <CardTitle className="text-2xl font-bold">创建账户</CardTitle>
              <CardDescription className="text-base mt-2">
                加入科研智能平台，开启AI辅助的研究之旅
              </CardDescription>
            </div>
          </CardHeader>

          <CardContent>
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
              {/* 基础信息 */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="email">邮箱地址 *</Label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                    <Input
                      id="email"
                      type="email"
                      placeholder="your@email.com"
                      className="pl-10"
                      {...register('email', {
                        required: '请输入邮箱地址',
                        pattern: {
                          value: /^\S+@\S+$/i,
                          message: '请输入有效的邮箱地址'
                        }
                      })}
                    />
                  </div>
                  {errors.email && (
                    <p className="text-sm text-red-600">{errors.email.message}</p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="username">用户名 *</Label>
                  <div className="relative">
                    <User className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                    <Input
                      id="username"
                      placeholder="用户名"
                      className="pl-10"
                      {...register('username', {
                        required: '请输入用户名',
                        minLength: {
                          value: 3,
                          message: '用户名至少3位'
                        },
                        pattern: {
                          value: /^[a-zA-Z0-9_]+$/,
                          message: '用户名只能包含字母、数字和下划线'
                        }
                      })}
                    />
                  </div>
                  {errors.username && (
                    <p className="text-sm text-red-600">{errors.username.message}</p>
                  )}
                </div>
              </div>

              {/* 密码 */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="password">密码 *</Label>
                  <div className="relative">
                    <Lock className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                    <Input
                      id="password"
                      type={showPassword ? "text" : "password"}
                      placeholder="请输入密码"
                      className="pl-10 pr-10"
                      {...register('password', {
                        required: '请输入密码',
                        minLength: {
                          value: 6,
                          message: '密码至少6位'
                        }
                      })}
                    />
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent"
                      onClick={() => setShowPassword(!showPassword)}
                    >
                      {showPassword ? (
                        <EyeOff className="h-4 w-4 text-gray-400" />
                      ) : (
                        <Eye className="h-4 w-4 text-gray-400" />
                      )}
                    </Button>
                  </div>
                  {errors.password && (
                    <p className="text-sm text-red-600">{errors.password.message}</p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="confirmPassword">确认密码 *</Label>
                  <div className="relative">
                    <Lock className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                    <Input
                      id="confirmPassword"
                      type={showConfirmPassword ? "text" : "password"}
                      placeholder="再次输入密码"
                      className="pl-10 pr-10"
                      {...register('confirmPassword', {
                        required: '请确认密码',
                        validate: value => value === password || '两次输入的密码不一致'
                      })}
                    />
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent"
                      onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    >
                      {showConfirmPassword ? (
                        <EyeOff className="h-4 w-4 text-gray-400" />
                      ) : (
                        <Eye className="h-4 w-4 text-gray-400" />
                      )}
                    </Button>
                  </div>
                  {errors.confirmPassword && (
                    <p className="text-sm text-red-600">{errors.confirmPassword.message}</p>
                  )}
                </div>
              </div>

              {/* 可选信息 */}
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="full_name">真实姓名</Label>
                  <div className="relative">
                    <User className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                    <Input
                      id="full_name"
                      placeholder="请输入真实姓名"
                      className="pl-10"
                      {...register('full_name')}
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="institution">所属机构</Label>
                  <div className="relative">
                    <Building className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                    <Input
                      id="institution"
                      placeholder="如：清华大学、中科院等"
                      className="pl-10"
                      {...register('institution')}
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="research_field">研究领域</Label>
                  <div className="relative">
                    <GraduationCap className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                    <Textarea
                      id="research_field"
                      placeholder="请简要描述您的研究领域和兴趣方向"
                      className="pl-10 min-h-[80px]"
                      {...register('research_field')}
                    />
                  </div>
                </div>
              </div>

              {/* 服务条款 */}
              <div className="flex items-start space-x-2">
                <input
                  id="terms"
                  type="checkbox"
                  required
                  className="mt-1 rounded border-gray-300 text-primary focus:ring-primary"
                />
                <Label htmlFor="terms" className="text-sm text-gray-600 leading-relaxed">
                  我已阅读并同意{' '}
                  <Link to="/terms" className="text-primary hover:underline">
                    服务条款
                  </Link>
                  {' '}和{' '}
                  <Link to="/privacy" className="text-primary hover:underline">
                    隐私政策
                  </Link>
                </Label>
              </div>

              {/* 注册按钮 */}
              <Button 
                type="submit" 
                className="w-full" 
                size="lg"
                disabled={isLoading}
              >
                {isLoading ? (
                  <div className="flex items-center">
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                    注册中...
                  </div>
                ) : (
                  '创建账户'
                )}
              </Button>

              {/* 登录链接 */}
              <div className="text-center">
                <p className="text-sm text-gray-600">
                  已有账户？{' '}
                  <Link 
                    to="/auth/login" 
                    className="text-primary font-medium hover:underline"
                  >
                    立即登录
                  </Link>
                </p>
              </div>
            </form>

            {/* 注册优势 */}
            <div className="mt-8 pt-6 border-t">
              <h4 className="text-sm font-semibold text-gray-900 mb-3">注册即享受</h4>
              <div className="space-y-2">
                {[
                  '免费处理1000篇文献',
                  'AI智能文献筛选',
                  '经验增强生成',
                  '创新想法发现'
                ].map((benefit, index) => (
                  <div key={index} className="flex items-center space-x-2">
                    <CheckCircle className="h-4 w-4 text-green-500" />
                    <span className="text-sm text-gray-600">{benefit}</span>
                  </div>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>
      </motion.div>
    </div>
  )
}

export default RegisterPage