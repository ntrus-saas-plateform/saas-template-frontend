import { NextResponse } from "next/server";

/** Backward-compatible login URL; Edge owns the frontend's sole auth flow. */
export function GET(req: Request) {
  return NextResponse.redirect(new URL("/api/edge-auth/login", req.url));
}
