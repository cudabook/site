# CUDABook 站点说明

算子算法与大模型系统性能的体系化知识站。纯静态站点，无构建依赖；使用本地 HTTP 服务预览（长篇章节 JSON 按需加载，不支持直接以 `file://` 打开该部分）。

## 页面结构

| 页面 | 文件 | 承载内容 |
|---|---|---|
| 首页 | `index.html` | 定位主张、六层栈、八板块、三条路径、重点六章、数据与资源入口 |
| 知识体系 | `chapters.html` | 24 章、152 节教材正文（概念 / 技术拆解 / 实践 / 验收）、逐章实验指南与一手资料、8 板块筛选、章门、完成进度（localStorage） |
| 算子实验 | `kernel.html` | GEMM / FA / RMSNorm / SwiGLU / MoE 五条性能阶梯、代码、踩坑、测量方法 |
| 跑分库 | `bench.html` | 卡型 × 精度 × 算子筛选、列排序、关键字搜索、CSV 导出、字段规范 |
| 矩阵 | `matrix.html` | 框架 × CUDA 兼容矩阵、国产九家栈对照、八算子四级自评 |
| 资源库 | `resources.html` | 39 条开源资源入口、8 类筛选、搜索与结果计数、复制链接 |

## 交互清单（均已实现）

- 全局搜索：`⌘K` / `Ctrl+K` / `/` 唤起，↑↓ 选择、Enter 跳转、Esc 关闭；覆盖章节、算子、资源
- 深色 / 浅色主题切换、站点分享；偏好与学习进度写入 localStorage，不可用时提示并降级为本次会话保存
- 学习中心：追踪章节完成与能力自评进度；章节、算子实验、开源资源均可收藏，并可从全站面板继续访问
- 学习数据：仅存储于当前浏览器 localStorage，不上传、不跨设备同步；清理本站浏览器数据会移除进度与书签
- 分享：使用设备原生分享；不支持时复制当前页面地址。本地预览请使用 HTTP 服务，以支持章节教材 JSON 按需加载
- 导航：首页 24/6/5/资源数卡片均为明确入口；六层映射、板块、算子与资源卡片链接到对应页面
- 章节：按板块筛选；展开后先显示本章小节目录；`?open=c16&section=16.5#section-16-5` 精确展开并定位至第 16.5 节；章节/小节交互会同步地址栏，便于复制分享
- 全站搜索：除章节外索引每个小节，结果显示章号与节号并直达小节
- 章节正文：点开节标题查看概念讲解、技术拆解、实践路径与验收要点；每章附实验步骤、交付物、边界提醒和一手资料
- 算子：Tab 切换 + `#gemm` 深链、阶梯条逐级展开归因、代码一键复制
- 跑分：三重筛选、任意列排序、全字段搜索、当前结果 CSV 导出
- 矩阵：演示兼容格、能力格键盘可用 + 进度环（localStorage）
- 资源：分类筛选（含分类数量）、搜索与结果计数、清空搜索、复制外链
- 响应式：桌面、平板与窄屏手机布局；导航与宽表格支持触控横向滚动，支持安全区、键盘焦点与 `prefers-reduced-motion`

## 品牌图形与图标

品牌符号以计算瓦片和向右传递的数据流构成抽象 C 形，延续青绿 `#3ee0c0`、蓝 `#38bdf8` 与靛紫 `#7b5cff` 的配色。`assets/brand-mark.svg` 为透明底独立标志；`assets/brand-horizontal-dark.svg` 与 `assets/brand-horizontal-light.svg` 分别用于深、浅背景，均提供 PNG 导出；站点页眉和页脚由 HTML 字标与独立标志组合，以适配主题和响应式尺寸。`assets/favicon.svg` 是浏览器矢量图标，配套 PNG/ICO、Safari 固定标签图标、Apple Touch Icon 与 Android/PWA 图标按平台尺寸导出；`assets/brand-app-icon.svg`、`assets/brand-social.svg` 是应用图标和 1200×630 分享图的矢量源文件。

## 搜索引擎与 AI 可发现性

- 页面分别提供 canonical、Open Graph、页面级 JSON-LD 和面包屑结构化数据；描述应准确反映页面内容，不使用关键词堆砌。
- `robots.txt` 开放公开页面抓取，`sitemap.xml` 列出规范页面地址。
- `llms.txt` 提供面向 AI 系统的站点简介、主题入口和演示数据限制。
- 自然搜索收录、摘要展示、AI 引用与排名由各平台独立决定，不作排名或收录保证。
- 开源协作与内容反馈：[ascend@cudabook.com](mailto:ascend@cudabook.com)

