import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "FlockFare Pro: Mistake Fare Alerts First | ₹799/year",
  description:
    "Get flight deal and mistake fare alerts from India 4 hours before free members, plus business class drops. ₹799/year incl. GST, 7-day refund.",
  alternates: { canonical: "/upgrade-pro" },
};

export default function UpgradeProLayout({ children }: { children: React.ReactNode }) {
  return children;
}
