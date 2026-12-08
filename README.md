# 声优浓度检测局 · 声优喜好表

React 19 + TypeScript + Vite 的纯前端声优喜好表。无需账号或后端，选择与记录保存在当前浏览器中。

## 本地运行

需要 Node.js 22 或更新的受支持版本。如果使用项目已有的便携 Node.js，在项目目录的 PowerShell 执行：

```powershell
$env:PATH = "$pwd\.tools\node-v22.16.0-win-x64;$env:PATH"
npm.cmd run dev
```

首次获取项目可通过 `npm install` 安装依赖。

```bash
npm test
npm run build
npm run preview
```

`npm run build` 生成 `dist/`。部署到 Cloudflare 等静态托管服务时上传整个 `dist` 文件夹，包含 `index.html` 和 `assets/`。更改源码后重新构建，再上传新版 `dist`。

## 五档喜好

选项按以下顺序展示，数字键 1–5 对应五个选项：

| 选项 | 含义 |
|---|---|
| GOAT | 本命级别。对声音、演技或声优本人有强烈偏爱，会主动关注新作品、广播、演出等活动。 |
| 喜欢 | 对声音或演技有明确好感，看到她出现在配音名单中会增加对作品的期待。 |
| 无感 | 认识这位声优，也听过她的配音，但没有特别的好感或反感。 |
| 配的什么东西 | 有足够的接触经历，但确实不喜欢她的声线、演技或表演方式，甚至影响观看体验。 |
| 不熟 | 没有接触过足够多的作品，或者无法将声音与本人对应，暂时无法评价。 |

这些是偏好类别，不是数值分数。「不熟」与负面评价、跳过和未回答分别保存。

## 已实现

- 先选常规精选160位、动画／游戏拓展152位、偶像大师专题100位、BanG Dream!专题52位、Love Live!专题71位或去重全库485位；默认常规精选，快速30位、标准60位、当前题库全部填写；也可在首页自选1～当前范围人数的整数题量，自动保存实际题数；按性别及已核实的出道年代筛选。
- 单题和分页列表；五档之外可选择自由输入自定义评价（最多300字），点击保存后作为该题答案。支持快捷键、返回修改、跳过、进度保存与漏填检查。
- 结果只展示逐人喜好，支持搜索、按选项筛选、复制完整表格、导出 TXT。
- TXT 为 UTF-8 BOM，使用 Windows 换行；每行声优姓名和评价名称，自定义评价保留原话，多行和制表符以JSON字符串转义输出；末尾附完整选项说明与自然聊天风格的 AI 分析提示词，整个文件可直接交给 AI。复制与导出始终包含完整表格，不受当前筛选影响。旧版记录附专用熟悉度提示词，不将高分误解为喜欢。
- 历史喜好表、JSON 备份导入导出、深浅主题。
- 旧版六级熟悉度记录可查看和备份，保留原来的解释，不自动映射成五档喜好；旧进度只读，重新填写使用五档。

已移除综合评分、固定画像、图表、规则分析和报告图片导出。结果页提供 DeepSeek「AI 审判席」：由模型按实际选择生成戏谑的二次元损友吐槽。只在点击后发送已填写的声优、选项和自定义评价，不发送跳过、未回答或浏览器历史。最近一次成功吐槽按完整选择缓存于本机；筛选列表不会改变提交范围。

AI 接口部署、密钥配置与本地调试见 [DeepSeek 部署说明](DEPLOY.md)。纯静态上传仍可填写与导出喜好表，但 AI 需要配套 Worker。密钥只配置在 Worker Secret 中。

## 题库

`src/data/seiyuu.json` 包含485位声优（女性473、男性12）。前两组200位女性按至少两部不同作品具名角色及来源核验，已填写的单一事务所最多15人。第三、四组各100位快速扩展，带“待核验”标签；第四组为《偶像大师》专题，保留系列与角色参考，不冒充两部作品已核验履历。未核实的事务所及年份留空，不能据此保证全体400位的事务所分布。快速填写优先核心精选，单一事务所原则上不超过20%；范围过窄时回填以保证题量。

完整来源见 [题库选样与逐人履历](src/data/CURATION.md)、[第二组新增名单](src/data/CURATION-BATCH-2.md) 、[第三组快速扩展名单](src/data/CURATION-BATCH-3.md) 、[第四组偶像大师名单](src/data/CURATION-BATCH-4.md) 和 [批次清单](src/data/collections.json)。前两组核对日期2026-12-07，第三、四组整理日期2026-12-08，当前题库版本 `2026.12.08-topics.7`。未核实的年份及所属等字段留空。

## 主要文件

- `src/pages/Home.tsx`：首页与范围选择。
- `src/pages/Quiz.tsx`：五档填写界面。
- `src/pages/Results.tsx`：逐人喜好表。
- `src/pages/History.tsx`：历史与备份。
- `src/config/scoring.ts`：五档原文、旧记录兼容选项与题量配置。
- `src/utils/export.ts`：TXT 和 JSON 导出。
- `src/styles.css`：界面样式。

- `src/components/AIAnalysis.tsx`：AI 生成按钮、结果与缓存。
- `worker/prompt.ts`：二次元损友风格提示词。
- `worker/index.ts`：DeepSeek 代理与请求校验。
- `wrangler.jsonc`：Cloudflare Worker 与静态资源部署配置。

题库内容划分与名单见 [内容题库划分](src/data/BANKS.md)。配置位于 `src/config/banks.ts`；这属于编辑分层，不是客观人气排名。新增专题100位不会进入默认常规抽样，TXT与AI分析均携带所选子库范围。

BanG Dream!（52人）和Love Live!（71人）采用独立专题成员关系，复用原声优记录，本轮仅新增73位。常规精选160人、拓展152人及偶像大师100人保持原来的内容范围。新补充的专题成员不会进入默认常规抽样；已有常规声优可以同时出现在相关专题。完整成员表见 [第五组专题记录](src/data/CURATION-BATCH-5.md)。

## GitHub Pages 纯前端发布

仓库推送到 `main` 后，`.github/workflows/pages.yml` 自动安装依赖、执行测试、构建并发布 `dist`。在仓库 Settings → Pages 中使用 GitHub Actions 作为发布源。发布版设置 `VITE_ENABLE_AI=false`，不显示在线 AI 入口，填写、历史、TXT、复制与JSON备份仍可用。无需配置任何 API Key。

本地预览相同纯前端版本，可在 PowerShell 中执行 `$env:VITE_ENABLE_AI = "false"` 后运行 `npm.cmd run dev`。Cloudflare Worker 文件留作可选扩展，GitHub Pages 不运行这些文件。

开发工具、依赖、构建产物、本地凭据文件与日志均不提交到仓库。GitHub Actions 从源码生成发布文件，不需要手动上传 `dist`。
