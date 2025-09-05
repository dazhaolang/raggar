# 文献可靠性优化功能说明

## 概述

本次更新为经验生成系统增加了基于文献影响因子和出处可靠性的智能排序与过滤机制，确保优先使用高质量文献进行经验生成，并自动过滤偏离度过大的低可靠性文献。

## 新增功能

### 1. 文献可靠性评估系统

#### 评估维度
- **影响因子评分** (权重40%): 基于期刊影响因子的对数缩放评分
- **引用数评分** (权重30%): 基于文献引用次数的对数缩放评分  
- **来源可靠性评分** (权重20%): 基于期刊声誉和出版平台的评分
- **发表年份评分** (权重10%): 基于发表时间的新颖性评分

#### 可靠性等级
- **高可靠性 (≥0.8)**: Nature、Science等顶级期刊，高影响因子，高引用数
- **中等可靠性 (0.5-0.8)**: 一般SCI期刊，中等影响因子和引用数
- **低可靠性 (<0.5)**: 预印本、会议论文、低影响因子期刊

### 2. 智能文献排序

#### 排序策略
- **优先级排序**: 可靠性评分 → 影响因子 → 引用数
- **高可靠性优先模式**: 确保高质量文献在经验生成中优先被处理
- **动态调整**: 支持根据项目需求调整排序权重

### 3. 经验偏离度检测

#### 偏离度计算
使用AI模型从以下维度评估新文献与现有经验的偏离程度：
- **方法学偏离度**: 实验方法与现有经验方法的差异
- **结论偏离度**: 研究结论与现有经验结论的矛盾程度
- **数据偏离度**: 实验数据与现有经验数据的差异
- **理论偏离度**: 理论基础与现有经验理论的冲突程度

#### 偏离阈值
- **高可靠性文献**: 偏离阈值 0.8 (更宽容)
- **中等可靠性文献**: 偏离阈值 0.6
- **低可靠性文献**: 偏离阈值 0.4 (更严格)

### 4. 自动过滤机制

#### 过滤条件
自动跳过以下类型的文献：
1. **低可靠性 + 高偏离度**: 可靠性评分 < 0.6 且偏离度 > 对应阈值
2. **极低影响因子 + 中高偏离度**: 影响因子 < 0.5 且偏离度 > 0.5
3. **不可靠来源 + 高偏离度**: 来源不可靠且偏离度 > 0.6

#### 过滤日志
系统会详细记录被过滤的文献信息：
- 文献标题和ID
- 过滤原因
- 可靠性评分
- 偏离度数值

## 技术实现

### 1. 数据模型扩展

在 `Literature` 模型中新增字段：
```python
reliability_score = Column(Float, default=0.5)  # 可靠性评分 (0-1)
source_reliability = Column(String(50), default="unknown")  # 来源可靠性等级
```

### 2. 核心服务类

#### LiteratureReliabilityService
```python
class LiteratureReliabilityService:
    """文献可靠性评估和排序服务"""
    
    async def evaluate_literature_reliability(self, literature: Literature) -> Dict
    def sort_literature_by_reliability(self, literature_list: List[Literature]) -> List[Literature]
    async def calculate_experience_deviation(self, new_content: str, existing_experience: str) -> Dict
    async def should_skip_literature(self, literature: Literature, deviation_result: Dict) -> Dict
```

#### EnhancedExperienceEngine
增强版经验引擎集成了可靠性优化功能：
```python
async def run_experience_enhancement(
    self, 
    project_id: int,
    research_question: str,
    literature_segments: List[LiteratureSegment],
    task_id: Optional[int] = None
) -> Dict
```

### 3. API 端点

#### 文献可靠性评估
```
POST /api/literature/evaluate-reliability
```

#### 按可靠性排序文献
```
POST /api/literature/sort-by-reliability
```

#### 可靠性优化经验生成
```
POST /api/analysis/generate-experience-with-reliability
```

## 使用示例

### 1. 评估项目文献可靠性

```python
# 请求体
{
    "project_id": 123
}

# 响应
{
    "success": true,
    "total_processed": 50,
    "reliability_distribution": {
        "high": 12,
        "medium": 28,
        "low": 8,
        "unknown": 2
    },
    "avg_reliability_score": 0.67,
    "top_reliable_literature": [...]
}
```

### 2. 启动可靠性优化经验生成

```python
# 请求体
{
    "project_id": 123,
    "research_question": "如何优化纳米材料的催化性能？",
    "reliability_threshold": 0.6,
    "enable_deviation_filtering": true
}

# 响应
{
    "success": true,
    "task_id": 456,
    "estimated_duration": 1800,
    "reliability_stats": {
        "total_literature": 50,
        "high_reliability": 12,
        "medium_reliability": 28,
        "low_reliability": 10,
        "avg_reliability": 0.67
    }
}
```

## 配置参数

### 影响因子阈值
```python
impact_factor_thresholds = {
    "high": 5.0,      # 高影响因子
    "medium": 2.0,    # 中等影响因子
    "low": 0.5        # 低影响因子
}
```

### 可靠性权重
```python
reliability_weights = {
    "impact_factor": 0.4,    # 影响因子权重
    "citation_count": 0.3,   # 引用数权重
    "source_reliability": 0.2, # 来源可靠性权重
    "publication_year": 0.1   # 发表年份权重
}
```

### 偏离度阈值
```python
deviation_thresholds = {
    "high_reliability": 0.8,   # 高可靠性文献偏离阈值
    "medium_reliability": 0.6, # 中等可靠性文献偏离阈值
    "low_reliability": 0.4     # 低可靠性文献偏离阈值
}
```

## 效果与优势

### 1. 提高经验质量
- 优先使用高影响因子期刊的文献
- 基于引用数筛选具有影响力的研究
- 确保经验基于可靠的科学证据

### 2. 减少噪声干扰
- 自动过滤低质量、高偏离度的文献
- 避免矛盾信息影响经验一致性
- 提高经验生成的效率

### 3. 智能化处理
- AI驱动的偏离度检测
- 动态调整过滤阈值
- 详细的处理日志和统计信息

### 4. 可配置性强
- 支持自定义可靠性权重
- 可调整偏离度阈值
- 灵活的排序策略

## 测试与验证

运行测试脚本验证功能：
```bash
python test_reliability_features.py
```

测试覆盖：
- 可靠性评估准确性
- 排序算法正确性
- 偏离检测敏感性
- 过滤机制有效性

## 数据库迁移

应用数据库迁移以添加新字段：
```bash
cd backend
alembic upgrade head
```

## 注意事项

1. **AI服务依赖**: 偏离度检测需要配置OpenAI API或其他AI服务
2. **计算资源**: 可靠性评估会增加处理时间，建议合理设置批处理大小
3. **阈值调优**: 根据具体领域和需求调整偏离度阈值
4. **日志监控**: 关注被过滤文献的比例，避免过度过滤

## 未来扩展

1. **领域特定评估**: 针对不同研究领域定制可靠性评估标准
2. **用户反馈学习**: 基于用户反馈优化偏离检测算法
3. **多语言支持**: 扩展对非英文文献的可靠性评估
4. **实时更新**: 支持期刊影响因子和引用数的实时更新