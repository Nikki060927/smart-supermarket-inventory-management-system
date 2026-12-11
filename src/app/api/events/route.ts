import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const events = await prisma.event.findMany({
      orderBy: { startDate: "asc" },
    });

    const now = new Date();
    const enrichedEvents = events.map((ev) => {
      const isPast = ev.endDate < now;
      const isActive = ev.startDate <= now && ev.endDate >= now;
      const isUpcoming = ev.startDate > now;

      let status = "UPCOMING";
      if (isActive) status = "ACTIVE_NOW";
      else if (isPast) status = "CONCLUDED";

      return {
        ...ev,
        status,
        demandImpactPercentage: Math.round((ev.demandImpact - 1.0) * 100),
      };
    });

    return NextResponse.json({ success: true, events: enrichedEvents });
  } catch (error: any) {
    console.error("Events GET error:", error);
    return NextResponse.json({ error: "Failed to fetch events calendar." }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { name, eventType, startDate, endDate, demandImpact, affectedCategories, notes, userId } = body;

    if (!name || !name.trim()) {
      return NextResponse.json({ error: "Event Name is required." }, { status: 400 });
    }
    if (!startDate || !endDate) {
      return NextResponse.json({ error: "Start and End dates are required." }, { status: 400 });
    }

    const start = new Date(startDate);
    const end = new Date(endDate);

    if (isNaN(start.getTime()) || isNaN(end.getTime())) {
      return NextResponse.json({ error: "Invalid date format." }, { status: 400 });
    }

    if (end < start) {
      return NextResponse.json({ error: "End date cannot be earlier than start date." }, { status: 400 });
    }

    const impact = parseFloat(demandImpact);
    if (isNaN(impact) || impact <= 0) {
      return NextResponse.json({ error: "Demand impact multiplier must be greater than 0." }, { status: 400 });
    }

    const created = await prisma.event.create({
      data: {
        name: name.trim(),
        eventType: eventType || "NORMAL_PERIOD",
        startDate: start,
        endDate: end,
        demandImpact: impact,
        affectedCategories: affectedCategories?.trim() || "ALL",
        notes: notes?.trim() || null,
      },
    });

    await prisma.auditLog.create({
      data: {
        userId: userId || null,
        action: "CREATE",
        entity: "EVENT",
        entityId: created.id,
        details: `Scheduled calendar event '${created.name}' (${created.eventType}, Impact: ${created.demandImpact}x).`,
      },
    });

    return NextResponse.json({ success: true, event: created, message: "Calendar event scheduled successfully." });
  } catch (error: any) {
    console.error("Events POST error:", error);
    return NextResponse.json({ error: error.message || "Failed to create event." }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");

    if (!id) {
      return NextResponse.json({ error: "Event ID is required." }, { status: 400 });
    }

    const event = await prisma.event.findUnique({ where: { id } });
    if (!event) {
      return NextResponse.json({ error: "Event not found." }, { status: 404 });
    }

    await prisma.event.delete({ where: { id } });

    await prisma.auditLog.create({
      data: {
        action: "DELETE",
        entity: "EVENT",
        entityId: id,
        details: `Removed calendar event '${event.name}'.`,
      },
    });

    return NextResponse.json({ success: true, message: `Event '${event.name}' removed.` });
  } catch (error: any) {
    console.error("Events DELETE error:", error);
    return NextResponse.json({ error: "Failed to delete event." }, { status: 500 });
  }
}
