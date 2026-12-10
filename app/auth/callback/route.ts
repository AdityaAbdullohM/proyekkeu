import { NextResponse, type NextRequest } from "next/server";
import type { EmailOtpType } from "@supabase/supabase-js";
import { getProfileAvatarUrl } from "@/lib/profile";
import { prisma } from "@/lib/prisma";
import { createClient } from "@/utils/supabase/server";

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const code = searchParams.get("code");
  const tokenHash = searchParams.get("token_hash");
  const otpType = searchParams.get("type");
  const supabase = await createClient();

  if (tokenHash && (otpType === "email" || otpType === "signup")) {
    const { error } = await supabase.auth.verifyOtp({
      token_hash: tokenHash,
      type: otpType as EmailOtpType,
    });
    if (error) {
      return NextResponse.redirect(new URL("/login?error=confirmation", request.url));
    }
  } else if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (error) {
      return NextResponse.redirect(new URL("/login?error=oauth", request.url));
    }
  } else {
    return NextResponse.redirect(new URL("/login?error=confirmation", request.url));
  }

  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();
  if (userError || !user?.email) {
    return NextResponse.redirect(new URL("/login?error=profile", request.url));
  }

  const email = user.email;
  const metadata = user.user_metadata;
  const avatarUrl = getProfileAvatarUrl(metadata);
  await prisma.$transaction(async (tx) => {
    await tx.user.upsert({
      where: { id: user.id },
      update: {
        email,
        name:
          typeof metadata.full_name === "string"
            ? metadata.full_name
            : typeof metadata.name === "string"
              ? metadata.name
              : null,
        avatarUrl,
      },
      create: {
        id: user.id,
        email,
        name:
          typeof metadata.full_name === "string"
            ? metadata.full_name
            : typeof metadata.name === "string"
              ? metadata.name
              : null,
        avatarUrl,
      },
    });
  });

  return NextResponse.redirect(new URL("/dashboard", request.url));
}
