import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { EdgeDomainHub } from "@/components/edge/domain-hub/edge-domain-hub";
import { EDGE_DOMAINS, findEdgeDomain } from "@/lib/edge/nav-registry";

export function generateStaticParams() {
  return EDGE_DOMAINS.map((d) => ({ domain: d.id }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ domain: string }>;
}): Promise<Metadata> {
  const { domain } = await params;
  const def = findEdgeDomain(domain);
  return {
    title: def ? `${def.title} | Console Edge` : "Console Edge",
    description: def?.summary,
  };
}

export default async function EdgeDomainHubPage({
  params,
}: {
  params: Promise<{ domain: string }>;
}) {
  const { domain } = await params;
  if (!findEdgeDomain(domain)) notFound();
  return <EdgeDomainHub domainId={domain} />;
}
