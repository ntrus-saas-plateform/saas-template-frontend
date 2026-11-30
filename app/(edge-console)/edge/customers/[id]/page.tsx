"use client";

import { use } from "react";
import { EdgeCustomerDetailModule } from "@/components/edge/customers/edge-customer-detail-module";

export default function EdgeCustomerDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  return <EdgeCustomerDetailModule accountId={id} />;
}
