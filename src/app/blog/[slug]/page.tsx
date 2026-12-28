import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Header } from "@/components/header";
import { EmailCapture } from "@/components/email-capture";
import { JsonLd, SITE_URL, breadcrumbLd, faqLd } from "@/components/seo-blocks";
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
    <main id="main" className="flex-1">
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
      <article className="max-w-[760px] mx-auto px-6 py-12">
        <div className="flex items-center gap-2 font-mono text-[11px] tracking-[0.15em] uppercase text-ffgray-400 mb-6">
          <Link href="/blog" className="hover:text-violet no-underline">
            Blog
          </Link>
          <span>&rarr;</span>
          <time dateTime={post.date} className="text-ink">
            {post.date}
          </time>
        </div>
        <div className="blog-prose" dangerouslySetInnerHTML={{ __html: post.html }} />
        <aside className="mt-12 bg-lime-tint border-4 border-ink rounded-[20px] p-6">
          <h2 className="font-display font-black text-xl">Get free fare drop alerts</h2>
          <p className="text-ffgray-500 text-sm mt-2 mb-4">
            FlockFare checks fares from Mumbai, Delhi, Bangalore and Indore every day and emails you when a price falls
            40% or more below normal. Free, at most five alerts a week.
          </p>
          <EmailCapture />
        </aside>
      </article>
    </main>
  );
}
