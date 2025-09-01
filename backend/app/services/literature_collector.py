"""
文献采集服务
"""

import asyncio
import aiohttp
from typing import List, Dict, Optional
from urllib.parse import quote
from bs4 import BeautifulSoup
import json
from loguru import logger

from app.core.config import settings
from app.models.literature import Literature
from app.utils.rate_limiter import RateLimiter

class LiteratureCollector:
    """文献采集器"""
    
    def __init__(self):
        self.rate_limiter = RateLimiter(requests_per_minute=60)
        
    async def collect_literature(
        self, 
        keywords: List[str], 
        max_count: int = 1000,
        sources: List[str] = None
    ) -> List[Dict]:
        """
        采集文献
        
        Args:
            keywords: 关键词列表
            max_count: 最大采集数量
            sources: 采集源列表
        
        Returns:
            文献数据列表
        """
        if sources is None:
            sources = ["semantic_scholar", "google_scholar"]
        
        all_literature = []
        per_source_count = max_count // len(sources)
        
        tasks = []
        for source in sources:
            if source == "semantic_scholar":
                tasks.append(self._collect_from_semantic_scholar(keywords, per_source_count))
            elif source == "google_scholar":
                tasks.append(self._collect_from_google_scholar(keywords, per_source_count))
        
        results = await asyncio.gather(*tasks, return_exceptions=True)
        
        for result in results:
            if isinstance(result, Exception):
                logger.error(f"文献采集错误: {result}")
                continue
            all_literature.extend(result)
        
        # 去重和排序
        unique_literature = self._deduplicate_literature(all_literature)
        sorted_literature = self._sort_literature_by_relevance(unique_literature, keywords)
        
        return sorted_literature[:max_count]
    
    async def _collect_from_semantic_scholar(self, keywords: List[str], max_count: int) -> List[Dict]:
        """从Semantic Scholar采集文献"""
        literature_list = []
        
        async with aiohttp.ClientSession() as session:
            for keyword in keywords:
                await self.rate_limiter.acquire()
                
                url = "https://api.semanticscholar.org/graph/v1/paper/search"
                params = {
                    "query": keyword,
                    "limit": min(max_count // len(keywords), 100),
                    "fields": "paperId,title,authors,abstract,year,journal,citationCount,url,openAccessPdf"
                }
                
                headers = {}
                if settings.semantic_scholar_api_key:
                    headers["x-api-key"] = settings.semantic_scholar_api_key
                
                try:
                    async with session.get(url, params=params, headers=headers) as response:
                        if response.status == 200:
                            data = await response.json()
                            papers = data.get("data", [])
                            
                            for paper in papers:
                                literature_data = self._parse_semantic_scholar_paper(paper)
                                if literature_data:
                                    literature_list.append(literature_data)
                        else:
                            logger.warning(f"Semantic Scholar API错误: {response.status}")
                            
                except Exception as e:
                    logger.error(f"Semantic Scholar请求失败: {e}")
        
        return literature_list
    
    async def _collect_from_google_scholar(self, keywords: List[str], max_count: int) -> List[Dict]:
        """从Google Scholar采集文献（通过网页抓取）"""
        literature_list = []
        
        async with aiohttp.ClientSession() as session:
            for keyword in keywords:
                await self.rate_limiter.acquire()
                
                # Google Scholar搜索URL
                query = quote(" ".join(keywords) if len(keywords) > 1 else keyword)
                url = f"https://scholar.google.com/scholar?q={query}&hl=en&num=100"
                
                headers = {
                    "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36"
                }
                
                try:
                    async with session.get(url, headers=headers) as response:
                        if response.status == 200:
                            html = await response.text()
                            papers = self._parse_google_scholar_results(html)
                            literature_list.extend(papers)
                        else:
                            logger.warning(f"Google Scholar请求失败: {response.status}")
                            
                except Exception as e:
                    logger.error(f"Google Scholar抓取失败: {e}")
                
                # 避免被封IP
                await asyncio.sleep(2)
        
        return literature_list[:max_count]
    
    def _parse_semantic_scholar_paper(self, paper: Dict) -> Optional[Dict]:
        """解析Semantic Scholar论文数据"""
        try:
            authors = []
            if paper.get("authors"):
                authors = [author.get("name", "") for author in paper["authors"]]
            
            pdf_url = None
            if paper.get("openAccessPdf"):
                pdf_url = paper["openAccessPdf"].get("url")
            
            return {
                "title": paper.get("title", ""),
                "authors": authors,
                "abstract": paper.get("abstract", ""),
                "publication_year": paper.get("year"),
                "journal": paper.get("journal", {}).get("name") if paper.get("journal") else None,
                "citation_count": paper.get("citationCount", 0),
                "doi": paper.get("externalIds", {}).get("DOI") if paper.get("externalIds") else None,
                "source_platform": "semantic_scholar",
                "source_url": paper.get("url"),
                "pdf_url": pdf_url,
                "quality_score": self._calculate_quality_score(paper)
            }
        except Exception as e:
            logger.error(f"解析Semantic Scholar论文失败: {e}")
            return None
    
    def _parse_google_scholar_results(self, html: str) -> List[Dict]:
        """解析Google Scholar搜索结果"""
        papers = []
        
        try:
            soup = BeautifulSoup(html, 'html.parser')
            results = soup.find_all('div', class_='gs_r gs_or gs_scl')
            
            for result in results:
                try:
                    # 提取标题
                    title_elem = result.find('h3', class_='gs_rt')
                    if not title_elem:
                        continue
                    
                    title_link = title_elem.find('a')
                    title = title_link.text if title_link else title_elem.text
                    source_url = title_link.get('href') if title_link else None
                    
                    # 提取作者和期刊信息
                    authors_elem = result.find('div', class_='gs_a')
                    authors_text = authors_elem.text if authors_elem else ""
                    
                    # 提取摘要
                    abstract_elem = result.find('div', class_='gs_rs')
                    abstract = abstract_elem.text if abstract_elem else ""
                    
                    # 提取引用数
                    citation_elem = result.find('div', class_='gs_fl')
                    citation_count = 0
                    if citation_elem:
                        citation_links = citation_elem.find_all('a')
                        for link in citation_links:
                            if 'Cited by' in link.text:
                                citation_count = int(link.text.split('Cited by ')[1]) if 'Cited by ' in link.text else 0
                                break
                    
                    paper_data = {
                        "title": title.strip(),
                        "authors": self._parse_authors_from_text(authors_text),
                        "abstract": abstract.strip(),
                        "publication_year": self._extract_year_from_text(authors_text),
                        "journal": self._extract_journal_from_text(authors_text),
                        "citation_count": citation_count,
                        "source_platform": "google_scholar",
                        "source_url": source_url,
                        "quality_score": self._calculate_quality_score_from_text(citation_count, authors_text)
                    }
                    
                    papers.append(paper_data)
                    
                except Exception as e:
                    logger.error(f"解析Google Scholar单个结果失败: {e}")
                    continue
                    
        except Exception as e:
            logger.error(f"解析Google Scholar结果失败: {e}")
        
        return papers
    
    def _calculate_quality_score(self, paper: Dict) -> float:
        """计算论文质量评分"""
        score = 0.0
        
        # 引用数评分 (0-40分)
        citation_count = paper.get("citationCount", 0)
        if citation_count > 100:
            score += 40
        elif citation_count > 50:
            score += 30
        elif citation_count > 10:
            score += 20
        elif citation_count > 0:
            score += 10
        
        # 年份评分 (0-20分)
        year = paper.get("year")
        if year:
            current_year = datetime.now().year
            if year >= current_year - 2:
                score += 20
            elif year >= current_year - 5:
                score += 15
            elif year >= current_year - 10:
                score += 10
            else:
                score += 5
        
        # 期刊评分 (0-20分)
        journal = paper.get("journal", {})
        if isinstance(journal, dict) and journal.get("name"):
            score += 15  # 有期刊信息
        
        # 摘要完整性 (0-20分)
        abstract = paper.get("abstract", "")
        if len(abstract) > 500:
            score += 20
        elif len(abstract) > 200:
            score += 15
        elif len(abstract) > 50:
            score += 10
        
        return min(score, 100.0)
    
    def _calculate_quality_score_from_text(self, citation_count: int, authors_text: str) -> float:
        """从文本信息计算质量评分"""
        score = 0.0
        
        # 引用数评分
        if citation_count > 100:
            score += 40
        elif citation_count > 50:
            score += 30
        elif citation_count > 10:
            score += 20
        elif citation_count > 0:
            score += 10
        
        # 作者和期刊信息完整性
        if authors_text and len(authors_text) > 20:
            score += 30
        
        return min(score, 100.0)
    
    def _parse_authors_from_text(self, authors_text: str) -> List[str]:
        """从文本中解析作者列表"""
        if not authors_text:
            return []
        
        # 简单的作者解析逻辑
        authors = []
        parts = authors_text.split('-')[0].split(',')
        for part in parts[:5]:  # 最多取前5个作者
            author = part.strip()
            if author and len(author) > 2:
                authors.append(author)
        
        return authors
    
    def _extract_year_from_text(self, text: str) -> Optional[int]:
        """从文本中提取年份"""
        import re
        if not text:
            return None
        
        # 查找4位数年份
        year_match = re.search(r'\b(19|20)\d{2}\b', text)
        if year_match:
            return int(year_match.group())
        
        return None
    
    def _extract_journal_from_text(self, text: str) -> Optional[str]:
        """从文本中提取期刊名称"""
        if not text:
            return None
        
        # 简单的期刊名提取逻辑
        parts = text.split('-')
        if len(parts) > 1:
            journal_part = parts[-1].strip()
            if len(journal_part) > 5 and len(journal_part) < 100:
                return journal_part
        
        return None
    
    def _deduplicate_literature(self, literature_list: List[Dict]) -> List[Dict]:
        """文献去重"""
        seen_titles = set()
        seen_dois = set()
        unique_literature = []
        
        for lit in literature_list:
            title = lit.get("title", "").lower().strip()
            doi = lit.get("doi", "")
            
            # 基于DOI去重（优先）
            if doi and doi in seen_dois:
                continue
            
            # 基于标题去重
            if title in seen_titles:
                continue
            
            if doi:
                seen_dois.add(doi)
            seen_titles.add(title)
            unique_literature.append(lit)
        
        return unique_literature
    
    def _sort_literature_by_relevance(self, literature_list: List[Dict], keywords: List[str]) -> List[Dict]:
        """按相关性排序文献"""
        keyword_text = " ".join(keywords).lower()
        
        def calculate_relevance(lit: Dict) -> float:
            relevance = 0.0
            
            title = lit.get("title", "").lower()
            abstract = lit.get("abstract", "").lower()
            
            # 标题关键词匹配 (权重: 40%)
            for keyword in keywords:
                if keyword.lower() in title:
                    relevance += 40
            
            # 摘要关键词匹配 (权重: 30%)
            for keyword in keywords:
                if keyword.lower() in abstract:
                    relevance += 30
            
            # 质量评分 (权重: 30%)
            quality_score = lit.get("quality_score", 0)
            relevance += quality_score * 0.3
            
            return relevance
        
        # 按相关性排序
        literature_list.sort(key=calculate_relevance, reverse=True)
        return literature_list