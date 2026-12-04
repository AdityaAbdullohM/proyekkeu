export function getProfileAvatarUrls(
  metadata: Record<string, unknown> | null | undefined,
) {
  const urls: string[] = [];
  for (const candidate of [metadata?.avatar_url, metadata?.picture]) {
    if (typeof candidate !== "string") continue;

    try {
      const url = new URL(candidate);
      if (url.protocol === "https:" && !urls.includes(url.toString())) {
        urls.push(url.toString());
      }
    } catch {
      // Ignore malformed profile URLs and try the next provider field.
    }
  }

  return urls;
}

export function getProfileAvatarUrl(
  metadata: Record<string, unknown> | null | undefined,
) {
  return getProfileAvatarUrls(metadata)[0] ?? null;
}
