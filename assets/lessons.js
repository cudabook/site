/* 每节的讲解、实践路径与验收标准；设备相关结论须在目标环境复测。 */
window.LESSONS = {
  '1.1': {
    body:'FLOP 是一次浮点运算的计数单位；矩阵乘法 C[M,N]=A[M,K]×B[K,N] 的乘加通常按 2MNK FLOPs 计（有的工具把 FMA 记作 1 条指令而非 2 FLOPs，比较前必须统一口径）。算术强度 AI=总 FLOPs/从指定内存层级传输的字节数，Roofline 上限为 min(峰值算力, AI×该层级带宽)；ridge point=峰值算力/峰值带宽。',
    practice:'分别为 FP32 GEMM 与 y[i]=a[i]+b[i] 估算 FLOPs 和最低读写字节，再测实际时间、有效 TFLOP/s 与 GB/s。标注你使用的是 HBM、L2 还是缓存命中后的流量口径；用 Nsight Compute 校验，而不是拿理论字节数直接当实测带宽。',
    check:'在同一张图标出两算子的 AI 与实测性能，画出带宽斜线和算力平台。只有性能落在某条上限附近且计数器支持时，才判为带宽或计算受限；否则继续排查 launch、占用率、依赖链和同步。'
  },
  '1.2': {
    body:'延迟是一次工作从提交到完成的时间；吞吐是单位时间完成的工作量，两者受批量和并发影响，不能互换。占用率常指活跃 warp 数相对硬件可驻留上限的比例，不等于执行单元利用率；% of peak 必须注明是哪种精度、稀疏口径、理论峰值和测量分母。',
    practice:'对一个算子分别报告单次延迟、固定时间窗吞吐、活跃 warp/理论上限、实际 FLOP/s 与目标峰值之比。明确设备型号、时钟、精度、shape、batch、功耗状态及是否启用稀疏。',
    check:'让读者可以从报告复算指标；不要用高 occupancy 直接宣称快，也不要把不同卡、不同精度或不同峰值定义的百分比横向比较。'
  },
  '1.3': {
    body:'GPU 工作异步提交，主机端计时常只量到 launch；可靠微基准须先预热上下文、编译与缓存，再在正确 stream 上用 CUDA Event 或同步后的主机时钟计时。重复采样并报告中位数、分位数和离散程度；避免把首次编译、分配和稳定态执行混在一起。',
    practice:'固定 GPU、驱动、框架、编译选项、输入与随机种子；预热后重复运行多轮，区分冷启动和热态。对小 kernel 用重复执行或 CUDA Graph 降低计时分辨率误差，同时报告是否把捕获/回放成本计入。',
    check:'扫描代表性 shape，而非只测一个点；记录原始样本、中心值、P95 与环境。检查 GPU 温度/时钟、并发进程、同步位置和计时器单位，确保结果可复现。'
  },
  '1.4': {
    body:'端到端时间包含数据准备、调度、多个 kernel、同步、通信与框架开销；单算子微基准只回答受控条件下该算子的局部表现。Amdahl 定律指出，加速占总时间比例为 f 的部分，整体加速上限为 1/((1−f)+f/s)，因此先定位真实热点。',
    practice:'用 Nsight Systems 或框架 profiler 取得完整时间线，按 CPU、GPU kernel、memcpy、同步、通信归类；再对热点做隔离微基准，并保持真实 shape、layout 与调用频率。',
    check:'优化前后同时给出总时延和关键路径占比。若单算子更快而端到端不变，说明该项不是瓶颈或收益被额外开销抵消；不得把单 kernel 的比例直接当服务提速。'
  },
  '1.5': {
    body:'单位 token 成本取决于有效吞吐、设备租用/折旧、利用率、功耗、服务冗余和输入输出长度分布。粗略成本/token=周期内总成本/周期内有效生成 token；每百万 token 成本将其乘 10⁶。模型吞吐须用实际质量、延迟 SLO 与并发条件计算。',
    practice:'建立同口径基线：设备小时成本、有效 tokens/s、平均输入输出长度、利用率、失败重试与闲置比例。按日/年累加节省额，减去研发、迁移、运维成本，并对利用率和流量做敏感性分析。',
    check:'给出假设、币种、账期和上下界，区分理论峰值与真实服务吞吐。只有在质量和 P95/P99 延迟满足同一 SLO 时，才把性能提升计入 ROI。'
  },
  '2.1': {
    body:'SM 是执行资源与调度单元；线程按 warp（NVIDIA 通常为 32 线程）成组执行，CTA/block 是程序声明的协作与资源分配单位。SM 可驻留多个 CTA/warp，受寄存器、共享内存、线程数及架构上限共同约束；调度器从可运行 warp 中挑选发射。',
    practice:'从 kernel 的 grid、block、寄存器/线程和共享内存需求出发，计算每 SM 可驻留 CTA 上限，并用 Nsight Compute 的 occupancy 与 stall 指标验证。将资源占用与实际并发量分开看。',
    check:'解释一个 warp 为什么停顿、另一个 warp 是否可切换执行；不要把 CTA 等同于硬件 SM，也不要认为提升驻留 warp 必然提升吞吐。'
  },
  '2.2': {
    body:'线程私有寄存器最快但容量有限；共享内存由 CTA 显式管理，适于块内复用；L1/L2 是缓存，HBM 容量大但延迟高。各层峰值带宽、缓存策略和物理实现随架构而变，延迟隐藏依靠并发而非单次访问变快。',
    practice:'用同一读写 kernel 分别构造寄存器复用、共享内存复用、L2 命中与大工作集 HBM 流量，测延迟和带宽。结合硬件文档、Nsight 指标确认命中层级，不要仅凭数组大小推断数据一定在某级缓存。',
    check:'画出数据在哪一级产生、复用与回写，并列出每次迭代的字节流量。若实测与模型不符，检查缓存命中、写分配、压缩、预取及并发访问。'
  },
  '2.3': {
    body:'合并访问要求同一 warp 的地址尽量落在少量对齐内存事务中；共享内存 bank 冲突会使多个线程对同一 bank 的不同地址访问串行化（广播例外）。Occupancy 由资源分配决定，可隐藏延迟，但过多线程或寄存器削减也可能降低每线程效率。',
    practice:'对连续、跨步、转置访问分别计算 warp 地址分布，测 global transaction；对共享内存二维 tile 改变 padding/访问方向，测 bank conflict。然后逐步改变 block 和寄存器预算，记录吞吐而非只看 occupancy。',
    check:'建立「布局→事务/冲突→stall→性能」的因果证据。避免把非合并访问归因于低 occupancy，或把 padding 当成所有 bank conflict 的通用修复。'
  },
  '2.4': {
    body:'MMA 把小矩阵块的乘加交给 Tensor Core；输入类型、累加类型、M/N/K tile、warp 分工及布局必须匹配硬件指令要求。累加通常需要比输入更高精度；不同代际支持的指令形状与数据格式不同，应以目标架构文档和编译产物为准。',
    practice:'先用 CUTLASS/CuTe 或官方样例跑通一个 MMA tile，明确 A/B fragment 的布局、K 分片和 accumulator 分配；检查生成的 PTX/SASS 是否真正使用矩阵指令，再用误差测试验证累加策略。',
    check:'能从线程到 fragment 再到输出 tile 追踪数据映射，解释边界 mask、对齐与 K 尾块。仅看到源代码中调用矩阵 API 不能证明机器码使用了预期 Tensor Core 指令。'
  },
  '2.5': {
    body:'异步流水把全局到共享内存的数据搬运与计算重叠。cp.async 是特定架构上的异步拷贝机制；TMA 提供面向多维 tensor 的传输能力；warp specialization 将生产者和消费者角色分配给不同 warp。它们的可用性、同步原语和限制依架构/工具链而异。',
    practice:'以分块 GEMM 为例，先实现同步单缓冲，再引入两个共享内存缓冲区；为每个缓冲建立明确的生产完成与消费完成同步，最后用时间线和 stall 指标验证重叠。',
    check:'证明缓冲区不会在消费者读完前被覆盖，且生产者不会漏通知。若搬运和计算未重叠或同步开销更大，退回较简单流水并测算 tile、共享内存和驻留 CTA 的权衡。'
  },
  '2.6': {
    body:'SM90（Hopper）、SM100（Blackwell）及 SM120 等目标的执行能力、MMA、异步传输和资源模型并不相同；tcgen05 是面向特定 Blackwell 代际的新 Tensor Core 操作族，不能当作跨代通用指令。block-scaled 格式以块为单位携带尺度，减少低精度表示误差，但带来尺度布局和转换成本。',
    practice:'按设备 compute capability、CUDA Toolkit、编译器和库版本核对功能矩阵；分别编译目标架构并查看生成代码。对 block-scaled 算子同时测尺度计算/加载、主乘法、误差和端到端时间。',
    check:'将任何架构结论标注适用 SKU、工具链版本和官方文档出处。禁止用一个 SM 编号推断产品带宽、峰值或所有 SKU 都支持同一特性。'
  },
  '2.7': {
    body:'多卡训练与推理的拓扑包含 GPU 内部互联、NVLink/NVSwitch、PCIe、主机 NUMA 和网络 fabric；路径带宽、跳数、共享上行链路及拥塞决定通信代价。Scale-up 与 scale-out 是物理拓扑层面的区别，不能仅凭卡数估算。',
    practice:'用 nvidia-smi topo -m、设备拓扑工具和 NCCL 测试确认实际链路；分别测单向/双向带宽、消息大小曲线及目标集合通信，区分链路峰值与端到端有效带宽。',
    check:'把 rank 映射、节点/交换结构、消息字节与算法写清楚。小消息常受启动延迟影响，大消息才更接近带宽上限；不得用厂商链路标称值代替应用实测。'
  },
  '3.1': {
    body:'CUDA Runtime 提供更高层的设备、内存、流和 kernel 启动接口；Driver API 暴露 context、module、function 等更显式控制。Runtime 通常建立在 Driver 之上并可惰性初始化；两者可互操作，但 context、模块加载与句柄生命周期需一致管理。',
    practice:'分别写一个 Runtime 版本和 Driver 版本的最小向量加法，追踪初始化、分配、module 加载、启动与释放路径。检查返回码，并记录首次调用和后续调用的差异。',
    check:'能解释隐式初始化、主上下文与显式 context 的关系，并为每个资源定义所有者和销毁顺序。不要把 Runtime API 当作独立于驱动的另一套硬件栈。'
  },
  '3.2': {
    body:'CUDA 初始化后，进程持有驱动 context、线程状态和运行时锁等资源；fork 会复制用户态内存，却不会安全复制驱动内部状态，因此子进程继续使用继承的 CUDA 状态可能死锁或报错。通常采用 spawn/exec 后在子进程内初始化设备。',
    practice:'在独立测试程序中对比「父进程先初始化再 fork」与「spawn 子进程后初始化」，同时记录 CUDA 初始化时机和退出行为。框架 DataLoader 的多进程设置也应单独验证。',
    check:'确认每个工作进程独立完成 CUDA 初始化和资源释放；不要用清理缓存或重试掩盖 fork 后的不确定状态。需按目标平台和框架文档选择进程启动方式。'
  },
  '3.3': {
    body:'同一 stream 中的操作按序执行；不同 stream 可并发但没有默认的全局顺序，必须通过 event、wait 或显式依赖建立先后关系。主机 API 返回通常表示任务已入队，不代表 GPU 已完成；同步点可能来自显式同步、数据拷贝、默认流交互或框架行为。',
    practice:'构造两个 stream 的生产-消费例子：记录 event、让消费者 stream 等待，再比较无依赖与有依赖结果。用 Nsight Systems 查找设备空洞和意外同步。',
    check:'每个跨 stream 数据依赖都有明确 happens-before 边，且 host 读回发生在完成之后。记录默认流模式和相关库调用语义，避免依赖未声明的隐式同步。'
  },
  '3.4': {
    body:'设备分配可能涉及驱动调用、页映射、同步或池管理，频繁 cudaMalloc/cudaFree 会把分配成本放入热路径。异步分配/内存池可复用块并减少同步，但生命周期受 stream 顺序约束；缓存分配器的 reserved 与实际活跃分配也不同。',
    practice:'分别测重复分配释放、预分配复用和内存池路径，观察首轮/稳态延迟及峰值 reserved。对异步分配记录使用该指针的 stream，并用正确事件/依赖声明释放时机。',
    check:'将分配、初始化、kernel 和释放分段计时，确定热点是否来自 allocator。不得因 reserved 高于 allocated 就认定泄漏；检查碎片、池策略和所有 stream 的生命周期。'
  },
  '3.5': {
    body:'CPU 墙钟若没有同步通常测到的是提交时间；事件计时记录设备时间线上的两个点，适合测 stream 内工作；Nsight Systems 适合定位端到端排队和同步。事件分辨率、时钟变化、并发任务和首次初始化都会影响结果。',
    practice:'对同一工作负载分别使用 CUDA Event、同步墙钟与 profiler 时间线测量；以预热后的多轮样本比较，避免在每个 kernel 前后同步而改变被测行为。',
    check:'说明计时范围是否含 launch、拷贝、图回放和同步。结果差异应能由时间线解释，而不是挑选最小值作为「真实」运行时间。'
  },
  '3.6': {
    body:'许多 CUDA API 返回错误码；异步 kernel 错误可能在后续同步或 API 调用处才暴露。某些执行错误会使当前 context 进入不可继续正常工作的状态（常称 sticky error），随后调用失败并不一定是新的独立故障。',
    practice:'每个 API 检查返回值，kernel launch 后检查启动错误，并在诊断阶段用同步点定位异步错误的来源。记录首个错误、设备日志和最小复现，而不是只看最后一次失败。',
    check:'错误报告包含发生阶段、错误码、设备与复现条件；确认 context 是否需要销毁重建。不要吞掉错误后继续运行或把后续连锁错误归因到无关代码。'
  },
  '3.7': {
    body:'MUSA、CANN/Ascend、MXMACA、BIRENSUPA 等栈在设备抽象、stream/event、内存模型、编译器和错误语义上有各自实现；名字相似不保证语义等同。版本、硬件型号、驱动和框架插件共同决定可用 API。',
    practice:'选定目标设备，只从厂商当前官方文档和公开示例建立 Runtime/Driver、流、事件、分配、同步、错误的映射表；编译并运行最小异步拷贝和 kernel 测试。',
    check:'每条映射都带文档版本、适用设备及实测状态。不能仅从 CUDA 名称推断行为，也不要把某一厂商/版本的结果推广到所有国产后端。'
  },
  '4.1': {
    body:'.cu 经前端解析和优化进入中间表示，nvcc 通常产出 PTX（虚拟指令）和/或目标 cubin；驱动可对 PTX 做 JIT，SASS 是具体目标 GPU 的机器指令。实际路径取决于编译选项、工具链和加载对象，不是所有构建都以同一方式经过 PTX。',
    practice:'分别保存编译日志、PTX、cubin 和反汇编；用 cuobjdump/nvdisasm 检查目标架构和代码段。对关键 kernel 比较 PTX 与 SASS 中的加载、访存、分支和矩阵指令。',
    check:'能说明看到的是虚拟 ISA 还是特定架构机器码，并追溯编译命令。仅凭 PTX 推断最终发射行为不够，需确认实际加载的 cubin/JIT 产物。'
  },
  '4.2': {
    body:'编译目标选项决定生成哪些架构 cubin，以及是否嵌入可供 JIT 的 PTX。只包含不兼容目标代码、运行设备不支持该 cubin 且无可用 PTX，可能触发 no kernel image；新旧工具链也可能不认识目标架构。',
    practice:'用 nvcc 的 -gencode 为部署设备生成覆盖策略，检查 fatbinary 包含内容；在目标机器验证加载与启动。发布时记录最低驱动、Toolkit 和 GPU 架构要求。',
    check:'在每种目标架构上实际加载测试，而非只在构建机编译成功。区分「编译器不支持架构」「镜像缺少兼容代码」和「驱动不支持 PTX/JIT」三类问题。'
  },
  '4.3': {
    body:'PTX 可帮助检查全局/共享/局部访存、寄存器声明、谓词、分支、barrier 和矩阵操作；ptxas 报告的寄存器数、静态共享内存和 spill 可估算资源压力。最终驻留量还受动态共享内存、分配粒度和具体 SM 上限影响。',
    practice:'用 -Xptxas=-v 获取资源报告，再用 occupancy API 或 Nsight Compute 对照实际驻留 CTA/warp。改变 tile 或寄存器上限时观察 spill、局部内存流量和性能。',
    check:'能从资源用量解释 occupancy 上限，并验证限制来自寄存器、共享内存还是线程数。不要将 local memory 一概视为片上高速存储；spill 通常会增加显存层次访问。'
  },
  '4.4': {
    body:'SASS 反映特定 SM 的机器指令、依赖和控制流，可观察加载/存储、同步、发射的 MMA/Tensor Core 指令以及指令数量变化。指令助记符和调度规则随架构变更，单看反汇编也不能完整推断动态执行与瓶颈。',
    practice:'定位热点 kernel 的 SASS，结合源代码行映射、Nsight Compute 指令统计和 stall 原因分析。验证编译器是否消除了冗余加载、是否产生预期矩阵指令及是否出现 spill。',
    check:'每个「指令导致慢」的判断都由动态计数或性能计数器支撑。不要按静态指令数简单比较不同架构，也不要依赖未公开指令细节作为可移植接口。'
  },
  '4.5': {
    body:'Tile 级 IR 把计算表达为块、布局、数据流和同步，减少开发者直接管理线程索引与指令的负担；CuTe 用类型/布局描述线程到数据的映射，TileLang 等 DSL 则表达 tile 和流水。抽象仍需映射到硬件资源，并不自动保证高性能。',
    practice:'用同一小 GEMM 描述逻辑 tile、线程布局、共享内存阶段和 MMA 分工；检查 IR lowering 结果及机器码，对照手写 CUDA 或 CUTLASS 基线。',
    check:'能指出抽象隐藏了哪些映射细节、仍暴露哪些调优旋钮。性能差距要归因到布局、同步、资源和指令，而不是归因于「DSL 开销」这一笼统说法。'
  },
  '4.6': {
    body:'BRCC、TopsCC、MagicMind、CANN 等名称涉及不同层次：编译器、图优化/部署工具链或平台软件栈，不应并列视为同一种编译器。支持语言、IR、目标设备和可用算子随版本变化，必须以厂商文档界定产品边界。',
    practice:'选定具体后端版本，追踪源代码/图到 IR、目标代码、运行时加载的完整路径；记录编译器选项、目标芯片和错误诊断，并运行可复现的最小算子。',
    check:'对照官方版本说明和实际产物说明工具链能力；避免使用未经验证的品牌名、功能清单或性能数字作为跨厂商结论。'
  },
  '5.1': {
    body:'BLAS 覆盖向量/矩阵基础操作，DNN 库提供卷积、归一化等领域算子，融合库将多个算子或 epilogue 合并以减少中间读写和启动。高层框架可能通过多个库、启发式和专用 kernel 分派同一算子。',
    practice:'针对一个模型热点跟踪框架调用、分派结果、库函数和实际 kernel；比较直接库调用、框架默认和融合实现时保持 dtype、layout、workspace 与算法设置相同。',
    check:'清楚区分 API 名称、选中的算法和最终 kernel。库覆盖面广通常优于手写，但基准必须包含真实 shape、临时内存和转换成本。'
  },
  '5.2': {
    body:'库调用的总成本可能包含布局转换、临时 workspace、算法搜索、同步、分配和首次初始化；启发式会依据设备、shape、精度及约束选择算法。接口层的「异步」不代表整个调用链没有隐式同步。',
    practice:'用 profiler 拆分调用前后的转换 kernel、memcpy、分配和主算子；固定 workspace 与算法选择，比较首次调用和稳态，并确认是否使用 benchmark/autotune 模式。',
    check:'汇报完整调用路径而非只计库内核。遇到库比自写版本慢，先查布局、算法、workspace 和同步，再决定是否需要替换。'
  },
  '5.3': {
    body:'NCCL 提供 AllReduce、Broadcast、ReduceScatter、AllGather、AllToAll 等集合通信 API；ring 将数据分块沿环传递，tree 通过树形阶段降低部分场景的步数。实际算法选择受消息大小、拓扑、rank 数、协议和 NCCL 版本影响。',
    practice:'用 nccl-tests 测目标节点、rank 映射及消息大小范围；分别记录总时间、算法带宽和 bus bandwidth 的定义，并从日志确认算法/协议选择。',
    check:'能按所选 collective 推导每 rank 发送/接收字节及阶段数。不要只凭通信原语名称假设一定走 ring 或 tree；也不要把 NCCL 带宽定义混为一谈。'
  },
  '5.4': {
    body:'MoE 的 Expert Parallel（EP）通常先按路由将 token dispatch 到专家所在 rank，执行分组 GEMM，再 combine 回源 rank。总时延由路由、打包、AllToAll、专家负载不均、GEMM 与回传共同构成；通信与计算能否重叠取决于分块、资源和依赖。',
    practice:'采集每阶段耗时与各专家 token 数，先建立通信/计算分段基线，再改变 token 分块、专家放置和 overlap。比较包含同步与数据重排的端到端路径。',
    check:'证明重叠时两阶段确有时间线并行且无数据竞态。以负载分布和真实拓扑报告结果，不能只展示某个专家 GEMM 的峰值。'
  },
  '5.5': {
    body:'muBLAS、CNNL、MXNN、TopsAten、ATB 等属于各自生态中的数学库、算子库或框架适配层，命名和职责并不完全对应。版本支持的设备、dtype、layout 和算子集合需到各厂商/项目官方仓库核验。',
    practice:'对目标算子查询 API 文档、最小示例、支持矩阵与许可证；用目标设备运行精度和性能测试，记录库版本、依赖栈与回退路径。',
    check:'把「可安装」「可调用」「目标 shape 有高效实现」分开验收。仓库或接口存在，不等于生产环境已支持该算子或达到预期性能。'
  },
  '6.1': {
    body:'GPU 编程从显式线程块、warp 与内存协作，逐步发展出库、编译器和 tile DSL 等更高抽象。抽象层级变化的是表达方式与控制面，不会消除并行映射、数据移动、同步和资源约束。',
    practice:'用同一向量加法或 GEMM 对比 CUDA C、库调用和 Triton/DSL：记录开发工作量、可移植性、机器码、性能及调试难度。',
    check:'能说明为何某任务适合该抽象，并指出其边界。学习历史时区分公开 API、编程模型和硬件微架构，避免把时间线简化为线性替代。'
  },
  '6.2': {
    body:'浮点运算吞吐由执行管线和数据精度决定；索引、比较、地址计算、转换、分支也占指令与发射资源，却不计入 FLOPs。算术密集度低的 kernel 可能受带宽限制，高 FLOP 数也可能因依赖或低并行度达不到峰值。',
    practice:'分别统计浮点运算、整数/地址操作、访存字节与分支；估算 Roofline 上限，再用 Nsight Compute 查看指令吞吐、带宽和 stall。',
    check:'能解释高 FLOP/s 不是唯一目标，且将指标与实际热点联系。避免把逻辑指令折算成浮点工作量或只用峰值 FLOPs 判断优化方向。'
  },
  '6.3': {
    body:'数据并行让多个线程处理不同数据；任务并行让独立子任务并发；指令级并行利用无依赖指令同时发射。它们分别受数据划分、任务粒度、指令依赖及资源竞争制约，往往需要组合。',
    practice:'把一个算子画成依赖图，标出可并行的元素、tile、warp 和独立操作；检查并行粒度是否足够、同步是否必要以及额外调度成本。',
    check:'说明并行性来自哪里以及受何种依赖限制。若增加线程后变慢，检查资源争用、串行段、同步和内存带宽，而非盲目增大 grid。'
  },
  '6.4': {
    body:'CUDA kernel 是设备端并行函数；host 代码配置 grid/block 并提交到 stream。launch 通常异步返回，指针、维度、对齐和生命周期由调用者保证；错误需要分别检查 launch 阶段和后续执行阶段。',
    practice:'写一个带边界 mask 的 SAXPY kernel，验证空输入、非整 block 长度和多 stream 调用。为每个指针说明分配位置、可见性和释放时机。',
    check:'使用 cudaGetLastError 检查启动配置错误，并在诊断路径同步定位执行错误；不假定 host 返回时输出已经完成。'
  },
  '6.5': {
    body:'grid/block 的维度是程序员定义的逻辑坐标；线性索引可用 x + y*width + z*width*height 展开，但张量地址还需乘以各维 stride。tile 尾部要做边界判断，维度乘法须防止整数溢出。',
    practice:'分别实现一维向量和二维转置的索引映射；用非方形、非连续 stride 与尾块尺寸验证地址，开启 sanitizer 查越界。',
    check:'能从逻辑坐标推导实际地址，并证明每个输出只写一次。避免默认输入连续或 block/grid 维度始终小于硬件上限。'
  },
  '6.6': {
    body:'Occupancy 是资源约束下的驻留 warp 比例；寄存器使用量影响每 SM 可同时驻留线程，寄存器溢出会产生 local-memory 流量。warp 分歧使同一执行路径分批执行，但影响大小取决于分支与数据分布。',
    practice:'逐项改变 tile、block 大小和寄存器预算，记录 spill、活跃 warp、分支效率及目标吞吐；用 Nsight Compute 的 stall 分类找出等待来源。',
    check:'优化目标是缩短关键路径并提高有效吞吐，不是最大化 occupancy。给出资源指标和性能的对应证据，说明改变后是否引入 spill 或更长依赖链。'
  },
  '6.7': {
    body:'对齐有利于向量化和减少事务；padding 可改变行起始地址并规避部分 bank conflict，但增加空间或尾部开销。AoS 将对象字段交错，SoA 将同一字段连续存储；哪种更合适取决于 warp 的访问模式。',
    practice:'为结构体数组和字段数组分别推导一个 warp 的字节地址，测吞吐；比较对齐、行跨度、padding 前后 transaction 与额外字节。',
    check:'根据消费者访问模式选择 layout，而非抽象偏好。处理未对齐首尾、非连续 stride 和向量化边界，不假设编译器会自动消除所有布局成本。'
  },
  '6.8': {
    body:'__syncthreads 是 CTA 内的块级屏障；warp shuffle 在 warp 内交换值但需满足活动线程与掩码语义；Cooperative Groups 提供分组抽象，cluster 能力则依架构扩展协作范围。屏障只能协调其定义范围内的参与线程。',
    practice:'分别实现 warp 归约、CTA 归约及跨 CTA 分阶段归约，明确每个同步点覆盖的线程集合和共享数据生命周期；用 race checker 验证。',
    check:'证明屏障前后所有生产者与消费者都参与正确同步。不得用块级屏障同步不同 CTA，也不得让条件分支造成只有部分线程进入必需屏障。'
  },
  '6.9': {
    body:'常见规约路径包括原子累加、warp shuffle、共享内存树形规约、分层多 kernel 规约和 cooperative launch；扫描则需保存前缀状态。它们在精度、确定性、临时空间、启动开销及并行度上各有取舍。',
    practice:'对 sum/min/max 实现 warp、CTA 和两阶段版本，处理非整 warp 与尾块；比较误差、确定性、临时空间和小/大输入延迟。',
    check:'边界、NaN、空输入和溢出语义与参考实现一致。报告是否采用原子及其非确定性，不以单一尺寸的胜者代表所有输入。'
  },
  '6.10': {
    body:'Naive GEMM 对每个输出重复读取输入；分块提高数据复用；共享内存 staging 降低全局流量；双缓冲尝试搬运计算重叠；向量化减少指令；cluster 可在受支持设备上跨 CTA 共享数据。每一步都可能受 tile、资源或并行度限制。',
    practice:'固定 shape/dtype 建立逐级实现，保存每级时间、HBM/L2 流量、寄存器、共享内存和 occupancy。改变 M/N/K tile、stage 数及边界策略，保证参考结果和精度一致。',
    check:'用每级实测解释收益或退化，附设备与构建信息。没有实测环境时只展示计算方法，不把示例百分比或阶梯值声称为可复现性能结论。'
  },
  '6.11': {
    body:'Nsight Systems 展示 CPU/GPU 时间线、launch、同步与通信；Nsight Compute 聚焦 kernel 的资源、访存、指令与 stall。指标名称和可用性随架构/工具版本变化，采集多个 section 也可能重放 kernel。',
    practice:'先用 Systems 找关键路径和热点，再对少数热点用 Compute 分析；从基础指标逐步扩展，保留命令行、工具版本、采集配置和原始报告。',
    check:'每个性能假设至少对应一个可观测指标，并排除 profiling 开销或重放影响。不要把单个 utilization 百分比当作完整瓶颈分析。'
  },
  '6.12': {
    body:'FP32 输入/累加、TF32、FP16、BF16 的有效位数、指数范围和舍入特性不同；矩阵乘法可能以低精度乘法配高精度累加。误差会随归约长度、条件数和后续非线性传播，不能只看单元素平均差。',
    practice:'针对目标算子比较 dtype、累加方式、舍入与溢出；计算最大绝对/相对误差、RMSE 和分位数，并在模型层做回归。固定参考精度和容差。',
    check:'报告格式、累加类型、舍入模式、误差分布及任务质量指标。不要将 BF16 与 FP16 简化成「谁精度更高」而忽略指数范围和任务条件。'
  },
  '6.13': {
    body:'常见反模式包括：只改 block 大小、忽略 launch 开销、重复读数据、过度融合、过大 tile、资源超限、未经验证的 fast-math、错误同步、计时未同步、忽略 layout、只测单一 shape 和用峰值替代实测。',
    practice:'每次改动先写瓶颈假设、预期可观测变化与回退条件；运行正确性、sanitizer 和多 shape 基准，将结果与版本控制绑定。',
    check:'优化报告能指出被证伪的假设和未采用方案。若性能下降，保留原始基线并检查寄存器、spill、launch 数、流量及噪声，而非累加无解释的微调。'
  },
  '7.1': {
    body:'Triton 程序通常以 program instance 处理一个或多个逻辑 block；tl.arange 构造向量索引，tl.load/store 的 mask 处理尾部边界，指针运算与 layout 决定元素映射到线程。编译器根据 tile、num_warps 等参数生成具体 GPU 代码。',
    practice:'写一个非 2 次幂长度的向量 kernel，显式 mask，检查越界与不同 num_warps 的编译结果；查看编译器生成的 TTGIR/PTX 或可用 IR。',
    check:'确认逻辑 block 和硬件 CTA/warp 的关系是编译映射而非一一固定。所有越界读写均由掩码或合法边界保证，不能依赖分配区恰好更大。'
  },
  '7.2': {
    body:'向量加法是带宽受限基准：每元素至少读取两个输入并写一个输出，dtype 为 4 字节时理想数据流量约 12 字节/元素，尚未计缓存、事务和写策略。融合相邻逐元素操作可省中间张量读写与 launch。',
    practice:'实现 masked add，扫不同长度和 stride，测有效 GB/s；再将两个逐元素操作融合，比较总流量、launch 数和端到端时延。',
    check:'以同一设备可达到的带宽基准解释性能；小张量需考虑 launch 占比。验证非整 block 尾部、别名和输入输出重叠语义。'
  },
  '7.3': {
    body:'Triton Puzzles 通过布局、规约、广播、转置和矩阵乘法练习，帮助理解逻辑元素如何映射到线程与 warp。做题重点不是记 API，而是能从 layout 推出每个线程持有的数据和通信需求。',
    practice:'每题先画出 tensor shape、线程布局与数据所有权，再预测需要 shuffle、共享内存还是无通信；运行参考测试，保存失败用例和正确性推导。',
    check:'完成后能解释布局变换成本与规约跨 warp 的同步路径，并将同一推理用于新 shape。固定题目数量不是能力证明，需额外覆盖尾块和非连续输入。'
  },
  '7.4': {
    body:'行 softmax 可按行读取、求最大值 m、计算 exp(x−m)、求和后归一化；融合可避免写出中间最大值/指数。长行的在线 softmax 可分块递推最大值和归一化和，但需同时更新加权值才能用于 Attention。',
    practice:'实现多行、多长度 softmax，比较两遍、单 CTA 融合和分块路径；覆盖极大/极小值、NaN、mask 与宽度非 2 次幂。评估误差和带宽。',
    check:'每行输出有限且和接近 1（按精度容差），masked 元素行为符合定义。明确在线递推保存的状态，不把它与普通分块后分别归一化混淆。'
  },
  '7.5': {
    body:'Triton GEMM 以 tile 定义 M/N/K 分块，利用 tl.dot 和编译器 lowering 生成矩阵指令；autotune 可搜索 tile、warp 数、stage 等配置，但编译/搜索时间、缓存键和 shape 覆盖都需管理。',
    practice:'从正确的边界处理和 dtype 开始，先对一个固定 shape 运行，然后设定受限搜索空间做 autotune；按 M/N/K、对齐和尾块类别测性能。',
    check:'报告搜索空间、预热与编译是否计入，以及不同 shape 的最佳配置。验证 autotune 结果没有因输入数据、缓存或测量噪声而错误选型。'
  },
  '7.6': {
    body:'LayerNorm 使用均值与方差，RMSNorm 使用平方均值；两者通常需行级归约，再对元素缩放并应用权重。融合能省中间读写，但长行可能带来寄存器压力，且累加稳定性影响误差。',
    practice:'实现 row-wise reduction，比较 Welford/两阶段统计与平方和路径，结合权重和残差融合；测试短行、长行、非对齐宽度以及小方差输入。',
    check:'与框架参考实现逐元素比较并在目标模型验证；明确 epsilon 的位置、累加类型、非连续 stride 和融合后的资源使用。'
  },
  '7.7': {
    body:'torch.compile 面向 PyTorch 图捕获、图级变换与后端代码生成；Triton 是编写 GPU kernel 的语言/编译器，也可被 Inductor 等后端调用。前者管更大范围的图和调度，后者表达具体并行 kernel，职责有交叠但不等同。',
    practice:'分别将纯 PyTorch 函数编译、调用自定义 Triton kernel，再把它接入 compile 流程；检查 graph break、生成代码、编译缓存与实际调用时间。',
    check:'区分捕获/编译成本与稳态执行，说明图融合和 kernel 定制分别解决什么问题。API 与兼容行为随 PyTorch/Triton 版本变化，记录测试版本。'
  },
  '7.8': {
    body:'SwiGLU 常见形式为 SiLU(XW_gate) ⊙ (XW_up)，两路 GEMM 后逐元素门控与相乘。将 activation/乘法融合进 GEMM epilogue 可减少中间张量，但两路权重矩阵乘法仍是主要计算，布局和精度须与参考定义一致。',
    practice:'先实现两路 GEMM 加独立激活，再融合可合法融合的阶段；检查权重转置、bias、激活公式和输出布局。比较端到端时间、HBM 流量、寄存器和数值误差。',
    check:'确保不是把两次独立 GEMM 错误描述成一个普通逐元素 kernel；融合收益按真实调用链衡量。使用框架参考测试并覆盖不同 hidden/intermediate 维度。'
  },
  '7.9': {
    body:'Triton 在规则 tile、融合和常见矩阵模式上能用较短代码表达并获得良好性能；CUDA 更适合精确控制指令、复杂同步、特殊布局或新硬件原语。胜负取决于编译器版本、shape、架构、维护成本和测量口径。',
    practice:'选同一算子同一语义实现两版，统一 dtype、layout、启动方式和测试集；查看生成代码并测多个尺寸及冷/热态。',
    check:'以性能分布、开发维护成本和后端限制给出决策，不宣布某语言普遍更快。解释差异具体来自代码生成、同步或资源，而不只给单个百分比。'
  },
  '7.10': {
    body:'考虑回退 CUDA 的典型情形：依赖 Triton 尚不暴露的架构指令/同步能力；编译器无法表达目标布局或异步流水；动态控制流/特殊 ABI 需要精确控制；目标环境不支持该 Triton 后端或版本。',
    practice:'先构造最小 Triton 复现并检查编译错误/机器码，再用 CUDA 原型确认缺口；记录回退边界和受影响的设备/版本，保留可比较的参考实现。',
    check:'只有在能力缺口或实测瓶颈明确且维护成本可接受时回退。若问题来自 tile 选择、shape 特化或编译配置，先修配置而非重写整套实现。'
  },
  '8.1': {
    body:'MLIR 以 dialect 和可组合 pass 表达多个抽象层级；Tile IR 专注 tile、布局与并行区域，使高层张量语义逐步下降到设备代码。分层 IR 方便复用变换，但每个 lowering 都可能丢失信息或引入布局转换。',
    practice:'追踪一个 GEMM 从张量/循环 IR 到 tile、线程布局及低级代码的变换；记录每步的 shape、layout、同步和可验证不变量。',
    check:'能解释 IR 层级、转换责任和优化发生位置。不要把「使用 MLIR」等同于自动获得多后端或高性能，需检查实际后端覆盖与生成结果。'
  },
  '8.2': {
    body:'Triton 到 CUDA Tile IR 的后端意味着把 Triton 的操作/布局语义映射到目标 tile IR，再继续 lowering；关键是语义覆盖、类型与 mask 等价、同步/布局映射和可诊断性。具体项目的后端成熟度、支持算子和版本需核验。',
    practice:'挑选 load/store、规约和 dot 等代表操作，比较同一 Triton 源在不同后端的结果、误差、IR 和机器码；记录不支持的构造及 fallback。',
    check:'用功能测试和目标硬件性能测试证明后端可用。不能仅根据项目路线图或文档标题声称任意 Triton 程序都可无损迁移。'
  },
  '8.3': {
    body:'TileLang 以 tile、流水和线程布局描述 kernel，并提供编译到不同后端的路径；多后端并不意味着相同代码在各设备具备相同能力或性能。语法、API、后端状态与硬件要求会随项目版本演进。',
    practice:'固定仓库 commit、编译器和设备，完成一个基础算子，再跑项目自带示例和正确性测试；查看生成代码、性能差异与后端限制。',
    check:'对每个目标后端分别注明通过的测试和已知限制。昇腾等后端的支持状态以对应官方仓库/文档版本为准，不以单次演示推断生产可用。'
  },
  '8.4': {
    body:'CuTe 用布局、张量和线程映射表达数据组织；CUTLASS 在此基础上提供可组合的 GEMM/卷积等模板和内核。收益是成熟算法与可调组件，成本是模板复杂度、编译时间、版本适配和调优空间。',
    practice:'先选 CUTLASS 示例或 profiler 选出的配置做基线，再逐步改 tile、stage、epilogue；查看类型/layout 推导和 profiler 输出，避免一次引入多个抽象层。',
    check:'能解释配置如何映射到硬件资源，并验证目标设备、Toolkit 和 CUTLASS 版本支持。复杂模板不是性能保证；对照库基线和真实 shape。'
  },
  '8.5': {
    body:'TVM 提供图与算子编译、调度和代码生成等能力；XLA 面向张量/计算图编译，并服务于 JAX 等生态。它们与 kernel DSL 的工作层次有交集但优化边界不同，具体路径取决于前端、后端和部署目标。',
    practice:'用一个固定模型追踪图优化、算子融合、代码生成和运行时执行；检查编译产物与 fallback，并将编译时间、稳态延迟和部署成本分别计量。',
    check:'根据目标生态、硬件覆盖、调试能力和服务需求选择，而非只比较单个微基准。确认所测版本和 backend 可用性，不从项目名称推断功能。'
  },
  '8.6': {
    body:'自动 pipeline 可能包含候选生成、编译、测试、测时和迭代搜索；正确性必须先于性能搜索。候选性能常呈长尾：少数配置有效，多数无收益或编译失败，因此搜索预算、缓存、失败分类和可复现种子很重要。',
    practice:'构建小型候选集，对每个配置执行编译、数值检查和多轮基准；保存源代码、环境、shape、seed、日志与结果，避免只保留胜出版本。',
    check:'验证最优结果在独立复测中仍领先，并报告搜索开销和未成功比例。若搜索依据 noisy 单次时间，使用重复采样与稳健统计重新排序。'
  },
  '8.7': {
    body:'生成 kernel 的四道闸是语义正确、性能达标、来源/许可证合规和可维护可复现。生成代码可能遗漏边界、别名、精度或硬件限制；只通过一个随机输入不构成正确性证明。',
    practice:'设立 golden reference、形状/边界/随机测试和 sanitizer；对候选记录性能基线、依赖版本、许可证与生成来源，并由人工审查关键同步和指针操作。',
    check:'任一闸失败即不发布：正确性无回退，性能按实际 workload 有收益，来源合法，构建与测试可重复。性能收益不足以豁免许可和安全审查。'
  },
  '9.1': {
    body:'Scaled dot-product attention 为 softmax(QKᵀ/√d + mask)V；标准实现会物化长度为 S 的注意力矩阵，显存流量随 S² 增长。其核心难点是块内矩阵乘、稳定 softmax 和加权 V 累加之间的精确数值与数据流。',
    practice:'先用框架 SDPA 作为语义基准，分别测 QK、softmax、PV 和中间矩阵流量；明确 causal/mask、head dimension、GQA 等设置。',
    check:'输出与参考一致，mask 和缩放系数定义正确。性能分析同时给出算力、HBM 流量和中间存储，不能只以 FLOPs 判定瓶颈。'
  },
  '9.2': {
    body:'FlashAttention 的在线 softmax 对每个新 K/V 块维护运行最大值 m、归一化和 l 及加权累加器 acc。若新块最大值为 m′，旧状态按 exp(m−m′) 缩放，再合入新块的指数和与加权值，最终输出 acc/l；由此避免物化 S×S 矩阵。',
    practice:'实现前向分块递推，与高精度参考比较；覆盖块边界、causal mask 和长序列。分别测显存峰值、读取字节与计算时间。',
    check:'递推每一步都采用新最大值重标定旧 l 和 acc；验证全序列 softmax 语义及数值误差。重计算是反向节省保存中间量的策略，不是前向递推本身。'
  },
  '9.3': {
    body:'FlashAttention-2 改进 work partitioning，减少非矩阵工作和线程间通信，并调整序列/头维并行以提高 GPU 利用率。性能受 Q/K/V tile、head dimension、序列长度、batch/head 数和 causal 形状共同影响。',
    practice:'以同版本官方实现或 SDPA 为基线，扫序列长度、head dim、batch/head 数和 causal 模式；记录前向/反向、显存和误差。',
    check:'先确认运行的确是 FA2 对应实现与受支持配置，不能把任意 fused attention 称为 FA2。报告硬件、精度和基线，避免不同语义配置对比。'
  },
  '9.4': {
    body:'FA3 面向 Hopper 等硬件利用异步数据移动、warp specialization 与异步矩阵乘路径重叠工作，并研究 FP8 注意力；具体实现高度依赖架构和代码版本。ping-pong 缓冲可交替生产/消费，但增加同步、寄存器与共享内存压力。',
    practice:'使用官方 FA3 实现和对应硬件环境，核对编译选项与支持的 dtype/shape；用时间线验证拷贝、矩阵乘和 softmax 是否实际重叠，再做误差与吞吐评估。',
    check:'区分论文方法、代码实现和所用 GPU 上的实际路径。FP8 需记录缩放、累加、误差和边界；不能把某个公开 benchmark 的百分比套用到其他配置。'
  },
  '9.5': {
    body:'Blackwell 引入新的矩阵计算和数据移动能力，面向该代的注意力实现会围绕新指令、低精度格式和流水重新设计。FA4 是具体实现/研究版本名称，不能仅凭名称断言其覆盖所有 Blackwell SKU 或代表统一标准。',
    practice:'核对 FlashAttention 官方仓库、发布说明和目标 GPU 支持矩阵，固定 commit 与 CUDA 版本；检查所选 kernel 的生成代码、精度路径和实测端到端收益。',
    check:'所有代际结论注明来源、发布日期、硬件 SKU 与版本。若项目未明确支持目标设备，应标为待验证而非推测其性能或能力。'
  },
  '9.6': {
    body:'Decode 每步 query token 少，KV 长度却可能很大，单序列并行度不足；Flash-Decoding/split-KV 将 KV 序列拆成多个分片并行计算局部统计，再合并结果。拆分越多并行度越高，但增加中间状态、launch 和合并成本。',
    practice:'固定 batch、KV 长度、head 数和页布局，扫 split 数；测单步延迟、临时内存和吞吐，并覆盖短/长 context 与不同并发。',
    check:'合并局部 attention 必须保留各分片的 max、归一化和及加权值并做稳定重标定。短 KV 下若拆分开销超过收益，应选择非 split 路径。'
  },
  '9.7': {
    body:'MQA 多 query head 共享一组 KV，GQA 以多组 KV 对应多个 query head，可减少 KV cache；MLA 通过潜变量/压缩表示重构注意力所需信息，具体公式和缓存布局由模型定义。head 映射、KV strides 与量化格式决定内核访存。',
    practice:'从模型配置和权重代码还原 Q/K/V head 映射及 cache 形状；验证多个 query head 读取正确 KV，比较标准与压缩布局的带宽、精度和解码时延。',
    check:'按模型实际定义实现，不把 MQA、GQA、MLA 混作同一共享规则。报告缓存元素数、字节数、重构开销和模型版本。'
  },
  '9.8': {
    body:'块稀疏注意力跳过预定义或动态判断的 Q-K 块，收益取决于稀疏模式、索引成本和块利用率；非结构化稀疏常难以形成高效访存。线性注意力通过改变/近似注意力计算次序降低序列复杂度，但通常改变模型表达或数值语义。',
    practice:'明确稀疏 mask 如何获得、块尺寸和实际非零比例；测索引、跳过和计算的综合成本。线性方法须与模型基线比较任务质量，而非只对齐张量输出。',
    check:'区分精确稀疏与近似/线性算法，报告质量变化和适用条件。理论复杂度降低并不保证 wall-clock 更快，需实测索引与低利用率开销。'
  },
  '9.9': {
    body:'Paged Attention 将 KV cache 切成固定大小块并用 block table 管理逻辑序列到物理块的映射，减少连续大块分配和碎片；访存需经过块表，页大小影响内部浪费、寻址与合并访问。',
    practice:'模拟不同请求长度与并发，统计 KV 有效字节、保留字节、块表访问和碎片；验证分页/回收、beam 分支及请求结束后的生命周期。',
    check:'确保逻辑位置映射和 causal 边界正确，跨块读取无越界；将调度器、内存池和 kernel 一起评估，不把分页视为单纯 kernel 优化。'
  },
  '9.10': {
    body:'变长序列可用 padding 到统一长度、ragged offsets 或分桶处理。Padding 简化规则计算但浪费 token 工作和 KV 容量；ragged 减少无效计算，却引入 offsets、负载不均和更复杂调度。',
    practice:'以真实长度分布比较全局 padding、长度分桶和 packed/ragged 路径；统计有效 token 比、尾块浪费、调度开销与 P95 时延。',
    check:'所有路径采用相同 mask 和语义，结果按有效 token 对齐。用实际长度分布而非平均长度估算收益，并检查极端长短序列造成的负载偏斜。'
  },
  '10.1': {
    body:'LayerNorm 对每行计算 mean 与 variance，RMSNorm 计算平方均值；两者均需归约后逐元素应用缩放和可选偏置。可将残差、归一化、权重应用和输出转换融合，但需控制归约精度、读写次数和寄存器压力。',
    practice:'测独立算子与融合版本的 kernel 数、读写字节、峰值显存和延迟；覆盖行宽、batch、非连续输入及残差别名。',
    check:'与框架算子对齐 epsilon、统计维度、bias 和 dtype 语义；将性能提升与准确误差、occupancy 和端到端调用链一起报告。'
  },
  '10.2': {
    body:'RoPE 将 query/key 的成对维度按位置相关角度旋转；实现涉及频率表、位置索引、旋转维度、交错/半分布局和 cache。长上下文变体会改变频率缩放或位置映射，必须与模型训练/推理配置匹配。',
    practice:'从模型配置读取 theta、缩放方式、维度布局和 position offset；比较融合前后 RoPE 结果，测试长位置、批次偏移和 cache 连续追加。',
    check:'用高精度参考验证位置 0、边界位置及超长上下文，确认 Q/K 使用同一旋转约定。不能把不同 RoPE scaling 方案互换而只检查短序列。'
  },
  '10.3': {
    body:'SwiGLU 常以 SiLU(gate)×up 形成门控激活；GeGLU 使用 GELU。两路投影可与激活融合部分 epilogue，但数学表达、bias 位置和矩阵布局需严格一致。融合减少中间读写，过度融合则提高 live range 和寄存器使用。',
    practice:'先建立显式三段参考，再按可行边界融合投影 epilogue、激活与乘法；比较中间流量、寄存器、吞吐和误差。',
    check:'分别验证 gate/up 权重、激活近似和乘法顺序。对齐模型实际激活定义，不能把 SiLU 和 GELU 互换作为等价优化。'
  },
  '10.4': {
    body:'Epilogue 是主计算之后的输出变换，可融合 bias、残差、激活、转置或量化以避免额外 kernel 与中间写回。转置常可通过输出布局消除，但若下游需要另一种布局，成本只是转移；量化需要正确 scale、rounding 与饱和。',
    practice:'列出每一步输入/输出字节和消费者布局，逐一融合后测总 pipeline；用边界值验证量化饱和、残差精度和转置索引。',
    check:'按完整生产者-消费者链评估收益，不以少一个 kernel 就断言更快。所有 fused epilogue 与独立参考实现逐元素/误差对齐。'
  },
  '10.5': {
    body:'融合可能因寄存器活跃区间增长、占用率下降、代码尺寸膨胀、输入复用不足或丧失高效库算法而变慢。也可能扩大单 kernel 的并行工作粒度，使小 batch 或不规则 shape 的利用率下降。',
    practice:'为融合与非融合版本记录 launch 数、读写量、寄存器/spill、占用率和分阶段时间；按 shape 与 batch 做交叉扫描。',
    check:'只有端到端稳态收益跨目标 workload 稳定且精度通过才保留融合。若收益仅出现在一个 shape，明确特化边界并提供可靠 fallback。'
  },
  '11.1': {
    body:'FP16/BF16/FP8/FP4/INT4 的位宽、指数/尾数或整数标度各异；FP8 常见 E4M3 与 E5M2 在范围/精度上取舍不同。MXFP4、NVFP4 等格式可能采用块尺度及特定编码，定义需看标准/厂商文档，不能仅按「4 bit」推断误差。',
    practice:'对目标格式读取官方编码与硬件支持说明，统计动态范围、饱和、舍入和零值；用代表性激活/权重绘制误差分布并测试算子吞吐。',
    check:'报告确切格式、scale 粒度、累加类型及是否硬件原生支持。格式名相似不代表 bit layout、scale 约定和互操作一致。'
  },
  '11.2': {
    body:'Per-tensor 使用一个尺度，开销小但难适应通道差异；per-channel/group/block-scaled 提高局部动态范围适配，代价是更多尺度、元数据与访存。量化粒度需与硬件矩阵指令的分块/scale 对齐要求相容。',
    practice:'对权重和激活分别比较多种粒度，记录尺度存储、量化误差和 GEMM 延迟；按通道/块观察长尾值和异常值影响。',
    check:'在训练/校准与推理使用相同 scale 语义；检查 group 边界、padding 和广播方向。不能单凭粒度更细就推断精度更高或整体更快。'
  },
  '11.3': {
    body:'量化通常由 scale/zero-point、舍入、饱和和 dtype 转换构成，反量化按相同标度恢复近似实数。低比特打包需明确位序、符号扩展、跨字边界和对齐；scale 与数据块错位会造成系统性数值错误。',
    practice:'实现可读的高精度参考，再实现向量化打包/解包；对所有编码值、奇数长度、尾块和饱和值做穷举或属性测试。',
    check:'逐码验证打包往返，量化误差满足既定界限；用 sanitizer 检查越界，确认消费者对 scale layout 的理解与生产者完全一致。'
  },
  '11.4': {
    body:'低精度 GEMM 将输入乘法与累加精度分离；FP8/FP4 输入常配更高精度累加和块尺度。交换 A/B 操作数在代数上可重排，但布局、转置、scale 应用位置、对齐和硬件支持会改变实际实现与误差。',
    practice:'先实现明确的量化/反量化参考，再调用目标硬件的矩阵指令或库；对 A×B 与可交换路径测吞吐、误差、scale 开销和尾块处理。',
    check:'记录 operand 格式、scale、累加格式、饱和策略和矩阵指令。不得把低比特理论 FLOPs 直接当作可达吞吐或忽略 scale 读写成本。'
  },
  '11.5': {
    body:'局部量化误差会经过矩阵乘、归一化、残差和非线性逐层传播；误差大小受输入分布、条件数、激活饱和与模型深度影响。收敛/任务等价需在目标校准集和任务指标上判断，不存在适用于所有模型的单一误差阈值。',
    practice:'先做算子级误差谱，再做逐层误差、校准集输出差异和任务质量回归；比较不同 scale/格式并保留基准模型、数据与推理参数。',
    check:'设定业务质量阈值及统计置信度，报告任务指标变化和失效样本。仅有平均相对误差小，不能证明生成质量或训练收敛等价。'
  },
  '11.6': {
    body:'Bit-exact 比较适用于要求完全一致的转换路径；浮点重排、近似指令和并行规约通常不能保证逐 bit 相同。最大绝对误差、相对误差、RMSE、分位数和异常比例应结合零值/小值分母处理。',
    practice:'构造随机、极值、零、次正规数和长尾输入；逐层输出误差并按 dtype 设定绝对/相对混合容差，保留最坏样本。',
    check:'测试报告说明比较基准、误差公式、容差来源与失败率；避免只报告均值掩盖长尾，也不要对接近零的参考值直接使用未保护相对误差。'
  },
  '12.1': {
    body:'MoE router 为每个 token 产生专家分数并选择 top-k，配合归一化权重形成稀疏专家计算。负载均衡受路由分布、capacity factor、专家数和 batch token 数影响；热点专家产生排队与尾部延迟。',
    practice:'统计每专家 token 直方图、最大/平均负载、路由熵及丢弃/溢出数量；在固定模型与输入上比较不同 batch 和路由策略。',
    check:'模型语义包含的辅助损失、容量裁剪和权重归一化都要对齐。不能用平均专家负载代表最慢 rank，或忽略 token drop 对质量的影响。'
  },
  '12.2': {
    body:'Dispatch 通常将 token 按专家重排、记录 offsets 与反向映射，再送往专家计算；combine 按原 token 和 top-k 位置加权累加。布局可选 token-major、expert-major 或 packed buffers，影响排序、聚合和通信连续性。',
    practice:'为每个 token 生成 expert id、weight、destination 和原始索引；逐阶段比较稳定排序/分桶、打包与回写实现，验证重复 token 和空专家。',
    check:'所有 token-expert 路径恰好按 top-k 处理一次，权重与原 token 对齐。报告临时缓冲字节、排序成本和 combine 原子冲突。'
  },
  '12.3': {
    body:'Grouped GEMM 把多个不同 M_e、共同或不同 K/N 的专家矩阵乘汇入批量调度，以降低小 GEMM 启动开销并改善设备利用率。Ragged 表示组长度不齐，需 offsets/元数据；tile 尾部和小组容易造成空算。',
    practice:'从专家 token 计数构造 offsets，比较逐专家 GEMM、分组 kernel 和按尺寸分桶；测每组有效 tile 比例、调度成本与总吞吐。',
    check:'验证零 token 专家、极小分组和不规则 K/N 的正确处理。只有分组总时间改善才算收益，单个 GEMM 的峰值无代表性。'
  },
  '12.4': {
    body:'共享专家对所有 token 执行，可与路由专家并行或按模型语义融合；epilogue 可融合门控权重、偏置、激活和输出累加。共享路径会增加固定计算量，也可能缓解稀疏专家负载波动。',
    practice:'从模型计算图确认共享分支输入、权重和加和顺序；分别测共享路径、路由路径及合并阶段，并比较同步和临时内存。',
    check:'融合前后保持权重门控、舍入和残差语义，且确认共享分支未被重复执行或漏算。用真实路由分布验证收益而不是均匀合成负载。'
  },
  '12.5': {
    body:'通信与专家计算可按 token chunk 流水：一块到达后启动 GEMM，同时传输下一块；双缓冲避免读写同一缓冲冲突。资源分区可能降低单项峰值，但提高整体重叠；collective 与 kernel 的依赖必须显式。',
    practice:'先测通信和 GEMM 独立时间，再按 chunk 扫描流水深度；用时间线观察空洞、同步和资源竞争，记录端到端延迟及吞吐。',
    check:'证明双缓冲每次切换有正确 event/barrier，buffer 生命周期覆盖异步操作。若重叠造成总时间更长，检查带宽竞争、chunk 粒度和通信启动开销。'
  },
  '12.6': {
    body:'单卡降级实验可验证 router、排序、分桶、grouped GEMM 和 combine 的语义与开销，但不能代表多卡 EP 的网络通信、跨 rank 负载和扩展性。应明确模拟部分与真实硬件路径的界限。',
    practice:'固定 token/专家/top-k，分别计时路由索引、排序、分组、专家计算和回写；同时记录负载偏斜、临时内存及参考精度。',
    check:'结论限定为单卡组件性能，不外推为分布式吞吐。若无真机，报告合成通信仅作模型估算并标明不确定性。'
  },
  '13.1': {
    body:'集合通信要求参与 rank 以兼容顺序和计数调用；ReduceScatter/AllGather 可组合成 AllReduce，AllToAll 用于不同 rank 间个性化交换。NCCL 的异步返回、stream 语义、错误处理和算法选择须依对应版本文档理解。',
    practice:'先运行官方 nccl-tests 验证设备互联，再在应用 stream 上做正确的生产/通信/消费依赖；扫描消息大小和 rank 数。',
    check:'检查所有 rank 的 collective 调用次序一致，数据计数/类型匹配且 communicator 生命周期有效。区分通信完成 event 与 host API 返回。'
  },
  '13.2': {
    body:'TP 通常在层内切分张量并执行 AllReduce/AllGather/ReduceScatter；PP 传递层间激活；DP 同步梯度；EP 交换路由 token。通信字节需从切分维度、激活/梯度 dtype、batch 与并行组大小逐项推导。',
    practice:'选定模型层与并行配置，画 rank 数据流，列每次通信的元素数、字节数、参与 rank 和调用次数；再用 profiler 对照实际 collective。',
    check:'推导明确计入前向/反向、梯度累积和重计算。不要把不同并行策略的通信量简单相加，也不要忽略 padding、权重或优化器状态同步。'
  },
  '13.3': {
    body:'通信重叠通过把计算拆成可独立执行的 chunk，并用 stream/event 或框架调度建立依赖实现。过细切分会增加 launch/collective 开销，过粗切分则暴露等待；握手和同步协议决定可见性与死锁风险。',
    practice:'先取得无 overlap 基线，再逐步切分计算并用独立 stream 发起通信；用时间线确认真实重叠，记录通信带宽是否被计算争抢。',
    check:'证明所有消费者只读取已完成数据，且各 rank 进入 collective 顺序一致。比较端到端关键路径，不以两条时间线视觉重叠替代正确性验证。'
  },
  '13.4': {
    body:'Scale-up 通常指节点内高速互联，scale-out 指跨节点网络扩展；边界和实际链路依系统设计。跨节点通信增加网络协议、交换机拥塞和拓扑因素；节点内也可能受 PCIe、NUMA 或交换路径影响。',
    practice:'列出拓扑、rank 放置、每节点卡数、NIC 绑定和网络配置；测节点内、跨节点及混合流量下的延迟/带宽。',
    check:'扩展结论需同时报告节点数、拓扑和消息分布。不要把 scale-up/scale-out 视为固定带宽等级，或用单节点结果推断多节点扩展效率。'
  },
  '13.5': {
    body:'单机多卡通信基准应覆盖小消息延迟、大消息带宽、不同 collective 和 rank 映射；实际算子还会受框架 launch、显存带宽及计算竞争影响。基准中的「总线带宽」可能按 collective 算法放大因子换算。',
    practice:'用 nccl-tests 或厂商推荐工具对 2–8 卡按消息大小扫描；记录 GPU/驱动/NCCL 版本、拓扑、温度和重复样本，再复现应用中的代表性通信。',
    check:'说明带宽定义、warmup、迭代数和 rank 位置。出现异常时检查拓扑/链路错误、GPU 进程争用和 P2P 状态，不只重复跑取最佳值。'
  },
  '14.1': {
    body:'推理引擎将请求调度、batch 构造、KV cache、模型层和专用 kernel 串成执行图；vLLM、SGLang 等实现细节与版本变化较快。框架图不等于 kernel 时间线，动态 batching 会改变每次调用 shape。',
    practice:'使用目标版本打开 profiler，跟踪一个请求从调度、prefill 到 decode 的关键路径；将高层算子映射到实际 kernel、数据搬运与缓存事件。',
    check:'报告仓库版本、模型配置和调度模式。仅通过函数名推断底层实现可能错误，需结合 trace/源码确认实际执行。'
  },
  '14.2': {
    body:'Continuous batching 在请求到达/完成时动态加入和移除序列，提高设备利用率，但每轮 token 数、长度分布、padding、KV block 与 kernel shape 随时间变化。吞吐和单请求延迟因此存在调度权衡。',
    practice:'按并发、输入/输出长度分布和到达率压测；记录 active sequences、每步 batch token 数、KV 使用和 P50/P99，而不只测静态固定 batch。',
    check:'比较必须固定服务 SLO、请求流量和输出长度。若吞吐上升但尾延迟或拒绝率恶化，应报告而非隐藏。'
  },
  '14.3': {
    body:'Prefill 对输入 prompt 做大批量并行计算，通常更偏 GEMM/Attention 计算吞吐；decode 每步生成少量 token，反复读取 KV，常受 KV 带宽、批量与调度影响。PD 分离使两类阶段可独立扩容，但引入 KV 传输和排队。',
    practice:'分别测 prefill tokens/s、decode tokens/s、单 token 延迟和 KV 传输；按序列长度、batch 与并行策略拆分时间。',
    check:'将分离前后通信、缓存、排队和资源利用计入端到端成本。不要用 prefill 的吞吐指标替代 decode 延迟，反之亦然。'
  },
  '14.4': {
    body:'Speculative decoding 由 draft 提议多个 token，再由 target 验证，性能取决于接受率、验证批次与额外模型成本。KV 压缩减少缓存容量/带宽，但需要量化、编码或重构，可能增加计算和精度损失。',
    practice:'记录 draft/target 时间、接受长度分布、KV 字节与重构开销；在相同质量和延迟条件下比较普通解码、投机解码及压缩策略。',
    check:'吞吐收益按最终接受 token 计算，并覆盖低接受率场景。KV 压缩须验证长上下文质量、更新/分页路径和错误累积。'
  },
  '14.5': {
    body:'端到端归因要沿请求关键路径统计队列等待、tokenization、调度、kernel、通信、数据搬运和同步。GPU kernel 累计时间不一定等于请求时延，因为存在 CPU 瓶颈、重叠执行与排队。',
    practice:'通过请求 ID 关联服务 trace、框架 profiler 和 GPU 时间线；对 top latency contributors 做分层汇总，再对候选热点微基准复核。',
    check:'总账中各阶段边界清晰，重叠时间不重复相加。优化后重新跑同一流量与 SLO，验证瓶颈是否转移。'
  },
  '14.6': {
    body:'P50 表示中位时延，P99 表示 99 分位尾部；吞吐必须注明请求/输入 token/输出 token口径。单位成本应基于满足延迟、质量和可用性 SLO 的有效输出，且受批量、流量和闲置容量影响。',
    practice:'用开放或闭环负载模型说明压测方法，记录请求长度、并发、超时/失败、P50/P95/P99、tokens/s 与成本；多轮重复并给出置信范围。',
    check:'不得只报平均时延或最大吞吐；报告在目标 SLO 下的有效容量。成本口径一致地计入设备、冗余、能耗和闲置资源。'
  },
  '15.1': {
    body:'PyTorch Tensor 指向 Storage，并以 size 描述逻辑维度、stride 描述各维跨步；同一 Storage 可被多个 view 共享。data_ptr、offset、dtype 和 device 共同决定实际元素地址，非连续 view 并不必然复制。',
    practice:'用 transpose、narrow、view 和 as_strided 检查 storage、offset、size/stride；对每个元素按 offset + Σ index[d]×stride[d] 推导地址。',
    check:'算子正确支持要求的 stride 或显式检查并复制到连续布局。不要把逻辑 shape 等同物理连续存储，也要关注别名和原地修改。'
  },
  '15.2': {
    body:'channels_last 是一种 NCHW 逻辑张量可采用的 NHWC 风格物理 stride 布局，便于部分卷积/向量化路径访问通道；它不改变逻辑维度语义。收益取决于算子覆盖，布局转换可能抵消性能提升。',
    practice:'打印 size/stride 与 memory_format，比较关键算子在 contiguous 与 channels_last 下的 kernel、转换和端到端时间；检查下游算子是否保留格式。',
    check:'对整个模型链路判断布局收益，不只测单个卷积。确保自定义 kernel 正确处理 format/stride，不根据 contiguous 标志猜布局。'
  },
  '15.3': {
    body:'一次 x @ w 可能经过 Python 运算符、Tensor/ATen API、dispatcher、后端实现、库或专用 kernel，并涉及 shape/dtype/layout 检查与临时转换。具体调用链由 PyTorch 版本、设备和输入决定。',
    practice:'用 profiler 记录 operator、dispatcher/后端事件和 GPU kernel；结合源码定位当前版本的实现路径，追踪同步、分配和 layout 转换。',
    check:'能从用户表达式追到实际 kernel 及输入元数据，说明每层开销证据。不要把某一版本源码路径泛化到所有版本。'
  },
  '15.4': {
    body:'前端定义 Python API 与图捕获；中端通常包含 ATen 算子、dispatcher 和图变换；后端选择设备实现、库或生成 kernel。实际 PyTorch 内部路径不是严格三段线性流程，dispatch key 与编译模式会改变分支。',
    practice:'对一个算子分别追 eager、compile 与自定义后端路径，记录 schema、dispatch key、backend kernel 和最终 launch。',
    check:'以具体版本、输入和调用模式说明调用图；避免把术语层次误当固定函数调用顺序。'
  },
  '15.5': {
    body:'Eager 逐算子调度，灵活但有 Python/launch 开销；CUDA Graph 捕获可复用的设备工作序列，减少重复提交成本但有静态地址/控制流等约束；torch.compile 捕获并优化图，首次编译与稳态需分开衡量。',
    practice:'在同一 workload 对比三种模式，记录首次启动、稳态延迟、图捕获/编译时间、内存占用和输入变化限制。',
    check:'验证动态 shape、数据地址、随机数和副作用语义，确保切换模式结果一致。根据调用频率做摊销分析，避免用稳态速度掩盖不可接受的编译成本。'
  },
  '16.1': {
    body:'算子 schema 定义名称、参数、返回值及 alias/mutation 注解；这些元数据影响 dispatcher、图变换、functionalization 和编译器对副作用的判断。错误声明可使重排、消除或别名分析不安全。',
    practice:'为自定义算子明确输入输出别名、可变参数和可选项；比较 schema 与实际实现行为，写测试验证输入是否原地变化及输出是否共享 storage。',
    check:'schema、CPU/CUDA 实现、Fake/meta 和 autograd 行为一致。不要为方便而省略 mutation/alias 信息，也不要宣称纯函数却修改输入。'
  },
  '16.2': {
    body:'DispatchKey 根据 Tensor 的设备、布局、梯度、批处理、功能变换等属性选择注册 kernel；真实优先级和 key set 组合由 PyTorch 版本及内部规则决定，不宜简化成固定四级。CompositeImplicit/ExplicitAutograd、BackendSelect 等也会影响路径。',
    practice:'用 dispatcher 工具/日志和目标版本源码检查具体算子的 key set 与命中实现；对 CPU、CUDA、Autograd、Meta 等输入逐类测试。',
    check:'报告观察到的实际 dispatch 路径与 PyTorch 版本。不要凭概念图宣称一个对所有算子都成立的固定优先级顺序。'
  },
  '16.3': {
    body:'「能跑但慢」常见来源包括落到通用 composite fallback、CPU 拷贝、错误设备 kernel、layout 转换、未命中融合路径、低效算法或隐式同步。Fallback 让功能可用，却不保证后端性能或完整语义覆盖。',
    practice:'开启 profiler/dispatch 日志，从算子到设备 kernel 追踪；检查 CPU fallback、memcpy、unexpected synchronize、临时分配和 layout。',
    check:'定位证据必须显示实际执行路径与耗时。为目标设备设置显式 unsupported 或警告策略，避免静默回退掩盖生产性能问题。'
  },
  '16.4': {
    body:'PrivateUse1 是 PyTorch 为外部设备后端预留的 dispatch key 接入点之一，完整设备支持还需 Device/Tensor、allocator、stream、guard、序列化及算子注册等基础设施。它不是自动获得完整设备后端的单一开关。',
    practice:'阅读目标 PyTorch 版本的 PrivateUse1/扩展示例和官方后端文档；从设备初始化、Tensor 创建、基础算子、stream 与错误处理逐项验证。',
    check:'列明已实现和未实现的后端组件，并测试 eager、autograd、compile 与多设备行为。不要把能注册一个 kernel 等同于生产级设备接入。'
  },
  '16.5': {
    body:'自定义算子至少需定义稳定 schema、目标设备 kernel 和正确的 Meta/Fake 行为；可训练算子还需 autograd 公式或可组合的自动微分路径。不同 PyTorch 版本推荐的 torch.library API 可能不同，编译支持取决于注册与元数据。',
    practice:'按目标版本文档实现 torch.library/CustomOp，添加 CPU 参考、设备实现、FakeTensor shape 推导和梯度测试；再测试 torch.compile 与导出场景。',
    check:'逐项验证 dtype/device/stride、错误输入、梯度、FakeTensor 和 graph capture；API 调用以所用版本官方文档为准，不照搬旧版教程。'
  },
  '16.6': {
    body:'常见失误包括 schema 与实现不符、忘记注册 Meta、错误声明 alias、未定义 autograd、只测连续输入、忽略 stream/设备 guard，以及在编译路径出现不支持操作。每个错误都可能表现为延迟失败或静默错误。',
    practice:'建立 CPU/目标设备、连续/非连续、梯度、FakeTensor、compile、异常输入和多 stream 的测试矩阵；保存最小复现并在升级 PyTorch 后运行。',
    check:'错误路径应显式报出，数值结果与参考一致，编译和梯度路径均通过。版本升级时重新核对注册 API 和 dispatcher 行为。'
  },
  '17.1': {
    body:'反向传播需要前向保存的输入/中间激活；保存张量占用随 batch、序列、层数和 dtype 增长，还可能延长底层 storage 生命周期。某个小 view 也可能引用很大的 storage。',
    practice:'用 profiler、saved_tensors_hooks 或内存快照列出保存张量的 shape、dtype、storage 大小与生命周期；定位重复保存和意外保留引用。',
    check:'显存账本按实际 storage 而非逻辑 view 字节计算，并在反向后释放。优化后确认梯度正确且峰值显存确实下降。'
  },
  '17.2': {
    body:'autograd.Function 通过 forward 保存反向所需信息并在 backward 返回与输入对应的梯度；ctx 保存的张量应使用 save_for_backward。double backward 要求 backward 运算本身可微且保存信息正确，否则需明确声明不支持。',
    practice:'实现一个解析简单算子，做 gradcheck、gradgradcheck、非连续输入及多个输入梯度测试；对不可微/不支持路径显式设置行为。',
    check:'返回梯度数量、shape、dtype、device 与输入匹配；检验数学导数而不只对照一次训练 loss。高阶梯度声明必须由测试证明。'
  },
  '17.3': {
    body:'torch.library 提供声明 schema、注册实现、Fake/Meta 和 autograd 等现代扩展路径；推荐接口会随 PyTorch 版本演进。与直接修改私有 dispatcher 或旧式扩展注册相比，需优先遵循目标版本的公开 API。',
    practice:'固定 PyTorch 版本，按官方 tutorial 实现注册和测试；验证导入顺序、命名空间、CPU/CUDA、FakeTensor 与 compile。',
    check:'记录最低/最高测试版本并在版本矩阵运行；不依赖私有 API 稳定性，也不将旧 decorator 的行为视为新版本保证。'
  },
  '17.4': {
    body:'Meta device 只传播 Tensor 元数据，不存储真实数据；FakeTensor 模拟设备语义并支持图捕获/形状分析。Meta 实现应依据输入 shape/stride/dtype 推导输出，并复现必要的错误和布局行为。',
    practice:'为自定义算子添加 Meta/Fake 路径，覆盖动态维度、非连续 stride、dtype promotion 和非法参数；在 FakeTensorMode 与 torch.compile 中执行。',
    check:'元数据输出与真实 kernel 返回完全一致，且不意外分配或访问真实设备。形状推导不能硬编码某个样例尺寸。'
  },
  '17.5': {
    body:'Checkpoint 丢弃部分中间激活，反向时重算以时间换显存；适合保存成本高、重算成本可控且副作用可管理的区段。随机数、状态更新、通信和非确定操作会使重算语义复杂。',
    practice:'测各层激活字节与重算 FLOPs，选择区段后比较峰值显存、训练 step 时间和梯度；测试 dropout/RNG、autocast 与分布式行为。',
    check:'重算前后梯度及随机数语义符合预期，并报告显存/时间 tradeoff。不能只根据激活张量大小决定 checkpoint 粒度。'
  },
  '18.1': {
    body:'异步 kernel 由 stream 排序；CUDA Event 测设备时间，主机墙钟需等待设备完成才能覆盖执行，Profiler 时间线则显示排队、重叠与同步。三种方法量的范围不同，数值不应不加说明地互换。',
    practice:'对同一多 kernel 工作负载分别测 event、同步墙钟和 Nsight Systems；标注测量区间，并避免插入额外同步改变并发行为。',
    check:'时间线与计时结果能够相互解释；报告是否包含 host dispatch、拷贝、图回放和同步开销。'
  },
  '18.2': {
    body:'CUDA Graph capture 常要求捕获期间操作支持 capture、避免不允许的同步/分配，并保持图执行所需地址和资源有效；部分异步分配和库调用有专门支持。约束会随 CUDA 和库版本变化。',
    practice:'逐步捕获纯 kernel、内存操作和框架调用，定位首个不支持操作；检查固定输入地址、工作区、随机状态和 stream 依赖，再测试 replay。',
    check:'重复 replay 结果正确，资源生命周期覆盖图使用期；分别报告 capture、instantiate 和 replay 成本。依据目标版本文档而非固定「四条」列表判断支持。'
  },
  '18.3': {
    body:'Caching allocator 保留可复用块；allocated 通常反映活跃分配，reserved 包括缓存池持有的设备内存。碎片化、多个 stream 的延迟复用、外部库分配与视图存活都影响可用空间。',
    practice:'采集 allocator snapshot 与峰值统计，区分 PyTorch reserved/allocated 和设备总使用；检查大块分配、分段空洞、跨 stream 使用及外部进程。',
    check:'用时间序列和快照证明泄漏或碎片，不以 reserved 高单独下结论。释放缓存可能增加后续分配开销，并非普遍修复。'
  },
  '18.4': {
    body:'峰值显存可拆成模型权重、激活、临时 workspace、KV/cache、通信缓冲、allocator 碎片和运行时开销。理论张量字节只是下界，生命周期重叠决定峰值；推理和训练账本不同。',
    practice:'逐阶段记录峰值分配与快照，按 dtype×元素数估算主要张量，标出生命周期区间；对照设备总用量并加入外部库/进程占用。',
    check:'账本能解释实测峰值的差额与未归属部分。验证 batch、序列长度、反向和并发变化时峰值按模型预期变化。'
  },
  '18.5': {
    body:'OOM 常因真实容量不足、激活/缓存过大、碎片、其他进程占用、长生命周期引用、工作区突增或图捕获池额外内存。相同报错文本背后可能是不同分配路径。',
    practice:'先保存错误上下文和设备状态，再查 allocator snapshot、进程占用与峰值位置；用最小 shape 复现，逐项关闭并发、workspace 或缓存策略。',
    check:'定位顺序从全局容量到具体活跃张量，修复后在目标最大负载和长跑下验证。不要靠无限重试或清缓存隐藏根因。'
  },
  '19.1': {
    body:'TorchDynamo 通过 Python frame evaluation 捕获可追踪的张量计算并形成图；数据依赖 Python 值、控制流、未知调用或副作用可能触发 graph break。守卫负责判断缓存图是否仍适用于后续输入。',
    practice:'运行 torch.compile 并启用 graph-break/guard 日志，最小化触发断图的代码；检查 shape/dtype/device 变化导致的重编译。',
    check:'报告完整图覆盖率、断图位置和编译次数。不要只看「compile 成功」；验证运行时是否反复编译或回退 eager。'
  },
  '19.2': {
    body:'AOTAutograd 将前向/反向捕获并分解为可优化图；functionalization 把原地修改转换为等价函数式更新，便于图变换和别名处理。副作用、view、mutation 与自定义算子元数据会影响变换正确性。',
    practice:'对包含 view、原地操作和梯度的最小模型运行编译，检查前向/反向图及 functionalization 结果；对比 eager 梯度和状态更新。',
    check:'模型状态、别名语义与梯度在编译前后保持一致。遇到不支持 mutation 时应明确修复或回退，不以忽略差异的方式通过测试。'
  },
  '19.3': {
    body:'Inductor 将捕获图做融合和调度，按后端生成代码；GPU 常见路径会生成/调用 Triton kernel，但具体算子可能走库调用或其他实现。生成策略受配置、shape、设备能力和 PyTorch/Triton 版本影响。',
    practice:'启用 Inductor 调试输出，保存 FX/低级图、生成源码和性能日志；将一个 fused region 映射回原始算子并确认实际运行路径。',
    check:'能区分生成 kernel、库调用与 fallback，并测编译和稳态成本。不要断言所有 GPU 图都会变成 Triton 或所有融合都有效。'
  },
  '19.4': {
    body:'自动生成与手写差距可能来自缺少领域知识、shape 泛化策略、布局选择、异步流水、算法特化或编译器当前局限；手写也可能因错误假设输给成熟库。比较需相同语义和资源边界。',
    practice:'对同一 workload 比较 eager/Inductor、专用库和手写实现；记录生成代码、kernel 数、流量、寄存器、编译时间和多 shape 性能。',
    check:'按差距来源提出可验证改进，避免以一次 benchmark 证明生成或手写普遍胜出。若手写只赢窄 shape，评估维护和 fallback 成本。'
  },
  '19.5': {
    body:'自定义算子进入 compile 通常需正确 schema、Fake/Meta 实现、正确的副作用/别名信息及可用设备实现；编译器将其视为可调用节点还是可分解图，取决于注册方式和版本。',
    practice:'按目标 PyTorch 文档注册 custom op，先验证 eager/grad/FakeTensor，再测试 torch.compile、动态 shape 和 CUDA Graph；检查 graph break 与生成图。',
    check:'端到端图无意外断图，Fake 输出元数据正确，训练梯度与 eager 一致。对不可编译路径显式记录，不要只测试 eager 成功。'
  },
  '19.6': {
    body:'DTensor 把全局张量映射到 DeviceMesh 上的局部 shard/replica，并由 placement 描述分布式语义；FSDP2 管理参数分片、通信与重组。算子性能取决于本地 kernel 与分片/通信调度。',
    practice:'选一个线性层追踪参数、激活和梯度的 placement；统计 all-gather/reduce-scatter、重计算及本地 GEMM 的时间与内存。',
    check:'确认分片维度、通信组和数学语义正确，并测多 rank scaling。API 和 FSDP2 状态随 PyTorch 版本演进，锁定文档与测试版本。'
  },
  '19.7': {
    body:'Kineto 是 PyTorch profiler 使用的性能追踪基础设施之一；trace 可关联 CPU operator、CUDA kernel、runtime API 与设备活动。采样/trace 有额外开销，事件名称和字段依工具版本变化。',
    practice:'用短窗口采集代表性 workload，导出 Chrome trace/表格；按请求关键路径筛选，不要在整个长训练中无差别启用高开销记录。',
    check:'trace 中时间轴、设备和同步关系可解释，采集设置写入报告。将 profiler 数据与无 profiler 的独立基准核对，评估观测扰动。'
  },
  '20.1': {
    body:'国产 AI 加速器的软件栈可能包含驱动、Runtime、编译器、算子库、框架插件和部署引擎；厂商技术路线与开放程度不同。所谓「九家梯队」不是稳定的行业标准，选型需按具体产品和场景逐项评估。',
    practice:'为候选设备建立证据表：官方产品/文档、框架版本、算子覆盖、编译工具、社区维护、许可证与目标模型实测；标注来源日期。',
    check:'把事实、厂商声明和团队实测分栏，避免未证实排名。设备型号、软件版本和服务支持周期必须明确。'
  },
  '20.2': {
    body:'软件栈成熟度可观察：文档可执行性、版本兼容矩阵、算子覆盖、诊断/Profiler 工具、缺陷响应与升级策略。单个指标不能代表全部成熟度，尤其需区分公开材料与真实生产验证。',
    practice:'给每项指标设可验证证据，如干净环境安装、官方示例通过、目标算子测试、错误定位和升级回归；记录缺失项及风险。',
    check:'评估结论可复核且注明样本范围。不能把仓库活跃度或单次峰值测试直接等价于长期运维成熟度。'
  },
  '20.3': {
    body:'理论 TOPS/FLOPS 可能因精度、稀疏性、累加方式、时钟和功耗定义不同而不可比；系统性能还受显存带宽、互联、编译器和算子覆盖影响。不同厂商测试配置与基线常不一致。',
    practice:'建立统一 workload、精度容差、batch/序列、软件栈和计时范围；采集端到端结果及设备功耗/利用率，并核对厂商峰值口径。',
    check:'任何横向比较都有同条件或清楚的不可比标注。不要用算力标称值推断模型 token/s，也不要忽视精度与质量差异。'
  },
  '20.4': {
    body:'官方榜单能展示厂商选定模型、输入形状和软件版本上的能力，但覆盖范围、负载、精度、并发和统计方式可能有限。榜单未测到的驱动稳定、长上下文、异常恢复和运营成本不能由其推断。',
    practice:'逐项复核榜单脚本、设备 SKU、容器/驱动、模型权重、精度、batch、预热、采样与 baseline；在目标工作负载上复测。',
    check:'将榜单作为候选筛选证据而非采购结论，披露未覆盖维度和复测差异。引用时保留原始来源与发布日期。'
  },
  '20.5': {
    body:'选型四问应落实为验收条件：目标模型/算子是否支持；精度和质量是否过门；长跑、故障恢复和升级是否稳定；迁移、调优、运维与供应风险成本是否可接受。',
    practice:'构造带权评分和否决项，安排代表性模型的精度回归、长时间压测、故障注入/恢复和迁移工时记录；由实际业务方确认权重。',
    check:'结论包含测试证据、风险与退出方案，不用单一跑分代替决策。对硬件供货、支持周期和生态变更做情景分析。'
  },
  '21.1': {
    body:'CUDA 到其他后端的映射要逐项核对设备选择、分配、stream/event、同步、kernel launch、错误、图捕获和 collective；同名 API 可能有不同默认流、生命周期和异步语义。',
    practice:'做 API 对照表，标注接口名称、语义差异、版本来源、编译替换规则和最小验证程序；运行跨 stream、错误和多进程测试。',
    check:'表中每项有官方文档引用和目标设备实测。未确认的 API 明确标为未知，不用名称相似推断完全等价。'
  },
  '21.2': {
    body:'字符串替换可帮助迁移 API 名称，但无法自动处理编译器差异、内存模型、设备限定符、库算法、精度、同步和工具链行为；nccl 到某 collective 库的替换也可能改变拓扑与算法选择。',
    practice:'先做机械替换，再按编译错误、运行语义、正确性、精度和性能分层修复；保留未替换清单和每项风险。',
    check:'仅将迁移脚本作为起点。目标后端必须完整跑测试矩阵和真实 workload，不能以源码中已无 cuda 字符串为完成标准。'
  },
  '21.3': {
    body:'多后端工程可通过清晰的 backend abstraction、编译目标分离和特性检测组织；条件编译应集中管理，避免散落宏导致组合爆炸。通用语义层和厂商专用优化层需要明确边界。',
    practice:'将设备 API、kernel 实现和构建配置拆分，提供每后端最小 smoke test；检查宏组合、依赖版本、安装包和 fallback。',
    check:'每种受支持配置都可独立构建和测试，未支持组合应在配置阶段明确失败。不要让未测试的宏组合静默进入错误实现。'
  },
  '21.4': {
    body:'迁移后能跑但慢常因回退到通用实现、未命中高性能库、layout 转换、同步/拷贝增加、kernel 参数未调优或编译优化不足。还可能是目标后端默认精度/调度策略不同。',
    practice:'从端到端 trace 找差异，再逐层比 kernel 数、内存流量、调用路径和设备利用；查看厂商 profiler 与编译报告，复测关键 shape。',
    check:'每个原因有可复核 trace/计数器支持，并与原平台语义等价。不要假定换 API 后硬件会自动提供相同优化。'
  },
  '22.1': {
    body:'框架插件如 torch_npu、torch_musa、torch_mlu 等可提供设备、算子注册和运行时集成；具体覆盖、版本支持及 fallback 行为因项目与版本不同。复用插件能快速验证生态路径，但不能保证目标模型无缺失算子。',
    practice:'按目标 PyTorch/插件/驱动矩阵安装官方推荐组合，运行基础设备与模型测试；对关键 op 追踪实际 backend kernel 和 CPU fallback。',
    check:'记录插件 commit/版本、设备型号、支持算子与未覆盖路径。不能把能够 import 或创建 Tensor 当作完整模型兼容。'
  },
  '22.2': {
    body:'厂商算子库通常封装经过优化的卷积、矩阵乘、归一化等 primitive；框架封装层可处理 workspace、数据格式和算法选择。库 API 有覆盖边界，某些 shape/dtype 可能落到慢路径或不支持。',
    practice:'查目标库支持表，直接运行官方样例并用 profiler 确认选中实现；测转换、workspace 和主 kernel 的完整时间。',
    check:'以目标版本和实际 shape 验收功能、精度及性能。库名存在或 API 文档出现某算子，不足以说明支持所有参数组合。'
  },
  '22.3': {
    body:'自写 Ascend C、BANG、SUPA、MUSA C 或 GCU C kernel 时，需要学习各自线程/任务模型、内存层次、同步和编译诊断；CUDA 线程块概念不能机械移植。硬件专属工具链与语言支持各异。',
    practice:'从官方最小 kernel 开始，完成边界处理、正确性与 sanitizer 检查；再用厂商 profiler 找瓶颈，并逐步引入 tile/流水优化。',
    check:'记录目标芯片、工具链版本与官方文档；先验证语义，再讨论性能。不同架构的 block、warp 或存储抽象不可直接视为一一对应。'
  },
  '22.4': {
    body:'GPU sanitizer/检查器可发现部分越界、竞态和未初始化访问；Profiler 提供设备时间线、指令/存储指标。不同厂商工具覆盖范围和检测语义不同，工具未报错并不能证明程序没有错误。',
    practice:'按官方文档运行内存、竞态和初始化检查，再采集性能 trace；保存工具版本、命令、设备信息及未支持检查项。',
    check:'检查器测试纳入 CI，关键边界另用属性测试和参考实现验证。不要将某厂商工具名或功能未经核实地推广到其他后端。'
  },
  '22.5': {
    body:'精度对齐应从可信参考实现开始，先测单算子，再逐层检查模型输出，最后做端到端任务回归。误差可能来自格式、舍入、归约顺序、激活近似、布局 bug 或随机行为。',
    practice:'固定输入/权重/随机种子和参考版本，保存每层误差、最坏样本与容差；定位首个偏差层，再逐项关闭低精度或融合。',
    check:'单算子、逐层和任务质量三道结果都通过；记录非确定性和容差依据。只检查最终 loss 可能掩盖局部数值错误。'
  },
  '22.6': {
    body:'计算图重构可通过融合、算子替换、layout 调整或将多个操作映射到厂商高效 primitive 获益；等效替换须保留广播、舍入、异常值、别名和梯度语义。',
    practice:'对图做最小变换，先建立逐算子数值对照，再测全图 kernel 数、转换流量、峰值内存和端到端时延。',
    check:'质量、精度和服务 SLO 均过门，且目标后端长跑稳定。无法证明等价时保留原实现作为 fallback。'
  },
  '23.1': {
    body:'FlagGems 式统一算子库以共享 API/实现覆盖多个后端，目标是减少重复开发；实际可移植性取决于后端 lowering、库覆盖、测试矩阵和每个平台优化程度。统一入口不等于性能一致。',
    practice:'核对项目官方仓库的当前后端支持与版本，挑选同一算子在两种设备上构建、验证和测时；检查 fallback 和平台专用代码。',
    check:'发布记录应区分通用实现、后端专用优化及未覆盖特性。外部项目状态变化快，引用当前 commit 和官方文档，不作未经验证的成熟度结论。'
  },
  '23.2': {
    body:'TileLang 多后端路径以 DSL 表达 tile 运算，再为后端生成代码；跨设备兼容取决于后端对布局、同步、数据类型和硬件指令的覆盖。昇腾后端及功能状态须以当前项目文档和实测为准。',
    practice:'固定版本完成同一算子的多后端构建，检查 IR、代码生成、正确性及目标设备性能；测试未支持语法时的失败行为。',
    check:'逐后端给出支持范围、工具链与测试证据。不能因共享 DSL 源码就宣称无需修改即可高效运行。'
  },
  '23.3': {
    body:'Agent 式 kernel pipeline 可分解为需求解析、候选生成、编译、测试、剖析、迭代和提交；自动系统必须受到资源、时间、输入和权限边界约束。高质量优化仍依赖正确参考、可解释指标和人工审查。',
    practice:'为每轮搜索绑定版本、seed、设备、shape 和预算；失败分类、保存候选与日志，优胜者在独立环境重测。',
    check:'不让生成器跳过正确性、许可和安全审查；结果能从提交复现。报告候选失败率与搜索成本，而非只展示最优个例。'
  },
  '23.4': {
    body:'生成结果的四道闸分别关注：功能/数值正确；真实 workload 性能达标；训练数据/模板/依赖与输出许可证合规；代码具备可读性、测试和维护者。任一失败都可能使结果不可发布。',
    practice:'将正确性、性能阈值、许可证清单、来源记录、构建脚本和代码审查设为合并条件；将目标设备/版本信息写入 provenance。',
    check:'CI 能复现并保留证据，人工可追溯生成来源。性能收益不能覆盖许可风险，测试通过也不能证明代码可维护。'
  },
  '23.5': {
    body:'无卡学习仍可通过阅读官方编程指南和源码、完成 CPU/模拟器可运行的索引与数值推导、用静态编译/IR 分析和公开可复现数据练习；但不能验证目标设备性能、竞态或工具链真实行为。',
    practice:'建立学习记录并标注「理论推导」「CPU验证」「模拟/云设备实测」证据等级；将待真机验证项列成清单，获得设备后优先跑 smoke test。',
    check:'不把静态分析或云端他人数据伪装成自身实测；对性能、兼容性和异步行为保留结论边界。'
  },
  '24.1': {
    body:'版本矩阵至少关联 GPU/固件、驱动、编译器/Toolkit、框架、库、操作系统和容器；兼容性通常是组合关系，单独列出每个组件版本不足以证明组合可用。',
    practice:'定义受支持组合与升级策略，在每个目标组合执行构建、基础算子、模型精度、性能 smoke 和长跑；记录锁文件与镜像 digest。',
    check:'矩阵区分已验证、理论兼容和不支持组合，并明确回滚版本。升级某组件后重新测试依赖链，不只更新单一版本号。'
  },
  '24.2': {
    body:'精度门规定容差、质量指标和异常样本；稳定性门关注长时间运行、内存漂移、错误恢复、随机性和温度/时钟变化。短时通过不能覆盖累积误差、碎片和稀有边界故障。',
    practice:'执行代表性最大负载长跑，定期采集显存、输出误差、吞吐、错误和设备状态；加入重启/请求取消等业务场景。',
    check:'阈值事先定义并能自动判定；内存或时延漂移有统计基线。报告持续时间、请求分布和未覆盖故障类型。'
  },
  '24.3': {
    body:'可维护性可检查算法说明、接口稳定性、错误处理、测试覆盖、依赖、平台隔离、性能回归和文档。评分应服务工程决策，不应把主观分数伪装为客观性能指标。',
    practice:'按团队约定为每项设证据：边界测试、文档、代码所有权、基准脚本、版本 pin 和 fallback；由另一位维护者独立复核。',
    check:'评分有定义、证据链接和未解决风险。避免只凭代码行数、注释量或个人观感打分。'
  },
  '24.4': {
    body:'开源发布需核验直接/传递依赖、代码片段、模型/数据许可、商标与贡献来源；生成代码也应记录模型/工具、输入材料、生成时间、人工修改和适用许可证。许可证合规需结合项目政策审查。',
    practice:'生成 SBOM/依赖清单，扫描许可证与版权声明，保留生成 provenance、测试环境和贡献记录；按仓库要求添加 LICENSE/NOTICE。',
    check:'未经许可兼容性确认不发布复制或生成片段；保存审核人与结论。工具生成并不自动消除上游许可义务。'
  },
  '24.5': {
    body:'验收报告建议包含七块：目标与范围；硬件/软件环境；实现与版本；正确性/精度；性能与成本；稳定性/资源；风险、限制与回滚方案。每项结论都应能链接到脚本、日志或原始数据。',
    practice:'固定模板并附命令、输入 shape、基线、统计方法、原始结果和复现步骤；明确哪些数据为实测、估算或厂商声明。',
    check:'另一位工程师在等价环境可复现关键结论；异常与未通过项如实列出。报告不能只保留摘要图表而丢失口径和原始证据。'
  }
};
