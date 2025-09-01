"""
PDF处理服务 - 集成MinerU
"""

import os
import asyncio
import subprocess
from typing import Dict, List, Optional
from pathlib import Path
import json
import tempfile
from loguru import logger

from app.core.config import settings

class PDFProcessor:
    """PDF处理器 - 使用MinerU"""
    
    def __init__(self):
        self.upload_dir = Path(settings.upload_path)
        self.upload_dir.mkdir(exist_ok=True)
        
    async def process_pdf(self, file_path: str) -> Dict:
        """
        处理PDF文件，提取结构化内容
        
        Args:
            file_path: PDF文件路径
            
        Returns:
            处理结果字典
        """
        try:
            # 验证文件存在
            if not os.path.exists(file_path):
                raise FileNotFoundError(f"PDF文件不存在: {file_path}")
            
            # 创建临时输出目录
            with tempfile.TemporaryDirectory() as temp_dir:
                output_dir = Path(temp_dir) / "output"
                output_dir.mkdir(exist_ok=True)
                
                # 使用MinerU处理PDF
                result = await self._run_mineru(file_path, str(output_dir))
                
                if result["success"]:
                    # 解析MinerU输出
                    parsed_content = await self._parse_mineru_output(str(output_dir))
                    
                    return {
                        "success": True,
                        "content": parsed_content,
                        "metadata": result.get("metadata", {}),
                        "file_info": {
                            "size": os.path.getsize(file_path),
                            "pages": parsed_content.get("total_pages", 0)
                        }
                    }
                else:
                    return {
                        "success": False,
                        "error": result.get("error", "PDF处理失败"),
                        "content": None
                    }
                    
        except Exception as e:
            logger.error(f"PDF处理异常: {e}")
            return {
                "success": False,
                "error": str(e),
                "content": None
            }
    
    async def _run_mineru(self, pdf_path: str, output_dir: str) -> Dict:
        """运行MinerU处理PDF"""
        try:
            # 确保输出目录存在
            os.makedirs(output_dir, exist_ok=True)
            
            # MinerU命令 - 使用正确的调用方式
            cmd = [
                "magic-pdf",
                "pdf-command",
                "--pdf", pdf_path,
                "--output-dir", output_dir,
                "--method", "auto"
            ]
            
            # 异步执行命令
            process = await asyncio.create_subprocess_exec(
                *cmd,
                stdout=asyncio.subprocess.PIPE,
                stderr=asyncio.subprocess.PIPE,
                cwd=output_dir
            )
            
            stdout, stderr = await process.communicate()
            
            if process.returncode == 0:
                return {
                    "success": True,
                    "stdout": stdout.decode(),
                    "metadata": {
                        "processor": "mineru",
                        "version": "0.7.0b1"
                    }
                }
            else:
                logger.warning(f"MinerU处理警告: {stderr.decode()}")
                # 即使有警告，如果生成了输出文件也认为成功
                if os.listdir(output_dir):
                    return {
                        "success": True,
                        "stdout": stdout.decode(),
                        "stderr": stderr.decode(),
                        "metadata": {
                            "processor": "mineru",
                            "version": "0.7.0b1"
                        }
                    }
                else:
                    return {
                        "success": False,
                        "error": stderr.decode(),
                        "stdout": stdout.decode()
                    }
                
        except Exception as e:
            logger.error(f"MinerU执行失败: {e}")
            return {
                "success": False,
                "error": str(e)
            }
    
    async def _parse_mineru_output(self, output_dir: str) -> Dict:
        """解析MinerU输出结果"""
        try:
            output_path = Path(output_dir)
            
            # 查找MinerU生成的结果文件
            markdown_files = list(output_path.glob("**/*.md"))
            json_files = list(output_path.glob("**/*.json"))
            
            content = {
                "text_content": "",
                "structured_content": {},
                "images": [],
                "tables": [],
                "total_pages": 0
            }
            
            # 处理Markdown文件
            for md_file in markdown_files:
                with open(md_file, 'r', encoding='utf-8') as f:
                    md_content = f.read()
                    content["text_content"] += md_content + "\n\n"
            
            # 处理JSON元数据文件
            for json_file in json_files:
                with open(json_file, 'r', encoding='utf-8') as f:
                    json_data = json.load(f)
                    
                    # 提取结构化信息
                    if "pages" in json_data:
                        content["total_pages"] = len(json_data["pages"])
                    
                    if "tables" in json_data:
                        content["tables"] = json_data["tables"]
                    
                    if "images" in json_data:
                        content["images"] = json_data["images"]
                    
                    content["structured_content"].update(json_data)
            
            return content
            
        except Exception as e:
            logger.error(f"解析MinerU输出失败: {e}")
            return {
                "text_content": "",
                "structured_content": {},
                "images": [],
                "tables": [],
                "total_pages": 0
            }
    
    async def extract_text_segments(self, content: Dict, structure_template: Dict) -> List[Dict]:
        """
        根据结构化模板提取文本段落
        
        Args:
            content: PDF解析内容
            structure_template: 轻结构化模板
            
        Returns:
            文本段落列表
        """
        segments = []
        text_content = content.get("text_content", "")
        
        if not text_content or not structure_template:
            return segments
        
        try:
            # 根据模板结构分段
            template_sections = structure_template.get("sections", [])
            
            for section in template_sections:
                section_name = section.get("name", "")
                keywords = section.get("keywords", [])
                
                # 基于关键词匹配提取相关段落
                relevant_paragraphs = self._extract_relevant_paragraphs(
                    text_content, keywords
                )
                
                for paragraph in relevant_paragraphs:
                    segments.append({
                        "segment_type": section_name,
                        "content": paragraph["text"],
                        "page_number": paragraph.get("page", 0),
                        "confidence": paragraph.get("confidence", 0.5)
                    })
            
            return segments
            
        except Exception as e:
            logger.error(f"文本分段失败: {e}")
            return []
    
    def _extract_relevant_paragraphs(self, text: str, keywords: List[str]) -> List[Dict]:
        """提取相关段落"""
        paragraphs = []
        
        # 简单分段逻辑
        text_paragraphs = text.split('\n\n')
        
        for i, paragraph in enumerate(text_paragraphs):
            if len(paragraph.strip()) < 50:  # 过滤太短的段落
                continue
            
            # 计算关键词匹配度
            confidence = 0.0
            paragraph_lower = paragraph.lower()
            
            for keyword in keywords:
                if keyword.lower() in paragraph_lower:
                    confidence += 1.0 / len(keywords)
            
            if confidence > 0.3:  # 阈值过滤
                paragraphs.append({
                    "text": paragraph.strip(),
                    "confidence": confidence,
                    "index": i
                })
        
        return paragraphs