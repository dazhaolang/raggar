#!/bin/bash

# 增强版部署脚本
# 支持多环境部署、自动化测试、性能监控

set -e

# 颜色定义
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# 配置变量
ENVIRONMENT=${1:-development}
DEPLOY_TYPE=${2:-standard}  # standard, microservices, kubernetes
RUN_TESTS=${3:-true}
ENABLE_MONITORING=${4:-true}

echo -e "${BLUE}🚀 科研文献智能分析平台 - 增强版部署脚本${NC}"
echo -e "${BLUE}环境: ${ENVIRONMENT}, 部署类型: ${DEPLOY_TYPE}${NC}"
echo "=================================================="

# 检查前置条件
check_prerequisites() {
    echo -e "${YELLOW}📋 检查前置条件...${NC}"
    
    # 检查Docker
    if ! command -v docker &> /dev/null; then
        echo -e "${RED}❌ Docker未安装${NC}"
        exit 1
    fi
    
    # 检查Docker Compose
    if ! command -v docker-compose &> /dev/null; then
        echo -e "${RED}❌ Docker Compose未安装${NC}"
        exit 1
    fi
    
    # 检查环境变量
    if [ ! -f ".env" ]; then
        echo -e "${YELLOW}⚠️  .env文件不存在，从模板创建...${NC}"
        cp .env.example .env
        echo -e "${YELLOW}请编辑.env文件配置必要的API密钥${NC}"
    fi
    
    # 检查API密钥
    source .env
    if [ -z "$OPENAI_API_KEY" ]; then
        echo -e "${YELLOW}⚠️  OPENAI_API_KEY未配置${NC}"
    fi
    
    echo -e "${GREEN}✅ 前置条件检查完成${NC}"
}

# 运行测试
run_tests() {
    if [ "$RUN_TESTS" = "true" ]; then
        echo -e "${YELLOW}🧪 运行测试套件...${NC}"
        
        # 构建测试镜像
        docker build -t research-platform-test:latest -f backend/Dockerfile.test backend/
        
        # 运行单元测试
        echo "运行单元测试..."
        docker run --rm research-platform-test:latest pytest tests/ -v -m unit --cov=app --cov-report=term-missing
        
        # 运行集成测试
        echo "运行集成测试..."
        docker-compose -f docker-compose.test.yml up -d
        sleep 30  # 等待服务启动
        
        docker run --rm --network research-platform_test-network research-platform-test:latest \
            pytest tests/ -v -m integration
        
        # 清理测试环境
        docker-compose -f docker-compose.test.yml down -v
        
        echo -e "${GREEN}✅ 测试完成${NC}"
    else
        echo -e "${YELLOW}⏭️  跳过测试${NC}"
    fi
}

# 标准部署
deploy_standard() {
    echo -e "${YELLOW}🏗️  标准部署模式...${NC}"
    
    # 停止现有服务
    docker-compose down
    
    # 清理旧镜像（可选）
    if [ "$ENVIRONMENT" = "production" ]; then
        docker system prune -f
    fi
    
    # 构建镜像
    echo "构建Docker镜像..."
    docker-compose build --no-cache
    
    # 启动服务
    if [ "$ENVIRONMENT" = "production" ]; then
        docker-compose -f docker-compose.production.yml up -d
    else
        docker-compose up -d
    fi
    
    echo -e "${GREEN}✅ 标准部署完成${NC}"
}

