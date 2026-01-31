import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Token Inspector - OIDC Debug Tool",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
