"use client";

import Image from "next/image";
import { useState } from "react";

export function ProfileAvatar({
  name,
  sources,
}: {
  name: string;
  sources: string[];
}) {
  const [sourceIndex, setSourceIndex] = useState(0);
  const initials =
    name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part[0])
      .join("")
      .toUpperCase() || "U";
  const source = sources[sourceIndex];

  return (
    <span className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full bg-emerald-100 text-sm font-semibold text-emerald-800 ring-2 ring-white">
      {source ? (
        <Image
          alt={`Foto profil ${name}`}
          className="h-full w-full object-cover"
          height={40}
          onError={() => setSourceIndex((index) => index + 1)}
          src={source}
          unoptimized
          width={40}
        />
      ) : (
        initials
      )}
    </span>
  );
}
