import { NextRequest, NextResponse } from "next/server";
import { compareFromUrlOrQuery } from "@/lib/adapters";

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as { input?: string };
    const input = body?.input?.trim();
    if (!input || input.length < 2) {
      return NextResponse.json(
        { error: "Please enter a product name or valid store URL." },
        { status: 400 }
      );
    }
    const result = await compareFromUrlOrQuery(input);
    return NextResponse.json(result);
  } catch {
    return NextResponse.json(
      { error: "Invalid request payload." },
      { status: 400 }
    );
  }
}
