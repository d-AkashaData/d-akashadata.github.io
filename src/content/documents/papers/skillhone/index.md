---
title: "SkillHone: A Harness for Continual Agent Skill Evolution Through Persistent Decision History 【EMNLP 2026】"
description: "SkillHone 如何记录每轮技能修改的原因、评测证据和最终决定，让智能体在后续迭代中复用经验、避免重复试错。"
date: 2026-12-21
categories:
  - 论文分享
  - EMNLP
  - '2026'
---

## 解决的问题

目前SKILL的相关研究仅局限于在具体的任务和环境下运行，现有方法能够有效提高这些有界环境下的运行效果，并给出最终修改后的SKILL，但是关于其中如何去修改，如何去判断，如何去优化到最后版本的SKILL的具体任务轨迹并没有保存下来。

## 贡献

1. 发现了SKILL改进和SKILL维护之间存在缺陷，现有方法在单轮优化中不能保证SKILL的可维护性，感觉就是有点目光短浅，只看到了前一个的状态，在优化中可能出现重复循环的情况。

2. 引入了SkillHone通用工具，用于持续的长期的技能改进，使用不同的角色来负责诊断、修订、取证等

3. 经过验证，SkillHone 可以改善公开基准和部署中的SKILL开发。

## 现有的方法

现有有关SKILL能力提升的方法有两条主要路线

1. SKILL创建：将任务描述、示例或者支持文档等内容转化为可加载的SKILL

2. SKILL优化：使用代码，提示等对SKILL进行迭代、突变、评估和选择等等

这些路线对于SKILL在单次优化运行中产生或者改善技能很有用，但是它们在很大程度上是将输出视作更好的工作。但是在多轮优化中，决策的思路，执行的轨迹这些都可以进一步凝练为原则或者经验知识来指导后续SKILL的进一步优化。持久的决策历史记录可以让以后的优化了解每次修订的原因，并避免重新引入过时的修复。如果没有此上下文，本地合理的修复可能会重复旧的编辑或使以后的优化变得更加困难。

## Method

![SkillHone 整体架构](./architecture.png)

第一步建立两个SKILL库，skill库存储正在演化的skill，包括指令文件、脚本、参考文档和模板，skill-eval库，存放所有评测资产，包括练习题探针（Probes x<sub>k</sub>）、标准答案（Oracle targets y<sub>k</sub>）、验证器（Validators φ<sub>k</sub>）、溯源元数据（π<sub>k</sub>）、完整执行轨迹（Traces）、回归测试集以及脱敏后的评测报告（Redacted reports）。优化侧只优化skill库，不接触skill-eval中的原始标准答案、验证器和原始轨迹，评测侧只看skill-eval库。

### SkillHone Harness

SkillHone将一次循环步骤分为优化和评估调度两部分。将其形式化为 M = (T<sub>opt</sub>, T<sub>eval</sub>, D)

T<sub>opt</sub>是优化Agent团队，T<sub>eval</sub>是评估Agent团队，D是运行时的调度程序。优化团队负责维护skill库，检查当前技能、读取先前的决策记录和失败摘要、形成诊断、提出建议、进行修改并记录接受的结果。评估团队在skill-eval库上运行，检查报告、分析、执行结果并进行评估。最后生成评估报告，传给优化方。

### Persistent Decision History

![持久决策历史记录](./history.png)

论文规定，每一轮迭代都要存下一条结构化的决策记录 h<sub>t</sub> = (q<sub>t</sub>, r<sub>t</sub>, e<sub>t</sub>, o<sub>t</sub>)：

- q<sub>t</sub>**（诊断）**：这一轮发现了什么问题。

- r<sub>t</sub>**（候选修改）**：针对这个问题提出了什么修改方案。

- e<sub>t</sub>**（脱敏评测证据）**：评估方测完这个修改方案后，给回来的脱敏结果。

- o<sub>t</sub>**（最终结果）**：拍板决定——**接受（ACCEPT）**、**打回重改（REVISE）**、**拒绝（REJECT）**，或者**先搁置（DEFER）**。

当评估方发来一份新的脱敏报错 Ẽ<sub>t</sub> 时，优化方会先去翻历史记录 ℋ<sub>&lt;t</sub>，主要干三件事：**重温旧诊断**：看看以前是不是遇到过类似根因。**复活并微调旧补丁**：以前被拒绝的方案，在现在的新环境/新证据下可能变得可行了，可以拿出来改改再用。**避坑**：跳过那些以前已经证明行不通的重复修改。

## Experiment

### 主实验

![GAIA 与 WebWalkerQA-EN 主实验结果](./benchmarks.png)

用 Qwen3.6-35B-A3B 作为执行底座，对比带商业搜索的深度研究 Agent，以及 Skill-Creator、Hermes-SE 等技能演化基线。SkillHone 全面领先（GAIA 64.6%、WebWalkerQA-EN 66.4%），不仅反超商业深度研究 Agent（分别高出 **15.8 / 3.2 分**），也大幅领先 Hermes-SE（+14.2 / +13.4 分）和 Skill-Creator（+20.5 / +28.3 分）。

### 跨模型迁移

![迁移到 Claude Sonnet 4.6 的实验结果](./transfer.png)

把在 Qwen 上磨炼出来的最终技能包，**不做任何重新优化**，直接换到 Claude Sonnet 4.6 上跑 GAIA。准确率达到 **72.4%**，依然比 Hermes-SE 高 10.2 分。这证明涨点来自技能包本身沉淀的通用工作流，而不是对某一个特定模型的过拟合。

### 消融实验

![决策历史与角色隔离的消融实验](./ablation.png)

两者都不可或缺，但决策历史贡献最大——去掉决策历史在两个榜单上暴跌 13.4 / 10.9 分，而去掉角色隔离掉分约一半（6.4 / 5.3 分）。

## Limitation

暂时没看出来什么限制，虽然是EMNLP的，但是是Industry的，比较偏工业界，做的实验以及一些方法设计很明显比较简洁，但是说的确实有点模糊

## 启发

主要是SKILL的优化形式，保存之前的轨迹来保证长期的优化，对我来说可能没有很大的触动、只不过我自己想了一些思路，如果使用因果归因的方式来去找到有益的技能块，之后重组，再使用因果发现的方法来找到重组之后还缺失的技能块，之后拼接成完整的SKILL，会不会更有助于我们来去做任务。甚至拼接成的SKILL，是不是也可以作为更好的SKILL放入到SKILL块中。
