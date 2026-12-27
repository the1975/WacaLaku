import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { analysisReports, getDb, isDatabaseConfigured } from "@/db";
import { auth, isAuthConfigured } from "@/lib/auth";
import { reportIdSchema } from "@/lib/validation";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function GET(_request: Request, context: RouteContext) {
  if (!isAuthConfigured() || !isDatabaseConfigured()) {
    return NextResponse.json(
      { error: "Arsip cloud belum dikonfigurasi di server." },
      { status: 503 }
    );
  }

  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) {
    return NextResponse.json(
      { error: "Silakan masuk dengan akun Google terlebih dahulu." },
      { status: 401 }
    );
  }

  const { id } = await context.params;
  const validId = reportIdSchema.safeParse(id);
  if (!validId.success) {
    return NextResponse.json(
      { error: "ID laporan tidak valid." },
      { status: 400 }
    );
  }

  try {
    const db = getDb();
    const [report] = await db
      .select({
        id: analysisReports.id,
        label: analysisReports.label,
        periodLabel: analysisReports.periodLabel,
        summaryJson: analysisReports.summaryJson,
        createdAt: analysisReports.createdAt,
      })
      .from(analysisReports)
      .where(
        and(
          eq(analysisReports.id, validId.data),
          eq(analysisReports.userId, userId)
        )
      )
      .limit(1);

    if (!report) {
      return NextResponse.json(
        { error: "Laporan tidak ditemukan." },
        { status: 404 }
      );
    }

    return NextResponse.json({ report });
  } catch {
    return NextResponse.json(
      { error: "Gagal mengambil detail laporan." },
      { status: 500 }
    );
  }
}

export async function DELETE(_request: Request, context: RouteContext) {
  if (!isAuthConfigured() || !isDatabaseConfigured()) {
    return NextResponse.json(
      { error: "Arsip cloud belum dikonfigurasi di server." },
      { status: 503 }
    );
  }

  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) {
    return NextResponse.json(
      { error: "Silakan masuk dengan akun Google terlebih dahulu." },
      { status: 401 }
    );
  }

  const { id } = await context.params;
  const validId = reportIdSchema.safeParse(id);
  if (!validId.success) {
    return NextResponse.json(
      { error: "ID laporan tidak valid." },
      { status: 400 }
    );
  }

  try {
    const db = getDb();
    const [deleted] = await db
      .delete(analysisReports)
      .where(
        and(
          eq(analysisReports.id, validId.data),
          eq(analysisReports.userId, userId)
        )
      )
      .returning({ id: analysisReports.id });

    if (!deleted) {
      return NextResponse.json(
        { error: "Laporan tidak ditemukan." },
        { status: 404 }
      );
    }

    return NextResponse.json({ deletedId: deleted.id });
  } catch {
    return NextResponse.json(
      { error: "Gagal menghapus laporan." },
      { status: 500 }
    );
  }
}