# 微服务部署
deploy_microservices() {
    echo -e "${YELLOW}🔧 微服务部署模式...${NC}"
    
    # 检查微服务目录
    if [ ! -d "microservices" ]; then
        echo -e "${YELLOW}📁 创建微服务目录结构...${NC}"
        mkdir -p microservices/{auth-service,user-service,literature-service,analysis-service}
        
        # 这里应该包含微服务代码拆分逻辑
        # 为简化演示，使用现有代码
        cp -r backend/* microservices/auth-service/
        cp -r backend/* microservices/user-service/
        cp -r backend/* microservices/literature-service/
        cp -r backend/* microservices/analysis-service/
    fi
    
    # 微服务部署
    docker-compose -f docker-compose.microservices.yml down
    docker-compose -f docker-compose.microservices.yml build
    docker-compose -f docker-compose.microservices.yml up -d
    
    echo -e "${GREEN}✅ 微服务部署完成${NC}"
}

# Kubernetes部署
deploy_kubernetes() {
    echo -e "${YELLOW}☸️  Kubernetes部署模式...${NC}"
    
    # 检查kubectl
    if ! command -v kubectl &> /dev/null; then
        echo -e "${RED}❌ kubectl未安装${NC}"
        exit 1
    fi
    
    # 应用Kubernetes配置
    kubectl apply -f kubernetes/research-platform-k8s.yaml
    
    # 等待部署完成
    echo "等待Pod启动..."
    kubectl wait --for=condition=ready pod -l app=literature-service -n research-platform --timeout=300s
    
    # 检查部署状态
    kubectl get pods -n research-platform
    
    echo -e "${GREEN}✅ Kubernetes部署完成${NC}"
}

# 设置监控
setup_monitoring() {
    if [ "$ENABLE_MONITORING" = "true" ]; then
        echo -e "${YELLOW}📊 设置监控系统...${NC}"
        
        # 启动Prometheus和Grafana
        if [ "$DEPLOY_TYPE" = "microservices" ]; then
            # 微服务监控已包含在docker-compose中
            echo "微服务监控已自动启动"
        else
            # 标准部署添加监控
            docker-compose -f monitoring/docker-compose.monitoring.yml up -d
        fi
        
        # 等待监控服务启动
        sleep 30
        
        # 配置Grafana仪表板
        echo "配置Grafana仪表板..."
        curl -X POST \
            -H "Content-Type: application/json" \
            -d @monitoring/grafana/dashboard-config.json \
            http://admin:admin123@localhost:3001/api/dashboards/db || true
        
        echo -e "${GREEN}✅ 监控系统设置完成${NC}"
        echo -e "${BLUE}📊 Grafana: http://localhost:3001 (admin/admin123)${NC}"
        echo -e "${BLUE}📈 Prometheus: http://localhost:9090${NC}"
    fi
}

# 健康检查
health_check() {
    echo -e "${YELLOW}🏥 执行健康检查...${NC}"
    
    # 等待服务启动
    sleep 30
    
    # 检查后端服务
    echo "检查后端服务..."
    for i in {1..30}; do
        if curl -f http://localhost:8000/health &> /dev/null; then
            echo -e "${GREEN}✅ 后端服务健康${NC}"
            break
        fi
        echo "等待后端服务启动... ($i/30)"
        sleep 2
    done
    
    # 检查前端服务
    echo "检查前端服务..."
    for i in {1..30}; do
        if curl -f http://localhost:3000 &> /dev/null; then
            echo -e "${GREEN}✅ 前端服务健康${NC}"
            break
        fi
        echo "等待前端服务启动... ($i/30)"
        sleep 2
    done
    
    # 检查数据库连接
    echo "检查数据库连接..."
    if curl -f http://localhost:8000/api/system/status &> /dev/null; then
        echo -e "${GREEN}✅ 数据库连接正常${NC}"
    else
        echo -e "${RED}❌ 数据库连接失败${NC}"
    fi
    
    # 运行系统验证
    if [ -f "system_validation.py" ]; then
        echo "运行系统验证..."
        python3 system_validation.py
    fi
}

# 性能基准测试
run_performance_tests() {
    echo -e "${YELLOW}⚡ 运行性能基准测试...${NC}"
    
    # 等待系统完全启动
    sleep 60
    
    # 运行性能测试
    if [ -f "performance_benchmark.py" ]; then
        python3 performance_benchmark.py
    fi
    
    # 运行负载测试
    if command -v locust &> /dev/null; then
        echo "运行负载测试..."
        locust -f tests/load_test.py --host=http://localhost:8000 --users=50 --spawn-rate=5 --run-time=2m --headless
    fi
}

# 部署后配置
post_deployment_setup() {
    echo -e "${YELLOW}⚙️  部署后配置...${NC}"
    
    # 初始化数据库
    echo "初始化数据库..."
    if [ "$DEPLOY_TYPE" = "kubernetes" ]; then
        kubectl exec -n research-platform deployment/literature-service -- python -c "from app.core.database import init_database; init_database()"
    else
        docker-compose exec backend python -c "from app.core.database import init_database; init_database()"
    fi
    
    # 创建演示数据
    echo "创建演示数据..."
    if [ -f "generate_demo_data.py" ]; then
        python3 generate_demo_data.py
    fi
    
    # 设置定时任务
    echo "设置定时任务..."
    if [ "$ENVIRONMENT" = "production" ]; then
        # 添加cron任务
        (crontab -l 2>/dev/null; echo "0 2 * * * cd $(pwd) && python3 scripts/daily_maintenance.py") | crontab -
        (crontab -l 2>/dev/null; echo "0 0 * * 0 cd $(pwd) && python3 scripts/weekly_backup.py") | crontab -
    fi
}

# 显示部署信息
show_deployment_info() {
    echo ""
    echo -e "${GREEN}🎉 部署完成！${NC}"
    echo "=================================================="
    echo -e "${BLUE}🌐 前端访问地址: http://localhost:3000${NC}"
    echo -e "${BLUE}🔧 后端API地址: http://localhost:8000${NC}"
    echo -e "${BLUE}📚 API文档: http://localhost:8000/api/docs${NC}"
    echo ""
    echo -e "${YELLOW}👤 演示账户:${NC}"
    echo "   邮箱: demo@research-platform.com"
    echo "   密码: demo123456"
    echo ""
    
    if [ "$ENABLE_MONITORING" = "true" ]; then
        echo -e "${YELLOW}📊 监控面板:${NC}"
        echo "   Grafana: http://localhost:3001 (admin/admin123)"
        echo "   Prometheus: http://localhost:9090"
        echo ""
    fi
    
    if [ "$DEPLOY_TYPE" = "kubernetes" ]; then
        echo -e "${YELLOW}☸️  Kubernetes信息:${NC}"
        echo "   命名空间: research-platform"
        echo "   查看状态: kubectl get pods -n research-platform"
        echo ""
    fi
    
    echo -e "${YELLOW}📖 更多信息:${NC}"
    echo "   项目文档: ./README.md"
    echo "   部署指南: ./DEPLOYMENT_GUIDE.md"
    echo "   故障排除: ./TROUBLESHOOTING.md"
    echo ""
    echo -e "${GREEN}🚀 享受您的科研文献智能分析之旅！${NC}"
}

# 错误处理
handle_error() {
    echo -e "${RED}❌ 部署过程中发生错误！${NC}"
    echo "错误信息: $1"
    echo "请检查日志并重试"
    
    # 收集错误信息
    echo "收集错误信息..."
    docker-compose logs --tail=50 > deployment_error.log 2>&1
    echo "错误日志已保存到: deployment_error.log"
    
    exit 1
}

# 主部署流程
main() {
    trap 'handle_error "部署中断"' ERR
    
    echo -e "${BLUE}开始部署流程...${NC}"
    
    # 1. 前置条件检查
    check_prerequisites
    
    # 2. 运行测试
    if [ "$ENVIRONMENT" != "production" ]; then
        run_tests
    fi
    
    # 3. 选择部署模式
    case $DEPLOY_TYPE in
        "standard")
            deploy_standard
            ;;
        "microservices")
            deploy_microservices
            ;;
        "kubernetes")
            deploy_kubernetes
            ;;
        *)
            echo -e "${RED}❌ 不支持的部署类型: $DEPLOY_TYPE${NC}"
            exit 1
            ;;
    esac
    
    # 4. 设置监控
    setup_monitoring
    
    # 5. 健康检查
    health_check
    
    # 6. 部署后配置
    post_deployment_setup
    
    # 7. 性能测试（非生产环境）
    if [ "$ENVIRONMENT" != "production" ]; then
        run_performance_tests
    fi
    
    # 8. 显示部署信息
    show_deployment_info
}

# 清理函数
cleanup() {
    echo -e "${YELLOW}🧹 清理资源...${NC}"
    
    case $DEPLOY_TYPE in
        "standard")
            docker-compose down
            ;;
        "microservices")
            docker-compose -f docker-compose.microservices.yml down
            ;;
        "kubernetes")
            kubectl delete namespace research-platform
            ;;
    esac
    
    echo -e "${GREEN}✅ 清理完成${NC}"
}

# 升级函数
upgrade() {
    echo -e "${YELLOW}⬆️  执行滚动升级...${NC}"
    
    if [ "$DEPLOY_TYPE" = "kubernetes" ]; then
        # Kubernetes滚动升级
        kubectl set image deployment/literature-service literature-service=research-platform/literature-service:latest -n research-platform
        kubectl rollout status deployment/literature-service -n research-platform
    else
        # Docker Compose滚动升级
        docker-compose up -d --no-deps --build backend
        docker-compose up -d --no-deps --build frontend
    fi
    
    echo -e "${GREEN}✅ 升级完成${NC}"
}

# 备份函数
backup() {
    echo -e "${YELLOW}💾 创建系统备份...${NC}"
    
    BACKUP_DIR="backups/$(date +%Y%m%d_%H%M%S)"
    mkdir -p "$BACKUP_DIR"
    
    # 数据库备份
    docker-compose exec postgres pg_dump -U postgres research_platform > "$BACKUP_DIR/database.sql"
    
    # 文件备份
    docker-compose exec backend tar -czf - uploads/ > "$BACKUP_DIR/uploads.tar.gz"
    
    # 配置备份
    cp .env "$BACKUP_DIR/"
    cp docker-compose*.yml "$BACKUP_DIR/"
    
    echo -e "${GREEN}✅ 备份完成: $BACKUP_DIR${NC}"
}

# 命令行参数处理
case "${5:-deploy}" in
    "deploy")
        main
        ;;
    "cleanup")
        cleanup
        ;;
    "upgrade")
        upgrade
        ;;
    "backup")
        backup
        ;;
    "test-only")
        run_tests
        ;;
    *)
        echo "用法: $0 [environment] [deploy_type] [run_tests] [enable_monitoring] [action]"
        echo ""
        echo "参数:"
        echo "  environment: development|staging|production (默认: development)"
        echo "  deploy_type: standard|microservices|kubernetes (默认: standard)"
        echo "  run_tests: true|false (默认: true)"
        echo "  enable_monitoring: true|false (默认: true)"
        echo "  action: deploy|cleanup|upgrade|backup|test-only (默认: deploy)"
        echo ""
        echo "示例:"
        echo "  $0 production microservices false true deploy"
        echo "  $0 development standard true true cleanup"
        exit 1
        ;;
esac