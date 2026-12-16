'use client';

import { useState, useEffect } from 'react';
import { api } from '@/lib/data';
import { useLeague } from '@/contexts/LeagueContext';
import type { Match, Poll } from '@/types';
import { Target, Trophy, BarChart3, Users, MessageSquare, Plus, CheckCircle2, Lock, Play, Trash2 } from 'lucide-react';
import GlobalSearch from '@/components/admin/GlobalSearch';

export default function AdminPredictionsPage() {
  const { currentLeague } = useLeague();
  const [predictions, setPredictions] = useState<any[]>([]);
  const [matches, setMatches] = useState<Match[]>([]);
  const [polls, setPolls] = useState<Poll[]>([]);
  const [loading, setLoading] = useState(false);
  const [selectedMatchId, setSelectedMatchId] = useState<string | null>(null);
  const [stats, setStats] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);
  const [mounted, setMounted] = useState(false);

  // Admin Poll Builder state
  type AdminPollStatus = 'Draft' | 'Live' | 'Locked' | 'Settled';
  interface AdminPoll {
    id: string;
    matchId: string;
    question: string;
    options: { id: string; text: string; votes: number }[];
    lockTime: string;
    points: number;
    status: AdminPollStatus;
    winningOptionId?: string;
    createdAt: string;
  }

  const [adminPolls, setAdminPolls] = useState<AdminPoll[]>([]);
  const [showPollBuilder, setShowPollBuilder] = useState(false);
  const [newPollMatchId, setNewPollMatchId] = useState('');
  const [newPollQuestion, setNewPollQuestion] = useState('');
  const [newPollOptions, setNewPollOptions] = useState<string[]>(['', '']);
  const [newPollLockTime, setNewPollLockTime] = useState('');
  const [newPollPoints, setNewPollPoints] = useState(10);
  const [newPollStatus, setNewPollStatus] = useState<AdminPollStatus>('Draft');

  useEffect(() => {
    try {
      const saved = localStorage.getItem('admin_custom_polls');
      if (saved) setAdminPolls(JSON.parse(saved));
    } catch {
      // ignore storage errors
    }
  }, []);

  const saveAdminPolls = (next: AdminPoll[]) => {
    setAdminPolls(next);
    try {
      localStorage.setItem('admin_custom_polls', JSON.stringify(next));
    } catch {
      // ignore storage errors
    }
  };

  const handleCreatePoll = (e: React.FormEvent) => {
    e.preventDefault();
    const validOptions = newPollOptions.map((o) => o.trim()).filter(Boolean);
    if (!newPollQuestion.trim() || validOptions.length < 2) return;

    const created: AdminPoll = {
      id: `poll_${Date.now()}`,
      matchId: newPollMatchId || selectedMatchId || (matches[0]?.id ?? 'general'),
      question: newPollQuestion.trim(),
      options: validOptions.map((text, idx) => ({ id: `opt_${idx}_${Date.now()}`, text, votes: 0 })),
      lockTime: newPollLockTime,
      points: Number(newPollPoints) || 10,
      status: newPollStatus,
      createdAt: new Date().toISOString(),
    };
    saveAdminPolls([created, ...adminPolls]);
    setNewPollQuestion('');
    setNewPollOptions(['', '']);
    setNewPollLockTime('');
    setNewPollPoints(10);
    setNewPollStatus('Draft');
    setShowPollBuilder(false);
  };

  const updatePollStatus = (pollId: string, status: AdminPollStatus, winningOptionId?: string) => {
    saveAdminPolls(
      adminPolls.map((p) => (p.id === pollId ? { ...p, status, ...(winningOptionId ? { winningOptionId } : {}) } : p))
    );
  };

  const deleteAdminPoll = (pollId: string) => {
    saveAdminPolls(adminPolls.filter((p) => p.id !== pollId));
  };

  // Ensure component is mounted before making API calls
  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!mounted || !currentLeague) return;

    const fetchData = async () => {
      try {
        setLoading(true);
        setError(null);
        
        // Fetch matches with timeout
        const matchesPromise = api.getMatches(currentLeague).catch((err) => {
          console.error('Error fetching matches:', err);
          return [];
        });
        
        const matchesTimeout = new Promise((resolve) => 
          setTimeout(() => resolve([]), 3000)
        );
        
        const allMatches = await Promise.race([matchesPromise, matchesTimeout]);
        setMatches(Array.isArray(allMatches) ? allMatches : []);
        
        // Fetch predictions based on filter
        if (selectedMatchId) {
          try {
            const matchPredictions = await Promise.race([
              api.getPredictions({ matchId: selectedMatchId }),
              new Promise((resolve) => setTimeout(() => resolve([]), 3000))
            ]);
            setPredictions(Array.isArray(matchPredictions) ? matchPredictions : []);
          } catch (predError) {
            console.error('Error fetching predictions:', predError);
            setPredictions([]);
          }
          
          try {
            const pollData = await Promise.race([
              api.getPolls(selectedMatchId),
              new Promise((resolve) => setTimeout(() => resolve(null), 3000))
            ]);
            if (pollData) {
              setPolls([pollData]);
            } else {
              setPolls([]);
            }
          } catch (pollError) {
            console.error('Error fetching poll:', pollError);
            setPolls([]);
          }
        } else {
          try {
            const allPredictions = await Promise.race([
              api.getPredictions({ league: currentLeague }),
              new Promise((resolve) => setTimeout(() => resolve([]), 3000))
            ]);
            setPredictions(Array.isArray(allPredictions) ? allPredictions : []);
          } catch (predError) {
            console.error('Error fetching all predictions:', predError);
            setPredictions([]);
          }
        }
      } catch (error: any) {
        console.error('Error in fetchData:', error);
        setError(error.message || 'Failed to load data');
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [mounted, currentLeague, selectedMatchId]);

  useEffect(() => {
    if (!mounted || predictions.length === 0) return;

    const fetchStats = async () => {
      try {
        const leaderboard = await Promise.race([
          api.getLeaderboard(),
          new Promise((resolve) => setTimeout(() => resolve([]), 3000))
        ]);
        if (Array.isArray(leaderboard) && leaderboard.length > 0) {
          setStats({
            totalPredictions: predictions.length,
            totalUsers: new Set(predictions.map((p) => p.userId)).size,
            topPredictor: leaderboard[0],
          });
        }
      } catch (error) {
        console.error('Error fetching stats:', error);
      }
    };

    fetchStats();
  }, [mounted, predictions]);

  const upcomingMatches = matches.filter((m) => {
    if (m.status !== 'upcoming') return false;
    const matchDateTime = new Date(`${m.date}T${m.time}`);
    return matchDateTime > new Date();
  });

  // Always render the page structure, even if not mounted yet
  return (
    <>
      <div className="flex-1 ml-80">
        <GlobalSearch />
        <div className="p-6">
          <div className="mb-6">
            <h1 className="text-3xl font-bold text-white mb-2 flex items-center gap-3">
              <Target className="w-8 h-8 text-ipl-gold" />
              Predictions Management
            </h1>
            <p className="text-gray-400">View and manage user predictions and polls</p>
          </div>

          {error && (
            <div className="mb-6 p-4 bg-red-500/20 border border-red-500/50 rounded-lg text-red-300">
              <p className="font-semibold">Error:</p>
              <p>{error}</p>
              <button
                onClick={() => window.location.reload()}
                className="mt-2 px-4 py-2 bg-red-500 text-white rounded-lg hover:bg-red-600 transition-colors"
              >
                Reload Page
              </button>
            </div>
          )}

          {loading && (
            <div className="mb-6 flex items-center gap-2 text-gray-400">
              <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-ipl-gold"></div>
              <span>Loading data...</span>
            </div>
          )}

          {/* Stats Cards */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
            <div className="bg-gray-800/50 border border-gray-700 rounded-lg p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-400">Total Predictions</p>
                  <p className="text-2xl font-bold text-white mt-1">{predictions.length}</p>
                </div>
                <Target className="w-8 h-8 text-ipl-gold" />
              </div>
            </div>
            <div className="bg-gray-800/50 border border-gray-700 rounded-lg p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-400">Active Users</p>
                  <p className="text-2xl font-bold text-white mt-1">
                    {predictions.length > 0 ? new Set(predictions.map((p) => p.userId)).size : 0}
                  </p>
                </div>
                <Users className="w-8 h-8 text-blue-400" />
              </div>
            </div>
            <div className="bg-gray-800/50 border border-gray-700 rounded-lg p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-400">Active Polls</p>
                  <p className="text-2xl font-bold text-white mt-1">{polls.length}</p>
                </div>
                <MessageSquare className="w-8 h-8 text-purple-400" />
              </div>
            </div>
            <div className="bg-gray-800/50 border border-gray-700 rounded-lg p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-400">Upcoming Matches</p>
                  <p className="text-2xl font-bold text-white mt-1">{upcomingMatches.length}</p>
                </div>
                <Trophy className="w-8 h-8 text-green-400" />
              </div>
            </div>
          </div>

          {/* Match Filter */}
          <div className="mb-6">
            <label className="block text-sm font-medium text-gray-300 mb-2">
              Filter by Match
            </label>
            <select
              value={selectedMatchId || ''}
              onChange={(e) => setSelectedMatchId(e.target.value || null)}
              className="w-full md:w-1/3 p-3 bg-gray-800 border border-gray-700 rounded-lg text-white focus:outline-none focus:border-ipl-gold"
            >
              <option value="">All Matches</option>
              {upcomingMatches.map((match) => (
                <option key={match.id} value={match.id}>
                  {match.team1.shortName} vs {match.team2.shortName} - {match.date}
                </option>
              ))}
            </select>
          </div>

          {/* Admin Poll & Prediction Builder */}
          <div className="bg-gray-800/50 border border-gray-700 rounded-lg p-6 mb-6">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
              <div>
                <h2 className="text-xl font-semibold text-white flex items-center gap-2">
                  <MessageSquare className="w-5 h-5 text-purple-400" />
                  Custom Polls &amp; Matchday Predictions ({adminPolls.length})
                </h2>
                <p className="text-sm text-gray-400 mt-1">
                  Create matchday questions, control Draft → Live → Locked → Settled status, and award points.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowPollBuilder((v) => !v)}
                className="px-4 py-2 bg-ipl-gold text-black font-semibold rounded-lg hover:bg-ipl-gold/90 transition-colors flex items-center gap-2 text-sm"
              >
                <Plus className="w-4 h-4" />
                {showPollBuilder ? 'Close Builder' : 'New Poll / Prediction'}
              </button>
            </div>

            {showPollBuilder && (
              <form onSubmit={handleCreatePoll} className="p-4 bg-gray-900/70 border border-gray-700 rounded-lg mb-6 space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-gray-400 mb-1">Match</label>
                    <select
                      value={newPollMatchId}
                      onChange={(e) => setNewPollMatchId(e.target.value)}
                      className="w-full p-2.5 bg-gray-800 border border-gray-700 rounded-lg text-white text-sm"
                    >
                      <option value="">General / Current League</option>
                      {matches.map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.team1.shortName} vs {m.team2.shortName} ({m.date})
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-400 mb-1">Lock Time (e.g. Toss Time)</label>
                    <input
                      type="datetime-local"
                      value={newPollLockTime}
                      onChange={(e) => setNewPollLockTime(e.target.value)}
                      className="w-full p-2.5 bg-gray-800 border border-gray-700 rounded-lg text-white text-sm"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-xs font-medium text-gray-400 mb-1">Points</label>
                      <input
                        type="number"
                        min={1}
                        max={100}
                        value={newPollPoints}
                        onChange={(e) => setNewPollPoints(Number(e.target.value))}
                        className="w-full p-2.5 bg-gray-800 border border-gray-700 rounded-lg text-white text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-gray-400 mb-1">Initial Status</label>
                      <select
                        value={newPollStatus}
                        onChange={(e) => setNewPollStatus(e.target.value as AdminPollStatus)}
                        className="w-full p-2.5 bg-gray-800 border border-gray-700 rounded-lg text-white text-sm"
                      >
                        <option value="Draft">Draft</option>
                        <option value="Live">Live</option>
                      </select>
                    </div>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-gray-400 mb-1">Question</label>
                  <input
                    type="text"
                    required
                    placeholder='e.g. "Who will score the most runs in Powerplay?"'
                    value={newPollQuestion}
                    onChange={(e) => setNewPollQuestion(e.target.value)}
                    className="w-full p-2.5 bg-gray-800 border border-gray-700 rounded-lg text-white text-sm"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-xs font-medium text-gray-400">Options (2–4)</label>
                    {newPollOptions.length < 4 && (
                      <button
                        type="button"
                        onClick={() => setNewPollOptions([...newPollOptions, ''])}
                        className="text-xs text-ipl-gold hover:underline"
                      >
                        + Add Option
                      </button>
                    )}
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                    {newPollOptions.map((opt, idx) => (
                      <div key={idx} className="flex gap-2">
                        <input
                          type="text"
                          required={idx < 2}
                          placeholder={`Option ${idx + 1}`}
                          value={opt}
                          onChange={(e) => {
                            const next = [...newPollOptions];
                            next[idx] = e.target.value;
                            setNewPollOptions(next);
                          }}
                          className="flex-1 p-2 bg-gray-800 border border-gray-700 rounded-lg text-white text-sm"
                        />
                        {newPollOptions.length > 2 && (
                          <button
                            type="button"
                            onClick={() => setNewPollOptions(newPollOptions.filter((_, i) => i !== idx))}
                            className="px-2 text-red-400 hover:text-red-300"
                          >
                            ×
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                </div>

                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setShowPollBuilder(false)}
                    className="px-4 py-2 bg-gray-700 text-white rounded-lg text-sm hover:bg-gray-600"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 bg-ipl-gold text-black font-semibold rounded-lg text-sm hover:bg-ipl-gold/90"
                  >
                    Save Poll
                  </button>
                </div>
              </form>
            )}

            {adminPolls.length > 0 && (
              <div className="space-y-3">
                {adminPolls.map((poll) => {
                  const match = matches.find((m) => m.id === poll.matchId);
                  return (
                    <div key={poll.id} className="p-4 bg-gray-900/50 border border-gray-700 rounded-lg">
                      <div className="flex flex-wrap items-start justify-between gap-2 mb-2">
                        <div>
                          <div className="flex items-center gap-2">
                            <span
                              className={`px-2 py-0.5 text-xs font-semibold rounded-full ${
                                poll.status === 'Live'
                                  ? 'bg-green-500/20 text-green-400'
                                  : poll.status === 'Locked'
                                  ? 'bg-yellow-500/20 text-yellow-400'
                                  : poll.status === 'Settled'
                                  ? 'bg-blue-500/20 text-blue-400'
                                  : 'bg-gray-600/30 text-gray-300'
                              }`}
                            >
                              {poll.status}
                            </span>
                            <span className="text-xs text-ipl-gold font-medium">{poll.points} pts</span>
                            {match && (
                              <span className="text-xs text-gray-400">
                                {match.team1.shortName} vs {match.team2.shortName}
                              </span>
                            )}
                          </div>
                          <h3 className="text-white font-semibold mt-1">{poll.question}</h3>
                        </div>

                        <div className="flex items-center gap-2">
                          {poll.status === 'Draft' && (
                            <button
                              type="button"
                              onClick={() => updatePollStatus(poll.id, 'Live')}
                              className="px-2.5 py-1 bg-green-600/20 text-green-400 border border-green-500/30 rounded text-xs flex items-center gap-1 hover:bg-green-600/30"
                            >
                              <Play className="w-3 h-3" /> Go Live
                            </button>
                          )}
                          {poll.status === 'Live' && (
                            <button
                              type="button"
                              onClick={() => updatePollStatus(poll.id, 'Locked')}
                              className="px-2.5 py-1 bg-yellow-600/20 text-yellow-400 border border-yellow-500/30 rounded text-xs flex items-center gap-1 hover:bg-yellow-600/30"
                            >
                              <Lock className="w-3 h-3" /> Lock
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => deleteAdminPoll(poll.id)}
                            className="p-1 text-gray-400 hover:text-red-400"
                            title="Delete Poll"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mt-3">
                        {poll.options.map((opt) => {
                          const isWinner = poll.winningOptionId === opt.id;
                          return (
                            <div
                              key={opt.id}
                              className={`flex items-center justify-between p-2 rounded border text-sm ${
                                isWinner
                                  ? 'bg-blue-500/15 border-blue-500/50 text-white'
                                  : 'bg-gray-800/60 border-gray-700 text-gray-300'
                              }`}
                            >
                              <span>{opt.text}</span>
                              {poll.status === 'Locked' && (
                                <button
                                  type="button"
                                  onClick={() => updatePollStatus(poll.id, 'Settled', opt.id)}
                                  className="text-xs px-2 py-0.5 bg-blue-600 text-white rounded hover:bg-blue-500 flex items-center gap-1"
                                >
                                  <CheckCircle2 className="w-3 h-3" /> Set Winner
                                </button>
                              )}
                              {isWinner && <span className="text-xs text-blue-400 font-semibold">Winner ✓</span>}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Predictions List */}
          <div className="bg-gray-800/50 border border-gray-700 rounded-lg p-6 mb-6">
            <h2 className="text-xl font-semibold text-white mb-4 flex items-center gap-2">
              <BarChart3 className="w-5 h-5 text-ipl-gold" />
              Predictions {selectedMatchId && `(${predictions.length})`}
            </h2>
            {predictions.length === 0 ? (
              <div className="text-center py-8 text-gray-400">
                <p>No predictions found</p>
                <p className="text-sm mt-2">Predictions will appear here once users start making predictions</p>
              </div>
            ) : (
              <div className="space-y-3">
                {predictions.slice(0, 20).map((prediction) => {
                  const match = matches.find((m) => m.id === prediction.matchId);
                  return (
                    <div
                      key={prediction.id}
                      className="p-4 bg-gray-900/50 border border-gray-700 rounded-lg"
                    >
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          {match ? (
                            <div className="flex items-center gap-3 mb-2">
                              <img
                                src={match.team1.logo}
                                alt={match.team1.shortName}
                                className="w-6 h-6 object-contain"
                              />
                              <span className="text-white font-semibold">
                                {match.team1.shortName} vs {match.team2.shortName}
                              </span>
                            </div>
                          ) : (
                            <div className="text-gray-400 text-sm">Match ID: {prediction.matchId}</div>
                          )}
                          <div className="text-sm text-gray-400 mb-2">
                            Predicted Winner:{' '}
                            <span className="text-white font-semibold">
                              {match
                                ? prediction.predictedWinner === 'team1'
                                  ? match.team1.shortName
                                  : match.team2.shortName
                                : prediction.predictedWinner}
                            </span>
                          </div>
                          {prediction.playerPredictions && (
                            <div className="text-xs text-gray-500 space-y-1">
                              {prediction.playerPredictions.topScorer && (
                                <div>Top Scorer: Selected</div>
                              )}
                              {prediction.playerPredictions.mostWickets && (
                                <div>Most Wickets: Selected</div>
                              )}
                              {prediction.playerPredictions.playerOfMatch && (
                                <div>Player of Match: Selected</div>
                              )}
                            </div>
                          )}
                      <div className="text-xs text-gray-500 mt-2">
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-gray-400">User:</span>
                          <span className="text-white">{prediction.userName || 'Anonymous'}</span>
                        </div>
                        <div className="flex items-center gap-2 mt-1">
                          <span className="text-gray-500">ID: {prediction.userId?.slice(0, 8) || 'unknown'}... | Created:{' '}
                          {prediction.createdAt ? new Date(prediction.createdAt).toLocaleDateString() : 'N/A'}</span>
                        </div>
                      </div>
                        </div>
                        {prediction.accuracy && (
                          <div className="ml-4 px-3 py-1 bg-ipl-gold/20 text-ipl-gold rounded-lg text-sm font-semibold">
                            {prediction.accuracy.points}/30 pts
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
                {predictions.length > 20 && (
                  <div className="text-center text-gray-400 text-sm mt-4">
                    Showing 20 of {predictions.length} predictions
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Polls List */}
          {polls.length > 0 && (
            <div className="bg-gray-800/50 border border-gray-700 rounded-lg p-6">
              <h2 className="text-xl font-semibold text-white mb-4 flex items-center gap-2">
                <MessageSquare className="w-5 h-5 text-purple-400" />
                Active Polls
              </h2>
              <div className="space-y-3">
                {polls.map((poll) => {
                  const totalVotes = poll.options.reduce((sum, opt) => sum + opt.votes, 0);
                  return (
                    <div
                      key={poll.id}
                      className="p-4 bg-gray-900/50 border border-gray-700 rounded-lg"
                    >
                      <h3 className="text-white font-semibold mb-3">{poll.question}</h3>
                      <div className="space-y-2">
                        {poll.options.map((option) => {
                          const percentage = totalVotes > 0 ? (option.votes / totalVotes) * 100 : 0;
                          return (
                            <div key={option.id}>
                              <div className="flex items-center justify-between mb-1">
                                <span className="text-gray-300 text-sm">{option.text}</span>
                                <span className="text-gray-400 text-sm">
                                  {option.votes} votes ({percentage.toFixed(1)}%)
                                </span>
                              </div>
                              <div className="h-2 bg-gray-700 rounded-full overflow-hidden">
                                <div
                                  className="h-full bg-gradient-to-r from-purple-500 to-pink-500"
                                  style={{ width: `${percentage}%` }}
                                />
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Quick Actions */}
          <div className="mt-6 p-4 bg-gradient-to-r from-ipl-gold/20 to-ipl-purple/20 border border-ipl-gold/50 rounded-lg">
            <h3 className="text-white font-semibold mb-2">Quick Actions</h3>
            <div className="flex gap-3">
              <a
                href="/predictions"
                target="_blank"
                className="px-4 py-2 bg-ipl-gold text-white rounded-lg hover:bg-ipl-gold/90 transition-colors"
              >
                View Public Predictions Page
              </a>
              <a
                href="/predictions"
                target="_blank"
                className="px-4 py-2 bg-gray-700 text-white rounded-lg hover:bg-gray-600 transition-colors"
              >
                View Leaderboard
              </a>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
