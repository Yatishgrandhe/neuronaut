import type { Metadata } from "next";
import { Suspense } from "react";
import { Loader } from "@/components/loader";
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

export default function TestOutPage({ params }: PageProps<"/test-out/[moduleId]">) {
  // URL data is read inside Suspense, as on the lesson and unit pages.
  return (
    <Suspense fallback={<Loader full />}>
      <TestOutBody params={params} />
    </Suspense>
  );
}

async function TestOutBody({ params }: { params: PageProps<"/test-out/[moduleId]">["params"] }) {
  const { moduleId } = await params;
  const m = getModule(moduleId);
  if (!m) notFound();
  return <TestOut moduleId={m.id} />;
}
