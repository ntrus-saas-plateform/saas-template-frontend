import { NextResponse } from "next/server";
import { sql } from "@/lib/db";

export const runtime = "nodejs";

/**
 * Proves Lakebase Postgres connectivity via DATABASE_URL (Neon pooled).
 * GET /api/db-health → { ok, version, branch }
 */
export async function GET() {
  if (!process.env.DATABASE_URL) {
    return NextResponse.json(
      { ok: false, error: "DATABASE_URL is not set" },
      { status: 503 },
    );
  }

  try {
    const rows = await sql`SELECT version() AS version, current_database() AS database`;
    const row = rows[0] as { version: string; database: string } | undefined;
    return NextResponse.json({
      ok: true,
      version: row?.version ?? null,
      database: row?.database ?? null,
      branch: process.env.NEON_BRANCH ?? null,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    return NextResponse.json({ ok: false, error: message }, { status: 500 });
  }
}
