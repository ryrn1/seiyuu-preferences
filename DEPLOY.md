# DeepSeek 吐槽功能部署

当前是「Vite 前端 + Cloudflare Worker 接口」：浏览器请求本站 `/api/analyze`，Worker 调用 DeepSeek。仅上传 `dist` 的静态部署不会包含 AI 接口。无需另购服务器或数据库。

## 更新你现有的 Cloudflare 网站

1. 打开 `wrangler.jsonc`，把 `name` 从 `seiyuu-preferences` 改为 Cloudflare 控制台里现有 Worker 的准确名称（网址第一段）。改成别的名称会创建另一个网站。
2. 在项目目录打开 PowerShell，执行：

```powershell
$env:PATH = "$pwd\.tools\node-v22.16.0-win-x64;$env:PATH"
npx wrangler@4 login
npm.cmd run deploy
```

Wrangler 首次使用会下载所需命令行工具，并打开浏览器登录 Cloudflare。请登录原网站所在账号。部署会同时上传前端和 Worker。现有域名及设置有变动时，先核对 Wrangler 的部署提示。

3. 添加 DeepSeek 密钥。在相同项目目录执行：

```powershell
npx wrangler@4 secret put DEEPSEEK_API_KEY
```

根据提示输入从 [DeepSeek 开放平台](https://platform.deepseek.com/) 创建的 API Key。不要把密钥写进 `src/`、`dist/`、`wrangler.jsonc`，也不要加 `VITE_` 前缀。后台配置密钥后，刷新网站即可使用。

也可以在 Cloudflare 控制台进入该 Worker 的 Settings → Variables and Secrets，新增名称为 `DEEPSEEK_API_KEY`、类型为 Secret 的配置，并保存部署。两种方法任选其一。

4. 打开现有网站，完成一份五档喜好表，点击「让 DeepSeek 吐槽我的口味」。如果看到“站长还没配置 API Key”，检查 Secret 是否加在同一个 Worker 上。旧版六级熟悉度记录不参与 AI 分析。

后续更新运行 `npm.cmd run deploy`，无需重新填写已存在的 Secret。不要再用只上传静态文件的方式替换本项目的完整部署。

## 模型与风格

默认模型为 `deepseek-flash`，通过 `https://api.deepseek.com/chat/completions` 调用，并关闭思考模式以减少等待。模型名可在 `wrangler.jsonc` 的 `DEEPSEEK_MODEL` 中更改，改后重新部署。当前调用方式与模型名依据 [DeepSeek 官方接口文档](https://api-docs.deepseek.com/)。

风格提示词位于 `worker/prompt.ts`：用本命、推、抽卡、补番等梗围绕具体选择调侃；「不熟」不算讨厌，不编造履历、用户看过的作品或心理结论。模型文本以纯文本显示，不执行 HTML。

DeepSeek API 按用量扣费，需确保对应账号可正常调用。接口限制每次最多为当前题库的全部声优、请求体512 KiB、输出2200 tokens；请求频率默认按来源 IP 每分钟3次。Cloudflare 的限流为各节点近似限流，不是严格的全局费用上限；同一网络的朋友可能共享限额。配置见 [Cloudflare 限流说明](https://developers.cloudflare.com/workers/runtime-apis/bindings/rate-limit/)。

「再吐槽一版」会重新调用模型；返回已缓存结果不重复请求。停止等待后，上游请求可能已经执行，因此不保证取消计费。

## 本地测试 AI

1. 复制 `.dev.vars.example` 为 `.dev.vars`，仅在本地填写 `DEEPSEEK_API_KEY`。该文件已加入忽略列表。
2. 在项目目录执行：

```powershell
$env:PATH = "$pwd\.tools\node-v22.16.0-win-x64;$env:PATH"
npm.cmd run build
npm.cmd run dev:worker
```

访问终端显示的 `http://localhost:8787`，前端和接口在同一地址运行。修改前端后重新构建。如果需要前端热更新，可另开终端运行 `npm.cmd run dev`；Vite 会把 `/api` 转发到本地 Worker。

本地真实调用同样使用 DeepSeek 账号余额。自动化测试通过模拟上游响应，不消耗 API 额度。

## 常见问题

- 提示“当前部署还没有 AI 接口”：你访问的是纯静态版；请用上述完整 Worker 部署方式。
- 提示密钥错误或余额不足：检查对应 Worker 的 Secret 和 DeepSeek 平台账号。
- 提示吐槽机过热：等一分钟再试，勿连续点击。
- 超时或上游忙：页面会保留喜好表及上次成功吐槽，可以稍后重试。
- 模型接口404或模型不可用：核对 DeepSeek 官方文档与 `DEEPSEEK_MODEL`，更新后重新部署。

Worker 与静态资源路由依据 [Cloudflare Static Assets 文档](https://developers.cloudflare.com/workers/static-assets/binding/)；接口只接收当前题库 ID 与五档原始值，声优姓名与履历由服务端补充。
