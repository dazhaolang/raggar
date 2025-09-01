"""
项目相关数据模型
"""

from sqlalchemy import Column, Integer, String, DateTime, Boolean, Text, JSON, ForeignKey, Table
from sqlalchemy.sql import func
from sqlalchemy.orm import relationship
from app.core.database import Base

# 项目文献关联表
project_literature_association = Table(
    'project_literature_associations',
    Base.metadata,
    Column('project_id', Integer, ForeignKey('projects.id')),
    Column('literature_id', Integer, ForeignKey('literature.id'))
)

class Project(Base):
    __tablename__ = "projects"
    
    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(300), nullable=False)
    description = Column(Text)
    
    # 研究方向和关键词
    research_direction = Column(String(500))
    keywords = Column(JSON)  # 存储关键词列表
    research_categories = Column(JSON)  # 研究分类层级
    
    # 项目状态
    status = Column(String(50), default="active")  # active, completed, archived
    
    # 文献采集配置
    literature_sources = Column(JSON)  # 文献来源配置
    max_literature_count = Column(Integer, default=1000)
    
    # 轻结构化配置
    structure_template = Column(JSON)  # 轻结构化模板
    extraction_prompts = Column(JSON)  # 提取提示词
    
    # 用户关联
    owner_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())
    
    # 关系
    owner = relationship("User", back_populates="projects")
    literature = relationship("Literature", secondary=project_literature_association, back_populates="projects")
    tasks = relationship("Task", back_populates="project")
    experience_books = relationship("ExperienceBook", back_populates="project")
    main_experiences = relationship("MainExperience", back_populates="project")

class ProjectLiterature(Base):
    __tablename__ = "project_literature"
    
    id = Column(Integer, primary_key=True, index=True)
    project_id = Column(Integer, ForeignKey("projects.id"), nullable=False)
    literature_id = Column(Integer, ForeignKey("literature.id"), nullable=False)
    
    # 文献在项目中的状态
    relevance_score = Column(Integer)  # 相关性评分 1-10
    is_processed = Column(Boolean, default=False)  # 是否已处理
    processing_status = Column(String(50), default="pending")  # pending, processing, completed, failed
    
    # 处理结果
    structured_content = Column(JSON)  # 轻结构化内容
    extraction_metadata = Column(JSON)  # 提取元数据
    
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())