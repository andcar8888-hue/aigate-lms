const ID_PATTERN = /^[a-zA-Z0-9_-]{11}$/;

// Accepts either a bare 11-char YouTube video ID or a full YouTube URL
// (watch/embed/shorts/youtu.be, with or without extra query params) and
// returns just the ID, or null if nothing recognizable was found. Used
// wherever an admin pastes a video ID/link for a lesson, so they don't have
// to manually dig the ID out of a URL themselves.
export function extractYoutubeId(input: string): string | null {
  const trimmed = input.trim();
  if (ID_PATTERN.test(trimmed)) return trimmed;

  try {
    const url = new URL(trimmed);
    const host = url.hostname.replace(/^www\.|^m\./, '');

    if (host === 'youtu.be') {
      const id = url.pathname.slice(1).split('/')[0];
      return ID_PATTERN.test(id) ? id : null;
    }

    if (host === 'youtube.com') {
      const vParam = url.searchParams.get('v');
      if (vParam && ID_PATTERN.test(vParam)) return vParam;

      const match = url.pathname.match(/^\/(embed|shorts)\/([a-zA-Z0-9_-]{11})/);
      if (match) return match[2];
    }
  } catch {
    // Not a URL — fall through to null below.
  }

  return null;
}
