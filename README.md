# laitest.tech

[laitest.tech](https://laitest.tech) 是 Luckline 的个人站与产品中心，集中承载个人介绍、产品发布、内容沉淀和用户入口。

仓库包含静态站点、本地 Python 服务与 Vercel Serverless API，产品中心展示五个持续迭代的产品：

| 产品 | 定位 | 主要入口 |
| --- | --- | --- |
| 铭测 MingTest | AI 测试设计与自动化执行工作台 | `/mingtest`、`/mingtest-tools` |
| 圈圈足迹 | 足迹地图与环线轨迹记录微信小程序 | `/timelens`、`/travel/<route-id>` |
| 锦食铭味 jmfood | 餐饮门店扫码点餐与经营管理 | `/jmfood`、`/jmfood-admin` |
| 梁点 · 自媒体 AI 工作台 | 账号管理、选题策划、AI 创作、发布与收益复盘 | [进入工作台](http://timelens.cc:8787/#overview)（独立部署） |
| 小芝麻成长 | 即时亲子沟通与家庭有效方法沉淀 | `/#sanxing`（微信小程序体验码） |

内容中心 `/content` 按每页 12 篇展示全部文章，支持 `topic=travel-note`（旅行见闻）和 `topic=tech-note`（技术与产品）筛选，以及 `page=2` 等分页参数。文章站点地图会遍历上游全部分页；上游读取失败时返回 503，避免发布不完整的文章归档。

Excel 导出依赖固定为 SheetJS 0.20.3，从 `vendor/xlsx/xlsx.full.min.js` 本站加载，来源为 `https://cdn.sheetjs.com/xlsx-0.20.3/xlsx-0.20.3.tgz`，Apache 2.0 许可证保留于 `vendor/xlsx/LICENSE`。

## 快速开始

### 环境要求

- Python 3.10+
- Node.js 24.x LTS（运行前端脚本、冒烟测试或 Serverless Playwright 执行器时需要）

### 本地运行

基础服务只依赖 Python 标准库，无需先安装依赖：

```bash
git clone <repository-url>
cd laitest
python3 -m laitest
```

服务默认监听 `http://127.0.0.1:8080`。也可以指定地址和端口：

```bash
python3 -m laitest serve --host 0.0.0.0 --port 8080
```

常用页面：

- 个人主页：<http://127.0.0.1:8080/>
- 铭测工作台：<http://127.0.0.1:8080/mingtest>
- 铭测定价：<http://127.0.0.1:8080/mingtest-pricing>
- 圈圈足迹：<http://127.0.0.1:8080/timelens>

如需在本地执行真实浏览器用例，再安装 Playwright：

```bash
python3 -m pip install -r requirements-playwright.txt
playwright install chromium
```

Vercel Python Functions 使用 Flask；需要单独调试线上函数结构时安装：

```bash
python3 -m pip install -r requirements.txt
```

### CLI 示例

```bash
python3 -m laitest cli health
python3 -m laitest cli project-create demo
python3 -m laitest cli projects
python3 -m laitest cli ai-generate --prompt "登录连续失败 5 次后锁定账户"
```

执行 `python3 -m laitest cli --help` 查看完整命令。

## 项目结构

```text
.
├── index.html                    # 个人主页
├── app.html / app.js            # 铭测工作台
├── lingtest-*.html / .js        # 铭测登录、定价、管理与工具页面
├── timelens.html / .js          # 圈圈足迹 PC 版
├── timelens-route.html / .js    # 公开路线详情
├── jmfood.html                  # 锦食铭味产品页
├── jmfood-admin.html / .js      # 商家与平台管理后台
├── css/                         # 页面与组件样式
├── img/                         # 图片、二维码与图标
├── api/
│   ├── index.py                 # Vercel Flask API
│   ├── execute_case.js          # Serverless Playwright 执行器
│   ├── timelens_share.py        # 路线分享与 SEO 页面
│   └── content_share.py         # 内容页与 SEO 页面
├── laitest/                     # 本地服务、CLI、AI、数据库与执行逻辑
├── scripts/                     # 测试、内容构建与发布检查
├── examples/                    # API 调用示例
└── vercel.json                  # Vercel 构建、路由与安全响应头
```

## 技术架构

| 层级 | 实现 |
| --- | --- |
| 前端 | 原生 HTML、CSS、JavaScript |
| 本地后端 | Python 标准库 `ThreadingHTTPServer` |
| 线上 API | Vercel Python Functions + Flask |
| 页面执行 | Vercel Node Function + Playwright Core + Serverless Chromium |
| 本地数据 | SQLite，默认保存到 `.laitest/laitest.db` |
| 圈圈足迹云数据 | `https://timelens.cc` |
| 部署与统计 | Vercel、Vercel Web Analytics |

本地服务和线上 API 提供相同的核心项目、用例、运行及 AI 能力；静态页面在本地由 Python 服务托管，生产环境由 Vercel 路由分发。

## 核心功能

### 铭测 MingTest

铭测将测试设计和自动化执行拆成两个工作区。用例生成采用六步流水线：

1. 需求与 Spec 验证
2. 风险计划
3. 端拆分
4. 覆盖维度设计
5. 详细用例生成
6. Case Home JSON 交付

`sketch` 模式适合轻量需求，`standard` 模式适合原始需求与 SDD 联合驱动。生成结果包含需求问题、风险分布、测试设计方法、追溯矩阵和结构化用例；远程模型不可用时会回退到本地启发式生成。

生成结果还会列出验收计划，逐条展示可观察预期和已定义的断言，提示需要补充断言或人工核对的用例。计划标记为 `NOT_RUN`，Web 和 API 的执行结果及证据在各自工作区查看。

工作台提供「AI 测试设计与验收 Skill」下载。修改 `skills/mingtest-test-design/` 下的说明或模板后，运行 `python3 scripts/build-skill-package.py` 更新站点的 ZIP 文件。

页面执行器使用角色、标签、占位符、可见文本和表单语义定位元素，并遵守以下限制：

- 只接受公网 `http/https` 地址，拒绝 localhost、内网 IP 和高风险目标
- 单条用例最多执行 12 个步骤
- 同一来源默认每分钟最多执行 6 次
- 只有明确断言成立才判定通过
- 不绕过验证码或目标网站风控

游客、免费账户和专业版使用不同的生成与执行额度。专业版申请、审核、激活和用量由 `timelens.cc` 的铭测接口管理，管理员令牌通过服务端环境配置。

### 圈圈足迹

圈圈足迹是一款足迹地图与环线轨迹记录小程序。记录自驾、徒步和旅行轨迹，点亮去过的城市，探索经典环线，生成专属足迹报告，分享走过的每一圈。

网站保留 `/timelens` 入口和 `/travel/<route-id>` 分享链接。网页版可浏览经典环线、查看足迹地图、规划行程、管理清单和逐日记录。轨迹录制和足迹报告请在微信小程序内使用。原有接口域名和 `timelens.pc.*` 本地数据键保持不变。

业务数据和目的地数据由 `https://timelens.cc` 提供；目的地服务不可用时，创建计划仍可手动输入目的地。

### 锦食铭味 jmfood

锦食铭味面向餐饮门店，覆盖多门店、桌码、菜单、订单和员工角色权限；香满碗为首个接入门店。

## 页面与路由

| 路径 | 说明 |
| --- | --- |
| `/` | 个人主页、作品与联系方式 |
| `/mingtest`、`/app` | 铭测工作台 |
| `/mingtest-pricing` | 铭测版本、服务与专业版申请 |
| `/mingtest-login` | 铭测登录与注册 |
| `/mingtest-admin` | 申请审核与激活码管理 |
| `/mingtest-tools` | JSON、Diff、正则、时间戳和 Base64 等前端工具 |
| `/timelens` | 圈圈足迹 PC 版 |
| `/travel/<route-id>` | SEO 友好的公开路线详情 |
| `/content`、`/articles/<slug>` | 内容中心与文章详情 |
| `/jmfood`、`/jmfood-admin` | 锦食铭味产品页与管理后台 |
| `/privacy.html`、`/terms.html`、`/security.html` | 隐私、条款与安全说明 |

旧的 `/lingtest*`、`/library` 和 `/articles` 等路径由 `vercel.json` 永久重定向或兼容处理。

## API

### 本仓库接口

| 方法 | 路径 | 用途 |
| --- | --- | --- |
| `GET` | `/api/health` | 服务健康检查 |
| `GET` | `/api/ai/status` | AI 配置状态 |
| `GET/POST` | `/api/projects` | 项目管理 |
| `GET/POST` | `/api/suites` | 测试套件管理 |
| `GET/POST` | `/api/cases` | 测试用例管理 |
| `GET/POST` | `/api/runs` | 测试运行管理 |
| `POST` | `/api/ai/generate_cases` | 生成测试用例与完整流水线结果 |
| `POST` | `/api/ai/pipeline_stage` | 单独执行某个测试设计阶段 |
| `POST` | `/api/ai/execute_case` | 执行页面用例 |
| `POST` | `/api/ai/travel_plan` | 生成旅行计划 |

设置 `LAITEST_TOKEN` 后，所有 `/api/*` 请求都需要携带：

```http
Authorization: Bearer <LAITEST_TOKEN>
```

生成测试用例示例：

```bash
curl -X POST "http://127.0.0.1:8080/api/ai/generate_cases" \
  -H "Content-Type: application/json" \
  -d '{
    "prompt": "登录连续失败 5 次后锁定账户",
    "model_provider": "deepseek",
    "generation_mode": "standard",
    "sdd_spec": "连续失败 5 次后锁定 30 分钟，登录成功进入首页",
    "code_diff": "可选：关键改动文件与代码 diff"
  }'
```

生成旅行计划示例：

```bash
curl -X POST "http://127.0.0.1:8080/api/ai/travel_plan" \
  -H "Content-Type: application/json" \
  -d '{"user_input":"带父母去日本关西玩 5 天，预算 2 万元，节奏轻松"}'
```

Node.js 调用示例见 `examples/shiguang_touka_travel_plan_client.js`。

### 外部业务接口

铭测账户、历史、商业化与用量，以及圈圈足迹数据由 `https://timelens.cc/api` 提供。主要包括：

- `/api/lingtest/generations`：铭测生成历史
- `/api/lingtest/leads`：专业版或服务申请
- `/api/lingtest/licenses/*`：权益查询与激活
- `/api/lingtest/usage/*`：额度查询与扣减
- `/api/user/info`：统一账户信息
- `/api/destinations*`：目的地树与搜索
- `/api/trips/:id/comments`：公开路线评论
- `/api/notifications*`：站内消息

这些接口的数据库迁移和服务端实现位于独立的 `timelens-server` 项目。

## 环境变量

本地启发式用例生成无需模型密钥；配置任一支持的模型后会优先调用远程模型。

| 变量 | 默认值 | 用途 |
| --- | --- | --- |
| `LAITEST_TOKEN` | 空 | API Bearer Token；为空时不校验 |
| `LAITEST_DATA_DIR` | `.laitest` | SQLite 数据目录 |
| `LAITEST_DEFAULT_LANG` | `zh-CN` | 默认生成语言 |
| `DEEPSEEK_API_KEY` | 空 | DeepSeek API Key |
| `DEEPSEEK_MODEL` | `deepseek-v4-flash` | DeepSeek 模型 |
| `QIANWEN_API_KEY` | 空 | 通义千问 API Key |
| `QIANWEN_MODEL` | `qwen-plus` | 通义千问模型 |
| `GEMINI_API_KEY` | 空 | Gemini API Key |
| `GEMINI_MODEL` | `gemini-2.0-flash` | Gemini 模型 |
| `AI_SYSTEM_PROMPT` | 内置 | 自定义用例 System Prompt |
| `AI_CASE_PROMPT_TEMPLATE` | 内置 | 自定义用例提示词模板 |
| `AI_TRAVEL_SYSTEM_PROMPT` | 内置 | 自定义旅行规划 System Prompt |
| `AI_TRAVEL_PROMPT_TEMPLATE` | 内置 | 自定义旅行规划提示词模板 |
| `LINGTEST_QUOTA_API_URL` | timelens.cc 用量接口 | 铭测统一用量扣减地址 |
| `PLAYWRIGHT_WS_ENDPOINT` | 空 | 远程浏览器 WebSocket 地址 |
| `PLAYWRIGHT_CJK_FONT_URL` | 空 | 页面执行时使用的 CJK Web Font |

模型超时、重试、代理地址和 Token 上限等高级参数见 `laitest/ai.py`。

## 测试与质量检查

安装 Node.js 依赖：

```bash
npm install
```

运行主要测试：

```bash
npm run test:pipeline
npm run test:timelens-plan
npm run test:execute-case
npm run smoke:local
```

其他专项测试位于 `scripts/test-*.py`。提交前建议至少执行：

```bash
PYTHONPATH=. python3 scripts/test-content-share.py
PYTHONPATH=. python3 scripts/test-timelens-seo.py
node --check app.js
node --check timelens.js
python3 -m json.tool vercel.json >/dev/null
git diff --check
```

生产环境冒烟检查：

```bash
npm run smoke:prod
```

也可以通过 `SMOKE_BASE_URL` 检查预览环境。

## 内容维护与部署

常用维护入口：

| 内容 | 文件 |
| --- | --- |
| 首页内容 | `index.html`、`home-content.js` |
| 铭测工作台 | `app.html`、`app.js` |
| 铭测账户与版本 | `lingtest-account.js`、`css/lingtest-account.css` |
| 圈圈足迹 | `timelens.html`、`timelens.js`、`timelens-plan.js` |
| 跨产品导航 | `product-nav.js`、`css/product-nav.css` |
| SEO 页面清单 | `sitemap.xml` |
| Vercel 路由与响应头 | `vercel.json` |

新增公开页面时，需要同步检查 `vercel.json`、`sitemap.xml`、canonical URL 和 Open Graph 信息。修改静态 CSS/JS 后，应更新页面引用的版本参数，避免旧缓存。

`main` 分支推送后由 Vercel 自动部署：

```bash
git push origin main
```

生产密钥应配置在 Vercel Project → Settings → Environment Variables，禁止写入仓库。

## 安全约定

- 不提交 API Key、Access Token、密码、激活码或 `.laitest/` 数据库。
- 页面执行功能仅用于已获授权的目标。
- 生产密钥应定期轮换。
- 对外政策见 `privacy.html`、`terms.html` 和 `security.html`。


### 旅行规划调用预算

旅行规划 `/api/ai/travel_plan` 使用独立配置，不再继承通用 DeepSeek 超时及重试设置：

- `DEEPSEEK_TRAVEL_TIMEOUT_S`：单次请求预算，默认 45 秒，上限 60 秒。
- `DEEPSEEK_TRAVEL_RETRIES`：默认 1 次重试，上限 1 次；余额不足、鉴权和参数错误不重试。
- `DEEPSEEK_TRAVEL_TOTAL_DEADLINE_S`：所有尝试合计预算，默认且上限 65 秒。读取保活数据时同样检查预算。

圈圈足迹调用方当前等待 75 秒，内层预算需更短。接口失败返回安全的 `errorCode`（余额、鉴权、限流、超时、连接、响应格式等），不返回原始模型报文。运行状态新增 `travel_timeout_s`、`travel_retries`、`travel_total_deadline_s`，用于验证部署是否生效。失败日志事件为 `travel_plan_failed`。

运行无网络测试：`PYTHONDONTWRITEBYTECODE=1 python3 scripts/test-travel-transport.py`。

这仍是同步生成接口，不保证任何模型故障都可恢复，也不是持久化后台任务队列。修改的预算控制覆盖连接和响应读取，DNS 解析仍受操作系统解析器行为影响。

### 旅行规划回复可靠性

旅行接口默认输出额度为 4096 token，显式关闭思考模式，并要求优先覆盖全部日期、精简重复说明。如果部署环境已经设置 `DEEPSEEK_TRAVEL_MAX_TOKENS=2200`，请改为 `4096`；环境变量会覆盖代码默认值。

截断、空回答或无效 JSON 可在同一 65 秒总预算内重试一次；截断时提高第二次请求的 token 上限（最大 8192）。鉴权、余额等错误不会触发响应重试。仍未完成时保留失败状态，不把半份攻略当作成功交付。

`GET /api/ai/status` 的 `runtime.travel_response_policy` 应为 `bounded-complete-v2`，`travel_thinking` 应为 `disabled`。失败日志的 `responseReason=token_limit` 表示输出截断；`empty_content` 表示没有正式回答。日志不包含用户提示词或 AI 正文。
