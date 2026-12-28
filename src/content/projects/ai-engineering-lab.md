---
title: AI Engineering Lab
tagline: 从 Hugging Face 和 PyTorch 到基础算法与全栈工程的 28 篇中文实战课程
group: 学习
repo: logic77lhl/ai-engineering-lab
repoPrivate: true
stack: ["Jupyter Notebook", "PyTorch", "FastAPI", "SQLite"]
order: 14
started: "2026-12"
stats:
  - value: "28"
    label: "篇 Notebook"
  - value: "1"
    label: "全栈 Demo"
  - value: "4"
    label: "API 集成测试"
---

最初的课程聚焦 Hugging Face，但只会调用 AI API 还不足以做好一个完整项目。这个仓库把学习路线延伸到机器学习基础、Transformer、Agent、推理系统，再补上算法、后端、数据库、前端与软件工程。

## 课程路线

- **01–17 · Hugging Face 工程**：Hub、Datasets、Transformers、Tokenizers、推理、微调规划、RAG、Agent 与评测。
- **18–22 · AI 系统基础**：PyTorch 训练循环、ML 基础、迷你 Transformer、可靠 Agent 与推理系统。
- **23–28 · 通用软件工程**：数据结构与算法、HTTP API、SQL、浏览器前端、全栈应用、测试与部署。

每篇 Notebook 都围绕可运行的练习组织；估算、模板和需要额外硬件或依赖的步骤会明确标出，不把模拟结果说成真实模型测量。

## 配套全栈练习

`fullstack_demo/` 把浏览器前端、FastAPI 和 SQLite 连成一个可本地运行的应用。它用本地规则生成回复，不调用外部模型或 API；测试覆盖 API、对话持久化和分页边界，GitHub Actions 负责持续验证。

## 与其他学习入口的关系

[HF 探索打卡](https://logic77lhl.github.io/hf-quest/)负责拆分路径和记录进度；这个仓库负责实际运行课程实验。[Stanford AI 课程地图](https://logic77lhl.github.io/stanford-ai-courses/)和 [AI Atlas](https://logic77lhl.github.io/ai-atlas/)则补充课程来源与概念全景。

此页公开展示课程路线与项目说明；课程代码仓库目前为私有。
