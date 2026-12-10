import { NextResponse } from "next/server";
import { getProfileAvatarUrl } from "@/lib/profile";
import { prisma } from "@/lib/prisma";
import { createClient } from "@/utils/supabase/server";

export async function POST() {
  const supabase = await createClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user?.email) {
    return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  }

  const metadata = user.user_metadata;
  const name =
    typeof metadata.full_name === "string"
      ? metadata.full_name
      : typeof metadata.name === "string"
        ? metadata.name
        : null;

  try {
    await prisma.user.upsert({
      where: { id: user.id },
      update: {
        email: user.email,
        name,
        avatarUrl: getProfileAvatarUrl(metadata),
      },
      create: {
        id: user.id,
        email: user.email,
        name,
        avatarUrl: getProfileAvatarUrl(metadata),
      },
    });
  } catch {
    return NextResponse.json({ error: "Unable to prepare account" }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}
