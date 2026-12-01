import type { RedundancyAuditItem, StaraceCorpus } from '../types/starace';

export function buildRedundancyAuditReport(corpus: StaraceCorpus): RedundancyAuditItem[] {
  const { audit, meta } = corpus;

  return [
    {
      id: 'AUDIT-01',
      category: '仓库完整性与构建阻断',
      severity: 'CRITICAL',
      title: `上游仓库存在 ${audit.base64CorruptedFiles.length} 个被误编码为 Base64 的核心文件`,
      baselineEvidence: `涵盖 app/cli.py、app/api/v1/companies.py、grok_adapter.py、billing.py 等 15 个核心后端模块以及 README.md / FIX_REPORT.md，直接导致本地 CLI 与部分路由无法以明文解析。`,
      optimizationAction:
        '在 RAG 重构分支中已提取全量结构化事实并重建纯文本 TypeScript/Express 统一服务层；同时保留完整清单便于向上游 Python 仓提交一次性解码修复 PR。',
      status: 'RESOLVED_IN_V2',
    },
    {
      id: 'AUDIT-02',
      category: '采集与入库脚本冗余',
      severity: 'HIGH',
      title: `${audit.seedScripts.length} 个分批 seed_m2_*.py 与 ${audit.checkScripts.length} 个 check_m*.py 脚本高度重复`,
      baselineEvidence: `每新增一批公司（m2_1 至 m2_16）均复制整套 seed/check 脚本，累计 36 个一次性维护文件，缺乏幂等增量入库与自动去重管道。`,
      optimizationAction:
        '收口为单一幂等入库与采集管道（Structured + Live Grounded Collector），内置 Jaccard 语义去重，新增信号/论断自动同步写入统一库与 RAG 索引。',
      status: 'RESOLVED_IN_V2',
    },
    {
      id: 'AUDIT-03',
      category: '后端路由与模板双轨膨胀',
      severity: 'HIGH',
      title: `app/api/public.py 单文件达 ${audit.publicPyLines.toLocaleString()} 行，且新旧模板与双套 Adapter 并存`,
      baselineEvidence: `app/templates/ 下 ${audit.legacyTemplates.length} 个旧模板与 public/ 下 ${audit.publicTemplates.length} 个模板职责重叠，同时挂载 grok_adapter.py 与 opportunities_adapter.py 两套演示适配层。`,
      optimizationAction:
        '按领域彻底拆分模块（总览 / 知识树 / RAG 研究 / 采集入库 / 数据库与治理），对外统一单一 JSON 契约，消除演示适配层与重复模板。',
      status: 'RESOLVED_IN_V2',
    },
    {
      id: 'AUDIT-04',
      category: '知识孤岛与跨模块断联',
      severity: 'HIGH',
      title: `${meta.totalCompanies} 家公司、${meta.totalClaims.toLocaleString()} 条论断、${meta.totalSignals} 条信号与 90 份 BM-DNA 割裂存储`,
      baselineEvidence: `原始数据分散在 data/m2_*、content/articles、content/bm、data/m3/signals.json 与 ${audit.ormTablesCount} 张 ORM 表之间，缺少统一语义索引与可演化知识树。`,
      optimizationAction:
        '构建 Hybrid RAG 引擎（BM25 + 64 维语义向量 RRF 融合 + Gemini 4 Evidence-Bound 合成）与 4 级自动知识树，实现「采集 → 去重入库 → 向量分块 → 知识树归类 → RAG 研究」全自动闭环。',
      status: 'RESOLVED_IN_V2',
    },
    {
      id: 'AUDIT-05',
      category: '证据缺口驱动的定向采集',
      severity: 'MEDIUM',
      title: 'BM-DNA 成本结构（cost_structure）与单经济模型普遍缺失，缺乏反向驱动采集机制',
      baselineEvidence: `上游仅被动展示 UNKNOWN/PARTIAL 标记，未将知识树缺口自动转为高优先级采集工单。`,
      optimizationAction:
        '知识树节点实时计算 BM-DNA 覆盖率与缺失维度，支持一键将缺失维度带入「采集入库」与「RAG 研究」定向补全。',
      status: 'RESOLVED_IN_V2',
    },
  ];
}
