'use client';

import { useState, useEffect, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import Navbar from '@/components/layout/Navbar';
import Footer from '@/components/layout/Footer';
import LoadingSpinner from '@/components/ui/LoadingSpinner';
import Icon from '@/components/ui/Icon';

// Types
interface Issue {
  id: string;
  type: IssueType;
  title: string;
  description: string;
  priority: 'low' | 'medium' | 'high' | 'critical';
  status: 'open' | 'in_progress' | 'resolved' | 'closed';
  reporterEmail?: string;
  adminNote?: string;
  attachments: string[];
  createdAt: Date;
  updatedAt: Date;
  votes: number;
}

type IssueType = 
  | 'account_login'
  | 'team_player_data'
  | 'live_score'
  | 'match_info'
  | 'performance_bugs'
  | 'feature_request'
  | 'content_issues'
  | 'other';

interface FAQ {
  id: string;
  question: string;
  answer: string;
  category: string;
  helpful: number;
}

const ISSUE_TYPES: { [key in IssueType]: string } = {
  account_login: 'Account/Login Issues',
  team_player_data: 'Team/Player Data Issues',
  live_score: 'Live Score Problems',
  match_info: 'Match Information Errors',
  performance_bugs: 'Performance/Bugs',
  feature_request: 'Feature Requests',
  content_issues: 'Content Issues',
  other: 'Other'
};

const ISSUE_PRIORITIES = {
  low: { label: 'Low', color: 'text-gray-400', bgColor: 'bg-gray-500/20' },
  medium: { label: 'Medium', color: 'text-yellow-400', bgColor: 'bg-yellow-500/20' },
  high: { label: 'High', color: 'text-orange-400', bgColor: 'bg-orange-500/20' },
  critical: { label: 'Critical', color: 'text-red-400', bgColor: 'bg-red-500/20' }
};

const ISSUE_STATUSES = {
  open: { label: 'Open', color: 'text-blue-400', bgColor: 'bg-blue-500/20' },
  in_progress: { label: 'In Progress', color: 'text-yellow-400', bgColor: 'bg-yellow-500/20' },
  resolved: { label: 'Resolved', color: 'text-green-400', bgColor: 'bg-green-500/20' },
  closed: { label: 'Closed', color: 'text-gray-400', bgColor: 'bg-gray-500/20' }
};

const MOCK_FAQS: FAQ[] = [
  {
    id: '1',
    question: 'How do I sign in to CricDeck18?',
    answer: 'CricDeck18 uses Google Sign-In only — click "Continue with Google" on the Account page. We do not use or store passwords.',
    category: 'Account',
    helpful: 45
  },
  {
    id: '2',
    question: 'How do I get match reminders?',
    answer: 'Click the "Remind Me" button on any upcoming match card to save it directly to your Google Calendar with automatic notifications.',
    category: 'Matches',
    helpful: 38
  },
  {
    id: '3',
    question: 'Live scores are not updating, what should I do?',
    answer: 'Live scores refresh automatically every few seconds while the tab is active. Try refreshing the page or report a live-score bug below.',
    category: 'Live Score',
    helpful: 32
  },
  {
    id: '4',
    question: 'How can I report wrong player stats, auction prices, or schedule errors?',
    answer: 'Click "Report New Issue" below and choose "Team/Player Data Issues" or "Match Information Errors" so our team can fix it quickly.',
    category: 'Data',
    helpful: 28
  },
  {
    id: '5',
    question: 'How do I delete my account or request data removal?',
    answer: 'You can delete your account anytime from the Danger Zone on /account, or email sportsup99.info@gmail.com from your registered Google address.',
    category: 'Privacy',
    helpful: 24
  }
];

export default function IssuesPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [issues, setIssues] = useState<Issue[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<IssueType>('other');
  const [selectedPriority, setSelectedPriority] = useState<'low' | 'medium' | 'high' | 'critical'>('medium');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [activeTab, setActiveTab] = useState<'issues' | 'faq'>('issues');
  const [faqQuery, setFaqQuery] = useState('');
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [votedIds, setVotedIds] = useState<string[]>([]);

  // Form state
  const [formData, setFormData] = useState({
    type: 'other' as IssueType,
    title: '',
    description: '',
    priority: 'medium' as 'low' | 'medium' | 'high' | 'critical',
    email: ''
  });

  useEffect(() => {
    try {
      const tabParam = new URLSearchParams(window.location.search).get('tab');
      if (tabParam === 'faq') setActiveTab('faq');
      const savedVotes = JSON.parse(localStorage.getItem('cricdeck18_voted_issues') || '[]');
      if (Array.isArray(savedVotes)) setVotedIds(savedVotes);
    } catch {
      // ignore
    }

    const loadIssues = async () => {
      try {
        const res = await fetch('/api/issues', { cache: 'no-store' });
        const json = await res.json();
        if (res.ok && json.success && Array.isArray(json.data)) {
          setIssues(
            json.data.map((item: any) => ({
              ...item,
              createdAt: new Date(item.createdAt),
              updatedAt: new Date(item.updatedAt),
            }))
          );
        }
      } catch (err) {
        console.error('Failed to load issues:', err);
      } finally {
        setLoading(false);
      }
    };

    const prefillSignedInUser = async () => {
      try {
        const res = await fetch('/api/auth/me', { credentials: 'include' });
        if (!res.ok) return;
        const data = await res.json();
        if (data?.authenticated && data?.user?.email) {
          setFormData((prev) => (prev.email ? prev : { ...prev, email: data.user.email }));
        }
      } catch {
        // ignore
      }
    };

    loadIssues();
    prefillSignedInUser();
  }, []);

  const filteredIssues = useMemo(() => {
    let filtered = issues;

    // Filter by status
    if (statusFilter !== 'all') {
      filtered = filtered.filter(issue => issue.status === statusFilter);
    }

    // Filter by search
    if (searchQuery) {
      filtered = filtered.filter(issue => 
        issue.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        issue.description.toLowerCase().includes(searchQuery.toLowerCase())
      );
    }

    return filtered.sort((a, b) => {
      // Sort by priority first, then by date
      const priorityOrder = { critical: 0, high: 1, medium: 2, low: 3 };
      if (priorityOrder[a.priority] !== priorityOrder[b.priority]) {
        return priorityOrder[a.priority] - priorityOrder[b.priority];
      }
      return b.createdAt.getTime() - a.createdAt.getTime();
    });
  }, [issues, statusFilter, searchQuery]);

  const handleSubmitIssue = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setFeedback(null);

    try {
      const res = await fetch('/api/issues', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: formData.type,
          title: formData.title,
          description: formData.description,
          priority: formData.priority,
          email: formData.email,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.success || !json.data) {
        throw new Error(json?.error || 'Failed to submit issue');
      }

      const created: Issue = {
        ...json.data,
        createdAt: new Date(json.data.createdAt),
        updatedAt: new Date(json.data.updatedAt),
      };

      setIssues((prev) => [created, ...prev]);
      setFormData({ type: 'other', title: '', description: '', priority: 'medium', email: '' });
      setShowForm(false);
      setFeedback({ type: 'success', text: 'Issue submitted to CricDeck18 Support! We will review it shortly.' });
    } catch (error: any) {
      setFeedback({ type: 'error', text: error?.message || 'Failed to submit issue. Please try again.' });
    } finally {
      setSubmitting(false);
    }
  };

  const handleVote = async (issueId: string) => {
    if (votedIds.includes(issueId)) return;
    const nextVoted = [...votedIds, issueId];
    setVotedIds(nextVoted);
    try {
      localStorage.setItem('cricdeck18_voted_issues', JSON.stringify(nextVoted));
    } catch {
      // ignore
    }

    setIssues((prev) =>
      prev.map((issue) => (issue.id === issueId ? { ...issue, votes: issue.votes + 1 } : issue))
    );

    try {
      await fetch('/api/issues', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'vote', id: issueId }),
      });
    } catch {
      // keep optimistic vote
    }
  };

  const getStatusBadge = (status: string) => {
    const statusConfig = ISSUE_STATUSES[status as keyof typeof ISSUE_STATUSES];
    return statusConfig ? (
      <span className={`px-2 py-1 text-xs rounded-full ${statusConfig.bgColor} ${statusConfig.color}`}>
        {statusConfig.label}
      </span>
    ) : null;
  };

  const getPriorityBadge = (priority: string) => {
    const priorityConfig = ISSUE_PRIORITIES[priority as keyof typeof ISSUE_PRIORITIES];
    return priorityConfig ? (
      <span className={`px-2 py-1 text-xs rounded-full ${priorityConfig.bgColor} ${priorityConfig.color}`}>
        {priorityConfig.label}
      </span>
    ) : null;
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#070b14] text-slate-100 flex items-center justify-center">
        <LoadingSpinner />
      </div>
    );
  }

  const filteredFaqs = MOCK_FAQS.filter(
    (faq) =>
      !faqQuery.trim() ||
      faq.question.toLowerCase().includes(faqQuery.toLowerCase()) ||
      faq.answer.toLowerCase().includes(faqQuery.toLowerCase()) ||
      faq.category.toLowerCase().includes(faqQuery.toLowerCase())
  );

  return (
    <div className="min-h-screen bg-[#070b14] text-slate-100 flex flex-col">
      <Navbar />
      
      <div className="max-w-6xl w-full mx-auto px-4 py-10 flex-1">
        {/* Header */}
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl sm:text-4xl font-bold text-white mb-2">CricDeck18 Support &amp; Issues</h1>
            <p className="text-slate-400 text-base sm:text-lg">
              Report problems, track real-time fixes, and find answers to common questions.
            </p>
          </div>
          <a
            href="mailto:sportsup99.info@gmail.com"
            className="text-sm font-medium text-amber-400 hover:text-amber-300 underline underline-offset-4"
          >
            Direct email: sportsup99.info@gmail.com
          </a>
        </div>

        {feedback && (
          <div
            className={`mb-6 rounded-xl border px-4 py-3 text-sm ${
              feedback.type === 'success'
                ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-200'
                : 'border-rose-500/40 bg-rose-500/10 text-rose-200'
            }`}
          >
            {feedback.text}
          </div>
        )}

        {/* Tabs */}
        <div className="flex space-x-1 mb-8 border-b border-white/10">
          <button
            onClick={() => setActiveTab('issues')}
            className={`px-6 py-3 font-medium text-sm border-b-2 transition-colors ${
              activeTab === 'issues'
                ? 'text-amber-400 border-amber-400'
                : 'text-slate-400 border-transparent hover:text-white'
            }`}
          >
            Issues ({issues.length})
          </button>
          <button
            onClick={() => setActiveTab('faq')}
            className={`px-6 py-3 font-medium text-sm border-b-2 transition-colors ${
              activeTab === 'faq'
                ? 'text-amber-400 border-amber-400'
                : 'text-slate-400 border-transparent hover:text-white'
            }`}
          >
            FAQ ({MOCK_FAQS.length})
          </button>
        </div>

        {activeTab === 'issues' && (
          <div className="space-y-6">
            {/* Actions Bar */}
            <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
              <div className="flex flex-col sm:flex-row gap-4 flex-1">
                <button
                  onClick={() => setShowForm(true)}
                  className="bg-amber-500 hover:bg-amber-400 text-slate-950 px-6 py-2.5 rounded-xl font-semibold transition-colors"
                >
                  Report New Issue
                </button>
                
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="px-4 py-2 bg-slate-900 border border-white/15 rounded-xl text-slate-100 focus:outline-none focus:border-amber-400"
                >
                  <option value="all">All Status</option>
                  <option value="open">Open</option>
                  <option value="in_progress">In Progress</option>
                  <option value="resolved">Resolved</option>
                  <option value="closed">Closed</option>
                </select>
              </div>
              
              <input
                type="text"
                placeholder="Search issues..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="px-4 py-2 bg-slate-900 border border-white/15 rounded-xl text-slate-100 placeholder-slate-500 focus:outline-none focus:border-amber-400 w-full sm:w-64"
              />
            </div>

            {/* Issue Form Modal */}
            {showForm && (
              <div className="fixed inset-0 bg-black/75 backdrop-blur-sm flex items-center justify-center z-50 p-4">
                <div className="bg-slate-900 border border-white/15 rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto shadow-2xl">
                  <div className="p-6">
                    <div className="flex justify-between items-center mb-6">
                      <h2 className="text-2xl font-bold text-white">Report New Issue</h2>
                      <button
                        onClick={() => setShowForm(false)}
                        className="text-slate-400 hover:text-white"
                      >
                        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                        </svg>
                      </button>
                    </div>

                    <form onSubmit={handleSubmitIssue} className="space-y-6">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div>
                          <label className="block text-sm font-medium text-slate-300 mb-2">
                            Issue Type
                          </label>
                          <select
                            value={formData.type}
                            onChange={(e) => setFormData({ ...formData, type: e.target.value as IssueType })}
                            className="w-full px-4 py-2 bg-slate-800 border border-white/15 rounded-xl text-white focus:outline-none focus:border-amber-400"
                            required
                          >
                            {Object.entries(ISSUE_TYPES).map(([value, label]) => (
                              <option key={value} value={value}>{label}</option>
                            ))}
                          </select>
                        </div>

                        <div>
                          <label className="block text-sm font-medium text-slate-300 mb-2">
                            Priority
                          </label>
                          <select
                            value={formData.priority}
                            onChange={(e) => setFormData({ ...formData, priority: e.target.value as any })}
                            className="w-full px-4 py-2 bg-slate-800 border border-white/15 rounded-xl text-white focus:outline-none focus:border-amber-400"
                            required
                          >
                            <option value="low">Low</option>
                            <option value="medium">Medium</option>
                            <option value="high">High</option>
                            <option value="critical">Critical</option>
                          </select>
                        </div>
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-slate-300 mb-2">
                          Email (optional, kept private)
                        </label>
                        <input
                          type="email"
                          value={formData.email}
                          onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                          className="w-full px-4 py-2 bg-slate-800 border border-white/15 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:border-amber-400"
                          placeholder="your@email.com"
                        />
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-slate-300 mb-2">
                          Title
                        </label>
                        <input
                          type="text"
                          value={formData.title}
                          onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                          className="w-full px-4 py-2 bg-slate-800 border border-white/15 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:border-amber-400"
                          placeholder="Brief description of the issue"
                          required
                        />
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-slate-300 mb-2">
                          Detailed Description
                        </label>
                        <textarea
                          value={formData.description}
                          onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                          rows={6}
                          className="w-full px-4 py-2 bg-slate-800 border border-white/15 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:border-amber-400"
                          placeholder="Provide as much detail as possible including steps to reproduce the issue"
                          required
                        />
                      </div>

                      <div className="flex justify-end space-x-4">
                        <button
                          type="button"
                          onClick={() => setShowForm(false)}
                          className="px-6 py-2 border border-white/15 rounded-xl text-slate-300 hover:bg-white/10"
                        >
                          Cancel
                        </button>
                        <button
                          type="submit"
                          disabled={submitting}
                          className="bg-amber-500 hover:bg-amber-400 text-slate-950 px-6 py-2.5 rounded-xl font-semibold disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                          {submitting ? 'Submitting...' : 'Submit Issue'}
                        </button>
                      </div>
                    </form>
                  </div>
                </div>
              </div>
            )}

            {/* Issues List */}
            <div className="space-y-4">
              {filteredIssues.length === 0 ? (
                <div className="text-center py-12 rounded-2xl border border-white/10 bg-slate-900/50">
                  <div className="text-slate-300 text-lg mb-2">No issues found</div>
                  <p className="text-slate-500">
                    {searchQuery || statusFilter !== 'all' 
                      ? 'Try adjusting your filters or search terms'
                      : 'Be the first to report an issue!'
                    }
                  </p>
                </div>
              ) : (
                filteredIssues.map((issue) => (
                  <div key={issue.id} className="bg-slate-900/70 rounded-2xl border border-white/10 p-6 hover:border-white/20 transition-colors">
                    <div className="flex items-start justify-between mb-4">
                      <div className="flex-1">
                        <div className="flex flex-wrap items-center gap-3 mb-2">
                          <h3 className="text-lg font-semibold text-white">{issue.title}</h3>
                          {getPriorityBadge(issue.priority)}
                          {getStatusBadge(issue.status)}
                        </div>
                        <div className="flex flex-wrap items-center gap-3 text-sm text-slate-400">
                          <span>{ISSUE_TYPES[issue.type]}</span>
                          <span>•</span>
                          <span>{new Date(issue.createdAt).toLocaleDateString()}</span>
                          {issue.votes > 0 && (
                            <>
                              <span>•</span>
                              <span>{issue.votes} votes</span>
                            </>
                          )}
                        </div>
                      </div>
                      
                      <button
                        onClick={() => handleVote(issue.id)}
                        className={`ml-4 transition-colors ${
                          votedIds.includes(issue.id)
                            ? 'text-amber-400'
                            : 'text-slate-400 hover:text-amber-400'
                        }`}
                        title="Upvote this issue"
                      >
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 15l7-7 7 7" />
                        </svg>
                      </button>
                    </div>
                    
                    <p className="text-slate-300 mb-2">{issue.description}</p>
                    
                    {issue.adminNote && (
                      <div className="mt-3 rounded-xl bg-sky-500/10 border border-sky-500/30 px-4 py-3 text-sm text-sky-200">
                        <span className="font-semibold text-sky-300">CricDeck18 Team:</span> {issue.adminNote}
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {activeTab === 'faq' && (
          <div className="space-y-4">
            <div className="mb-6">
              <input
                type="text"
                value={faqQuery}
                onChange={(e) => setFaqQuery(e.target.value)}
                placeholder="Search FAQs..."
                className="w-full px-4 py-2.5 bg-slate-900 border border-white/15 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:border-amber-400"
              />
            </div>
            
            {filteredFaqs.map((faq) => (
              <div key={faq.id} className="bg-slate-900/70 rounded-2xl border border-white/10 p-6">
                <div className="flex justify-between items-start mb-3">
                  <h3 className="text-lg font-semibold text-white flex-1">{faq.question}</h3>
                  <span className="text-xs px-2.5 py-1 rounded-full bg-white/10 text-slate-300 ml-4">{faq.category}</span>
                </div>
                <p className="text-slate-300 leading-relaxed">{faq.answer}</p>
              </div>
            ))}
          </div>
        )}
      </div>

      <Footer />
    </div>
  );
}
