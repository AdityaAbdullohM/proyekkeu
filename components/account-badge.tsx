import { Mail } from "lucide-react";
import { ProfileAvatar } from "@/components/profile-avatar";

export function AccountBadge({
  name,
  email,
  avatarUrls,
}: {
  name: string;
  email: string;
  avatarUrls: string[];
}) {
  return (
    <div className="flex min-w-0 items-center gap-2.5">
      <ProfileAvatar name={name} sources={avatarUrls} />
      <span className="hidden min-w-0 sm:block">
        <span className="block max-w-36 truncate text-sm font-semibold text-zinc-800">
          {name}
        </span>
        <span className="flex max-w-44 items-center gap-1 truncate text-xs text-zinc-500">
          <Mail className="shrink-0" size={12} />
          <span className="truncate">{email}</span>
        </span>
      </span>
    </div>
  );
}
