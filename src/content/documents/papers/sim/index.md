---
title: "Self-Improvement Memory Enables Continual Recursive Self-Improvement【Google】"
description: "换了数据集或模型，之前优化 Harness 的经验还能用吗？这篇笔记介绍 SIM 如何记录问题、修改理由和实测结果，并比较跨数据集和跨模型迁移的效果。"
date: 2026-12-24
categories:
  - 论文分享
  - arXiv
  - '2026'
---

[论文原文（arXiv）](https://arxiv.org/abs/2611.18856)

## 要解决的问题

Harness的优化总是要与固定的策略模型或者benchmark挂钩，当两者其中之一改变的时候，优化器必须要决定修改或者复用Harness的哪些部分。但是如果仅仅保留这种Harness的代码，而不保存优化的理由和轨迹“也就是为什么这么优化，怎么一步一步优化到现在的”，就会导致重复修改或者重复错误等情况。

## 贡献

1. 持续的harness优化器，做了一个跨数据集的优化器，这个优化器能够通过使用在前数据集上进行优化的轨迹，原因等经验，让harness在新的数据集上的优化更好更快。

2. 我们提出了一个harness优化的问题，当数据集迁移或者model更换的时候，harness的优化要从头再来，没有积累和利用之前优化的经验。

3. 我们在四个领域的数据集上做出了不错的效果。

## 相关工作

### Recursive self-improvement of agent harnesses

基于反馈搜索代码，如 *Meta-Harness* 和 *AHE*，利用执行轨迹和得分在 Harness 代码空间里搜索。自修改与学习编辑策略，有的让 Agent 直接改自己的系统（*Self-Harness / DGM / Hyperagents*），有的用强化学习训练专门“改 Harness 的策略”（*Harness-R1*）。软硬兼施，如 *SIA*，把修改 Harness 和更新底层任务模型权重结合起来。

### Transfer of evolved harnesses

演化后的 Harness 在未见任务、其他模型或下游基准上能保留部分收益（如 *Meta-Harness*、*AHE*、*PluginRSI*），但一些新方法会刻意通过模块化编辑（*ModularRSI*）、正则化搜索（*RRSI*）或分离通用/专用机制（*Harmony Harness*）来提高泛化性。实际效果依然高度依赖“模型和 Harness 的交互”，*PluginRSI* 也会在后续优化中复用插件库。

### Memory of the improvement process

前人虽然已经存了各种形式的优化记忆并尝试跨任务复用，但缺乏受控的结构化因果记录；本文 SIM 把“**问题→修改→预测/观测结果→来源上下文**”强绑定在一起，并在跨数据集/跨模型迁移中用严格的消融实验（无 SIM / 仅根因 / 完整记录）直接验证了这种记忆的价值。

## 具体方法

![SIM 如何参与 Harness 候选方案的提出、筛选和记忆更新](./sim-framework.png)

首先做一个问题的定义

在一个持续 <span>N</span> 轮（<span>t = 0, …, N-1</span>）的优化中，每轮的 proposer（提议器）<span>P</span> 和 selector（筛选器）<span>S</span> 的工作流可以写成：

<span>𝒞<sub>t</sub> = P(H<sub>t</sub>, F<sub>t</sub>, 𝒟<sub>t</sub>), 　 H<sub>t+1</sub> = 𝒮(H<sub>t</sub>, F<sub>t</sub>, 𝒞<sub>t</sub>, F<sub>t</sub><sup>𝒞</sup>)</span>

- <span>H<sub>t</sub></span>：第 <span>t</span> 轮当前的 Harness 代码。

- <span>F<sub>t</sub></span>：在 <span>𝒳<sup>evo</sup></span> 上跑 <span>H<sub>t</sub></span> 得到的执行反馈（分数、轨迹、报错信息）。

- <span>𝒟<sub>t</sub></span>：常规的运行历史（之前轮次的反馈和代码 diff）。

- <span>𝒞<sub>t</sub></span>：Proposer 根据以上信息生成的 <span>k</span> 个候选 Harness。

- <span>F<sub>t</sub><sup>𝒞</sup></span>：通过预筛选并实际执行后的候选 Harness 的反馈结果。

- <span>H<sub>t+1</sub></span>：Selector 综合考量性能、复杂度、领域特定性和退化风险后选出的下一轮 Harness；如果一个都没看上，就保持 <span>H<sub>t+1</sub> = H<sub>t</sub></span>。

### Self-Improvement Memory

<span>m<sub>i</sub> = (c<sub>i</sub>,  [(a<sub>ij</sub>, o<sub>ij</sub>, p<sub>ij</sub>)]<sub>j</sub>)</span>

其中 <span>j</span> 按时间顺序索引针对该问题做过的所有尝试（attempts），每次尝试包含一个三元组：

- <span>a<sub>ij</sub></span>：具体的修改方案及其理由（modification and rationale）。

- <span>o<sub>ij</sub></span>：预测结果 vs. 实际观测结果（predicted and observed outcomes）——论文特意强调，修改前必须先预测“这次改动能修好哪几个任务”，跑完后再把真实结果（修好了没、有没有漏掉）核对填进去。

- <span>p<sub>ij</sub></span>：来源上下文（provenance），包括领域、基准、策略模型和轮次。

### 接入SIM的RSI

<span>𝒞<sub>t</sub> = P(H<sub>t</sub>, F<sub>t</sub>, 𝒟<sub>t</sub>; ℳ<sub>t</sub>), 　 H<sub>t+1</sub> = 𝒮(H<sub>t</sub>, F<sub>t</sub>, 𝒞<sub>t</sub>, F<sub>t</sub><sup>𝒞</sup>; ℳ<sub>t</sub>)</span>

相当于在提出最初修改和决定最后选项的时候都要看一下这个Memory。

选定候选后，只把被选中的那个候选及其真实评估结果记为 <span>e<sub>t</sub></span>（哪怕这个修改最终退化了或者没修好预期任务，也照样记录），然后执行更新 <span>ℳ<sub>t+1</sub> = 𝒰(ℳ<sub>t</sub>, e<sub>t</sub>)</span>：追加到对应问题下，或新建条目。如果本轮没有接受任何修改，则 <span>e<sub>t</sub> = ∅</span>，记忆不变 <span>ℳ<sub>t+1</sub> = ℳ<sub>t</sub></span>。

【ps：这篇论文本质就是提出了一个跨数据集，跨模型RSI中经验的积累结构，如果按照单数据集的RSI来说，不需要SIM，那个RSI已经成立了，但是一旦要跨数据集，积累的反馈和运行历史会越来越多，我们还要设计适当的检索，这篇文章认为我们其实可以按照bug出现的情况来记录，更方便Agent发现问题和检索参考】

## 实验

![跨数据集迁移实验中不同记忆策略的得分对比](./benchmark-transfer.png)

**跨数据集迁移：**

Full SIM 在全部 6 个设定里都是第一，比 Harness Transfer 高 2.43–4.35 分，比 Problem-Only 高 0.20–6.06 分。只记问题根因（Problem-Only）不稳定，有时甚至比不带记忆的 Harness Transfer 还差（例如 Coding/AHE 里 18.79 vs 20.61），说明必须保留具体的修改方案和实测结果。源任务变强不保证目标任务起步变好：比如 Text cls. / FewShotAll 源任务提分了，但直接搬到目标集起步只有 72.92，低于初始 seed 的 75.72。

![从 Opus 迁移到 Gemini 后四个领域的得分对比](./model-transfer.png)

**跨模型迁移：**

跨模型直接迁移效果极严重：Opus 演化出的 Harness 刚搬到 Gemini 上时，4 个领域起步分全部低于 Gemini 自己的原始 Seed（低 0.60–5.48 分）。没有 SIM 往往救不回来：Harness Transfer 在 3 个领域里最终得分依然不如从头跑的 Cold Start。Full SIM 在全部 4 个领域逆转并登顶，比 Harness Transfer 高出 3.60–11.33 分（Workspace 差距最大，同样从 68.41 起步，SIM 冲到 84.75，无 SIM 只有 73.42）。

## Limitation

算力有限没全跑多 seed、接口和搜索策略没动、SIM 没拆开做细粒度消融，这些都是实验设置问题，目前方法上我没看出来太多缺陷。

## 启发

1. RSI中保留轨迹和记忆，大概率是为了做迁移的时候防止出现旧问题的发生。当然如果做强化学习还能够增强model本身。我想到一个和上一篇[Beyond Self-Consistency: Recursive Self-Improvement at Test Time](/documents/papers/tt-rsi/)的框架很像的一个框架，在Harness执行的时候保存两个东西，一个是优化轨迹，一个是解答 → 做两个优化，任务适配的优化，策略model优化，回答model优化 → 优化之后继续生成轨迹。

2. 我真觉得Introduction有一套自己的写作思路吧，简述背景+简述现有方法+转折提出问题+本文方法启发点+方法简要介绍+贡献

3. 发现这种大厂论文做related work 不喜欢挑刺，一般正常的related work应该是在每一段最后说一下问题和文章本身的创新

4. 是不是要看一些新的东西了，现在搞清楚一个RSI，就看它解决什么问题，保留了旧时代的哪些东西，如果使用这些旧时代的东西来更新新时代。有时候看完摘要基本就知道要干什么了。
