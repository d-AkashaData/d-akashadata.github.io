import { getCollection } from 'astro:content';

export type Category = {
  label: string;
  path: string[];
  count: number;
  children: Map<string, Category>;
};

export const blogName = '研读笔记';
export const homeUrl = import.meta.env.BASE_URL;
export const archiveUrl = `${homeUrl}archive/`;
export const noteSections = [
  { id: 'papers', root: '论文分享', title: '论文笔记', description: '按会议和年份查阅论文阅读笔记。' },
  { id: 'tech', root: '技术分享', title: '技术笔记', description: '按技术主题查阅实践记录和工具笔记。' },
] as const;
export type NoteSection = (typeof noteSections)[number];

export function sectionUrl(section: NoteSection) {
  return `${homeUrl}${section.id}/`;
}

export function categoryUrl(path: string[]) {
  const section = noteSections.find(({ root }) => root === path[0]);
  const base = section ? sectionUrl(section) : archiveUrl;
  const categories = section ? path.slice(1) : path;
  return categories.length ? `${base}?${new URLSearchParams(categories.map(label => ['category', label]))}` : base;
}

export function documentUrl(id: string) {
  return `${homeUrl}documents/${id.split('/').map(encodeURIComponent).join('/')}/`;
}

export function formatDate(date: Date) {
  return date.toISOString().slice(0, 10);
}

export async function getDocuments() {
  const documents = await getCollection('documents', ({ data }) => !data.draft);
  return documents.sort((a, b) => b.data.date.getTime() - a.data.date.getTime() || a.id.localeCompare(b.id));
}

export function getCategories(documents: Awaited<ReturnType<typeof getDocuments>>, parent: string[] = []) {
  const root = new Map<string, Category>();
  for (const { data: { categories } } of documents) {
    let children = root;
    for (const [offset, label] of categories.slice(parent.length).entries()) {
      const index = parent.length + offset;
      let node = children.get(label);
      if (!node) {
        node = { label, path: categories.slice(0, index + 1), count: 0, children: new Map() };
        children.set(label, node);
      }
      node.count++;
      children = node.children;
    }
  }
  return root;
}
