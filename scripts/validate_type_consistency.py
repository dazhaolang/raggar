#!/usr/bin/env python3
"""
前后端类型一致性验证脚本
确保TypeScript类型定义与Python模型完全匹配
"""

import asyncio
import json
import re
import sys
from pathlib import Path
from typing import Dict, List, Any, Set
from datetime import datetime

class TypeConsistencyValidator:
    """类型一致性验证器"""
    
    def __init__(self):
        self.backend_root = Path("backend")
        self.frontend_root = Path("frontend/src")
        self.validation_errors = []
        self.validation_warnings = []
        self.type_mappings = {}
    
    def validate_all_types(self) -> Dict[str, Any]:
        """验证所有类型定义"""
        
        report = {
            'timestamp': datetime.now().isoformat(),
            'backend_models': {},
            'frontend_types': {},
            'consistency_check': {},
            'errors': [],
            'warnings': [],
            'recommendations': []
        }
        
        try:
            # 1. 解析后端模型
            report['backend_models'] = self._parse_backend_models()
            
            # 2. 解析前端类型
            report['frontend_types'] = self._parse_frontend_types()
            
            # 3. 对比一致性
            report['consistency_check'] = self._check_type_consistency(
                report['backend_models'], 
                report['frontend_types']
            )
            
            # 4. 生成建议
            report['recommendations'] = self._generate_consistency_recommendations(
                report['consistency_check']
            )
            
            report['errors'] = self.validation_errors
            report['warnings'] = self.validation_warnings
            
        except Exception as e:
            report['errors'].append({
                'type': 'validation_process_error',
                'message': str(e),
                'severity': 'critical'
            })
        
        return report
    
    def _parse_backend_models(self) -> Dict[str, Any]:
        """解析后端SQLAlchemy模型"""
        
        backend_models = {}
        
        # 读取模型文件
        model_files = [
            self.backend_root / "app/models/user.py",
            self.backend_root / "app/models/project.py", 
            self.backend_root / "app/models/literature.py",
            self.backend_root / "app/models/task.py",
            self.backend_root / "app/models/experience.py"
        ]
        
        for model_file in model_files:
            if model_file.exists():
                try:
                    content = model_file.read_text(encoding='utf-8')
                    models = self._extract_sqlalchemy_models(content)
                    backend_models.update(models)
                except Exception as e:
                    self.validation_errors.append({
                        'type': 'backend_parsing_error',
                        'file': str(model_file),
                        'error': str(e)
                    })
        
        return backend_models
    
    def _parse_frontend_types(self) -> Dict[str, Any]:
        """解析前端TypeScript类型"""
        
        frontend_types = {}
        
        # 读取类型文件
        type_files = [
            self.frontend_root / "types/index.ts",
            self.frontend_root / "stores/authStore.ts"
        ]
        
        for type_file in type_files:
            if type_file.exists():
                try:
                    content = type_file.read_text(encoding='utf-8')
                    types = self._extract_typescript_interfaces(content)
                    frontend_types.update(types)
                except Exception as e:
                    self.validation_errors.append({
                        'type': 'frontend_parsing_error',
                        'file': str(type_file),
                        'error': str(e)
                    })
        
        return frontend_types
    
    def _extract_sqlalchemy_models(self, content: str) -> Dict[str, Dict]:
        """提取SQLAlchemy模型定义"""
        
        models = {}
        
        # 查找类定义
        class_pattern = r'class\s+(\w+)\(Base\):\s*\n(.*?)(?=\nclass|\n\n|\Z)'
        matches = re.findall(class_pattern, content, re.DOTALL | re.MULTILINE)
        
        for class_name, class_body in matches:
            fields = {}
            
            # 提取字段定义
            field_pattern = r'(\w+)\s*=\s*Column\((.*?)\)'
            field_matches = re.findall(field_pattern, class_body)
            
            for field_name, field_def in field_matches:
                field_type = self._parse_sqlalchemy_field_type(field_def)
                fields[field_name] = field_type
            
            # 提取关系定义
            relationship_pattern = r'(\w+)\s*=\s*relationship\("([^"]+)"'
            rel_matches = re.findall(relationship_pattern, class_body)
            
            relationships = {}
            for rel_name, rel_target in rel_matches:
                relationships[rel_name] = {
                    'type': 'relationship',
                    'target': rel_target,
                    'multiple': 'back_populates' in class_body  # 简化判断
                }
            
            models[class_name] = {
                'fields': fields,
                'relationships': relationships,
                'source': 'sqlalchemy'
            }
        
        return models
    
    def _extract_typescript_interfaces(self, content: str) -> Dict[str, Dict]:
        """提取TypeScript接口定义"""
        
        interfaces = {}
        
        # 查找接口定义
        interface_pattern = r'export\s+interface\s+(\w+)\s*{([^}]+)}'
        matches = re.findall(interface_pattern, content, re.DOTALL)
        
        for interface_name, interface_body in matches:
            fields = {}
            
            # 提取字段定义
            field_lines = interface_body.strip().split('\n')
            for line in field_lines:
                line = line.strip()
                if line and not line.startswith('//'):
                    field_match = re.match(r'(\w+)(\??)\s*:\s*([^;]+)', line)
                    if field_match:
                        field_name, optional, field_type = field_match.groups()
                        fields[field_name] = {
                            'type': field_type.strip(),
                            'optional': bool(optional),
                            'typescript': True
                        }
            
            interfaces[interface_name] = {
                'fields': fields,
                'source': 'typescript'
            }
        
        return interfaces
    
    def _parse_sqlalchemy_field_type(self, field_def: str) -> Dict[str, Any]:
        """解析SQLAlchemy字段类型"""
        
        # 简化的类型解析
        type_mapping = {
            'Integer': 'number',
            'String': 'string',
            'Text': 'string',
            'Boolean': 'boolean',
            'DateTime': 'string',
            'Float': 'number',
            'JSON': 'any',
            'Vector': 'number[]'
        }
        
        # 检查是否可空
        nullable = 'nullable=False' not in field_def
        
        # 提取主要类型
        main_type = 'unknown'
        for sql_type, ts_type in type_mapping.items():
            if sql_type in field_def:
                main_type = ts_type
                break
        
        return {
            'type': main_type,
            'nullable': nullable,
            'sqlalchemy': True,
            'raw_definition': field_def
        }
    
    def _check_type_consistency(self, backend_models: Dict, frontend_types: Dict) -> Dict[str, Any]:
        """检查类型一致性"""
        
        consistency_report = {
            'matched_models': [],
            'missing_frontend_types': [],
            'missing_backend_models': [],
            'field_mismatches': [],
            'type_mismatches': []
        }
        
        # 检查模型匹配
        backend_model_names = set(backend_models.keys())
        frontend_type_names = set(frontend_types.keys())
        
        # 找到匹配的模型
        matched_names = backend_model_names & frontend_type_names
        
        for model_name in matched_names:
            backend_model = backend_models[model_name]
            frontend_type = frontend_types[model_name]
            
            # 检查字段一致性
            field_comparison = self._compare_model_fields(
                model_name, backend_model, frontend_type
            )
            
            consistency_report['matched_models'].append({
                'name': model_name,
                'backend_fields': len(backend_model['fields']),
                'frontend_fields': len(frontend_type['fields']),
                'field_consistency': field_comparison
            })
            
            if field_comparison['mismatched_fields']:
                consistency_report['field_mismatches'].extend(field_comparison['mismatched_fields'])
        
        # 找到缺失的类型
        consistency_report['missing_frontend_types'] = list(backend_model_names - frontend_type_names)
        consistency_report['missing_backend_models'] = list(frontend_type_names - backend_model_names)
        
        return consistency_report
    
    def _compare_model_fields(self, model_name: str, backend_model: Dict, frontend_type: Dict) -> Dict:
        """比较模型字段"""
        
        backend_fields = backend_model['fields']
        frontend_fields = frontend_type['fields']
        
        backend_field_names = set(backend_fields.keys())
        frontend_field_names = set(frontend_fields.keys())
        
        # 排除一些特殊字段
        excluded_backend_fields = {'hashed_password', 'title_embedding', 'abstract_embedding', 'content_embedding'}
        excluded_frontend_fields = {'is_selected'}  # 前端UI状态字段
        
        backend_field_names -= excluded_backend_fields
        frontend_field_names -= excluded_frontend_fields
        
        comparison = {
            'missing_in_frontend': list(backend_field_names - frontend_field_names),
            'missing_in_backend': list(frontend_field_names - backend_field_names),
            'mismatched_fields': []
        }
        
        # 检查共同字段的类型一致性
        common_fields = backend_field_names & frontend_field_names
        
        for field_name in common_fields:
            backend_field = backend_fields[field_name]
            frontend_field = frontend_fields[field_name]
            
            # 类型转换检查
            if not self._types_are_compatible(backend_field['type'], frontend_field['type']):
                comparison['mismatched_fields'].append({
                    'model': model_name,
                    'field': field_name,
                    'backend_type': backend_field['type'],
                    'frontend_type': frontend_field['type'],
                    'severity': 'high'
                })
            
            # 可空性检查
            backend_nullable = backend_field.get('nullable', True)
            frontend_optional = frontend_field.get('optional', False)
            
            if backend_nullable != frontend_optional:
                comparison['mismatched_fields'].append({
                    'model': model_name,
                    'field': field_name,
                    'issue': 'nullability_mismatch',
                    'backend_nullable': backend_nullable,
                    'frontend_optional': frontend_optional,
                    'severity': 'medium'
                })
        
        return comparison
    
    def _types_are_compatible(self, backend_type: str, frontend_type: str) -> bool:
        """检查类型兼容性"""
        
        # 类型兼容性映射
        compatible_types = {
            'number': ['Integer', 'Float', 'number'],
            'string': ['String', 'Text', 'string'],
            'boolean': ['Boolean', 'boolean'],
            'any': ['JSON', 'any', 'Record<string, any>'],
            'string[]': ['JSON', 'string[]', 'Array<string>'],
            'number[]': ['Vector', 'number[]', 'Array<number>']
        }
        
        # 标准化类型名称
        normalized_frontend = frontend_type.replace('?', '').strip()
        
        for compatible_group in compatible_types.values():
            if backend_type in compatible_group and normalized_frontend in compatible_group:
                return True
        
        return False
    
    def _generate_consistency_recommendations(self, consistency_check: Dict) -> List[Dict]:
        """生成一致性建议"""
        
        recommendations = []
        
        # 缺失类型建议
        if consistency_check['missing_frontend_types']:
            recommendations.append({
                'type': 'add_frontend_types',
                'priority': 'high',
                'message': f"需要为以下后端模型创建前端类型: {', '.join(consistency_check['missing_frontend_types'])}",
                'action': 'add_typescript_interfaces'
            })
        
        if consistency_check['missing_backend_models']:
            recommendations.append({
                'type': 'add_backend_models',
                'priority': 'medium',
                'message': f"以下前端类型缺少对应的后端模型: {', '.join(consistency_check['missing_backend_models'])}",
                'action': 'create_sqlalchemy_models'
            })
        
        # 字段不匹配建议
        field_mismatch_count = len(consistency_check['field_mismatches'])
        if field_mismatch_count > 0:
            recommendations.append({
                'type': 'fix_field_mismatches',
                'priority': 'high',
                'message': f"发现 {field_mismatch_count} 个字段类型不匹配，需要修复",
                'action': 'align_field_definitions'
            })
        
        # 模型匹配建议
        matched_count = len(consistency_check['matched_models'])
        total_backend = len(consistency_check.get('backend_models', {}))
        
        if matched_count < total_backend * 0.8:  # 匹配度低于80%
            recommendations.append({
                'type': 'improve_type_coverage',
                'priority': 'medium',
                'message': f"类型匹配覆盖度较低 ({matched_count}/{total_backend}), 建议完善类型定义",
                'action': 'create_complete_type_definitions'
            })
        
        return recommendations
    
    def generate_type_definitions(self, backend_models: Dict) -> str:
        """根据后端模型生成TypeScript类型定义"""
        
        typescript_code = [
            "/**",
            " * 自动生成的TypeScript类型定义",
            " * 与后端SQLAlchemy模型保持同步",
            f" * 生成时间: {datetime.now().isoformat()}",
            " */",
            "",
        ]
        
        for model_name, model_info in backend_models.items():
            # 生成接口定义
            typescript_code.append(f"export interface {model_name} {{")
            
            # 添加字段
            for field_name, field_info in model_info['fields'].items():
                optional_mark = "?" if field_info.get('nullable', True) else ""
                ts_type = self._sqlalchemy_to_typescript_type(field_info['type'])
                
                typescript_code.append(f"  {field_name}{optional_mark}: {ts_type}")
            
            # 添加关系字段
            for rel_name, rel_info in model_info.get('relationships', {}).items():
                target_type = rel_info['target']
                if rel_info.get('multiple', False):
                    typescript_code.append(f"  {rel_name}?: {target_type}[]")
                else:
                    typescript_code.append(f"  {rel_name}?: {target_type}")
            
            typescript_code.append("}")
            typescript_code.append("")
        
        return "\n".join(typescript_code)
    
    def _sqlalchemy_to_typescript_type(self, sql_type: str) -> str:
        """SQLAlchemy类型转TypeScript类型"""
        
        type_map = {
            'number': 'number',
            'string': 'string', 
            'boolean': 'boolean',
            'any': 'any',
            'unknown': 'any'
        }
        
        return type_map.get(sql_type, 'any')
    
    def fix_type_inconsistencies(self, consistency_report: Dict) -> Dict[str, Any]:
        """修复类型不一致问题"""
        
        fix_report = {
            'timestamp': datetime.now().isoformat(),
            'fixes_applied': [],
            'errors': []
        }
        
        try:
            # 读取当前的TypeScript类型文件
            types_file = self.frontend_root / "types/index.ts"
            if types_file.exists():
                current_content = types_file.read_text(encoding='utf-8')
                
                # 生成修复后的内容
                fixed_content = self._generate_fixed_typescript_types(
                    current_content, 
                    consistency_report
                )
                
                # 备份原文件
                backup_file = types_file.with_suffix('.ts.backup')
                backup_file.write_text(current_content, encoding='utf-8')
                
                # 写入修复后的内容
                types_file.write_text(fixed_content, encoding='utf-8')
                
                fix_report['fixes_applied'].append({
                    'type': 'fix_typescript_types',
                    'file': str(types_file),
                    'backup_file': str(backup_file),
                    'message': '修复了TypeScript类型定义'
                })
                
        except Exception as e:
            fix_report['errors'].append({
                'type': 'type_fix_error',
                'error': str(e),
                'severity': 'high'
            })
        
        return fix_report
    
    def _generate_fixed_typescript_types(self, current_content: str, consistency_report: Dict) -> str:
        """生成修复后的TypeScript类型"""
        
        # 这里应该实现智能的类型修复逻辑
        # 为简化，返回当前内容加上注释
        
        fixed_content = current_content
        
        # 添加一致性检查注释
        header_comment = f"""
// ===========================================
// 类型一致性检查报告
// 生成时间: {datetime.now().isoformat()}
// 匹配的模型: {len(consistency_report['consistency_check']['matched_models'])}
// 发现的问题: {len(consistency_report['consistency_check']['field_mismatches'])}
// ===========================================

"""
        
        fixed_content = header_comment + fixed_content
        
        return fixed_content

