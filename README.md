# CudaBook 站点说明

算子算法与大模型系统性能的体系化知识站。静态站点，无构建、无依赖，双击 `index.html` 即可打开。

## 页面结构

| 页面 | 文件 | 承载内容 |
|---|---|---|
| 首页 | `index.html` | 定位主张、六层栈、八板块、三条路径、重点六章、数据与资源入口 |
| 知识体系 | `chapters.html` | 24 章节级目录、8 板块筛选、章门、完成进度（localStorage） |
| 算子实验 | `kernel.html` | GEMM / FA / RMSNorm / SwiGLU / MoE 五条性能阶梯、代码、踩坑、测量方法 |
| 跑分库 | `bench.html` | 卡型 × 精度 × 算子筛选、列排序、关键字搜索、CSV 导出、字段规范 |
| 矩阵 | `matrix.html` | 框架 × CUDA 兼容矩阵、国产九家栈对照、八算子四级自评 |
| 资源库 | `resources.html` | 39 条开源资源入口、8 类筛选、搜索与结果计数、复制链接 |

## 交互清单（均已实现）

- 全局搜索：`⌘K` / `Ctrl+K` / `/` 唤起，↑↓ 选择、Enter 跳转、Esc 关闭；覆盖章节、算子、资源
- 深色 / 浅色主题切换、站点分享；偏好与学习进度写入 localStorage，不可用时提示并降级为本次会话保存
- 分享：使用设备原生分享；不支持时复制当前页面地址。本地 `file://` 预览会提示先部署再分享
- 章节：展开/收起、板块筛选、`?open=c16` 深链自动展开并滚动
- 算子：Tab 切换 + `#gemm` 深链、阶梯条逐级展开归因、代码一键复制
- 跑分：三重筛选、任意列排序、全字段搜索、当前结果 CSV 导出
- 矩阵：演示兼容格、能力格键盘可用 + 进度环（localStorage）
- 资源：分类筛选（含分类数量）、搜索与结果计数、清空搜索、复制外链
- 响应式：≤980px 两列，≤640px 单列 + 顶栏导航变横向滑动条；支持 `prefers-reduced-motion` 与打印

## 数据口径

所有内容数据集中在 `assets/data.js` 的 `window.DB`：

```
parts / layers / chapters / kernels / bench / matrix / skills / resources
```

- `bench`、`kernels[].ladder` 与 `matrix` 当前是**结构演示值**，不得用作选型、兼容性或性能结论。实测后更新 `assets/data.js` 并注明环境、版本与测量口径。
- `pct` 统一为「同一卡、同一 shape 的峰值基线 = 100%」，不收录 >100% 记录。
- 资源数量从资源数据自动计算；外部项目地址与许可可能变化，使用前请核对官方来源。

## 本地预览

```bash
python3 -m http.server 8080
# 打开 http://localhost:8080
```
