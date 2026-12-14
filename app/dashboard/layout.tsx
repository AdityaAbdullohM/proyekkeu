import Link from "next/link";
import { AccountBadge } from "@/components/account-badge";
import { BrandLogo } from "@/components/brand-logo";
import { DashboardSidebar } from "@/components/dashboard-sidebar";
import { FinancialPrivacy } from "@/components/financial-privacy";
import { SignOutButton } from "@/components/sign-out-button";
import { isAdminEmail } from "@/lib/admin";
import { requireUser } from "@/lib/auth";
import { getProfileAvatarUrls } from "@/lib/profile";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const authUser = await requireUser();
  const profile = await prisma.user.findUnique({
    where: { id: authUser.id },
    select: { name: true, avatarUrl: true, role: true },
  });
  const displayName = profile?.name ?? authUser.user_metadata?.full_name ?? authUser.email?.split("@")[0] ?? "Pengguna";
  const avatarUrls = [...new Set([
    ...getProfileAvatarUrls({ avatar_url: profile?.avatarUrl }),
    ...getProfileAvatarUrls(authUser.user_metadata),
  ])];
  const isAdmin = isAdminEmail(authUser.email) || profile?.role === "ADMIN";

  return <FinancialPrivacy>
    <DashboardSidebar />
    <header className="mx-auto mb-4 mt-3 flex w-[calc(100%-1.5rem)] max-w-7xl flex-nowrap items-center justify-between gap-2 rounded-xl border border-zinc-200 bg-white px-3 py-2 shadow-sm sm:mb-7 sm:mt-6 sm:w-[calc(100%-4rem)] sm:gap-3 sm:rounded-2xl sm:px-5 sm:py-3">
      <Link className="flex min-w-0 items-center gap-2 sm:gap-2.5" href="/dashboard">
        <BrandLogo className="h-10 w-auto max-w-[132px] object-contain sm:h-16 sm:max-w-none" />
      </Link>
      <div className="ml-auto flex shrink-0 items-center gap-1.5 sm:gap-4">
        {isAdmin && <Link className="rounded-lg px-2 py-2 text-sm font-medium text-zinc-600 transition hover:bg-emerald-50 hover:text-emerald-800" href="/admin">Admin</Link>}
        <AccountBadge avatarUrls={avatarUrls} email={authUser.email ?? ""} name={displayName} />
        <SignOutButton />
      </div>
    </header>
    {children}
  </FinancialPrivacy>;
}