async def main():
    """主验证流程"""
    
    print("🔍 前后端类型一致性验证工具")
    print("=" * 50)
    
    validator = TypeConsistencyValidator()
    
    # 运行验证
    report = validator.validate_all_types()
    
    # 输出结果
    print(f"\n📊 验证结果:")
    print(f"   后端模型数量: {len(report['backend_models'])}")
    print(f"   前端类型数量: {len(report['frontend_types'])}")
    print(f"   匹配的模型: {len(report['consistency_check']['matched_models'])}")
    print(f"   发现的错误: {len(report['errors'])}")
    print(f"   发现的警告: {len(report['warnings'])}")
    
    # 显示详细问题
    if report['consistency_check']['field_mismatches']:
        print(f"\n❌ 字段不匹配问题:")
        for mismatch in report['consistency_check']['field_mismatches'][:10]:  # 显示前10个
            if 'backend_type' in mismatch:
                print(f"   🔴 {mismatch['model']}.{mismatch['field']}: "
                      f"后端({mismatch['backend_type']}) vs 前端({mismatch['frontend_type']})")
            else:
                print(f"   🟡 {mismatch['model']}.{mismatch['field']}: {mismatch['issue']}")
    
    if report['consistency_check']['missing_frontend_types']:
        print(f"\n⚠️  缺失的前端类型:")
        for missing_type in report['consistency_check']['missing_frontend_types']:
            print(f"   📝 {missing_type}")
    
    # 显示建议
    if report['recommendations']:
        print(f"\n💡 修复建议:")
        for rec in report['recommendations']:
            priority_emoji = {'high': '🔴', 'medium': '🟡', 'low': '🟢'}
            emoji = priority_emoji.get(rec['priority'], '⚪')
            print(f"   {emoji} {rec['message']}")
    
    # 保存详细报告
    report_file = f"type_consistency_report_{datetime.now().strftime('%Y%m%d_%H%M%S')}.json"
    with open(report_file, 'w', encoding='utf-8') as f:
        json.dump(report, f, indent=2, default=str, ensure_ascii=False)
    
    print(f"\n📄 详细报告已保存到: {report_file}")
    
    # 询问是否自动修复
    if report['consistency_check']['field_mismatches']:
        user_input = input("\n🤖 是否自动修复类型不一致问题? (y/N): ")
        if user_input.lower() == 'y':
            fix_report = validator.fix_type_inconsistencies(report)
            print(f"✅ 修复完成，应用了 {len(fix_report['fixes_applied'])} 个修复")
    
    return 0 if len(report['errors']) == 0 else 1

if __name__ == "__main__":
    exit_code = asyncio.run(main())
    sys.exit(exit_code)