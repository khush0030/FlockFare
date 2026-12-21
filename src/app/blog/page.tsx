import type { Metadata } from "next";
import Link from "next/link";
import { Header } from "@/components/header";
import { getAllPosts } from "@/lib/blog";

export const metadata: Metadata = {
  title: "Flight Fare Guides for Indian Flyers | FlockFare Blog",
  description:
    "Route-by-route fare guides for flights from India: typical prices, cheapest months, airlines and booking tips.",
  alternates: { canonical: "/blog" },
};

export default function BlogIndex() {
  const posts = getAllPosts();
  return (
    <>
      <Header />
      <main id="main" className="mx-auto w-full max-w-3xl px-5 py-12">
        <p className="ff-eyebrow">Blog</p>
        <h1 className="ff-display mt-2 text-4xl sm:text-5xl">Flight fare guides for Indian flyers</h1>
        <p className="mt-4 text-lg text-ffgray-600">
          Typical fares, cheapest months and booking tips for routes out of India.
        </p>
        <ul className="mt-10 space-y-6">
          {posts.map((p) => (
            <li
              key={p.slug}
              className="rounded-[var(--radius-lg)] border-4 border-ink bg-paper p-6 shadow-[var(--shadow-brut-sm)]"
            >
              <p className="ff-mono text-[11px] text-ffgray-500">{p.date}</p>
              <h2 className="mt-1 text-2xl">
                <Link href={`/blog/${p.slug}`} className="hover:text-violet">
                  {p.title}
                </Link>
              </h2>
              <p className="mt-2 text-ffgray-600">{p.description}</p>
            </li>
          ))}
        </ul>
      </main>
    </>
  );
}
