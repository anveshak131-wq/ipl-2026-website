export interface CricbuzzLinkCandidate {
  cricbuzzUrl?: string | null;
  cricbuzzId?: string | number | null;
}

/**
 * Resolves a player's Cricbuzz profile URL from either `cricbuzzUrl` or `cricbuzzId`.
 * Returns an empty string when neither is present.
 */
export function getCricbuzzProfileUrl(player?: CricbuzzLinkCandidate | null): string {
  if (!player) return '';
  const url = typeof player.cricbuzzUrl === 'string' ? player.cricbuzzUrl.trim() : '';
  if (url) return url;

  const id = player.cricbuzzId !== undefined && player.cricbuzzId !== null
    ? String(player.cricbuzzId).trim()
    : '';
  return id ? `https://www.cricbuzz.com/profiles/${id}` : '';
}
