import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Token Vault - OIDC Debug Tool",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
