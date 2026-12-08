interface Profile {
  name: string;
  affiliation: string;
  bio: string;
  interests: { title: string; description: string }[];
  education: { school: string; college: string; program: string; period?: string }[];
  links: { label: string; href: string }[];
}

export const profile: Profile = {
  name: '梁雅栋',
  affiliation: '华中师范大学',
  bio: '你好，我是梁雅栋，在华中师范大学学习大数据管理与应用。我关注多模态智能体如何根据新证据修正判断，以及如何从失败中改进推理策略。近期，我以短视频事实核查和有害模因检测为切入点，探索智能体如何在新线索出现时调整核查计划，以及如何利用错例改进判别策略。',
  interests: [
    { title: '多模态推理与事实核查', description: '结合图像、文本和视频线索核查主张，研究新证据如何改变取证计划和最终判断。' },
    { title: '智能体自演化', description: '研究智能体如何挑选有代表性的错例，从验证反馈中提炼经验，并将经验应用到新任务。' },
    { title: '世界模型', description: '关注模型如何从有限观测中推断当前状态，并随新观测更新对后续变化的预测。' },
  ],
  education: [
    { school: '华中师范大学', college: '信息管理学院', program: '大数据管理与应用（本科）', period: '2023.09 – 2027.06' },
    { school: '同济大学', college: '计算机学院', program: '计算机技术', period: '2027.09 – 2033.03（预计）' },
  ],
  links: [],
};
