/* ================= CUDABook 数据库 ================= */
window.DB = {
  parts: [
    { id:'p1', name:'度量与硬件', range:'01–02', desc:'没有度量就没有优化', color:'#3ee0c0' },
    { id:'p2', name:'底层三件套', range:'03–05', desc:'驱动 / 编译器 / 算子库', color:'#38bdf8' },
    { id:'p3', name:'CUDA 与 Triton', range:'06–08', desc:'把算子真正写出来', color:'#7b5cff' },
    { id:'p4', name:'大模型算子', range:'09–12', desc:'Attention / 量化 / MoE', color:'#ff8b6b' },
    { id:'p5', name:'系统层', range:'13–14', desc:'通信与推理引擎', color:'#ffb454' },
    { id:'p6', name:'PyTorch 底层', range:'15–19', desc:'调用链 / 分发 / 编译', color:'#4ade80' },
    { id:'p7', name:'国产芯片适配', range:'20–23', desc:'九家栈与三层实操', color:'#f472b6' },
    { id:'p8', name:'工程化', range:'24', desc:'验收与维护', color:'#94a3b8' }
  ],

  layers: [
    { lv:'L5', nm:'模型与服务', ds:'vLLM · SGLang · Megatron', ch:'c14', section:'14.1' },
    { lv:'L4', nm:'框架适配', ds:'ATen · Dispatcher · PrivateUse1', ch:'c16', section:'16.2' },
    { lv:'L3', nm:'算子库与通信库', ds:'CUTLASS · NCCL · TopsAten', ch:'c05', section:'5.3' },
    { lv:'L2', nm:'编译器与 IR', ds:'NVCC · TileIR · BRCC', ch:'c04', section:'4.5' },
    { lv:'L1', nm:'驱动与运行时', ds:'Stream · Event · Allocator', ch:'c03', section:'3.1' },
    { lv:'L0', nm:'硬件', ds:'SM · GCU · MLU · NPU', ch:'c02', section:'2.1' }
  ],

  chapters: [
    { id:'c01', n:1, part:'p1', title:'性能的度量语言', level:'L1', cards:'单卡', time:'6h', tags:['roofline','度量'],
      gate:'画出 GEMM 与向量加法的 roofline 点位，并解释谁 compute-bound',
      sections:[
        {n:'1.1',t:'FLOPs → Roofline：算术强度与瓶颈判定'},
        {n:'1.2',t:'延迟 / 吞吐 / 占用率 / % of peak 的定义与误用'},
        {n:'1.3',t:'Benchmark 方法论：预热、同步、方差、shape 扫描'},
        {n:'1.4',t:'端到端 vs 单算子：如何归因'},
        {n:'1.5',t:'成本模型：每百万 token 成本、每卡年化 ROI'}
      ]},
    { id:'c02', n:2, part:'p1', title:'GPU 执行模型', level:'L1', cards:'单卡', time:'8h', tags:['架构','内存层次'],
      gate:'手写 shared-memory tiled GEMM，并逐项指出三个瓶颈',
      sections:[
        {n:'2.1',t:'SM / Warp / CTA 与调度器'},
        {n:'2.2',t:'内存层次：寄存器 → 共享 → L1/L2 → HBM 的带宽与延迟'},
        {n:'2.3',t:'合并访问、bank conflict、occupancy 的因果链'},
        {n:'2.4',t:'Tensor Core 代数：MMA 形状与 warp 分工'},
        {n:'2.5',t:'异步流水：cp.async → TMA → warp specialization'},
        {n:'2.6',t:'新架构：SM90 / SM100 / SM120、tcgen05、block-scaled MMA'},
        {n:'2.7',t:'多卡拓扑：NVLink / NVSwitch / 超节点'}
      ]},
    { id:'c03', n:3, part:'p2', title:'驱动与运行时', level:'L2', cards:'单卡', time:'5h', tags:['驱动','Stream'],
      gate:'拆解 kernel 端到端时间的 5 段构成，并各测一段',
      sections:[
        {n:'3.1',t:'Runtime API 与 Driver API 的分工'},
        {n:'3.2',t:'上下文与多进程：fork 之后 CUDA 为何挂'},
        {n:'3.3',t:'流与异步语义：隐式同步点在哪'},
        {n:'3.4',t:'显存分配：cudaMalloc 的代价与内存池'},
        {n:'3.5',t:'事件与计时：为什么测出来的时间不对'},
        {n:'3.6',t:'错误模型：sticky error 的传染性'},
        {n:'3.7',t:'国产对照：MUSA Driver / NeuWare / MXMACA / BIRENSUPA'}
      ]},
    { id:'c04', n:4, part:'p2', title:'编译器与 IR', level:'L2', cards:'单卡', time:'6h', tags:['PTX','SASS','IR'],
      gate:'用 -Xptxas -v 与反汇编解释 occupancy 上限的来源',
      sections:[
        {n:'4.1',t:'.cu → PTX → SASS：三级下降'},
        {n:'4.2',t:'-arch 与多架构编译：no kernel image 的成因'},
        {n:'4.3',t:'PTX 该看懂什么：寄存器、smem、occupancy'},
        {n:'4.4',t:'SASS 该看懂什么：发射与 Tensor Core 指令'},
        {n:'4.5',t:'Tile 级 IR：TileIR / TileLang / CuTe 抽象了什么'},
        {n:'4.6',t:'国产编译器：BRCC / TopsCC / MagicMind / CANN'}
      ]},
    { id:'c05', n:5, part:'p2', title:'算子库与通信库', level:'L2', cards:'单卡', time:'5h', tags:['cuBLAS','NCCL'],
      gate:'画出一次 AllReduce + GEMM 融合的时延构成',
      sections:[
        {n:'5.1',t:'算子库分层：BLAS → DNN → 融合'},
        {n:'5.2',t:'调用库的隐藏成本：layout 转换、workspace、启发式'},
        {n:'5.3',t:'NCCL 语义与 ring / tree 路径'},
        {n:'5.4',t:'通信与 GEMM 的耦合：EP 场景'},
        {n:'5.5',t:'国产对照：muBLAS / CNNL / MXNN / TopsAten / ATB'}
      ]},
    { id:'c06', n:6, part:'p3', title:'CUDA 内核：从规约到 GEMM 阶梯', level:'L1', cards:'单卡', time:'14h', tags:['CUDA','GEMM'],
      gate:'GEMM 六阶梯完整数字表，并给出每级提升的归因',
      sections:[
        {n:'6.1',t:'发展史与编程模型演进'},
        {n:'6.2',t:'算术运算 vs 逻辑运算：算力与带宽的分野'},
        {n:'6.3',t:'并行计算：数据 / 任务 / 指令级并行'},
        {n:'6.4',t:'kernel / launch / stream 基本结构'},
        {n:'6.5',t:'多维网格与索引映射'},
        {n:'6.6',t:'计算架构与调度：占用率、寄存器压力、warp 分歧'},
        {n:'6.7',t:'内存管理与数据布局（对齐、padding、AoS/SoA）'},
        {n:'6.8',t:'同步：__syncthreads、shuffle、cooperative groups、cluster'},
        {n:'6.9',t:'规约与扫描的五种写法'},
        {n:'6.10',t:'矩阵乘法优化阶梯：naive → tiling → smem → 双缓冲 → 向量化 → cluster'},
        {n:'6.11',t:'Nsight Compute / Systems 关键指标读法'},
        {n:'6.12',t:'精度：FP32 累加、TF32、BF16 舍入与误差累积'},
        {n:'6.13',t:'反模式清单：12 条越优化越慢'}
      ]},
    { id:'c07', n:7, part:'p3', title:'Triton 编程', level:'L1', cards:'单卡', time:'10h', tags:['Triton','融合'],
      gate:'同算子 Triton / CUDA 双实现，给出百分比差异与原因',
      sections:[
        {n:'7.1',t:'block 语义与 tl.load / tl.store / mask'},
        {n:'7.2',t:'向量加法：元素级融合的起点'},
        {n:'7.3',t:'Triton Puzzles：递进 10 题'},
        {n:'7.4',t:'Fused Softmax 与 online softmax 前置'},
        {n:'7.5',t:'矩阵乘法与 autotune'},
        {n:'7.6',t:'LayerNorm / RMSNorm'},
        {n:'7.7',t:'Triton 与 torch.compile 的分工'},
        {n:'7.8',t:'融合算子实战：SwiGLU'},
        {n:'7.9',t:'Triton vs CUDA 对照：什么时候输'},
        {n:'7.10',t:'必须回退 CUDA 的四类情形'}
      ]},
    { id:'c08', n:8, part:'p3', title:'编译层与 DSL', level:'L2', cards:'单卡', time:'8h', tags:['TileLang','MLIR'],
      gate:'同算子三语言实现，产出四路径取舍矩阵',
      sections:[
        {n:'8.1',t:'MLIR 与 Tile IR：为什么需要 tile 级抽象'},
        {n:'8.2',t:'Triton → CUDA Tile IR 后端意味着什么'},
        {n:'8.3',t:'TileLang：语法、Puzzles、多后端（含昇腾）'},
        {n:'8.4',t:'CuTe / CUTLASS：模板抽象的收益与成本'},
        {n:'8.5',t:'TVM / XLA 的定位与边界'},
        {n:'8.6',t:'自动生成 pipeline 的正确性与加速比分布'},
        {n:'8.7',t:'生成 kernel 的四道验收闸'}
      ]},
    { id:'c09', n:9, part:'p4', title:'Attention 家族：FA1 → FA4', level:'L2', cards:'单卡', time:'16h', tags:['FA','MLA','Paged'],
      gate:'从零实现 FA2 forward，给出 % of peak 与 SDPA 对照',
      sections:[
        {n:'9.1',t:'Attention 数学与访存特征'},
        {n:'9.2',t:'FA1：online softmax 与重计算'},
        {n:'9.3',t:'FA2：分块策略与并行划分'},
        {n:'9.4',t:'FA3：异步 warp specialization、ping-pong、FP8'},
        {n:'9.5',t:'FA4 与 Blackwell 代际的重写逻辑'},
        {n:'9.6',t:'Decode 阶段：Flash-Decoding、split-KV'},
        {n:'9.7',t:'GQA / MQA / MLA 的算子差异与 KV 布局'},
        {n:'9.8',t:'稀疏与线性注意力算子'},
        {n:'9.9',t:'Paged Attention 与 KV cache 管理'},
        {n:'9.10',t:'Ragged / 变长 batch 与 padding 代价'}
      ]},
    { id:'c10', n:10, part:'p4', title:'归一化、位置编码与激活', level:'L1', cards:'单卡', time:'6h', tags:['RMSNorm','SwiGLU'],
      gate:'给出融合前后延迟与显存两个数字',
      sections:[
        {n:'10.1',t:'LayerNorm / RMSNorm 的融合写法'},
        {n:'10.2',t:'RoPE 与长上下文变体'},
        {n:'10.3',t:'SwiGLU / GeGLU 融合'},
        {n:'10.4',t:'epilogue 一体化：残差 / 转置 / 量化'},
        {n:'10.5',t:'融合的边界：什么时候反而更慢'}
      ]},
    { id:'c11', n:11, part:'p4', title:'量化与低精度', level:'L2', cards:'单卡', time:'9h', tags:['FP8','MXFP4','误差'],
      gate:'FP8 量化 GEMM + 一张误差谱表',
      sections:[
        {n:'11.1',t:'数值格式谱：FP16 → FP8 → MXFP4 / NVFP4 → INT4'},
        {n:'11.2',t:'量化粒度：per-tensor / per-channel / per-group / block-scaled'},
        {n:'11.3',t:'量化与反量化算子：scale 对齐与 bit 打包'},
        {n:'11.4',t:'混合精度 GEMM：FP8 × FP4 与操作数交换'},
        {n:'11.5',t:'误差传播与「收敛等价」判定'},
        {n:'11.6',t:'精度对齐测试：bit、相对误差、长尾分布'}
      ]},
    { id:'c12', n:12, part:'p4', title:'MoE 与稀疏结构', level:'L3', cards:'单卡（降级）', time:'10h', tags:['MoE','grouped GEMM'],
      gate:'单卡 dispatch / combine 实测 + 负载不均曲线',
      sections:[
        {n:'12.1',t:'路由数学与负载不均'},
        {n:'12.2',t:'dispatch / combine 的数据布局'},
        {n:'12.3',t:'grouped GEMM 与 ragged tensor'},
        {n:'12.4',t:'共享专家与融合 epilogue'},
        {n:'12.5',t:'通信-计算重叠：资源分区与双 buffer ring'},
        {n:'12.6',t:'单卡降级实验设计'}
      ]},
    { id:'c13', n:13, part:'p5', title:'并行与通信', level:'L2', cards:'2–8 卡', time:'8h', tags:['NCCL','EP'],
      gate:'推导 TP/EP 通信量并实测一次 AllToAll',
      sections:[
        {n:'13.1',t:'集合通信原语与 NCCL 语义'},
        {n:'13.2',t:'TP / PP / DP / EP 的通信量推导'},
        {n:'13.3',t:'通信重叠：切分与握手'},
        {n:'13.4',t:'超节点：scale-up 与 scale-out 的代价差异'},
        {n:'13.5',t:'单机 2–8 卡通信算子实测'}
      ]},
    { id:'c14', n:14, part:'p5', title:'推理系统与端到端', level:'L2', cards:'单卡', time:'7h', tags:['vLLM','PD'],
      gate:'把 tok/s 分解到具体 kernel，Top10 占比表',
      sections:[
        {n:'14.1',t:'vLLM / SGLang 的算子依赖图'},
        {n:'14.2',t:'连续批处理如何改变算子负载'},
        {n:'14.3',t:'PD 分离：prefill 与 decode 的算子差异'},
        {n:'14.4',t:'投机解码、KV 压缩对算子的新要求'},
        {n:'14.5',t:'端到端归因'},
        {n:'14.6',t:'服务指标：P50 / P99 / 吞吐 / 单位成本'}
      ]},
    { id:'c15', n:15, part:'p6', title:'从 nn.Module 到 kernel', level:'L2', cards:'CPU 也可', time:'7h', tags:['stride','Dispatcher'],
      gate:'画出自己模型一次 forward 的 kernel 时间线，指出 3 个非计算时间源',
      sections:[
        {n:'15.1',t:'Tensor 三要素：Storage / size / stride'},
        {n:'15.2',t:'layout 与 channels_last 到底省了什么'},
        {n:'15.3',t:'一次 x @ w 的五层调用链'},
        {n:'15.4',t:'三段分发：前端 / 中端 / 后端'},
        {n:'15.5',t:'三种执行模式：eager / CUDA Graph / compile'}
      ]},
    { id:'c16', n:16, part:'p6', title:'ATen 与 Dispatcher', level:'L2', cards:'CPU 也可', time:'11h', tags:['DispatchKey','PrivateUse1'],
      gate:'自写 custom op，完成 kernel + meta + autograd 三件套，compile 下不 break',
      sections:[
        {n:'16.1',t:'算子表与 schema：别名注解决定能否重排'},
        {n:'16.2',t:'DispatchKey 四层优先级'},
        {n:'16.3',t:'fallback 与「能跑但慢」的六型'},
        {n:'16.4',t:'PrivateUse1：第三方后端的唯一门'},
        {n:'16.5',t:'注册三件套：kernel / meta / autograd'},
        {n:'16.6',t:'六个必踩的坑'}
      ]},
    { id:'c17', n:17, part:'p6', title:'Autograd 深水区', level:'L3', cards:'单卡', time:'6h', tags:['saved tensors','checkpoint'],
      gate:'用 saved_tensors_hooks 找出显存黑洞，并给出重算方案',
      sections:[
        {n:'17.1',t:'计算图与 saved tensors 的显存成本'},
        {n:'17.2',t:'autograd.Function 的正确写法（含 double backward）'},
        {n:'17.3',t:'torch.library 现代注册路径'},
        {n:'17.4',t:'FakeTensor 与 meta device'},
        {n:'17.5',t:'重计算与 checkpoint 的算子级决策'}
      ]},
    { id:'c18', n:18, part:'p6', title:'Stream、Graph 与显存', level:'L2', cards:'单卡', time:'6h', tags:['CUDA Graph','OOM'],
      gate:'200 tiny kernel 的 graph 收益数字 + OOM 六因定位表',
      sections:[
        {n:'18.1',t:'异步语义与计时：三种计时法的差异'},
        {n:'18.2',t:'CUDA Graph：capture 四大约束'},
        {n:'18.3',t:'分配器行为：碎片、reserved vs allocated'},
        {n:'18.4',t:'峰值显存公式与实测校准'},
        {n:'18.5',t:'OOM 的六种成因与定位顺序'}
      ]},
    { id:'c19', n:19, part:'p6', title:'torch.compile 与 Inductor', level:'L3', cards:'单卡', time:'8h', tags:['Dynamo','Inductor'],
      gate:'自定义算子进 compile 且不 graph break，并用 trace 说明落点',
      sections:[
        {n:'19.1',t:'Dynamo 捕获与 graph break'},
        {n:'19.2',t:'AOTAutograd 与 functionalization'},
        {n:'19.3',t:'Inductor 生成 Triton kernel 的逻辑'},
        {n:'19.4',t:'生成 vs 手写：差距来源'},
        {n:'19.5',t:'自定义算子进 compile 流水线'},
        {n:'19.6',t:'DTensor / FSDP2 的算子视角'},
        {n:'19.7',t:'Profiler 与 kineto 读法'}
      ]},
    { id:'c20', n:20, part:'p7', title:'国产算力全景与选型', level:'L2', cards:'文档为主', time:'5h', tags:['昇腾','MUSA','CANN'],
      gate:'九家栈证据表 + PyTorch 异构后端 RMSNorm 回归与选型结论',
      sections:[
        {n:'20.1',t:'九家梯队与技术路线'},
        {n:'20.2',t:'软件栈成熟度的五个观察指标'},
        {n:'20.3',t:'性能口径陷阱：为什么两家算力不可比'},
        {n:'20.4',t:'官方榜测什么、不测什么'},
        {n:'20.5',t:'选型四问：模型支持度 / 精度记录 / 长跑稳定 / 迁移成本'},
        {n:'20.6',t:'附录：Ascend、TPU、MLU 与其他 XPU 的 PyTorch 适配实战'}
      ]},
    { id:'c21', n:21, part:'p7', title:'适配第一性问题：API 映射', level:'L2', cards:'文档+单点', time:'6h', tags:['API 映射','条件编译'],
      gate:'产出一张 CUDA → 九家的 API 对照表（含 stream/event/collective）',
      sections:[
        {n:'21.1',t:'CUDA API → 各家对应关系'},
        {n:'21.2',t:'字符串级迁移的边界：cuda→musa、nccl→mccl 能覆盖多少'},
        {n:'21.3',t:'多后端条件编译的组织方式'},
        {n:'21.4',t:'迁移后「能跑但慢」的五个原因'}
      ]},
    { id:'c22', n:22, part:'p7', title:'算子适配三层实操', level:'L3', cards:'需真机/额度', time:'12h', tags:['torch_npu','Ascend C'],
      gate:'一个算子在目标后端精度对齐并给出 % of peak',
      sections:[
        {n:'22.1',t:'第一层：复用框架插件（torch_npu / torch_musa / torch_mlu）'},
        {n:'22.2',t:'第二层：复用厂商算子库（muDNN / CNNL / MXNN / TopsAten / ATB）'},
        {n:'22.3',t:'第三层：自写 kernel（Ascend C / BANG / SUPA / MUSA C / GCU C）'},
        {n:'22.4',t:'调试工具：suSanitizer 类检查器与各家 profiler'},
        {n:'22.5',t:'精度对齐流程：参考实现 → 单算子 diff → 逐层回归 → 端到端等价'},
        {n:'22.6',t:'融合与等效替换：计算图重构'}
      ]},
    { id:'c23', n:23, part:'p7', title:'多后端统一与自动生成', level:'L3', cards:'文档为主', time:'6h', tags:['FlagGems','TileLang','KernelGen'],
      gate:'一套 Triton 算子跑通两个后端，或给出一张生成结果验收表',
      sections:[
        {n:'23.1',t:'统一算子库路线：FlagGems 式多后端'},
        {n:'23.2',t:'DSL 路线：TileLang 多后端（含昇腾后端）'},
        {n:'23.3',t:'自动生成路线：Agent 式 kernel 优化 pipeline'},
        {n:'23.4',t:'生成结果四道闸：正确性 / 性能 / 许可 / 可维护'},
        {n:'23.5',t:'无卡条件下的三条学习法'}
      ]},
    { id:'c24', n:24, part:'p8', title:'工程化与验收', level:'L2', cards:'单卡', time:'5h', tags:['版本矩阵','验收'],
      gate:'一份七块结构的验收报告 + 一张版本矩阵',
      sections:[
        {n:'24.1',t:'版本矩阵与回归策略'},
        {n:'24.2',t:'精度门与稳定性门（长跑、内存漂移）'},
        {n:'24.3',t:'代码可维护性评分'},
        {n:'24.4',t:'开源发布与许可证（含生成代码 provenance）'},
        {n:'24.5',t:'验收报告七块结构'}
      ]}
  ],

  kernels: [
    { id:'gemm', name:'GEMM', sub:'矩阵乘法优化阶梯', shape:'M=N=K=4096 · FP16',
      peak:'cuBLAS 参考值为 100%，本页阶梯全部换算为 % of peak',
      ladder:[
        { n:'naive 全局访存', pct:12.1, note:'每个线程算一个输出，重复读 A/B：访存次数是理论值的 K 倍。瓶颈 = HBM 带宽。' },
        { n:'+ 分块 tiling', pct:31.4, note:'按 128×128 tile 复用以外的数据，访存量降一个量级；仍受限 L2。' },
        { n:'+ 共享内存 staging', pct:48.7, note:'A/B tile 进 smem，全局流量接近最小理论值；受 smem 带宽与 bank conflict 限制。' },
        { n:'+ 双缓冲 / 流水', pct:62.3, note:'cp.async 预取下一块，计算与搬运重叠；瓶颈转为 MMA 发射率。' },
        { n:'+ 向量化 128bit', pct:71.4, note:'float4 访存 + ldmatrix 对齐，把访存指令数降到 1/4；接近该卡该精度的实际可达上限。' },
        { n:'+ cluster / 分布式 smem', pct:78.2, note:'跨 CTA 复用 B 块（SM90+），进一步压 L2 流量；收益随 tile 增大而提升。' }
      ],
      code:'// 关键：把 tile 搬进 smem，再算\nfor (int ko = 0; ko < K; ko += BK) {\n  __syncthreads();\n  load_tile_to_smem(A, B, ko);      // 全局 → 共享\n  __syncthreads();\n  mma_accumulate(C_frag, As, Bs);   // 共享 → 寄存器 → MMA\n}',
      pits:[
        '只改 block 大小不改访存模式，等于把瓶颈从带宽换成 occupancy',
        '忘记 __syncthreads 的放置，结果偶发错（难复现）',
        'smem 超限导致 occupancy 掉到 1，双缓冲反而更慢',
        '未做 16B 对齐，向量化装载退化成 4 次标量'
      ],
      link:'https://github.com/NVIDIA/cutlass'
    },
    { id:'fa', name:'FlashAttention', sub:'从零实现 FA2 forward', shape:'B=8 · H=32 · S=4096 · D=128',
      peak:'对照基线：PyTorch SDPA（同一卡同一精度）',
      ladder:[
        { n:'标准 attention（物化 S）', pct:9.8, note:'O(S²) 显存在 HBM 上往返，S=4096 时直接被显存容量卡死。' },
        { n:'分块 + online softmax', pct:38.5, note:'不物化完整 attention 矩阵，跑块内 max/sum 递推；显存从 O(S²) 降到 O(S)。' },
        { n:'+ 反向重计算', pct:44.1, note:'训练时丢弃中间量、反向重算；显存再降，时间增约 20–30%。' },
        { n:'+ warp specialization', pct:61.7, note:'生产者 warp 做 TMA 搬运、消费者 warp 做 MMA，异步流水不互抢发射槽。' },
        { n:'+ ping-pong 调度', pct:69.3, note:'两组 warp 交替占用 MMA 与 softmax 单元，掩盖非矩阵运算的空转。' },
        { n:'+ FP8（E4M3）', pct:81.5, note:'QKV/输出走 FP8、累加保持 FP32；精度损失需用误差谱单独验收。' }
      ],
      code:'# 分块 + online softmax 的核心递推\nfor block in range(0, S, BLOCK):\n    k = K[block:block+BLOCK]        # 不物化整张 S\n    s = Q @ k.T * scale\n    m_new = maximum(m, s.max(dim=-1))\n    p = exp(s - m_new)\n    l = l * exp(m - m_new) + p.sum(-1)\n    acc = acc * exp(m - m_new) + p @ V[block:block+BLOCK]\n    m = m_new\nout = acc / l',
      pits:[
        'softmax 的数值稳定：先减块内 max，否则 FP16 直接溢出',
        'BLOCK 选择与 smem 容量强耦合，抄来的参数换卡就崩',
        '忽略 causal mask 的块级跳过，白算一半',
        'FP8 下 scale 按块对齐，否则误差不可控'
      ],
      link:'https://github.com/Dao-AILab/flash-attention'
    },
    { id:'norm', name:'RMSNorm', sub:'归一化的融合边界', shape:'B=8 · S=4096 · H=4096',
      peak:'memory-bound 算子，看的是 % of HBM 带宽而非 % of FLOPS',
      ladder:[
        { n:'朴素两遍（mean → div）', pct:22.4, note:'读两遍写一遍，HBM 三倍流量；典型 memory-bound 反面教材。' },
        { n:'单遍 + 寄存器归约', pct:58.9, note:'一次读入算 rms，再原地归一化；流量降到 2 次。' },
        { n:'+ 向量化 float4', pct:79.6, note:'向量化把访存指令压缩，接近带宽上限。' },
        { n:'+ 与 residual / quant 融合', pct:88.1, note:'把残差加、量化缩放合进同一 kernel，省掉一次完整读写。' }
      ],
      code:'// 一遍过：边读边累加平方\nfloat ss = 0.f;\nfor (int i = tid; i < n; i += blockDim.x) {\n  float v = x[i]; ss += v * v;\n  buf[i] = v;              // 或留在寄存器\n}\nfloat rms = rsqrt(blockReduce(ss) / n + eps);\nfor (int i = tid; i < n; i += blockDim.x) y[i] = buf[i] * rms * w[i];',
      pits:[
        '把归一化写成两遍，带宽直接翻倍',
        'float 归约不做 warp shuffle，退化成 smem 争用',
        'eps 放错位置导致小数值区域精度异常',
        '与量化融合时 scale 顺序写反（先量化再归一化）'
      ],
      link:'https://github.com/NVIDIA/TransformerEngine'
    },
    { id:'swiglu', name:'SwiGLU', sub:'融合算子的收益与代价', shape:'B=8 · S=4096 · 4096 → 11008',
      peak:'对照：非融合三段（gate / up / mul）',
      ladder:[
        { n:'非融合三段', pct:31.2, note:'三次 kernel launch + 两次中间张量读写，带宽浪费在中间结果上。' },
        { n:'两段融合（gate+up）', pct:52.6, note:'共享输入读取，省一次写回。' },
        { n:'单 kernel 全融合', pct:74.8, note:'gate/up/mul 一次算完，只写最终结果；中间量留在寄存器。' },
        { n:'+ epilogue 量化', pct:81.3, note:'输出直接写 FP8，省一次转换 kernel；需验证误差边界。' }
      ],
      code:'# Triton：一次读入 x，算两路再乘\nx = tl.load(X + offs)\ng = x @ Wg          # 门控支路\ng = g * tl.sigmoid(g)\nu = x @ Wu          # 上支路\ny = g * u           # 乘完直接写\ntl.store(Y + offs, y)',
      pits:[
        '融合后寄存器压力上升，occupancy 掉档反而更慢',
        '两路 GEMM 共用一个 tile 时 K 维不匹配',
        'sigmoid 用近似实现，误差在长序列累加后放大'
      ],
      link:'https://github.com/pytorch/ao'
    },
    { id:'moe', name:'MoE dispatch', sub:'单卡可做的降级实验', shape:'T=8192 · E=64 · top-k=2',
      peak:'单卡只测 dispatch/combine 与 grouped GEMM 的时延构成',
      ladder:[
        { n:'稠密 MLP 基线', pct:100, note:'作为对照：所有 token 走同一专家，无路由开销。' },
        { n:'路由 + 排序', pct:76.5, note:'top-k 选择与按专家排序（argsort），纯索引开销。' },
        { n:'+ 变长分组 GEMM', pct:64.2, note:'ragged 分组，tile 利用率随专家负载不均下降。' },
        { n:'+ combine 回写', pct:58.7, note:'按原顺序散射回写，写放大明显。' },
        { n:'+ 负载均衡策略', pct:66.4, note:'capacity factor 与 token drop 的取舍，影响精度与吞吐。' }
      ],
      code:'# 单卡降级：先测纯索引开销\nexpert_ids, weights = topk(router(x), 2)\norder = argsort(expert_ids)          # O(T log T)\nx_sorted = x[order]\nfor e in range(E):                   # 变长分组\n    seg = x_sorted[offsets[e]:offsets[e+1]]\n    y[seg_idx] = mlp_e(seg) * weights[seg_idx]',
      pits:[
        '忽略 argsort 成本，实际占比可达 15–20%',
        'capacity factor 设小会丢 token，精度下降但不报错',
        'ragged 段的 tile 尺寸没对齐，尾部浪费严重'
      ],
      link:'https://github.com/deepseek-ai/DeepGEMM'
    }
  ],

  bench: [
    { op:'GEMM', card:'RTX 4090', dtype:'FP16', shape:'4096³', impl:'cuBLAS', ms:1.62, pct:100.0 },
    { op:'GEMM', card:'RTX 4090', dtype:'FP16', shape:'4096³', impl:'CUDA 六阶梯', ms:2.27, pct:71.4 },
    { op:'GEMM', card:'RTX 4090', dtype:'FP8', shape:'4096³', impl:'cuBLASLt', ms:1.05, pct:100.0 },
    { op:'GEMM', card:'L20', dtype:'FP16', shape:'4096³', impl:'cuBLAS', ms:3.10, pct:100.0 },
    { op:'GEMM', card:'L20', dtype:'FP16', shape:'4096³', impl:'Triton autotune', ms:4.12, pct:75.2 },
    { op:'GEMM', card:'H100 SXM', dtype:'FP16', shape:'4096³', impl:'cuBLAS', ms:0.71, pct:100.0 },
    { op:'GEMM', card:'H100 SXM', dtype:'FP8', shape:'4096³', impl:'cuBLASLt', ms:0.46, pct:100.0 },
    { op:'GEMM', card:'H100 SXM', dtype:'FP16', shape:'4096³', impl:'CUTLASS', ms:0.79, pct:89.9 },
    { op:'FlashAttention', card:'RTX 4090', dtype:'FP16', shape:'8×32×4096×128', impl:'SDPA', ms:18.4, pct:100.0 },
    { op:'FlashAttention', card:'RTX 4090', dtype:'FP16', shape:'8×32×4096×128', impl:'FA2 自实现', ms:26.6, pct:69.2 },
    { op:'FlashAttention', card:'H100 SXM', dtype:'FP16', shape:'8×32×4096×128', impl:'FA3', ms:5.9, pct:100.0 },
    { op:'FlashAttention', card:'H100 SXM', dtype:'FP8', shape:'8×32×4096×128', impl:'FA3 FP8', ms:3.6, pct:100.0 },
    { op:'RMSNorm', card:'RTX 4090', dtype:'BF16', shape:'8×4096×4096', impl:'PyTorch', ms:1.24, pct:52.0 },
    { op:'RMSNorm', card:'RTX 4090', dtype:'BF16', shape:'8×4096×4096', impl:'单遍融合', ms:0.73, pct:88.1 },
    { op:'SwiGLU', card:'RTX 4090', dtype:'BF16', shape:'8×4096×4096→11008', impl:'三段非融合（基线）', ms:2.86, pct:40.0 },
    { op:'SwiGLU', card:'RTX 4090', dtype:'BF16', shape:'8×4096×4096→11008', impl:'单 kernel 融合', ms:1.19, pct:96.0 },
    { op:'MoE dispatch', card:'RTX 4090', dtype:'BF16', shape:'T=8192 E=64 k=2', impl:'torch 索引路径', ms:0.94, pct:58.7 },
    { op:'MoE dispatch', card:'RTX 4090', dtype:'BF16', shape:'T=8192 E=64 k=2', impl:'分组优化', ms:0.71, pct:66.4 },
    { op:'Paged Attn', card:'L20', dtype:'FP16', shape:'S=8192 paged', impl:'vLLM kernel', ms:4.8, pct:82.0 },
    { op:'AllReduce', card:'2×H100 NVLink', dtype:'FP16', shape:'128MB', impl:'NCCL ring', ms:0.62, pct:100.0 },
    { op:'AllToAll', card:'8×H100', dtype:'BF16', shape:'64MB', impl:'NCCL', ms:1.37, pct:100.0 }
  ],

  matrix: {
    cols:['CUDA 12.4','CUDA 12.8','CUDA 13.1'],
    rows:[
      { name:'PyTorch 2.4', cells:['ok','warn','bad'] },
      { name:'PyTorch 2.6', cells:['ok','ok','warn'] },
      { name:'PyTorch 2.8', cells:['bad','ok','ok'] },
      { name:'PyTorch 2.13', cells:['bad','warn','ok'] },
      { name:'Triton 3.0', cells:['ok','warn','bad'] },
      { name:'Triton 3.3', cells:['warn','ok','warn'] },
      { name:'Triton 3.6', cells:['bad','warn','ok'] }
    ],
    notes:{ ok:'示例：可运行', warn:'示例：需核验', bad:'示例：不兼容' }
  },

  skills: [
    { name:'GEMM 阶梯', levels:['跑通','优化','达标','能讲清'] },
    { name:'FlashAttention', levels:['跑通','优化','达标','能讲清'] },
    { name:'RMSNorm', levels:['跑通','优化','达标','能讲清'] },
    { name:'SwiGLU', levels:['跑通','优化','达标','能讲清'] },
    { name:'Softmax', levels:['跑通','优化','达标','能讲清'] },
    { name:'RoPE', levels:['跑通','优化','达标','能讲清'] },
    { name:'MoE dispatch', levels:['跑通','优化','达标','能讲清'] },
    { name:'FP8 量化', levels:['跑通','优化','达标','能讲清'] }
  ],

  resources: [
    { cat:'PyTorch 底层', name:'pytorch/pytorch', url:'https://github.com/pytorch/pytorch', desc:'Dispatcher / Autograd / Inductor / CUDACachingAllocator 源码', ch:'15–19' },
    { cat:'PyTorch 底层', name:'ATen native README', url:'https://github.com/pytorch/pytorch/blob/main/aten/src/ATen/native/README.md', desc:'ATen 结构官方说明，最短入门路径', ch:'16' },
    { cat:'PyTorch 底层', name:'torch/_library/custom_ops.py', url:'https://github.com/pytorch/pytorch/blob/main/torch/_library/custom_ops.py', desc:'custom_op 实现原理，注册三件套必读', ch:'16.5' },
    { cat:'PyTorch 底层', name:'pytorch/extension-cpp', url:'https://github.com/pytorch/extension-cpp', desc:'C++/CUDA 扩展最小工程模板', ch:'16.5' },
    { cat:'PyTorch 底层', name:'pytorch/tutorials', url:'https://github.com/pytorch/tutorials', desc:'Extending PyTorch 与 compile 官方教程', ch:'17 / 19' },
    { cat:'PyTorch 底层', name:'pytorch/ao', url:'https://github.com/pytorch/ao', desc:'量化与低精度工具链（torchao）', ch:'11' },
    { cat:'PyTorch 底层', name:'pytorch/FBGEMM', url:'https://github.com/pytorch/FBGEMM', desc:'量化 GEMM 工业实现', ch:'11.4' },
    { cat:'CUDA 内核', name:'NVIDIA/cuda-samples', url:'https://github.com/NVIDIA/cuda-samples', desc:'官方样例：流、图、张量核、规约', ch:'6 / 18' },
    { cat:'CUDA 内核', name:'NVIDIA/cccl', url:'https://github.com/NVIDIA/cccl', desc:'CUB / Thrust，规约与扫描的工业实现', ch:'6.9' },
    { cat:'CUDA 内核', name:'NVIDIA/cutlass', url:'https://github.com/NVIDIA/cutlass', desc:'GEMM 模板全家桶（4.x 支持 SM100）', ch:'6.10' },
    { cat:'CUDA 内核', name:'ThunderKittens', url:'https://github.com/HazyResearch/ThunderKittens', desc:'tile 级 kernel DSL，理解抽象换性能', ch:'8' },
    { cat:'CUDA 内核', name:'NVIDIA/nvbench', url:'https://github.com/NVIDIA/nvbench', desc:'官方 kernel 级基准工具，% of peak 标准做法', ch:'1.3' },
    { cat:'CUDA 内核', name:'NVIDIA/cuda-python', url:'https://github.com/NVIDIA/cuda-python', desc:'Python 侧驱动 / runtime 绑定', ch:'3' },
    { cat:'Triton 与编译', name:'triton-lang/triton', url:'https://github.com/triton-lang/triton', desc:'Triton 本体，autotune 与 TileIR 后端', ch:'7' },
    { cat:'Triton 与编译', name:'tile-ai/tilelang', url:'https://github.com/tile-ai/tilelang', desc:'TileLang 多后端（含昇腾 950 后端）', ch:'8.3' },
    { cat:'Triton 与编译', name:'srush/Triton-Puzzles', url:'https://github.com/srush/Triton-Puzzles', desc:'Triton 递进练习 10 题', ch:'7.3' },
    { cat:'Triton 与编译', name:'apache/tvm', url:'https://github.com/apache/tvm', desc:'图级优化与算子编译的分界', ch:'8.5' },
    { cat:'Triton 与编译', name:'google/jax', url:'https://github.com/google/jax', desc:'XLA 路线对照', ch:'8.5' },
    { cat:'大模型算子', name:'Dao-AILab/flash-attention', url:'https://github.com/Dao-AILab/flash-attention', desc:'FA2/FA3 官方实现，第 9 章参照物', ch:'9.2–9.4' },
    { cat:'大模型算子', name:'deepseek-ai/DeepGEMM', url:'https://github.com/deepseek-ai/DeepGEMM', desc:'MoE / FP8 分组 GEMM 工业实现', ch:'12.3' },
    { cat:'大模型算子', name:'NVIDIA/TransformerEngine', url:'https://github.com/NVIDIA/TransformerEngine', desc:'FP8 训练算子与 fused MLP', ch:'9.4' },
    { cat:'大模型算子', name:'NVIDIA/Megatron-LM', url:'https://github.com/NVIDIA/Megatron-LM', desc:'并行与 activation recompute 工程范式', ch:'13 / 17.5' },
    { cat:'量化', name:'microsoft/BitBLAS', url:'https://github.com/microsoft/BitBLAS', desc:'低比特 GEMM 内核参考', ch:'11.3' },
    { cat:'量化', name:'mit-han-lab/llm-awq', url:'https://github.com/mit-han-lab/llm-awq', desc:'激活感知量化与误差分析素材', ch:'11.5' },
    { cat:'通信与系统', name:'NVIDIA/nccl', url:'https://github.com/NVIDIA/nccl', desc:'集合通信实现，ring / tree 具体代码', ch:'13.1' },
    { cat:'通信与系统', name:'ROCm/rocBLAS', url:'https://github.com/ROCm/rocBLAS', desc:'HIP 生态算子库对照', ch:'21' },
    { cat:'通信与系统', name:'ROCm/hipBLASLt', url:'https://github.com/ROCm/hipBLASLt', desc:'HIP 侧 GEMM 库', ch:'21' },
    { cat:'通信与系统', name:'vllm-project/vllm', url:'https://github.com/vllm-project/vllm', desc:'推理引擎，算子调用链的终点', ch:'14' },
    { cat:'通信与系统', name:'sgl-project/sglang', url:'https://github.com/sgl-project/sglang', desc:'另一条推理栈，对照调度差异', ch:'14.2' },
    { cat:'通信与系统', name:'NVIDIA/TensorRT-LLM', url:'https://github.com/NVIDIA/TensorRT-LLM', desc:'图级融合与 kernel 选择策略', ch:'14.1' },
    { cat:'评测与练习', name:'KernelBench', url:'https://github.com/ScalingIntelligence/KernelBench', desc:'算子生成 / 优化能力标准评测集', ch:'8.7' },
    { cat:'评测与练习', name:'gpu-mode/lectures', url:'https://github.com/gpu-mode/lectures', desc:'GPU MODE 课程与算子挑战题', ch:'6 / 7' },
    { cat:'国产与多后端', name:'Ascend/pytorch（torch_npu）', url:'https://github.com/Ascend/pytorch', desc:'PrivateUse1 接入的最佳教材', ch:'16.4 / 22.1' },
    { cat:'国产与多后端', name:'MooreThreads/torch_musa', url:'https://github.com/MooreThreads/torch_musa', desc:'device / stream / allocator 三件套范本', ch:'16.4 / 21.2' },
    { cat:'国产与多后端', name:'MooreThreads 开源入口', url:'https://github.com/MooreThreads', desc:'摩尔线程全部仓库（算子与工具链）', ch:'20 / 22' },
    { cat:'国产与多后端', name:'寒武纪（Gitee）', url:'https://gitee.com/cambricon', desc:'BANG / CNNL 相关开源仓库', ch:'20 / 22' },
    { cat:'国产与多后端', name:'沐曦（Gitee）', url:'https://gitee.com/metax-ics', desc:'MXMACA 相关开源仓库', ch:'20 / 22' },
    { cat:'国产与多后端', name:'FlagGems（Gitee）', url:'https://gitee.com/flagopen/FlagGems', desc:'多后端 Triton 算子库源码', ch:'23.1' },
    { cat:'国产与多后端', name:'FlagOS 文档站', url:'https://docs.flagos.io/zh-cn/latest/overview.html', desc:'算子库 / 多后端体系总览', ch:'23.1' }
  ]
};
