import { NextResponse } from "next/server";
import { desc, eq } from "drizzle-orm";
import { analysisReports, getDb, isDatabaseConfigured } from "@/db";
import { auth, isAuthConfigured } from "@/lib/auth";
import {
  MAX_REPORT_PAYLOAD_BYTES,
  isWithinPayloadLimit,
  saveReportSchema,
} from "@/lib/validation";

export async function GET() {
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

  try {
    const db = getDb();
    const rows = await db
      .select({
        id: analysisReports.id,
        label: analysisReports.label,
        periodLabel: analysisReports.periodLabel,
        summaryJson: analysisReports.summaryJson,
        createdAt: analysisReports.createdAt,
      })
      .from(analysisReports)
      .where(eq(analysisReports.userId, userId))
      .orderBy(desc(analysisReports.createdAt))
      .limit(30);

    return NextResponse.json({ reports: rows });
  } catch {
    return NextResponse.json(
      { error: "Gagal memuat arsip laporan dari database." },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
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

  let rawBody: string;
  try {
    rawBody = await request.text();
  } catch {
    return NextResponse.json(
      { error: "Body permintaan tidak dapat dibaca." },
      { status: 400 }
    );
  }

  if (!isWithinPayloadLimit(rawBody)) {
    return NextResponse.json(
      {
        error: `Ukuran ringkasan melebihi batas ${Math.round(
          MAX_REPORT_PAYLOAD_BYTES / 1024
        )} KB.`,
      },
      { status: 413 }
    );
  }

  let parsedJson: unknown;
  try {
    parsedJson = JSON.parse(rawBody);
  } catch {
    return NextResponse.json(
      { error: "Format JSON tidak valid." },
      { status: 400 }
    );
  }

  const validated = saveReportSchema.safeParse(parsedJson);
  if (!validated.success) {
    return NextResponse.json(
      {
        error: "Payload ringkasan tidak valid.",
        issues: validated.error.flatten().fieldErrors,
      },
      { status: 400 }
    );
  }

  try {
    const db = getDb();
    const { label, summary } = validated.data;

    const [created] = await db
      .insert(analysisReports)
      .values({
        userId,
        label,
        periodLabel: summary.periodLabel,
        summaryJson: summary,
      })
      .returning({
        id: analysisReports.id,
        label: analysisReports.label,
        periodLabel: analysisReports.periodLabel,
        summaryJson: analysisReports.summaryJson,
        createdAt: analysisReports.createdAt,
      });

    return NextResponse.json({ report: created }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "Gagal menyimpan laporan ke database." },
      { status: 500 }
    );
  }
}
