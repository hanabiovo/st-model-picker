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
  - 位于 API 大标题行最右侧，点击展开抽屉管理「中转站 Base URL + 特定模型」组合预设，支持跨站一键切换、编辑、排序与删除。
- **长按模型打备注**：
  - 长按（或桌面端右键）任意模型即可记录价格、稳定性、计费方式等简短备注，小字显示在模型名下方，且支持搜索备注内容。

## 安装方式

在 SillyTavern 中打开 **扩展（Extensions）→ 安装扩展（Install Extension）**，填入 `https://github.com/hanabiovo/st-model-picker.git` 即可安装。
