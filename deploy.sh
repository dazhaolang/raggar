#!/bin/bash

# 科研文献智能分析平台部署脚本

set -e  # 遇到错误立即退出

echo "🚀 开始部署科研文献智能分析平台..."

# 检查系统要求
echo "📋 检查系统要求..."

# 检查Docker
if ! command -v docker &> /dev/null; then
    echo "❌ Docker未安装"
    echo "请访问 https://docs.docker.com/get-docker/ 安装Docker"
    exit 1
fi

# 检查Docker Compose
if ! command -v docker-compose &> /dev/null; then
    echo "❌ Docker Compose未安装"
    echo "请访问 https://docs.docker.com/compose/install/ 安装Docker Compose"
    exit 1
fi

echo "✅ Docker环境检查通过"

# 创建必要目录
echo "📁 创建必要目录..."
mkdir -p uploads
mkdir -p logs

# 配置环境变量
if [ ! -f .env ]; then
    echo "📝 配置环境变量..."
    cp .env.example .env
    
    echo ""
    echo "⚠️  重要：请配置以下环境变量"
    echo ""
    echo "1. OpenAI API密钥（必需）"
    echo "   编辑 .env 文件，设置 OPENAI_API_KEY"
    echo "   获取地址：https://platform.openai.com/api-keys"
    echo ""
    echo "2. Semantic Scholar API密钥（可选）"
    echo "   设置 SEMANTIC_SCHOLAR_API_KEY"
    echo "   获取地址：https://www.semanticscholar.org/product/api"
    echo ""
    
    read -p "配置完成后按回车继续部署..." -r
    echo ""
fi

# 检查API密钥配置
if ! grep -q "sk-" .env; then
    echo "⚠️  警告：未检测到有效的OpenAI API密钥"
    echo "系统可能无法正常工作，请确保配置正确的API密钥"
    echo ""
fi

# 停止现有服务
echo "🛑 停止现有服务..."
docker-compose down --remove-orphans

# 清理旧镜像（可选）
read -p "是否清理旧的Docker镜像？(y/N): " -n 1 -r
echo
if [[ $REPLY =~ ^[Yy]$ ]]; then
    echo "🧹 清理旧镜像..."
    docker-compose down --rmi all --volumes --remove-orphans
fi

# 构建镜像
echo "🔨 构建Docker镜像..."
docker-compose build --no-cache

# 启动服务
echo "🚀 启动服务..."
docker-compose up -d

# 等待服务启动
echo "⏳ 等待服务启动（预计需要2-3分钟）..."
sleep 30

# 检查服务状态
echo "🔍 检查服务状态..."

check_service() {
    local service_name=$1
    local url=$2
    local max_attempts=30
    local attempt=1
    
    echo "检查 $service_name..."
    
    while [ $attempt -le $max_attempts ]; do
        if curl -f "$url" > /dev/null 2>&1; then
            echo "✅ $service_name 启动成功"
            return 0
        fi
        
        echo "⏳ 等待 $service_name 启动... ($attempt/$max_attempts)"
        sleep 5
        ((attempt++))
    done
    
    echo "❌ $service_name 启动失败"
    return 1
}

# 检查各个服务
services_ok=true

if ! check_service "后端API服务" "http://localhost:8000/health"; then
    services_ok=false
fi

if ! check_service "前端界面" "http://localhost:3000"; then
    services_ok=false
fi

# 检查数据库
echo "检查数据库连接..."
if docker-compose exec -T postgres pg_isready -U postgres > /dev/null 2>&1; then
    echo "✅ 数据库连接正常"
else
    echo "❌ 数据库连接失败"
    services_ok=false
fi

# 检查Redis
echo "检查Redis连接..."
if docker-compose exec -T redis redis-cli ping > /dev/null 2>&1; then
    echo "✅ Redis连接正常"
else
    echo "❌ Redis连接失败"
    services_ok=false
fi

# 显示部署结果
echo ""
echo "========================================"
if [ "$services_ok" = true ]; then
    echo "🎉 部署成功！"
    echo ""
    echo "📱 访问地址："
    echo "   前端界面: http://localhost:3000"
    echo "   后端API: http://localhost:8000"
    echo "   API文档: http://localhost:8000/api/docs"
    echo ""
    echo "👤 演示账户："
    echo "   邮箱: demo@research-platform.com"
    echo "   密码: demo123456"
    echo ""
    echo "🔧 管理命令："
    echo "   查看日志: docker-compose logs -f"
    echo "   重启服务: docker-compose restart"
    echo "   停止服务: docker-compose down"
    echo "   更新代码: git pull && docker-compose build && docker-compose up -d"
else
    echo "❌ 部署失败！"
    echo ""
    echo "🔍 故障排除："
    echo "   1. 查看服务日志: docker-compose logs"
    echo "   2. 检查端口占用: netstat -tulpn | grep -E ':(3000|8000|5432|6379)'"
    echo "   3. 检查Docker状态: docker-compose ps"
    echo "   4. 验证配置文件: cat .env"
    echo ""
    echo "📞 如需帮助，请查看日志并联系技术支持"
fi
echo "========================================"

# 显示系统资源使用情况
echo ""
echo "💻 系统资源使用情况："
docker stats --no-stream --format "table {{.Container}}\t{{.CPUPerc}}\t{{.MemUsage}}"

echo ""
echo "📋 部署完成！"