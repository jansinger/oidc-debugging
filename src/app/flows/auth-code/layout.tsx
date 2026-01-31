import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Auth Code + PKCE - OIDC Debug Tool",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
