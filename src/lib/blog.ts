import fs from "node:fs";
import path from "node:path";
import { marked } from "marked";

const BLOG_DIR = path.join(process.cwd(), "content", "blog");

export type Faq = { q: string; a: string };

export type Post = {
  slug: string;
  title: string;
  description: string;
  date: string;
  keywords: string[];
  body: string;
  html: string;
  faqs: Faq[];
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
    if (
      (val.startsWith('"') && val.endsWith('"')) ||
      (val.startsWith("'") && val.endsWith("'"))
    ) {
      val = val.slice(1, -1);
    }
    data[key] = val;
  }
  return { data, body: m[2] };
}

function parseKeywords(v: string | undefined): string[] {
  if (!v) return [];
  return v
    .replace(/^\[|\]$/g, "")
    .split(",")
    .map((s) => s.trim().replace(/^["']|["']$/g, ""))
    .filter(Boolean);
}

/** Pulls "### Question" + answer paragraphs out of the FAQ section. */
function extractFaqs(body: string): Faq[] {
  const idx = body.search(/^##\s+(FAQ|Frequently asked questions)/im);
  if (idx === -1) return [];
  const section = body.slice(idx).split(/\r?\n/).slice(1).join("\n");
  const next = section.search(/^##\s/m);
  const faqText = next === -1 ? section : section.slice(0, next);
  const faqs: Faq[] = [];
  for (const block of faqText.split(/^###\s+/m).slice(1)) {
    const [q, ...rest] = block.split(/\r?\n/);
    const a = rest
      .join(" ")
      .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
      .replace(/[*_`]/g, "")
      .replace(/\s+/g, " ")
      .trim();
    if (q && a) faqs.push({ q: q.trim(), a });
  }
  return faqs;
}

function loadPost(file: string): Post {
  const slug = file.replace(/\.md$/, "");
  const raw = fs.readFileSync(path.join(BLOG_DIR, file), "utf8");
  const { data, body } = parseFrontmatter(raw);
  return {
    slug,
    title: data.title ?? slug,
    description: data.description ?? "",
    date: data.date ?? "",
    keywords: parseKeywords(data.keywords),
    body,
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
    .map(loadPost)
    .sort((a, b) => (a.date < b.date ? 1 : -1));
}

export function getPost(slug: string): Post | undefined {
  return getAllPosts().find((p) => p.slug === slug);
}
