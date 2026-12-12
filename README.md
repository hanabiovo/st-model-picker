# st-model-picker

专为 SillyTavern 的 **Custom (OpenAI-compatible)** 中转站渠道打造的轻量模型选择器插件。

## 功能特性

- **原生模型输入框增强**：
  - 输入框左侧提供一键刷新按钮，手动拉取最新模型列表。
  - 虚化提示文字引导直接搜索，输入关键词（空格分隔多词）实时过滤下方列表并高亮命中片段，自动隐藏会遮挡面板的原生 datalist 弹窗。
- **紧凑 Tab 栏 + 自动展开分类**：
  - 左侧固定 `★`（当前中转站星标置顶）与 `全部` 两个主 Tab。
  - 点击 `全部` 后，右侧自动展开可横向滚动（支持鼠标滚轮横滑）的分类子 Tab，最右侧可随时切换分类方式：
    - **模型**（默认）：剥离中转站前后缀、不区分版本号，按现役主流模型系列归类（`Claude Opus` / `Claude Sonnet` / `Claude Haiku` / `Gemini Pro` / `Gemini Flash` / `Gemini` / `GPT` / `OpenAI o系列` / `DeepSeek R1` / `DeepSeek` / `Grok` / `Qwen` / `Kimi` / `GLM` / `多模态 / 工具` 等）。
    - **前缀**：自动识别 `[前缀]`、`厂商/` 等中转站命名分组。
    - **厂商**：结合中转站 `owned_by` 与模型名自动归类为 Claude / Gemini / GPT / DeepSeek / Grok 等。
    - **计费**：优先读取中转站 `/v1/models` 返回的原生计费参数与用户模型备注，回退按模型名关键词区分按次 / 按量 / 免费。
- **顶部「已保存的 API 预设」小抽屉**：
  - 位于 API 大标题行最右侧，点击展开抽屉管理「中转站 Base URL + API Key（对接酒馆原生 Secrets 密钥库）+ 特定模型」完整组合预设。
  - 保存预设时自动关联当前激活密钥（或直接存入新 Key 到酒馆密钥库，插件设置不存明文 Key）；切换预设时同步切换 URL、激活密钥、模型并自动刷新模型列表。
- **长按模型打备注**：
  - 长按（或桌面端右键）任意模型即可记录价格、稳定性、计费方式等简短备注，小字显示在模型名下方，且支持搜索备注内容。
- **楼层模型徽章替换**：
  - 自动将 Custom 渠道在聊天楼层时间戳与思考栏旁显示的默认问号图标，替换为「厂商 SVG Logo + 精简型号名」（如 `[四芒星] Argon`、`[星芒] Opus`），手机端点击徽章可弹出完整原始模型 ID，并完整兼容酒馆原生的“显示模型图标”开关。

## 安全与隐私说明

- **不存储任何明文 API Key**：本插件在 SillyTavern 的 `extensionSettings` 及浏览器 `localStorage` 中仅保存中转站地址（Base URL）、模型 ID、自定义备注、星标/分组顺序，以及酒馆原生密钥库分配的密钥 ID（`secretId`）和脱敏标签（如 `sk-...1234`），**绝不会保存、缓存或上传你的明文 API Key**。
- **完全复用 SillyTavern 原生密钥管理**：API 预设的密钥绑定与切换全部通过你本地 SillyTavern 官方的 Secrets 接口（`/api/secrets/read`、`/api/secrets/write`、`/api/secrets/rotate`）完成，密钥本体始终只保存在你自己的酒馆后端 `secrets.json` 中。
- **零第三方外联请求**：插件不向任何外部服务器发送任何数据，仅与你当前运行的本地 SillyTavern 服务通信。
- **源码公开可审计**：插件为纯原生 JavaScript 单文件（`index.js`），无构建混淆、无外部依赖，可随时直接审阅全部逻辑。

## 安装方式

在 SillyTavern 中打开 **扩展（Extensions）→ 安装扩展（Install Extension）**，填入 `https://github.com/hanabiovo/st-model-picker.git` 即可安装。
