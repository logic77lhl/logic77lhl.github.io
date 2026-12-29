# 安全策略

## 报告漏洞

请不要公开开 issue。请通过本仓库 **Security → Report a vulnerability** 提交私密报告（GitHub Security Advisory），
或直接联系仓库所有者（GitHub 主页）。收到后会尽快确认并在修复后公开说明。

## 范围

本仓库是主站：把 13 个开源项目放在同一页的静态索引站（Astro 构建 + 同步脚本）。重点关注：

- `src/` 页面与脚本、`scripts/` 同步脚本（GitHub API 读取仓库元数据）
- GitHub Actions 工作流（`deploy.yml`、`refresh.yml`）的权限
- 页面注入 / XSS 与外部链接校验
- 提交进仓库的凭据、Token 或个人信息泄露
- 依赖供应链与 GitHub Actions 工作流权限问题

不包含：被索引项目本身的功能或数据问题（请到对应仓库反馈）。

## 已知设计

- 仓库不含任何密钥；CI 使用内置 `GITHUB_TOKEN` 读取公开仓库信息。
- 站点为纯静态构建产物，无后端、无追踪脚本、不收集用户数据。
- 同步脚本对上游仓库的简介、标签等文本做 HTML 转义后再渲染。
