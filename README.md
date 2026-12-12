# st-model-picker

专为 SillyTavern 的 **Custom (OpenAI-compatible)** 中转站渠道打造的轻量模型选择器插件。

## 功能特性

- **顶部轻量搜索框**：支持多关键词空格分隔模糊过滤（如输入 `claude sonnet`），高亮匹配片段，回车一键选中首条结果。
- **Tab 堆叠面板**：
  - **星标**：按当前中转站 Base URL 独立保存星标模型，支持上下微调排序；即使尚未点击 Connect 拉取列表，也能直接点选已星标的模型 ID。
  - **全部**：展示当前中转站拉取到的完整模型列表，**已星标模型自动置顶**；支持分批展开，面对上千个模型依然流畅。
  - **组合**：保存「中转站 Base URL + 特定模型」的组合快捷项，跨站一键切换并附带快捷 Connect 提示，支持重命名、编辑、排序与删除。
- **完全兼容酒馆原生逻辑**：双向同步 `#custom_api_url_text`、`#custom_model_id` 与 `#model_custom_select`，右上角可随时切换显示/隐藏原生下拉框。

## 安装方式

在 SillyTavern 中打开 **扩展（Extensions）→ 安装扩展（Install Extension）**，填入你的 GitHub 仓库地址即可安装调试。
