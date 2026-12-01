# Starter Race (`starace`) 基线审计与 RAG 知识体系自动化重构方案

- **上游基线仓库**：`https://github.com/dafenggongzi1-prog/starace`（`main` @ `6a6657f`）
- **优化重构分支**：`feat/rag-knowledge-reconstruction`
- **工作流方法论**：Poteto (`pstack` / `Prove It Works` / `Hard Rules > Soft Rules`) + Coordinator Skills（契约先行、模块化分治、阶段门禁）

---

## 一、项目基线理解与复述

1. **项目目标**：打造「句句有据（Evidence-First）」的全球高成长融资科技公司商业模式拆解与本土机会发现研究平台。
2. **核心用途**：
   - 公开情报采集：抓取官网、定价页、新闻室、GitHub Releases、博客与 Wikidata，沉淀 `RawArtifact`（SHA-256 指纹 + 原文逐字引述）、`CompanyFact` 与 `CompanySignal`。
   - 深度结构化研究：围绕 6 维 **BM-DNA**（价值主张/客户群/渠道/营收定价/成本结构/壁垒）、6 维观测评分、10 段式拆解报告（句子级绑定 `CLAIM / INFERENCE / UNKNOWN / METHOD`）与中美对标企业矩阵（`China Comparables`）。
   - 分层商业化交付：免费公开摘要（脱敏隔离金额与评分）→ 会员订阅（月付 ¥299 / 年付 ¥2888 CNY）→ 定制深度报告与需求工单。
3. **目标客户**：创业者与独立产品团队、一级市场投资人与行研分析师、企业战略与产品负责人。
4. **使用方式与更新方式**：
   - 用户端通过经济学人风格（D-031 红顶栏 `#E3120B` + 衬线标题 + 深蓝页脚）浏览公司库、拆解、信号与定价，并支持关注、提醒、需求提交与私信。
   - 后台 `/admin/*` 负责待核验 facts、待审 signals/claims、用户反馈、机会卡与发布开关（支持 10 秒撤销）。
   - 原更新链依赖手工批次脚本（`capture.py` → `extract_m1.py` → 15 个 `seed_m2_*.py` + 21 个 `check_m*.py` → `build_bm.py` → `collect_signals.py` → SQLite/Supabase Postgres）。

---

## 二、上游基线冗余与缺陷实测清单

| 编号 | 类别 | 严重度 | 实测基线证据 | 重构优化落地 |
|---|---|---|---|---|
| AUDIT-01 | 仓库完整性 | CRITICAL | 26 个文件被误存为 Base64 字符串（含 `app/cli.py`、`app/api/v1/companies.py`、`grok_adapter.py` 等 15 个核心源码） | 提取全量结构化事实并重建纯文本统一服务层，输出完整 26 文件清单供上游解码修复 |
| AUDIT-02 | 批处理冗余 | HIGH | 15 个重复 `seed_m2_*.py` + 21 个 `check_m*.py` | 收口为单一幂等入库与采集管道 + 双语语义去重 |
| AUDIT-03 | 路由/模板膨胀 | HIGH | `app/api/public.py` 达 2,421 行；7 个旧模板与 27 个新模板并存；双套 Demo Adapter | 按 5 大领域拆分模块，统一 JSON 契约，消除演示适配层 |
| AUDIT-04 | 数据孤岛 | HIGH | 90 公司 / 1,467 论断 / 176 信号 / 90 BM-DNA / 90 文章割裂存储，无语义索引 | 构建 Hybrid RAG 引擎（BM25 + 向量 RRF + Gemini 4）与 4 级自动知识树 |
| AUDIT-05 | 缺口未闭环 | MEDIUM | BM-DNA 缺失维度仅被动展示 `UNKNOWN` | 知识树实时识别缺失维度并一键派发至采集入库与深度研究 |

---

## 三、基于 RAG 的知识体系自动化重构闭环

```text
[采集入库 Hub] (结构化核验 + Gemini Search/URL Context)
       │  (Jaccard 双语语义去重 + SHA-256 证据指纹)
       ▼
[统一知识数据库] (Companies · Claims · Signals · BM-DNA · Comparables)
       │  (自动增量重切片 & 覆盖率重算)
       ▼
[Hybrid RAG 引擎] (6 类异构源 2,500+ 切片 · BM25 + 64维语义向量 RRF)
       │
       ├──► [4 级自动知识树] (宏观域 → 子赛道 → 公司 → BM-DNA 缺口雷达)
       │        └── 一键触发语义质心自动重归类 & 缺口反向派发采集
       └──► [证据优先研究台] (Gemini 4 Hydrogen 严格绑定 [E#] 引用输出研报)
```
