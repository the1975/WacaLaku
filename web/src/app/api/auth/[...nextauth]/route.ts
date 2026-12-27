import { NextRequest, NextResponse } from "next/server";
import { handlers, isAuthConfigured } from "@/lib/auth";

export async function GET(request: NextRequest) {
  if (!isAuthConfigured()) {
    if (request.nextUrl.pathname.endsWith("/session")) {
      return NextResponse.json(null, { status: 200 });
    }
    return NextResponse.json(
      { error: "Login Google belum dikonfigurasi di .env.local." },
      { status: 503 }
    );
  }
  return handlers.GET(request);
}

export async function POST(request: NextRequest) {
  if (!isAuthConfigured()) {
    return NextResponse.json(
      { error: "Login Google belum dikonfigurasi di .env.local." },
      { status: 503 }
    );
  }
  return handlers.POST(request);
}
