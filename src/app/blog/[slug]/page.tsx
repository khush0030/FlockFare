import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Header } from "@/components/header";
import { JsonLd, SITE_URL, faqLd, breadcrumbLd } from "@/components/seo-blocks";
import { getAllPosts, getPost } from "@/lib/blog";

export const dynamicParams = false;

export function generateStaticParams() {
  return getAllPosts().map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const post = getPost(slug);
  if (!post) return {};
  return {
    title: `${post.title} | FlockFare`,
    description: post.description,
    keywords: post.keywords,
    alternates: { canonical: `/blog/${post.slug}` },
    openGraph: {
      type: "article",
      title: post.title,
      description: post.description,
      publishedTime: post.date,
      url: `/blog/${post.slug}`,
    },
  };
}

export default async function BlogPost({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const post = getPost(slug);
  if (!post) notFound();

  const articleLd = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: post.title,
    description: post.description,
    datePublished: post.date,
    dateModified: post.date,
    inLanguage: "en-IN",
    keywords: post.keywords.join(", "),
    mainEntityOfPage: `${SITE_URL}/blog/${post.slug}`,
    author: { "@type": "Organization", name: "FlockFare", url: SITE_URL },
    publisher: { "@type": "Organization", name: "FlockFare", url: SITE_URL },
  };

  return (
    <>
      <Header />
      <JsonLd data={articleLd} />
      {post.faqs.length > 0 && <JsonLd data={faqLd(post.faqs)} />}
      <JsonLd
        data={breadcrumbLd([
          { name: "Home", path: "/" },
          { name: "Blog", path: "/blog" },
          { name: post.title, path: `/blog/${post.slug}` },
        ])}
      />
      <main id="main" className="mx-auto w-full max-w-3xl px-5 py-12">
        <Link href="/blog" className="ff-eyebrow">
          Blog
        </Link>
        <p className="ff-mono mt-3 text-[11px] text-ffgray-500">{post.date}</p>
        <article className="blog-prose mt-2" dangerouslySetInnerHTML={{ __html: post.html }} />
        <aside className="mt-12 rounded-[var(--radius-lg)] border-4 border-ink bg-lime p-6 shadow-[var(--shadow-brut)]">
          <h2 className="text-2xl">Get free fare alerts</h2>
          <p className="mt-2">
            FlockFare checks fares from India every day and tells you when one drops well below normal.
          </p>
          <Link href="/deals" className="btn btn-lime mt-4 bg-paper">
            See live deals and join free alerts
          </Link>
        </aside>
      </main>
    </>
  );
}
