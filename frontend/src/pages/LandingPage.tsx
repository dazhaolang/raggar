/**
 * 首页/着陆页
 */

import React from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { 
  BookOpen, 
  Brain, 
  Search, 
  Zap, 
  Users, 
  TrendingUp,
  ArrowRight,
  CheckCircle
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'

const LandingPage: React.FC = () => {
  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50">
      {/* 导航栏 */}
      <nav className="container mx-auto px-6 py-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <Brain className="h-8 w-8 text-primary" />
            <span className="text-2xl font-bold text-gray-900">科研智能平台</span>
          </div>
          
          <div className="flex items-center space-x-4">
            <Link to="/auth/login">
              <Button variant="ghost">登录</Button>
            </Link>
            <Link to="/auth/register">
              <Button>免费注册</Button>
            </Link>
          </div>
        </div>
      </nav>

      {/* 英雄区域 */}
      <section className="container mx-auto px-6 py-20">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8 }}
          className="text-center max-w-4xl mx-auto"
        >
          <h1 className="text-5xl md:text-6xl font-bold text-gray-900 mb-6">
            革命性的
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-600 to-purple-600">
              科研文献
            </span>
            智能分析平台
          </h1>
          
          <p className="text-xl text-gray-600 mb-8 leading-relaxed">
            基于AI的文献处理和经验增强技术，帮助科研人员快速构建知识库，
            发现创新点，提升研究效率。让AI成为您的科研助手。
          </p>
          
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link to="/auth/register">
              <Button size="lg" className="text-lg px-8 py-3">
                立即开始 <ArrowRight className="ml-2 h-5 w-5" />
              </Button>
            </Link>
            <Button variant="outline" size="lg" className="text-lg px-8 py-3">
              观看演示
            </Button>
          </div>
        </motion.div>
      </section>

      {/* 核心功能 */}
      <section className="container mx-auto px-6 py-20">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.2 }}
          className="text-center mb-16"
        >
          <h2 className="text-4xl font-bold text-gray-900 mb-4">
            核心功能特性
          </h2>
          <p className="text-xl text-gray-600">
            全流程科研辅助，从文献采集到创新发现
          </p>
        </motion.div>

        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
          {[
            {
              icon: Search,
              title: "智能文献采集",
              description: "多渠道自动采集相关文献，AI智能初筛，确保高质量文献库",
              features: ["Google Scholar集成", "Semantic Scholar API", "智能相关性评估", "自动去重排序"]
            },
            {
              icon: BookOpen,
              title: "轻结构化处理",
              description: "MinerU高质量PDF解析，自动生成结构化知识段落",
              features: ["PDF智能解析", "结构化模板", "内容自动分类", "版权合规处理"]
            },
            {
              icon: Brain,
              title: "经验增强迭代",
              description: "迭代式经验书生成，动态停止机制，构建专业知识库",
              features: ["迭代算法优化", "动态停止机制", "主经验库构建", "知识质量评估"]
            },
            {
              icon: Zap,
              title: "智能问答系统",
              description: "基于RAG技术的智能问答，快速获得专业解答",
              features: ["向量检索增强", "多模态搜索", "置信度评估", "后续建议生成"]
            },
            {
              icon: TrendingUp,
              title: "创新发现引擎",
              description: "挖掘研究空白，发现跨方法创新机会，生成研究想法",
              features: ["研究缺口分析", "跨领域创新", "想法可行性评估", "影响力预测"]
            },
            {
              icon: Users,
              title: "协作与分享",
              description: "团队协作功能，知识共享，企业级定制服务",
              features: ["团队项目管理", "知识库共享", "企业定制", "数据资产沉淀"]
            }
          ].map((feature, index) => (
            <motion.div
              key={index}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, delay: 0.1 * index }}
            >
              <Card className="h-full hover:shadow-lg transition-shadow duration-300">
                <CardHeader>
                  <feature.icon className="h-12 w-12 text-primary mb-4" />
                  <CardTitle className="text-xl">{feature.title}</CardTitle>
                  <CardDescription className="text-base">
                    {feature.description}
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <ul className="space-y-2">
                    {feature.features.map((item, idx) => (
                      <li key={idx} className="flex items-center text-sm text-gray-600">
                        <CheckCircle className="h-4 w-4 text-green-500 mr-2 flex-shrink-0" />
                        {item}
                      </li>
                    ))}
                  </ul>
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </div>
      </section>

      {/* 工作流程 */}
      <section className="bg-gray-50 py-20">
        <div className="container mx-auto px-6">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8 }}
            className="text-center mb-16"
          >
            <h2 className="text-4xl font-bold text-gray-900 mb-4">
              简单三步，开启智能科研
            </h2>
            <p className="text-xl text-gray-600">
              从研究想法到实验方案，全程AI辅助
            </p>
          </motion.div>

          <div className="grid md:grid-cols-3 gap-8 max-w-5xl mx-auto">
            {[
              {
                step: "01",
                title: "确定研究方向",
                description: "通过对话或文件上传，AI帮助您精确定位研究方向和关键词",
                icon: "🎯"
              },
              {
                step: "02", 
                title: "智能文献处理",
                description: "自动采集相关文献，AI筛选并构建轻结构化知识库",
                icon: "📚"
              },
              {
                step: "03",
                title: "获得专业洞察",
                description: "基于经验增强算法，获得专家级的研究建议和创新想法",
                icon: "💡"
              }
            ].map((step, index) => (
              <motion.div
                key={index}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.8, delay: 0.2 * index }}
                className="text-center"
              >
                <div className="w-20 h-20 mx-auto mb-6 bg-primary rounded-full flex items-center justify-center text-3xl">
                  {step.icon}
                </div>
                <div className="text-sm font-semibold text-primary mb-2">
                  STEP {step.step}
                </div>
                <h3 className="text-xl font-bold text-gray-900 mb-4">
                  {step.title}
                </h3>
                <p className="text-gray-600 leading-relaxed">
                  {step.description}
                </p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* 会员服务 */}
      <section className="container mx-auto px-6 py-20">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8 }}
          className="text-center mb-16"
        >
          <h2 className="text-4xl font-bold text-gray-900 mb-4">
            选择适合您的服务方案
          </h2>
          <p className="text-xl text-gray-600">
            从个人研究到企业创新，我们提供全方位支持
          </p>
        </motion.div>

        <div className="grid md:grid-cols-3 gap-8 max-w-5xl mx-auto">
          {[
            {
              name: "免费版",
              price: "¥0",
              period: "/月",
              description: "适合初学者和个人研究",
              features: [
                "1000篇文献处理",
                "基础AI问答",
                "标准模板",
                "社区支持"
              ],
              buttonText: "立即开始",
              popular: false
            },
            {
              name: "专业版",
              price: "¥299",
              period: "/月",
              description: "适合专业科研人员",
              features: [
                "2000篇文献处理",
                "高级AI分析",
                "自定义模板",
                "优先技术支持",
                "数据导出功能",
                "协作功能"
              ],
              buttonText: "升级专业版",
              popular: true
            },
            {
              name: "企业版",
              price: "定制",
              period: "",
              description: "适合企业和研究机构",
              features: [
                "无限文献处理",
                "定制化服务",
                "专属部署",
                "7x24技术支持",
                "数据安全保障",
                "API接口访问"
              ],
              buttonText: "联系销售",
              popular: false
            }
          ].map((plan, index) => (
            <motion.div
              key={index}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, delay: 0.1 * index }}
            >
              <Card className={`relative h-full ${plan.popular ? 'ring-2 ring-primary' : ''}`}>
                {plan.popular && (
                  <div className="absolute -top-3 left-1/2 transform -translate-x-1/2">
                    <span className="bg-primary text-white px-4 py-1 rounded-full text-sm font-medium">
                      最受欢迎
                    </span>
                  </div>
                )}
                
                <CardHeader className="text-center">
                  <CardTitle className="text-2xl">{plan.name}</CardTitle>
                  <div className="flex items-baseline justify-center">
                    <span className="text-4xl font-bold text-gray-900">{plan.price}</span>
                    <span className="text-gray-500 ml-1">{plan.period}</span>
                  </div>
                  <CardDescription>{plan.description}</CardDescription>
                </CardHeader>
                
                <CardContent className="flex-1">
                  <ul className="space-y-3 mb-8">
                    {plan.features.map((feature, idx) => (
                      <li key={idx} className="flex items-center">
                        <CheckCircle className="h-5 w-5 text-green-500 mr-3 flex-shrink-0" />
                        <span className="text-gray-600">{feature}</span>
                      </li>
                    ))}
                  </ul>
                  
                  <Button 
                    className="w-full" 
                    variant={plan.popular ? "default" : "outline"}
                    size="lg"
                  >
                    {plan.buttonText}
                  </Button>
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </div>
      </section>

      {/* 页脚 */}
      <footer className="bg-gray-900 text-white py-12">
        <div className="container mx-auto px-6">
          <div className="grid md:grid-cols-4 gap-8">
            <div>
              <div className="flex items-center space-x-2 mb-4">
                <Brain className="h-6 w-6" />
                <span className="text-xl font-bold">科研智能平台</span>
              </div>
              <p className="text-gray-400">
                让AI赋能科研创新，加速知识发现与应用
              </p>
            </div>
            
            <div>
              <h4 className="text-lg font-semibold mb-4">产品功能</h4>
              <ul className="space-y-2 text-gray-400">
                <li>文献智能采集</li>
                <li>经验增强生成</li>
                <li>创新发现引擎</li>
                <li>智能问答系统</li>
              </ul>
            </div>
            
            <div>
              <h4 className="text-lg font-semibold mb-4">服务支持</h4>
              <ul className="space-y-2 text-gray-400">
                <li>技术文档</li>
                <li>在线客服</li>
                <li>视频教程</li>
                <li>社区论坛</li>
              </ul>
            </div>
            
            <div>
              <h4 className="text-lg font-semibold mb-4">联系我们</h4>
              <ul className="space-y-2 text-gray-400">
                <li>邮箱：contact@research-ai.com</li>
                <li>电话：400-123-4567</li>
                <li>地址：北京市海淀区</li>
              </ul>
            </div>
          </div>
          
          <div className="border-t border-gray-800 mt-8 pt-8 text-center text-gray-400">
            <p>&copy; 2024 科研智能平台. 保留所有权利.</p>
          </div>
        </div>
      </footer>
    </div>
  )
}

export default LandingPage