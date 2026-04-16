import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function POST(_req: Request, { params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.email)
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const alert = await prisma.fraudAlert.update({
    where: { id: params.id },
    data: {
      acknowledged: true,
      acknowledgedBy: session.user.email,
      acknowledgedAt: new Date(),
    },
  });

  return NextResponse.json(alert);
}
