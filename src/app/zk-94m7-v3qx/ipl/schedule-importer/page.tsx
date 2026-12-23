'use client';

import { useState, useMemo } from 'react';
import * as XLSX from 'xlsx';
import { IPL_2027_TEAMS } from '@/lib/admin/ipl2027Teams';
import { IPL_STADIUMS } from '@/data/iplStadiums';
import type { PlayoffType } from '@/types';
import { Upload, FileSpreadsheet, CheckCircle2, AlertCircle, Download, Send } from 'lucide-react';

interface ParsedFixture {
  matchNo: string;
  date: string;
  time: string;
  team1: string;
  team2: string;
  venue: string;
  playoffType: PlayoffType;
  validTeam1: boolean;
  validTeam2: boolean;
  validVenue: boolean;
}

const SAMPLE_CSV = `matchNo,date,time,team1,team2,venue
1,2027-03-14,19:30,RCB,MI,M. Chinnaswamy Stadium
2,2027-03-15,15:30,CSK,KKR,M.A. Chidambaram Stadium
71,2027-05-25,19:30,TBD,TBD,Qualifier 1 - Narendra Modi Stadium
72,2027-05-26,19:30,TBD,TBD,Eliminator - Eden Gardens
73,2027-05-28,19:30,TBD,TBD,Qualifier 2 - Narendra Modi Stadium
74,2027-05-30,19:30,TBD,TBD,Final - Narendra Modi Stadium`;

function resolveTeamCode(raw: string): string {
  const clean = raw.trim();
  const upper = clean.toUpperCase();
  if (!clean || upper === 'TBD' || upper === 'TBC') return 'TBD';
  const found = IPL_2027_TEAMS.find(
    (t) =>
      t.shortName.toUpperCase() === upper ||
      t.name.toLowerCase() === clean.toLowerCase() ||
      clean.toLowerCase().includes(t.name.toLowerCase())
  );
  return found ? found.shortName : upper;
}

function detectPlayoffType(text: string): PlayoffType {
  const low = text.toLowerCase();
  if (low.includes('qualifier 1') || low.includes('q1')) return 'qualifier1';
  if (low.includes('eliminator')) return 'eliminator';
  if (low.includes('qualifier 2') || low.includes('q2')) return 'qualifier2';
  if (low.includes('final')) return 'final';
  return null;
}

