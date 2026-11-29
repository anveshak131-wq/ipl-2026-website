import { Player } from '@/types';
import { parseFeeInCrores } from '@/lib/admin/ipl2027Teams';

export function getRolePriority(role?: string): number {
  if (!role) return 4;
  const r = role.toUpperCase();
  if (r.includes('BAT')) return 0; // Handles 'Batter', 'Batsman', 'Top-order Batter', etc.
  if (r.includes('KEEPER') || r.includes('WK')) return 1; // 'Wicket-keeper', 'WK-Batsman'
  if (r.includes('ALL')) return 2; // 'All-rounder', 'Batting All-rounder', etc.
  if (r.includes('BOWL')) return 3; // 'Bowler', 'Fast Bowler', 'Spin Bowler'
  return 4;
}

export function sortPlayersByRoleAndAge(players: Player[] = []): Player[] {
  return [...players].sort((a, b) => {
    // 1. Primary sort: Standardized Role Category (Batter -> Wicket-keeper -> All-rounder -> Bowler)
    const prioA = getRolePriority(a.role as string);
    const prioB = getRolePriority(b.role as string);

    if (prioA !== prioB) return prioA - prioB;

    // 2. Secondary sort: IPL Valuation / Transfer Fee descending (star franchise anchors first)
    const feeA = parseFeeInCrores(a.transferFee);
    const feeB = parseFeeInCrores(b.transferFee);
    if (feeB !== feeA) return feeB - feeA;

    // 3. Tertiary sort: Matches played descending
    const matchesA = Number(a.stats?.matches) || 0;
    const matchesB = Number(b.stats?.matches) || 0;
    if (matchesB !== matchesA) return matchesB - matchesA;

    // 4. Seniority sort: Older players first
    const ageA = Number(a.age) || 0;
    const ageB = Number(b.age) || 0;
    return ageB - ageA;
  });
}

export default sortPlayersByRoleAndAge;
