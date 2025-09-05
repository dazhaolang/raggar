"""
文献相关数据模型
"""

from sqlalchemy import Column, Integer, String, DateTime, Boolean, Text, JSON, Float, ForeignKey
from sqlalchemy.sql import func
from sqlalchemy.orm import relationship
from pgvector.sqlalchemy import Vector
from app.core.database import Base
from app.models.project import project_literature_association

class Literature(Base):
    __tablename__ = "literature"
    
    id = Column(Integer, primary_key=True, index=True)
    
    # 基础信息
    title = Column(Text, nullable=False)
    authors = Column(JSON)  # 作者列表
    abstract = Column(Text)
    keywords = Column(JSON)  # 关键词列表
    
    # 发表信息
    journal = Column(String(500))
    publication_year = Column(Integer)
    volume = Column(String(50))
    issue = Column(String(50))
    pages = Column(String(100))
    doi = Column(String(200), unique=True, index=True)
    
    # 来源信息
    source_platform = Column(String(100))  # Google Scholar, Semantic Scholar等
    source_url = Column(Text)
    pdf_url = Column(Text)
    
    # 文献质量评估
    citation_count = Column(Integer, default=0)
    impact_factor = Column(Float)
    quality_score = Column(Float)  # 综合质量评分
    reliability_score = Column(Float, default=0.5)  # 可靠性评分 (0-1)
    source_reliability = Column(String(50), default="unknown")  # 来源可靠性等级: high, medium, low, unknown
    
    # 处理状态
    is_downloaded = Column(Boolean, default=False)
    is_parsed = Column(Boolean, default=False)
    parsing_status = Column(String(50), default="pending")
    
    # 文件信息
    file_path = Column(String(500))
    file_size = Column(Integer)
    file_hash = Column(String(100))
    
    # 向量嵌入
    title_embedding = Column(Vector(1536))  # 标题向量
    abstract_embedding = Column(Vector(1536))  # 摘要向量
    
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())
    
    # 关系
    segments = relationship("LiteratureSegment", back_populates="literature")
    projects = relationship("Project", secondary=project_literature_association, back_populates="literature")

class LiteratureSegment(Base):
    __tablename__ = "literature_segments"
    
    id = Column(Integer, primary_key=True, index=True)
    literature_id = Column(Integer, ForeignKey("literature.id"), nullable=False)
    
    # 分段信息
    segment_type = Column(String(100))  # 分段类型：制备、表征、机理等
    section_title = Column(String(500))  # 章节标题
    content = Column(Text, nullable=False)  # 轻结构化内容
    original_text = Column(Text)  # 原始文本（仅用于内部处理）
    
    # 位置信息
    page_number = Column(Integer)
    paragraph_index = Column(Integer)
    
    # 结构化元数据
    structured_data = Column(JSON)  # 结构化提取的数据
    extraction_confidence = Column(Float)  # 提取置信度
    
    # 向量嵌入
    content_embedding = Column(Vector(1536))
    
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    
    # 关系
    literature = relationship("Literature", back_populates="segments")