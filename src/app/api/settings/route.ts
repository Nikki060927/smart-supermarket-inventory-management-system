import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    const settings = await prisma.storeSetting.findMany();
    const settingsMap: { [key: string]: string } = {};
    for (const s of settings) {
      settingsMap[s.key] = s.value;
    }

    return NextResponse.json({ success: true, settings: settingsMap });
  } catch (error: any) {
    console.error("Settings GET error:", error);
    return NextResponse.json({ error: "Failed to fetch settings." }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { settings, userId } = body;

    if (!settings || typeof settings !== "object") {
      return NextResponse.json({ error: "Invalid settings payload." }, { status: 400 });
    }

    for (const [key, value] of Object.entries(settings)) {
      await prisma.storeSetting.upsert({
        where: { key },
        update: { value: String(value) },
        create: { key, value: String(value) },
      });
    }

    await prisma.auditLog.create({
      data: {
        userId: userId || null,
        action: "SETTINGS_CHANGE",
        entity: "SETTINGS",
        entityId: "STORE_CONFIG",
        details: `Updated store configuration parameters (${Object.keys(settings).join(", ")}).`,
      },
    });

    return NextResponse.json({ success: true, message: "Settings updated successfully." });
  } catch (error: any) {
    console.error("Settings POST error:", error);
    return NextResponse.json({ error: "Failed to save settings." }, { status: 500 });
  }
}
