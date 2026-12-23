---
title: "Beyond Self-Consistency: Recursive Self-Improvement at Test Time"
description: "多数投票选错答案时，模型还能怎样改进？TT-RSI 让模型参考上一轮的完整解答重新作答，再通过蒸馏把作答和修正能力保存在模型参数中。"
date: 2026-12-23
categories:
  - 论文分享
  - arXiv
  - '2026'
---

[论文原文（arXiv）](https://arxiv.org/abs/2611.30965) · [作者代码（GitHub）](https://github.com/uanu2002/TT-RSI)

## 要解决的问题

![多数投票与递归改进的对比](./motivation.png)

递归自我改进为实现超级智能提供了一条可行的道路。但是目前在无标签数据集的方法上，大多数依赖自洽性。让模型独立多次生成解决方法，以出现次数最多的结果为伪标签。这样就会导致两个问题

- 伪标签不一定就是正确的标签，可能会导致对不正确的多数答案的加强

- 伪标签并不一定可靠，所以其中的推理过程就不能使用

## 现有方法

### Test-time scaling

之前关于这部分内容基本上是三条研究思路，Self-Consistency，通过多次并行采样来得到伪标签之后进行聚合，Self-Refine，这个基本上是串行来做，基于上一次结果来做修改，还有一个是增加单次推理的成本，比如CoT等等，但是容易出现重复输出的现象，而我们这里通过In-Context RSI的方式来缓解这种重复输出的方式。

### Label-free test-time training

基本上就是使用自生成监督的方式来对没有标签的输入做自适应。而我们的In-Weight RSI使用的是连续的解决方案来作为教师参考，从更加精细的角度而不是从更多数的较多来获得指导

### Self-improvement and distillation

包括用正确性反馈训练自生成尝试（如 STaR、SCoRe）、递归训练框架、演化算法/智能体、以及把部署经验固化到参数里；其中的 On-policy self-distillation（OPSD，在线自蒸馏） 用上下文信息构造密集的（token 级）老师监督。TT-RSI 借用了 OPSD 的蒸馏机制，并把经典的 amplify-then-distill（先放大、再蒸馏） 闭环搬到了测试时，用 In-Context RSI 临时放大解题能力，再用 In-Weight RSI 把连续精炼蒸馏进权重，打通了推理时扩展与测试时训练之间的循环。

## 做出的贡献

- 提出了一种递归式的自我完善框架，提出了TT-RSI，通过在测试时扩展【纵向的】和测试时【内化两种能力】训练超越了以伪标签为基准的方法

- 提出了两个相互促进的部分，In-Context RSI和In-Weight RSI，将逐次求精提炼为回答能力和求精能力，从而实现互相强化

- 做了证明，效率高了，准确性也高了

## 具体method

![TT-RSI 框架与两种递归改进方式](./framework.png)

### In-Context RSI

作者认为，在Self-Consistency的形式下，尽管某一次的尝试解答是错误的，但是其中也有值得参考的正确链路，而Self-Consistency没有做保留，将其直接删除了，作者提出了In-Context RSI，它通过串行的方式，结合上一次的轨迹和答案，采用中性的词汇，让model自行决定保留和丢弃，不做前期的约束或者正确性判断【有论文证明有问题】。

给定一个问题<span>q</span>，我们先让model生成其一个初始解答，<span>a<sub>1</sub> ∼ π<sub>θ</sub>(· | q)</span>，之后的每一次回答，都会给model上一轮的全部链条和最后结果，这样的话下一次的回答生成就可以自行来定位到上一次回答链条中可能出错的部分，进行改善。而且我们在输入Prompt的时候，设定上一次的回答为“先前的尝试”，不带有任何对错偏向，让model自行来进行判断是否采用，采用什么，经过一定的步数，得到最后的结果。

然后做了一个计算

<span>f</span><strong>（fix rate，修复率）</strong>：原本<strong>错</strong>的题，这一步被改<strong>对</strong>的概率。

<span>b</span><strong>（break rate，破坏率）</strong>：原本<strong>对</strong>的题，这一步被改<strong>坏</strong>的概率。

<span>f(1 - acc<sub>1</sub>) > b · acc<sub>1</sub></span>

<span>1 - acc<sub>1</sub></span> 是错题比例，乘上 <span>f</span> 就是“这一步救回来的题有多少”。<span>acc<sub>1</sub></span> 是对题比例，乘上 <span>b</span> 就是“这一步改崩的题有多少”。只有<strong>救回来的 \> 改崩的</strong>，准确率才会比第一次做题（<span>acc<sub>1</sub></span>）高。

<span>极限准确率 = f / (f + b)</span>，这个是为了证明自己修改方案更好【上限更高】

### In-Weight RSI

由于In-Context RSI只在一轮中进行精炼，我们希望将这种能力给保存下来给下一次使用，所以我们这里设计了In-Weight RSI。理想情况下，训练可以吸收整个链条的全部效益。然而，长链的生成成本很高，而且其后期的解决方案与学生的早期尝试有很大的不同，使得教师对学生自己的展示的指导不那么可靠。这就提出了一个问题：是否可以仅对链条上的局部关系进行监督，从而避免这些问题。

幸运的是，我们的链条本质上就是做了两个工作，精炼和回答问题。我们只需要训练这两个能力就可以了，对于每一种工作，我们都抽取一个学生回答<span>y<sub>0</sub> ∼ π<sub>θ</sub>(· | q)</span>【回答】还有一个<span>y<sub>1</sub> ∼ π<sub>θ</sub>(· | q, a<sub>1</sub>)</span>【精炼】

<span>L<sub>ans</sub> = D(sg[π<sub>θ₀</sub>(· | q, a<sub>1</sub>)] ‖ π<sub>θ</sub>(· | q))</span>

回答蒸馏，可以理解为教师模型看了问题和答案做出来的回答和学生模型直接回答的差异度

<span>L<sub>ref</sub> = D(sg[π<sub>θ₀</sub>(· | q, a<sub>2</sub>)] ‖ π<sub>θ</sub>(· | q, a<sub>1</sub>))</span>

精炼蒸馏，可以理解为教师模型看了问题和第二版的精炼输出的内容做出来的回答和学生模型看了问题和第一版的精炼输出的内容做出来的回答之间的差异度

<span>L<sub>Rec</sub> = L<sub>ans</sub> + L<sub>ref</sub></span>

<strong>加速蒸馏：【这个部分感觉不是很必须的东西，有点像是工程的锦上添花】</strong>

<span>L<sub>Acc</sub> = D<sub>ω</sub>(sg[π<sub>θ₀</sub>(· | q, a<sub>2</sub>)] ‖ π<sub>θ</sub>(· | q))</span>

相当于提前让模型看到后一步的内容来做回答，从而加速精炼和回答的收敛，这是我个人认为的

<span>ω<sub>t</sub> = 1 - α + 2α d<sub>t</sub> / (d<sub>t</sub> + τ)</span>

这个用来计算rec和acc两个loss的权重

- <span>d<sub>t</sub></span><strong>（guidance shift，指导偏移量）</strong>：在同一个前缀 <span>y<sub>0,&lt;t</sub></span> 下，老师看了 <span>a<sub>1</sub></span> 和看了 <span>a<sub>2</sub></span> 时，预测下一个 token 的概率分布之间的<strong>总变差距离（Total Variation distance）</strong>。<span>d<sub>t</sub></span> 越大，说明从 <span>a<sub>1</sub></span> 改到 <span>a<sub>2</sub></span> 在这个 token 位置<strong>改动/影响越大</strong>。

- <span>α ∈ (0, 1)</span>：控制加权强度的超参数（论文里取 <span>α = 0.5</span>）。

- <span>τ > 0</span>：控制变化尺度的平滑参数（论文里取 <span>τ = 10<sup>−4</sup></span>）。

<span>L = L<sub>Rec</sub> + w<sub>Acc</sub> L<sub>Acc</sub></span>

最后这个就是最终的一个蒸馏时候的损失，包含了单步的回答损失，精炼损失以及跨一步的加速损失。

## 实验

### 主实验

![TT-RSI 与基线的主实验结果](./main-results.png)

In-Weight RSI（无缩放）平均比 Base 高 +5.79%，说明精炼监督全面优于多数投票监督；完整 TT-RSI，平均比 Base 高 +13.89%，比最强基线 `TTPO + SC` 高 +4.79%，训练收益能同时保留在首次作答和推理时精炼中；1.7B 亮点：In-Weight RSI 的首次作答（41.99%）已超过 Base + In-Context RSI 精炼 10 步后（39.73%）。符合 Theorem 1 的“后期压缩进首次作答”

### 消融实验

![完整解答与中性提示的消融实验](./context-ablation.png)

完整设计准确率最高（<strong>63.59%</strong>），平衡点最高（<strong>65.42%</strong>，fix 3.84% / break 1.96%）。只给最终答案：准确率 -4.28%，break 率几乎翻倍（3.95%）。指令式纠错：准确率 -3.16%，fix 率下降。无关参考：低于 Base（-3.23%），fix 和 break 都极高。说明完整解答参考 + 中性提示让模型自主使用，能在纠正错误和保持正确之间取得最优平衡；平衡点公式能准确预测实际表现（误差在 1.83% 内）

![递归蒸馏和加速蒸馏的消融实验](./weight-ablation.png)

Recursive 比单用 <span>L<sub>ref</sub></span> 在 AIME26/HMMT26 上高 +1.95% / +1.01%，加 <span>L<sub>Acc</sub></span> 后再涨 <strong>+1.11% / +0.76%，</strong>再加 <span>(a<sub>2</sub>, a<sub>3</sub>)</span> 仅 +0.28% / 0%。联合训练作答和精炼有效；加速蒸馏有额外增益；<strong>只取 </strong><span>(a<sub>1</sub>, a<sub>2</sub>)</span><strong> 一对就够了</strong>（验证 Proposition 3）

### Improver增强证明

对比“用<strong>固定初始模型</strong>生成 <span>(a<sub>1</sub>, a<sub>2</sub>)</span>”和“用<strong>当前更新中模型</strong>生成 <span>(a<sub>1</sub>, a<sub>2</sub>)</span>”。动态参考在首次作答上高 +1.67% / +3.79%，在 10 步精炼后（<span>a<sub>11</sub></span>）分别高 <strong>+8.89% / +3.79%。证明了闭环的“滚雪球效应”：更新后的模型能产出更强的参考答案，反过来进一步提升训练</strong>

![初始多数投票错误的六道题上的表现](./majority-errors.png)

在 AIME26 上对每题独立采样 64 次，专门挑出 Base 模型<strong>多数投票判错的 6 道题。</strong>多个基于多数投票的基线（TTRL/TTPO/CANON/U-OPSD）在这 6 题上表现甚至<strong>低于 Base，</strong>In-Weight RSI 将这 6 题的 `avg@64` 从 5.73% 提升到 <strong>12.76%</strong>，并让其中 <strong>2/6</strong> 的题多数投票翻盘变对。证明精炼监督确实能<strong>突破初始错误多数</strong>，而不是像 SC 方法那样不断强化错答案

![推理准确率与生成 token 数量对比](./token-budget.png)

In-Context RSI 在第 5 次尝试时就超过了 10 次采样的 SC，且<strong>生成 token 少了 68.6%。</strong>在同等 token 预算下，准确率仍领先 +2.13%。

## Limitation

评估只涉及到了数学相关问题，模型也不大，模型家族也没有涵盖很多。

## 启发

1. Introduction的写法 先简要说明背景【意义啊，社会背景等等】，研究现状【大致提几个大方向，详细的写到related work里】，之后说明问题【现有方法有哪些问题没解决，gaps】，然后通过一些手段引入我们自己的想法【这里一般会有一个Insight启发，然后引出我们的框架】，之后介绍我们自己的model和贡献【三点，提出了框架，解决了问题，进行了实验】

2. 这个RSI的相关实验是让我比较惊艳的，证明RSI不能只证明其Solver的能力增强了，还要证明其Improver的能力也增强了，但是在蒸馏里Solver和Improver同时增强能力了，因为两个损失项