export default function AdminScheduleImporterPage() {
  const [rawText, setRawText] = useState<string>(SAMPLE_CSV);
  const [importStatus, setImportStatus] = useState<string | null>(null);
  const [isPublishing, setIsPublishing] = useState(false);

  const teamCodes = useMemo(() => new Set([...IPL_2027_TEAMS.map((t) => t.shortName.toUpperCase()), 'TBD']), []);
  const venueNames = useMemo(() => IPL_STADIUMS.map((s) => s.officialName.toLowerCase()), []);

  const parsed = useMemo<ParsedFixture[]>(() => {
    const lines = rawText
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    if (lines.length === 0) return [];
    const dataLines = lines[0].toLowerCase().includes('team1') ? lines.slice(1) : lines;

    return dataLines.map((line, idx) => {
      const cols = line.split(',').map((c) => c.trim());
      const [matchNo = String(idx + 1), date = '', time = '19:30', team1Raw = '', team2Raw = '', ...rest] = cols;
      const venue = rest.join(', ');
      const team1 = resolveTeamCode(team1Raw);
      const team2 = resolveTeamCode(team2Raw);
      const playoffType = detectPlayoffType(`${line}`);
      return {
        matchNo,
        date,
        time,
        team1,
        team2,
        venue,
        playoffType,
        validTeam1: teamCodes.has(team1),
        validTeam2: teamCodes.has(team2),
        validVenue: venueNames.some((v) => v.includes(venue.toLowerCase()) || venue.toLowerCase().includes(v.split(',')[0])),
      };
    });
  }, [rawText, teamCodes, venueNames]);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const ext = file.name.split('.').pop()?.toLowerCase();

    try {
      if (ext === 'csv' || ext === 'txt') {
        const text = await file.text();
        setRawText(text);
        setImportStatus(`Loaded ${file.name}`);
      } else if (ext === 'xlsx' || ext === 'xls') {
        const buf = await file.arrayBuffer();
        const wb = XLSX.read(buf, { type: 'array' });
        const ws = wb.Sheets[wb.SheetNames[0]];
        const csv = XLSX.utils.sheet_to_csv(ws);
        setRawText(csv);
        setImportStatus(`Parsed Excel sheet "${wb.SheetNames[0]}" from ${file.name}`);
      } else {
        setImportStatus('For BCCI PDFs, copy/paste the schedule table text or convert to CSV/Excel.');
      }
    } catch {
      setImportStatus('Failed to parse file. Please check the format.');
    }
  };

  const handlePublishToMatches = async () => {
    if (parsed.length === 0) return;
    setIsPublishing(true);
    try {
      const token = localStorage.getItem('adminToken') || localStorage.getItem('auth_token');
      let created = 0;
      for (const row of parsed) {
        const t1Meta = IPL_2027_TEAMS.find((t) => t.shortName === row.team1);
        const t2Meta = IPL_2027_TEAMS.find((t) => t.shortName === row.team2);
        const payload = {
          league: 'ipl',
          date: row.date,
          time: row.time,
          venue: row.venue || 'TBA',
          status: 'upcoming',
          playoffType: row.playoffType,
          team1Id: t1Meta?.id || 'tbd-1',
          team2Id: t2Meta?.id || 'tbd-2',
          team1: t1Meta
            ? { id: t1Meta.id, name: t1Meta.name, shortName: t1Meta.shortName, logo: '' }
            : { id: 'tbd-1', name: 'TBD', shortName: 'TBD', logo: '' },
          team2: t2Meta
            ? { id: t2Meta.id, name: t2Meta.name, shortName: t2Meta.shortName, logo: '' }
            : { id: 'tbd-2', name: 'TBD', shortName: 'TBD', logo: '' },
        };
        const res = await fetch('/api/matches', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
          body: JSON.stringify(payload),
        });
        if (res.ok) created++;
      }
      setImportStatus(`Published ${created} / ${parsed.length} fixtures to /api/matches.`);
    } catch {
      setImportStatus('Error publishing fixtures.');
    } finally {
      setIsPublishing(false);
    }
  };

  const handleDownloadJson = () => {
    const blob = new Blob([JSON.stringify(parsed, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'ipl-2027-schedule-validated.json';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="w-full text-white space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-black flex items-center gap-2">
            <FileSpreadsheet className="w-6 h-6 text-emerald-400" />
            Bulk Schedule Importer (Excel / CSV / PDF Text)
          </h1>
          <p className="text-sm text-gray-400 mt-1">
            Upload an official `.xlsx` / `.csv` schedule or paste rows to auto-map teams, venues, and Playoff slots (`Q1`, `Eliminator`, `Q2`, `Final`).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <label className="px-3.5 py-2 rounded-lg bg-slate-800 border border-white/10 text-xs font-bold hover:bg-slate-700 flex items-center gap-1.5 cursor-pointer">
            <Upload className="w-4 h-4" /> Upload Excel/CSV
            <input type="file" accept=".csv,.txt,.xlsx,.xls" onChange={handleFileUpload} className="hidden" />
          </label>
          <button
            type="button"
            onClick={handleDownloadJson}
            className="px-3.5 py-2 rounded-lg bg-slate-800 border border-white/10 text-xs font-bold hover:bg-slate-700 flex items-center gap-1.5"
          >
            <Download className="w-4 h-4" /> Export JSON
          </button>
          <button
            type="button"
            onClick={handlePublishToMatches}
            disabled={isPublishing || parsed.length === 0}
            className="px-4 py-2 rounded-lg bg-amber-400 text-black text-xs font-black uppercase tracking-wider hover:brightness-110 disabled:opacity-50 flex items-center gap-1.5"
          >
            <Send className="w-4 h-4" /> {isPublishing ? 'Publishing...' : `Publish ${parsed.length} Matches`}
          </button>
        </div>
      </div>

      {importStatus && (
        <div className="p-3 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-sm flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" /> {importStatus}
        </div>
      )}

      <div className="rounded-2xl bg-slate-900/70 border border-white/10 p-5 space-y-3">
        <label className="block text-xs font-semibold text-gray-400">
          CSV / Schedule Input (`matchNo,date,time,team1,team2,venue`)
        </label>
        <textarea
          rows={7}
          value={rawText}
          onChange={(e) => setRawText(e.target.value)}
          className="w-full p-3 rounded-xl bg-slate-950 border border-white/10 text-xs font-mono text-gray-200"
        />
      </div>

      <div className="rounded-2xl bg-slate-900/70 border border-white/10 p-5">
        <h2 className="text-lg font-bold mb-3">Validation Preview ({parsed.length} rows)</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="text-gray-400 border-b border-white/10">
              <tr>
                <th className="py-2 pr-3">#</th>
                <th className="py-2 pr-3">Date</th>
                <th className="py-2 pr-3">IST</th>
                <th className="py-2 pr-3">Matchup</th>
                <th className="py-2 pr-3">Stage</th>
                <th className="py-2 pr-3">Venue</th>
                <th className="py-2">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {parsed.map((row, idx) => {
                const ok = row.validTeam1 && row.validTeam2 && row.date;
                return (
                  <tr key={idx}>
                    <td className="py-2.5 pr-3 font-mono text-gray-400">{row.matchNo}</td>
                    <td className="py-2.5 pr-3">{row.date || '—'}</td>
                    <td className="py-2.5 pr-3">{row.time}</td>
                    <td className="py-2.5 pr-3 font-bold">
                      <span className={row.validTeam1 ? 'text-white' : 'text-rose-400'}>{row.team1}</span> vs{' '}
                      <span className={row.validTeam2 ? 'text-white' : 'text-rose-400'}>{row.team2}</span>
                    </td>
                    <td className="py-2.5 pr-3">
                      {row.playoffType ? (
                        <span className="px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 font-bold uppercase text-[10px]">
                          {row.playoffType}
                        </span>
                      ) : (
                        <span className="text-gray-500">League</span>
                      )}
                    </td>
                    <td className={`py-2.5 pr-3 ${row.validVenue ? 'text-gray-200' : 'text-amber-300'}`}>
                      {row.venue || '—'}
                    </td>
                    <td className="py-2.5">
                      {ok ? (
                        <span className="inline-flex items-center gap-1 text-emerald-400 font-semibold">
                          <CheckCircle2 className="w-3.5 h-3.5" /> Ready
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-rose-400 font-semibold">
                          <AlertCircle className="w-3.5 h-3.5" /> Check Team/Date
                        </span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
