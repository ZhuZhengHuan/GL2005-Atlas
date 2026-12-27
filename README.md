# GL2005 · Earth Science Atlas（地球科学导论 · 期末复习图谱）

> 公开站点：<https://ZhuZhengHuan.github.io/GL2005-Atlas/>
> 本地工作目录：`~/GL2005-Review/`

为 UCC 外方课 **GL2005 Introduction to Earth Science** 的期末笔试打造的叙事式复习网站。
考试形态：**1 小时 · 全英文 · 单项选择题 · 不可带字典**；范围 **第 1–17 讲**，第 18 讲（岩石综合复习 / 岩石鉴定）不进入笔试。

## 网站内容

- **17 讲叙事式精讲**（每讲自成体系：钩子 → 一句话核心 → 4–6 节因果叙事 → 互动图解 → 考点解码 → 快速自测 → 闪卡 → 章节测验）。
  每节含英文正文 + 中文导读；课件中的数字与分类表都保留在正文与「必背清单」中。
- **14 个互动图解**：板块边界探索器、S–P 时差计算器与波速剖面、褶皱断层实验室、火山实验室、岩石循环机、鲍文反应系列、硅酸盐结构 / 莫氏硬度、粒度实验室、变质程度实验室、变质相 P–T 图、放射性衰变实验室、地质年代表、通用探索器与步骤器。
- **295 张英文术语闪卡**（Leitner 盒 + Again/Hard/Good/Easy 间隔重复），**术语图谱**可按英文或中文搜索。
- **136 道全英文四选一选择题**（每讲 8 题，附英文解析 + 中文解析），即时判分。
- **全真模考**：完整 60 题 / 60 分钟（自动交卷）、快速 20 题 / 20 分钟、错题冲刺；答题卡、标记复查、分主题得分、逐题解析、历史成绩。
- **界面中文，知识与题目英文**；顶栏 **中 / EN** 一键进入「考试模式」隐藏全部中文辅助行。
- 其他：⌘K 命令面板、深浅色主题、阅读进度、必背清单勾选、错题本、学习进度本地保存（localStorage）。

## 目录结构

```
index.html                  页面骨架（侧栏、顶栏、移动端底栏、命令面板）
assets/css/style.css        设计系统与全部组件样式
assets/js/widgets.js        14 个互动图解
assets/js/app.js            路由、视图、测验 / 闪卡 / 模考逻辑
data/chapters.js            由 content/L*.json 打包生成（勿手改）
content/L01..L17.json       17 讲内容源（英中双语 + 闪卡 + 题目）
manifest.webmanifest, icon.svg
tools/validate.py           校验内容结构并统计（词数 / 闪卡 / 题数 / 答案分布）
tools/build_data.py         打包 content → data/chapters.js
tools/test_dom.js           jsdom 端到端冒烟测试（64 项断言）
tools/shot_webkit.py        macOS WKWebView 离屏截图（可选，用于视觉验收）
tools/deploy_api.py         通过 GitHub API 发布到 ZhuZhengHuan/GL2005-Atlas 并开启 Pages
src_text/, condensed/       OCR 源文本与整理稿（18 讲讲义，含不考的第 18 讲）
```

## 修改内容后的流程

```bash
cd ~/GL2005-Review
python3 -I tools/validate.py        # 结构校验
python3 -I tools/build_data.py      # 重新生成 data/chapters.js
NODE_PATH=/tmp/quiztest/node_modules node tools/test_dom.js   # 可选：jsdom 冒烟测试
python3 -I tools/deploy_api.py      # 发布（需 ~/bin/gh 已登录 ZhuZhengHuan）
```

## 数据约定（content/Lxx.json）

- `story[].paras[]`：`{en, zh}`；`pull/aside/table` 可选；`visual.after` 指定互动图解插在第几节之后（1 起）。
- `exam`：`decodeEn/decodeZh`、`traps[]`、`hooks[]`、`mustKnow[]`。
- `recall[]`、`flashcards[]`（term/zh/def/defZh）、`quiz[]`（q/opts×4/ans 0–3/why/whyZh/tag）。
- 题号与答案以课件原文为准；第 18 讲已按要求排除。

## 数据来源

`~/Downloads/期末考试课程/外方课/`：18 讲讲义 PDF（pymupdf 渲染 + macOS Vision OCR，源文本在 `src_text/`）、7 份课堂录音智能纪要（仅作核对）。
