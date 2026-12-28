import type { Metadata } from "next";
import Link from "next/link";
import { Header } from "@/components/header";
import { JsonLd, breadcrumbLd } from "@/components/seo-blocks";
import { getAllPosts } from "@/lib/blog";

export const metadata: Metadata = {
  title: "Cheap Flights from India: Fare Guides & Booking Tips | FlockFare",
  description:
    "Route guides, fare ranges and booking tips for Indian flyers and the diaspora flying home. Written by FlockFare.",
  alternates: { canonical: "/blog" },
};

export default function BlogIndex() {
  const posts = getAllPosts();
  return (
    <main id="main" className="flex-1">
      <Header />
      <JsonLd
        data={breadcrumbLd([
          { name: "Home", path: "/" },
          { name: "Blog", path: "/blog" },
        ])}
      />
      <section className="max-w-[900px] mx-auto px-6 py-12">
        <p className="ff-eyebrow mb-2">BLOG</p>
        <h1 className="text-[clamp(2rem,4vw,3.25rem)] font-display font-black tracking-tight leading-tight">
          Cheap flights from India: fare guides
        </h1>
        <p className="text-ffgray-500 mt-3 max-w-2xl">
          Fare ranges, cheapest months and booking tips for the routes Indian flyers search most.
        </p>
        <ul className="mt-10 flex flex-col gap-5">
          {posts.map((p) => (
            <li key={p.slug}>
              <Link
                href={`/blog/${p.slug}`}
                className="bg-paper border-4 border-ink rounded-[20px] shadow-brut-sm p-6 block no-underline text-ink hover:-translate-y-0.5 hover:-translate-x-0.5 hover:shadow-brut transition-transform"
              >
                <time className="font-mono text-[11px] tracking-[0.15em] uppercase text-ffgray-500" dateTime={p.date}>
                  {p.date}
                </time>
                <h2 className="font-display font-black text-xl mt-1">{p.title}</h2>
                <p className="text-ffgray-500 text-sm mt-2">{p.description}</p>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}
