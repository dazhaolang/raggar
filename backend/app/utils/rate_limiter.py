"""
API请求限流工具
"""

import asyncio
import time
from typing import Dict
from collections import deque

class RateLimiter:
    """API请求限流器"""
    
    def __init__(self, requests_per_minute: int = 60):
        self.requests_per_minute = requests_per_minute
        self.requests = deque()
        self.lock = asyncio.Lock()
    
    async def acquire(self):
        """获取请求许可"""
        async with self.lock:
            now = time.time()
            
            # 清理过期的请求记录
            while self.requests and self.requests[0] < now - 60:
                self.requests.popleft()
            
            # 检查是否超过限制
            if len(self.requests) >= self.requests_per_minute:
                # 计算需要等待的时间
                wait_time = 60 - (now - self.requests[0])
                if wait_time > 0:
                    await asyncio.sleep(wait_time)
                    return await self.acquire()  # 递归重试
            
            # 记录当前请求
            self.requests.append(now)

class APIKeyRotator:
    """API密钥轮换器"""
    
    def __init__(self, api_keys: list):
        self.api_keys = api_keys
        self.current_index = 0
        self.usage_count = {}
        
        # 初始化使用计数
        for key in api_keys:
            self.usage_count[key] = 0
    
    def get_next_key(self) -> str:
        """获取下一个可用的API密钥"""
        if not self.api_keys:
            raise ValueError("没有可用的API密钥")
        
        # 轮换策略：使用次数最少的密钥
        min_usage_key = min(self.usage_count.keys(), key=lambda k: self.usage_count[k])
        self.usage_count[min_usage_key] += 1
        
        return min_usage_key
    
    def mark_key_error(self, api_key: str):
        """标记API密钥出错"""
        if api_key in self.usage_count:
            # 增加使用计数作为惩罚
            self.usage_count[api_key] += 10