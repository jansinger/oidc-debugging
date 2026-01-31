import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Client Credentials - OIDC Debug Tool",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
