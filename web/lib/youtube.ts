export function extractYouTubeId(input: string): string | null {
  const value = input.trim();
  if (/^[a-zA-Z0-9_-]{11}$/.test(value)) return value;
  try {
    const url = new URL(value.includes('://') ? value : `https://${value}`);
    const host = url.hostname.replace(/^www\./, '').toLowerCase();
    if (host === 'youtu.be') return url.pathname.split('/').filter(Boolean)[0]?.slice(0, 11) || null;
    if (host.endsWith('youtube.com') || host === 'youtube-nocookie.com') {
      const v = url.searchParams.get('v');
      if (v) return v.slice(0, 11);
      const parts = url.pathname.split('/').filter(Boolean);
      if (['embed', 'shorts', 'live'].includes(parts[0])) return parts[1]?.slice(0, 11) || null;
    }
  } catch { return null; }
  return null;
}
