import fs from 'fs';
import path from 'path';
import PlayerDetailClient from './PlayerDetailClient';
import { mockPlayers } from '@/lib/data';

function extractSeedIds(relativePath: string): string[] {
  try {
    const raw = fs.readFileSync(path.join(process.cwd(), relativePath), 'utf8');
    const jsonStart = raw.indexOf('[');
    const jsonEnd = raw.lastIndexOf(']');
    if (jsonStart === -1 || jsonEnd === -1 || jsonEnd <= jsonStart) return [];
    const parsed = JSON.parse(raw.slice(jsonStart, jsonEnd + 1));
    if (!Array.isArray(parsed)) return [];
    return parsed
      .map((p) => (p && p.id !== undefined && p.id !== null ? String(p.id) : ''))
      .filter(Boolean);
  } catch {
    return [];
  }
}

// Pre-render static pages for all seeded IPL & WPL players so direct /players/[playerId] links resolve cleanly
export async function generateStaticParams() {
  const ids = new Set<string>(['1', '2', '3']);
  for (const p of mockPlayers || []) {
    if (p && p.id !== undefined && p.id !== null) ids.add(String(p.id));
  }
  for (const id of extractSeedIds('functions/data/comprehensivePlayers.js')) ids.add(id);
  for (const id of extractSeedIds('functions/data/wplPlayers.js')) ids.add(id);
  return Array.from(ids).map((playerId) => ({ playerId }));
}

export default function PlayerDetailPage({ params }: { params: { playerId: string } }) {
  return <PlayerDetailClient playerId={params.playerId} />;
}