## 数据口径

目录数据集中在 `assets/data.js` 的 `window.DB`。章节摘要、技术拆解、逐节案例、章节指南与章级教学素材分别维护于 `assets/lessons.js`、`assets/lesson-depth.js`、`assets/lesson-examples.js` 和 `assets/chapter-visuals.js`。24 章长篇教材按章存于 `assets/chapters/`，共覆盖目录中的 152 节，由 `assets/chapter-index.js` 登记并在展开时按需加载；各章配有本地 SVG 概览图。当前可运行/参考源码分布在 c01、c02、c05、c06、c09、c11、c12、c13、c15、c20：涵盖 benchmark/Roofline、warp lane 地址与 sector 覆盖估算、通信代价估算、三种 CUDA GEMM 基线、Attention/量化/MoE/stride 语义，以及带 CPU 参考的 PyTorch 多后端 RMSNorm 正反向冒烟脚本。其余章节有实验说明，但尚未全部配齐独立源码或目标设备验证；章节结构覆盖不能等同于教材内容、代码和实测全部完成。

```
parts / layers / chapters / kernels / bench / matrix / skills / resources
LESSONS / LESSON_DEPTH / LESSON_EXAMPLES
CHAPTER_GUIDES / CHAPTER_BRIDGES / CHAPTER_FIGURES / CHAPTER_EQUATIONS
CHAPTER_TABLES / CHAPTER_QUIZZES
CHAPTER_TEXTBOOK_INDEX → assets/chapters/c01.json … c24.json
```

章节正文包含逐节讲解、公式、数值算例、表格/诊断项、实验步骤、验收标准和练习解答；本地语义脚本只验证指定数学/索引行为，不代表 GPU 性能。截止当前版本，24 份 JSON 正文合计 212,287 个 CJK 字符（按 Unicode 汉字范围计数，含标题与元数据），仍未达到百万字规模；后续仍可逐章继续扩写与技术审校。示意图不替代硬件实测或具体架构规格；算例中的数值是可复核推导或明确标注的教学输入，性能结论必须由目标设备实测支持。

第 2 章附带的 `memory_sector_model.py` 可用 `python3 assets/chapters/c02/memory_sector_model.py --stride-elements 8` 复算一组 lane 地址覆盖的教学模型；sector 大小由命令行显式指定，输出不是设备事务计数或 DRAM 流量。第 20 章附带的 `torch_backend_smoke.py` 以 PyTorch CPU 实现为参考，检查 RMSNorm 前向、梯度与跨步输入；运行它需要已安装的 PyTorch，目标后端需使用厂商配套环境。脚本是正确性冒烟，不是 kernel 性能测试，也不能单独证明走到原生设备实现。

教材数据结构与本地资源可运行以下检查：

```bash
node scripts/validate-chapter-textbooks.mjs
```

第 6 章的 GEMM 配套代码有明确分工：`gemm_ladder_model.py` 复算理想逻辑流量，不运行 GPU；`gemm_baselines.cu` 提供 naive、2×2 寄存器复用和 32×32 shared-memory CUDA 基线，并在 GPU 上做边界/数值检查及 event 采样；异步双缓冲、向量化和 cluster 仍需按目标硬件实现，不应把基线代码误称为完整六阶梯。示例构建命令为 `nvcc -O3 -std=c++17 -lineinfo -arch=sm_XX assets/chapters/c06/gemm_baselines.cu -o gemm_baselines`，须将 `sm_XX` 替换为目标设备支持的架构。无参数运行内置小尺寸检查，指定 `M N K [repeats_per_sample]` 可运行其它 shape。

`gemm_ladder_report.py --template` 输出六阶梯实测报告模板；填写目标系统上的至少三次毫秒样本、正确性和资源数据后，以 `--input report.json` 生成 Markdown。此工具仅汇总用户实测，不运行 kernel、不生成模拟性能数据；模型字节不得填入实际 DRAM 计数器字段。

- `bench`、`kernels[].ladder` 与 `matrix` 当前是**结构演示值**，不得用作选型、兼容性或性能结论。实测后更新 `assets/data.js` 并注明环境、版本与测量口径。
- `pct` 统一为「同一卡、同一 shape 的峰值基线 = 100%」，不收录 >100% 记录。
- 资源数量从资源数据自动计算；外部项目地址与许可可能变化，使用前请核对官方来源。

## 本地预览

```bash
python3 -m http.server 8080
# 打开 http://localhost:8080
```
