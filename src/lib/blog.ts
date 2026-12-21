import fs from "node:fs";
import path from "node:path";
import { marked } from "marked";

const BLOG_DIR = path.join(process.cwd(), "content", "blog");

export type PostMeta = {
  slug: string;
  title: string;
  description: string;
  date: string;
  keywords: string[];
};

export type Post = PostMeta & {
  html: string;
  faqs: { q: string; a: string }[];
  wordCount: number;
};

function parseFrontmatter(raw: string): { data: Record<string, string>; body: string } {
  const m = raw.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/);
  if (!m) return { data: {}, body: raw };
  const data: Record<string, string> = {};
  for (const line of m[1].split(/\r?\n/)) {
    const i = line.indexOf(":");
    if (i === -1) continue;
    const key = line.slice(0, i).trim();
    let val = line.slice(i + 1).trim();
    if (/^".*"$/.test(val)) val = val.slice(1, -1);
    data[key] = val;
  }
  return { data, body: m[2] };
}

/** Pulls Q/A pairs from the "## FAQ" section: each "### question" followed by its answer paragraph(s). */
function extractFaqs(body: string): { q: string; a: string }[] {
  const idx = body.search(/^##\s+(FAQ|Frequently asked questions)/im);
  if (idx === -1) return [];
  const section = body.slice(idx).split(/\r?\n/).slice(1).join("\n");
  const stop = section.search(/^##\s/m);
  const faqBody = stop === -1 ? section : section.slice(0, stop);
  const out: { q: string; a: string }[] = [];
  for (const chunk of faqBody.split(/^###\s+/m).slice(1)) {
    const [q, ...rest] = chunk.split(/\r?\n/);
    const a = rest
      .join(" ")
      .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
      .replace(/[*_`]/g, "")
      .replace(/\s+/g, " ")
      .trim();
    if (q && a) out.push({ q: q.trim(), a });
  }
  return out;
}

function readPost(file: string): Post {
  const raw = fs.readFileSync(path.join(BLOG_DIR, file), "utf8");
  const { data, body } = parseFrontmatter(raw);
  return {
    slug: file.replace(/\.md$/, ""),
    title: data.title ?? file,
    description: data.description ?? "",
    date: data.date ?? "",
    keywords: (data.keywords ?? "").split(",").map((k) => k.trim()).filter(Boolean),
    html: marked.parse(body, { async: false }) as string,
    faqs: extractFaqs(body),
    wordCount: body.split(/\s+/).filter(Boolean).length,
  };
}

export function getAllPosts(): Post[] {
  if (!fs.existsSync(BLOG_DIR)) return [];
  return fs
    .readdirSync(BLOG_DIR)
    .filter((f) => f.endsWith(".md"))
    .map(readPost)
    .sort((a, b) => (a.date < b.date ? 1 : -1));
}

export function getPost(slug: string): Post | undefined {
  return getAllPosts().find((p) => p.slug === slug);
}
