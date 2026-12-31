import crypto from "node:crypto";
import { headers } from "next/headers";
import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";

const BACKEND_BASE = (
  process.env.BACKEND_API_URL ||
  process.env.NEXT_PUBLIC_API_URL ||
  "http://localhost:8000"
).replace(/\/$/, "");

const JWT_SECRET =
  process.env.JWT_SECRET || "ritmoduo-local-dev-secret-change-in-production";

function b64url(input: Buffer | string): string {
  const buf = typeof input === "string" ? Buffer.from(input, "utf8") : input;
  return buf
    .toString("base64")
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/g, "");
}

function signInternalUserToken(user: {
  id: string;
  email: string;
  name: string;
}): string {
  const now = Math.floor(Date.now() / 1000);
  const header = b64url(JSON.stringify({ alg: "HS256", typ: "JWT" }));
  const payload = b64url(
    JSON.stringify({
      uid: user.id,
      email: user.email,
      name: user.name,
      iat: now,
      exp: now + 300,
    })
  );
  const signingInput = `${header}.${payload}`;
  const sig = crypto
    .createHmac("sha256", JWT_SECRET)
    .update(signingInput)
    .digest();
  return `${signingInput}.${b64url(sig)}`;
}

async function forward(
  req: NextRequest,
  context: { params: Promise<{ path: string[] }> }
) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user) {
    return NextResponse.json(
      { detail: "Debes iniciar sesión para continuar." },
      { status: 401 }
    );
  }

  const { path } = await context.params;
  const search = req.nextUrl.search || "";
  const upstreamUrl = `${BACKEND_BASE}/api/v1/${path.join("/")}${search}`;
  const token = signInternalUserToken({
    id: session.user.id,
    email: session.user.email,
    name: session.user.name,
  });

  const hasBody = req.method !== "GET" && req.method !== "HEAD";
  const bodyText = hasBody ? await req.text() : undefined;

  const upstreamRes = await fetch(upstreamUrl, {
    method: req.method,
    headers: {
      Authorization: `Bearer ${token}`,
      ...(bodyText ? { "Content-Type": "application/json" } : {}),
    },
    body: bodyText || undefined,
    cache: "no-store",
  });

  if (upstreamRes.status === 204) {
    return new NextResponse(null, { status: 204 });
  }

  const text = await upstreamRes.text();
  return new NextResponse(text, {
    status: upstreamRes.status,
    headers: {
      "Content-Type":
        upstreamRes.headers.get("content-type") || "application/json",
    },
  });
}

export const GET = forward;
export const POST = forward;
export const PATCH = forward;
export const DELETE = forward;
