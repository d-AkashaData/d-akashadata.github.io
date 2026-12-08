# 研读笔记

基于 Astro 和 GitHub Pages 的个人博客。文章保存在 `src/content/documents/`，可以在本地编辑，也可以直接在 GitHub 仓库中创建、编辑和删除 Markdown 文件。

## 本地预览

需要 Node.js 24 或更新版本。

```sh
npm ci
npm run dev
```

如果 Windows 在安装依赖或生成缓存时报告 `EPERM`，可以将项目源码和配置复制到有完整写入及删除权限的目录，跳过 `node_modules/`、`.astro/` 和 `dist/`，再运行以上命令。

## 编辑个人主页

在 `src/profile.ts` 中编辑姓名（`name`）、学校或单位（`affiliation`）、简介（`bio`）、研究兴趣（`interests`）、教育背景（`education`）和个人链接（`links`）。教育经历可填写学校、学院、专业和起止时间。链接用 `{ label: 'GitHub', href: 'https://github.com/你的用户名' }` 这样的格式填写。留空的可选资料会在首页隐藏。

## 管理文档

复制一篇示例文档，保存为 `src/content/documents/` 下的 `.md` 文件。文件名和所在的子目录决定文章的地址，建议使用小写英文与连字符。修改分类时可以保留文件路径，以便原地址继续有效。

```markdown
---
title: 我的论文阅读笔记
description: 简述这篇文章的内容。
date: 2026-12-08
categories:
  - 论文分享
  - CVPR
  - '2025'
---

从这里开始写正文。
```

- **新增**：将 `categories` 第一项设为 `论文分享` 或 `技术分享`，保存后会分别出现在「论文笔记」或「技术笔记」。
- **分类**：`categories` 从根分类写到最具体的子分类，层数可以继续增加。点击父分类可浏览所有后代分类的文章。
- **删除**：删除对应的 `.md` 文件。分类下没有文章时，目录也会移除该分类。
- **草稿**：加上 `draft: true` 后，文章不会生成网页。写在公开仓库中的 Markdown 源文件仍可被访问。

## 部署到 GitHub Pages

1. 在 GitHub 创建仓库，然后将项目推送到仓库的 `main` 分支。
2. 打开仓库的 **Settings → Pages**，在 **Build and deployment → Source** 选择 **GitHub Actions**。
3. 在 **Actions** 中运行 **Deploy blog to GitHub Pages**，部署成功后可从 **Settings → Pages** 打开站点。以后推送到 `main` 会自动部署。

个人站点可以使用 `<用户名>.github.io` 作为仓库名，也可以使用任意仓库名部署项目站点。工作流会读取 GitHub Pages 的站点路径以生成链接。
