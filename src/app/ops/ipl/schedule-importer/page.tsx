'use client';

import { useState, useMemo } from 'react';
import { IPL_2027_TEAMS } from '@/lib/admin/ipl2027Teams';
import { IPL_STADIUMS } from '@/data/iplStadiums';
import { Upload, FileSpreadsheet, CheckCircle2, AlertCircle, Download } from 'lucide-react';

interface ParsedFixture {
  matchNo: string;
  date: string;
  time: string;
  team1: string;
  team2: string;
  venue: string;
  validTeam1: boolean;
  validTeam2: boolean;
  validVenue: boolean;
}

const SAMPLE_CSV = `matchNo,date,time,team1,team2,venue
1,2027-03-14,19:30,RCB,MI,M. Chinnaswamy Stadium
2,2027-03-15,15:30,CSK,KKR,M.A. Chidambaram Stadium
3,2027-03-15,19:30,SRH,PBKS,Rajiv Gandhi International Cricket Stadium`;

export default function AdminScheduleImporterPage() {
  const [rawText, setRawText] = useState<string>(SAMPLE_CSV);
  const [importStatus, setImportStatus] = useState<string | null>(null);

  const teamCodes = useMemo(() => new Set(IPL_2027_TEAMS.map((t) => t.shortName.toUpperCase())), []);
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
      const [matchNo = String(idx + 1), date = '', time = '19:30', team1 = '', team2 = '', ...rest] = cols;
      const venue = rest.join(', ');
      const t1 = team1.toUpperCase();
      const t2 = team2.toUpperCase();
      return {
        matchNo,
        date,
        time,
        team1: t1,
        team2: t2,
        venue,
        validTeam1: teamCodes.has(t1),
        validTeam2: teamCodes.has(t2),
        validVenue: venueNames.some((v) => v.includes(venue.toLowerCase()) || venue.toLowerCase().includes(v.split(',')[0])),
      };
    });
  }, [rawText, teamCodes, venueNames]);

  const handleSaveDraft = () => {
    try {
      localStorage.setItem('admin_ipl_schedule_draft_2027', JSON.stringify(parsed));
      setImportStatus(`Saved ${parsed.length} validated fixtures to draft queue.`);
      setTimeout(() => setImportStatus(null), 3500);
    } catch {
      setImportStatus('Failed to save draft locally.');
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
            Bulk Schedule Importer (IPL 2027)
          </h1>
          <p className="text-sm text-gray-400 mt-1">
            Paste all 74 BCCI fixtures in CSV format to auto-validate team codes, IST times, and venue names before publishing.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleDownloadJson}
            className="px-3.5 py-2 rounded-lg bg-slate-800 border border-white/10 text-xs font-bold hover:bg-slate-700 flex items-center gap-1.5"
          >
            <Download className="w-4 h-4" /> Export JSON
          </button>
          <button
            type="button"
            onClick={handleSaveDraft}
            className="px-4 py-2 rounded-lg bg-amber-400 text-black text-xs font-black uppercase tracking-wider hover:brightness-110 flex items-center gap-1.5"
          >
            <Upload className="w-4 h-4" /> Save Draft ({parsed.length})
          </button>
        </div>
      </div>

      {importStatus && (
        <div className="p-3 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-sm flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4" /> {importStatus}
        </div>
      )}

      <div className="rounded-2xl bg-slate-900/70 border border-white/10 p-5 space-y-3">
        <label className="block text-xs font-semibold text-gray-400">
          CSV Input (`matchNo,date,time,team1,team2,venue`)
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
