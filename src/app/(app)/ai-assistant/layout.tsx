import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "AI Assistant",
  description: "Career coaching suggestions for your CVs.",
};

export default function AiAssistantLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
