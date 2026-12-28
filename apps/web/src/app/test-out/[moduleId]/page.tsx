import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getModule, modules } from "@neuronaut/core";
import { TestOut } from "@/components/test-out";

export function generateStaticParams() {
  return modules.map((m) => ({ moduleId: m.id }));
}

export async function generateMetadata({ params }: PageProps<"/test-out/[moduleId]">): Promise<Metadata> {
  const m = getModule((await params).moduleId);
  return { title: m ? `Test out: ${m.title}` : "Test out", robots: { index: false } };
}

// No Suspense fallback: the page you are on stays until this one is whole, so the camera travels onto
// real content. Every id is prerendered (generateStaticParams), so the wait is one static file.
export const instant = false;

export default async function TestOutPage({ params }: PageProps<"/test-out/[moduleId]">) {
  const { moduleId } = await params;
  const m = getModule(moduleId);
  if (!m) notFound();
  return <TestOut moduleId={m.id} />;
}
