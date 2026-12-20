import type { Match, PlayoffType, Team } from '@/types';

export interface PlayoffSlotNode {
  type: Exclude<PlayoffType, null>;
  label: string;
  subtitle: string;
  team1Name: string;
  team2Name: string;
  date: string;
  time: string;
  venue: string;
  status: 'projected' | 'confirmed' | 'completed';
  winnerName?: string;
}

function getWinnerShortName(m?: Match): string | undefined {
  if (!m || m.status !== 'completed') return undefined;
  const r = String(m.result || '').toLowerCase();
  const t1 = m.team1?.shortName || '';
  const t2 = m.team2?.shortName || '';
  if (t1 && r.includes(t1.toLowerCase())) return t1;
  if (t2 && r.includes(t2.toLowerCase())) return t2;
  if (m.score?.team1 && m.score?.team2) {
    if (m.score.team1.runs > m.score.team2.runs) return t1;
    if (m.score.team2.runs > m.score.team1.runs) return t2;
  }
  return undefined;
}

function getLoserShortName(m?: Match): string | undefined {
  if (!m || m.status !== 'completed') return undefined;
  const winner = getWinnerShortName(m);
  if (!winner) return undefined;
  const t1 = m.team1?.shortName || '';
  const t2 = m.team2?.shortName || '';
  return winner === t1 ? t2 : t1;
}

export function buildPlayoffBracket(matches: Match[], standings: Team[] = []): PlayoffSlotNode[] {
  const byType = new Map<Exclude<PlayoffType, null>, Match>();
  for (const m of matches) {
    if (m.playoffType) {
      byType.set(m.playoffType, m);
    }
  }

  const top4 = standings.slice(0, 4).map((t) => t.shortName);
  const q1Match = byType.get('qualifier1');
  const elimMatch = byType.get('eliminator');
  const q2Match = byType.get('qualifier2');
  const finalMatch = byType.get('final');

  const q1Winner = getWinnerShortName(q1Match);
  const q1Loser = getLoserShortName(q1Match);
  const elimWinner = getWinnerShortName(elimMatch);
  const q2Winner = getWinnerShortName(q2Match);
  const finalWinner = getWinnerShortName(finalMatch);

  const isConfirmedTeam = (s?: string) => Boolean(s && s.toUpperCase() !== 'TBD');

  const q1T1 = isConfirmedTeam(q1Match?.team1?.shortName) ? q1Match!.team1.shortName : top4[0] || '#1 Seed';
  const q1T2 = isConfirmedTeam(q1Match?.team2?.shortName) ? q1Match!.team2.shortName : top4[1] || '#2 Seed';

  const elT1 = isConfirmedTeam(elimMatch?.team1?.shortName) ? elimMatch!.team1.shortName : top4[2] || '#3 Seed';
  const elT2 = isConfirmedTeam(elimMatch?.team2?.shortName) ? elimMatch!.team2.shortName : top4[3] || '#4 Seed';

  const q2T1 = isConfirmedTeam(q2Match?.team1?.shortName) ? q2Match!.team1.shortName : q1Loser || 'Loser Q1';
  const q2T2 = isConfirmedTeam(q2Match?.team2?.shortName) ? q2Match!.team2.shortName : elimWinner || 'Winner Elim';

  const fT1 = isConfirmedTeam(finalMatch?.team1?.shortName) ? finalMatch!.team1.shortName : q1Winner || 'Winner Q1';
  const fT2 = isConfirmedTeam(finalMatch?.team2?.shortName) ? finalMatch!.team2.shortName : q2Winner || 'Winner Q2';

  const resolveStatus = (m?: Match, t1?: string, t2?: string): 'projected' | 'confirmed' | 'completed' => {
    if (m?.status === 'completed') return 'completed';
    if (m && isConfirmedTeam(m.team1?.shortName) && isConfirmedTeam(m.team2?.shortName)) return 'confirmed';
    if (t1 && t2 && !t1.includes('Seed') && !t1.includes('Winner') && !t1.includes('Loser') && !t2.includes('Seed') && !t2.includes('Winner') && !t2.includes('Loser')) {
      return 'projected';
    }
    return 'projected';
  };

  return [
    {
      type: 'qualifier1',
      label: 'Qualifier 1',
      subtitle: '1st Place vs 2nd Place · Winner to Final',
      team1Name: q1T1,
      team2Name: q1T2,
      date: q1Match?.date || 'May 2027',
      time: q1Match?.time || '7:30 PM IST',
      venue: q1Match?.venue || 'TBA',
      status: resolveStatus(q1Match, q1T1, q1T2),
      winnerName: q1Winner,
    },
    {
      type: 'eliminator',
      label: 'Eliminator',
      subtitle: '3rd Place vs 4th Place · Loser Eliminated',
      team1Name: elT1,
      team2Name: elT2,
      date: elimMatch?.date || 'May 2027',
      time: elimMatch?.time || '7:30 PM IST',
      venue: elimMatch?.venue || 'TBA',
      status: resolveStatus(elimMatch, elT1, elT2),
      winnerName: elimWinner,
    },
    {
      type: 'qualifier2',
      label: 'Qualifier 2',
      subtitle: 'Loser Q1 vs Winner Eliminator',
      team1Name: q2T1,
      team2Name: q2T2,
      date: q2Match?.date || 'May 2027',
      time: q2Match?.time || '7:30 PM IST',
      venue: q2Match?.venue || 'TBA',
      status: resolveStatus(q2Match, q2T1, q2T2),
      winnerName: q2Winner,
    },
    {
      type: 'final',
      label: 'IPL 2027 Final',
      subtitle: 'Winner Q1 vs Winner Q2 · Championship',
      team1Name: fT1,
      team2Name: fT2,
      date: finalMatch?.date || 'May 2027',
      time: finalMatch?.time || '7:30 PM IST',
      venue: finalMatch?.venue || 'Narendra Modi Stadium, Ahmedabad',
      status: resolveStatus(finalMatch, fT1, fT2),
      winnerName: finalWinner,
    },
  ];
}
