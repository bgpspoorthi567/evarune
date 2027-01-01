'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { MOODS, brand, type MoodId } from '@evarune/design-tokens';
import { useVaultSession } from '../../components/VaultSessionProvider';
import {
  deleteEncryptedEntry,
  listDecryptedEntries,
  saveEncryptedEntry,
  type DecryptedDiaryEntry,
} from '../../lib/vault-service';
import { getMoodTheme } from '../../lib/mood-themes';
import { exportEvaruneBackup, importEvaruneBackup } from '../../lib/backup';

type TabId = 'home' | 'journal' | 'calendar' | 'insights' | 'settings';
type ViewMode = 'read' | 'edit';
type ThemeMode = 'midnight' | 'ivory';
type ToolId = 'ink' | 'pencil' | 'highlighter' | 'text';
type FontStyle = 'serif' | 'handwriting' | 'mono';

const INK_COLORS = [
  '#2F2626',
  '#7A2E3A',
  '#3A4F7A',
  '#2F6652',
  '#6B4C7A',
  '#A66D3A',
  '#8C5B65',
  '#4A4A4A',
];

const STICKERS = ['🌙', '✨', '🌸', '🍵', '🕯️', '📖', '🍂', '🦋', '💛', '🌧️', '☕', '🌿'];

function formatDisplayDate(isoDate: string) {
  if (!isoDate) return '';
  const parsed = new Date(`${isoDate}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return isoDate;
  return parsed.toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  });
}

function toIsoDate(d: Date) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function getMonthDays(year: number, month: number) {
  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const cells: Array<number | null> = [];
  for (let i = 0; i < firstDay; i += 1) cells.push(null);
  for (let d = 1; d <= daysInMonth; d += 1) cells.push(d);
  return cells;
}

function NavIcon({ name, className = 'w-4 h-4' }: { name: string; className?: string }) {
  switch (name) {
    case 'moon':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={className}>
          <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
        </svg>
      );
    case 'journal':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={className}>
          <rect x="4" y="3" width="16" height="18" rx="2" />
          <path d="M8 7h8M8 11h8M8 15h5" />
        </svg>
      );
    case 'write':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={className}>
          <path d="M12 20h9" />
          <path d="M16.5 3.5a2.121 2.121 0 1 1 3 3L7 19l-4 1 1-4Z" />
        </svg>
      );
    case 'calendar':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={className}>
          <rect x="3" y="4" width="18" height="18" rx="2" />
          <path d="M16 2v4M8 2v4M3 10h18" />
        </svg>
      );
    case 'insights':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={className}>
          <path d="M6 20V10M12 20V4M18 20v-7" />
        </svg>
      );
    case 'settings':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={className}>
          <circle cx="12" cy="12" r="3" />
          <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.6.85 1 1.51 1H21a2 2 0 1 1 0 4h-.09c-.66 0-1.25.4-1.51 1Z" />
        </svg>
      );
    default:
      return null;
  }
}

export default function DashboardPage() {
  const router = useRouter();
  const { session, lockSession } = useVaultSession();
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  const [entries, setEntries] = useState<DecryptedDiaryEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<TabId>('home');
  const [theme, setTheme] = useState<ThemeMode>('ivory');
  useEffect(() => {
  if (!session) return;
  const TIMEOUT_MS = 10 * 60 * 1000; // 10 minutes
  let timer: ReturnType<typeof setTimeout>;

  const resetTimer = () => {
    clearTimeout(timer);
    timer = setTimeout(() => {
      lockSession();
      router.replace('/unlock');
    }, TIMEOUT_MS);
  };

  const events = ['mousemove', 'keydown', 'click', 'scroll', 'touchstart'];
  events.forEach((ev) => window.addEventListener(ev, resetTimer));
  resetTimer();

  return () => {
    clearTimeout(timer);
    events.forEach((ev) => window.removeEventListener(ev, resetTimer));
  };
}, [session, lockSession, router]);

function toggleTheme() {
  setTheme((prev) => {
    const next = prev === 'midnight' ? 'ivory' : 'midnight';
    localStorage.setItem('evarune-theme', next);
    return next;
  });
}


  const [moodFilter, setMoodFilter] = useState<MoodId | 'all'>('all');

  const [activeId, setActiveId] = useState<string | null>(null);
  const [mode, setMode] = useState<ViewMode>('edit');

  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [entryDate, setEntryDate] = useState('');
  const [mood, setMood] = useState<MoodId>('peaceful');
  const [tags, setTags] = useState<string[]>([]);
  const [weeklyGoal, setWeeklyGoal] = useState(5);

  // Studio Diary controls
  const [activeTool, setActiveTool] = useState<ToolId>('text');
  const [inkColor, setInkColor] = useState('#2F2626');
  const [fontSize, setFontSize] = useState(17);
  const [fontStyle, setFontStyle] = useState<FontStyle>('handwriting');

  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState<string | null>(null);

  // Backup & Delete state
  const [backupPass, setBackupPass] = useState('');
  const [backupMsg, setBackupMsg] = useState('');
  const [deletingId, setDeletingId] = useState<string | null>(null);

  // Client-safe dates
  const [todayIso, setTodayIso] = useState('');
  const [greeting, setGreeting] = useState('Welcome back');
  const [displayName, setDisplayName] = useState('');

useEffect(() => {
  const savedName = localStorage.getItem('evarune-display-name');
  if (savedName) setDisplayName(savedName);
}, []);
  const [calYear, setCalYear] = useState(2027);
  const [calMonth, setCalMonth] = useState(0);

  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    const now = new Date();
    const iso = toIsoDate(now);
    const hr = now.getHours();
    setGreeting(hr < 12 ? 'Good Morning' : hr < 16 ? 'Good Afternoon' : hr < 19 ? 'Good Evening' : 'Good Night');
    setTodayIso(iso);
    setEntryDate((prev) => prev || iso);
    setCalYear(now.getFullYear());
    setCalMonth(now.getMonth());
  }, []);

  useEffect(() => {
    if (!session) {
      router.replace('/unlock');
      return;
    }

    let cancelled = false;
    setLoading(true);
    listDecryptedEntries(session.vaultId, session.dek)
      .then((loaded) => {
        if (cancelled) return;
        const sorted = [...loaded].sort(
          (a, b) =>
            b.content.entryDate.localeCompare(a.content.entryDate) ||
            b.updatedAt.localeCompare(a.updatedAt)
        );
        setEntries(sorted);
        if (sorted.length > 0 && sorted[0]) {
          setActiveId(sorted[0].id);
          setMode('read');
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [session, router]);

  const activeEntry = useMemo(
    () => entries.find((e) => e.id === activeId) ?? null,
    [entries, activeId]
  );

  const entryByDate = useMemo(() => {
    const map = new Map<string, DecryptedDiaryEntry[]>();
    for (const e of entries) {
      const list = map.get(e.content.entryDate) ?? [];
      list.push(e);
      map.set(e.content.entryDate, list);
    }
    return map;
  }, [entries]);

  const entryDates = useMemo(() => new Set(entryByDate.keys()), [entryByDate]);

  const stats = useMemo(() => {
    const totalWords = entries.reduce((sum, e) => sum + (e.content.wordCount ?? 0), 0);
    let currentStreak = 0;
    if (todayIso && entries.length > 0) {
      const cursor = new Date(`${todayIso}T00:00:00`);
      for (let i = 0; i < 365; i += 1) {
        const iso = toIsoDate(cursor);
        if (entryDates.has(iso)) {
          currentStreak += 1;
          cursor.setDate(cursor.getDate() - 1);
        } else if (i === 0) {
          cursor.setDate(cursor.getDate() - 1);
        } else {
          break;
        }
      }
    }

    let weeklyCount = 0;
    if (todayIso) {
      const end = new Date(`${todayIso}T00:00:00`);
      const start = new Date(end);
      start.setDate(end.getDate() - 6);
      for (const e of entries) {
        const d = new Date(`${e.content.entryDate}T00:00:00`);
        if (d >= start && d <= end) weeklyCount += 1;
      }
    }

    const moodCounts: Partial<Record<MoodId, number>> = {};
    for (const e of entries) {
      if (e.content.mood) {
        moodCounts[e.content.mood] = (moodCounts[e.content.mood] ?? 0) + 1;
      }
    }

    return { totalWords, currentStreak, weeklyCount, moodCounts };
  }, [entries, entryDates, todayIso]);

  const filteredEntries = useMemo(() => {
  const q = searchQuery.trim().toLowerCase();
  if (!q) return entries;
  return entries.filter(
    (e) =>
      e.content.title.toLowerCase().includes(q) ||
      e.content.body.toLowerCase().includes(q) ||
      (e.content.mood ?? '').toLowerCase().includes(q)
  );
}, [entries, searchQuery]);

  function startNewEntry(defaultDate?: string) {
    setActiveId(null);
    setTitle('');
    setBody('');
    setEntryDate(defaultDate ?? todayIso);
    setMood('peaceful');
    setTags([]);
    setStatus(null);
    setMode('edit');
    setActiveTab('journal');
  }

  function openEntry(entry: DecryptedDiaryEntry, startInEdit = false) {
    setActiveId(entry.id);
    setTitle(entry.content.title);
    setBody(entry.content.body);
    setEntryDate(entry.content.entryDate);
    setMood(entry.content.mood ?? 'peaceful');
    setTags(entry.content.tags ?? []);
    setStatus(null);
    setMode(startInEdit ? 'edit' : 'read');
    setActiveTab('journal');
  }

async function handleDeleteEntry(id: string) {
    if (!session) return;
    const target = entries.find((item) => item.id === id);
    if (!target) return;

    await deleteEncryptedEntry(session.vaultId, session.dek, {
      id: target.id,
      revision: target.revision,
    });

    setEntries((prev) => prev.filter((item) => item.id !== id));
    if (activeId === id) {
      setActiveId(null);
      setTitle('');
      setBody('');
    }
    setDeletingId(null);
  }

  function insertSticker(sticker: string) {
    if (mode === 'read') setMode('edit');
    setBody((prev) => (prev ? `${prev} ${sticker}` : sticker));
    requestAnimationFrame(() => textareaRef.current?.focus());
  }

  async function handleSave() {
    if (!session || !body.trim()) return;
    setSaving(true);
    setStatus(null);
    try {
      const saved = await saveEncryptedEntry(session.vaultId, session.dek, {
        id: activeEntry?.id,
        revision: activeEntry?.revision,
        title: title.trim() || 'Untitled memory',
        body,
        entryDate: entryDate || todayIso,
        mood,
        tags,
      });

      setEntries((prev) => {
        const rest = prev.filter((item) => item.id !== saved.id);
        return [saved, ...rest].sort(
          (a, b) =>
            b.content.entryDate.localeCompare(a.content.entryDate) ||
            b.updatedAt.localeCompare(a.updatedAt)
        );
      });
      setActiveId(saved.id);
      setMode('read');
      setStatus('Saved & encrypted locally.');
    } catch (err) {
      setStatus(err instanceof Error ? err.message : 'Could not save entry.');
    } finally {
      setSaving(false);
    }
  }

  async function handleExportBackup() {
    if (backupPass.length < 4) {
      setBackupMsg('Enter a passphrase (at least 4 characters) first.');
      return;
    }
    try {
      await exportEvaruneBackup(entries, backupPass);
      setBackupMsg('Encrypted .evarune backup downloaded.');
    } catch {
      setBackupMsg('Could not create backup file.');
    }
  }

  async function handleImportBackup(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file || !session) return;
    if (backupPass.length < 4) {
      setBackupMsg('Enter your backup passphrase before selecting a file.');
      e.target.value = '';
      return;
    }
    try {
      const restored = await importEvaruneBackup<DecryptedDiaryEntry>(file, backupPass);
      const savedItems: DecryptedDiaryEntry[] = [];
      for (const item of restored) {
        const saved = await saveEncryptedEntry(session.vaultId, session.dek, {
          id: item.id,
          revision: item.revision,
          title: item.content.title,
          body: item.content.body,
          entryDate: item.content.entryDate,
          mood: item.content.mood ?? 'peaceful',
          tags: item.content.tags ?? [],
        });
        savedItems.push(saved);
      }
      setEntries((prev) => {
        const map = new Map(prev.map((n) => [n.id, n]));
        savedItems.forEach((n) => map.set(n.id, n));
        return Array.from(map.values()).sort(
          (a, b) =>
            b.content.entryDate.localeCompare(a.content.entryDate) ||
            b.updatedAt.localeCompare(a.updatedAt)
        );
      });
      setBackupMsg(`Restored ${savedItems.length} encrypted entries.`);
    } catch {
      setBackupMsg('Wrong passphrase or invalid .evarune file.');
    } finally {
      e.target.value = '';
    }
  }

  if (!session) return null;

  const isDark = theme === 'midnight';
  const weeklyPct = Math.min(100, Math.round((stats.weeklyCount / Math.max(1, weeklyGoal)) * 100));
  const monthLabel = new Date(calYear, calMonth, 1).toLocaleDateString('en-US', {
    month: 'long',
    year: 'numeric',
  });
  const monthCells = getMonthDays(calYear, calMonth);
  const wordCount = body.trim() ? body.trim().split(/\s+/).length : 0;

  const fontClass =
    fontStyle === 'handwriting'
      ? 'italic font-[family-name:var(--font-diary)]'
      : fontStyle === 'mono'
        ? 'font-mono'
        : 'font-[family-name:var(--font-diary)]';

  const paperStyle = {
    backgroundImage:
      'repeating-linear-gradient(to bottom, #FAF6EE 0px, #FAF6EE 31px, #EAE0D1 32px)',
  };

  const navItems: Array<{ id: TabId; label: string; icon: string }> = [
    { id: 'home', label: 'Journal', icon: 'journal' },
    { id: 'journal', label: 'Write', icon: 'write' },
    { id: 'calendar', label: 'Calendar', icon: 'calendar' },
    { id: 'insights', label: 'Insights', icon: 'insights' },
    { id: 'settings', label: 'Settings', icon: 'settings' },
  ];

  return (
    <div
      className={`min-h-screen flex flex-col lg:flex-row transition-all duration-500 ${
        isDark ? 'bg-[#1A1614] text-[#F5EFE6]' : 'text-[#3D3136]'
      }`}
      style={{
        backgroundImage: isDark
          ? "linear-gradient(rgba(18, 13, 15, 0.72), rgba(18, 13, 15, 0.78)), url('/midnight-bg.jpg')"
          : `linear-gradient(rgba(255, 250, 244, 0.68), rgba(255, 248, 240, 0.76)), url('/ivory-bg.jpg')`,
        backgroundSize: 'cover',
        backgroundPosition: 'center',
        backgroundAttachment: 'fixed',
      }}
    >
      {/* Desktop Sidebar */}
      <aside
        className={`hidden lg:flex w-56 shrink-0 border-r p-5 flex-col gap-6 ${
          isDark
            ? 'bg-[#141110]/75 backdrop-blur-md border-[#2A2320]/80'
            : 'bg-[#FFFBF7]/75 backdrop-blur-md border-[#E6D6D3]/80'
        }`}
      >
        <div className="flex items-center gap-2.5">
          <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-[#E6B35A]/20 text-[#E6B35A]">
            <NavIcon name="moon" className="w-4 h-4" />
          </span>
          <span className="font-[family-name:var(--font-heading)] text-xl font-semibold tracking-wide text-[#E6B35A]">
            {brand.name}
          </span>
        </div>

        <nav className="space-y-1.5 text-sm">
          {navItems.map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  if (item.id === 'journal' && !activeId) {
                    startNewEntry(todayIso);
                  } else {
                    setActiveTab(item.id);
                  }
                }}
                className={`w-full flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-left transition ${
                  active
                    ? isDark
                      ? 'bg-[#2B231E] text-[#E6B35A] font-medium'
                      : 'bg-[#F5EAE8] text-[#3D3136] font-medium'
                    : isDark
                      ? 'text-[#A89E94] hover:text-[#F5EFE6]'
                      : 'text-[#7A686E] hover:text-[#3D3136]'
                }`}
              >
                <NavIcon name={item.icon} className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="mt-auto space-y-2">
          <button
            type="button"
            onClick={() => setTheme(isDark ? 'ivory' : 'midnight')}
            className="w-full rounded-xl border border-current/15 py-2 text-xs opacity-80 hover:opacity-100"
          >
            {isDark ? 'Switch to Ivory' : 'Switch to Midnight'}
          </button>
          <button
            type="button"
            onClick={() => {
              lockSession();
              router.push('/unlock');
            }}
            className="w-full rounded-xl border border-current/15 py-2 text-xs opacity-80 hover:opacity-100"
          >
            Lock Vault
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 p-4 pb-24 lg:p-8 lg:pb-8 overflow-y-auto">
        {/* HOME */}
        {activeTab === 'home' && (
          <div className="max-w-5xl mx-auto space-y-7">
            <div
              className={`relative overflow-hidden rounded-3xl border p-8 lg:p-10 shadow-xl backdrop-blur-md ${
                isDark
                  ? 'border-[#3B2E26] text-[#F5EFE6]'
                  : 'border-[#E6D6D3] text-[#3D3136]'
              }`}
              style={{
                backgroundColor: isDark ? 'rgba(20, 15, 16, 0.58)' : 'rgba(255, 251, 247, 0.68)',
              }}
            >
              <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-6">
                <div className="space-y-2">
                  <p className={`text-xs uppercase tracking-widest ${isDark ? 'text-[#E6B35A]' : 'text-[#9E7680]'}`}>
                    {todayIso ? formatDisplayDate(todayIso) : 'Today'}
                  </p>
                  <h1 className="font-[family-name:var(--font-heading)] text-4xl lg:text-5xl font-semibold">
                    {greeting}{displayName.trim() ? `, ${displayName.trim()}.` : '.'}
                  </h1>
                  <p className={`text-sm max-w-md ${isDark ? 'text-[#D8CCC2]' : 'text-[#5E4D52]'}`}>
                    Ready to capture your thoughts in the quiet of the day?
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => startNewEntry(todayIso)}
                  className="shrink-0 rounded-full bg-[#E6B35A] text-[#1C1612] px-7 py-3 text-sm font-semibold shadow-lg hover:brightness-105 transition"
                >
                  ✎ Start Writing
                </button>
              </div>
            </div>

            {/* Stats Row */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div className={`rounded-2xl border p-6 text-center space-y-1.5 backdrop-blur-md ${isDark ? 'bg-[#211C19]/80 border-[#312924]' : 'bg-[#FFFBF7]/85 border-[#E6D6D3]'}`}>
                <p className="text-xl">🔥</p>
                <p className="font-[family-name:var(--font-heading)] text-3xl font-semibold">
                  {stats.currentStreak} {stats.currentStreak === 1 ? 'Day' : 'Days'}
                </p>
                <p className="text-[10px] uppercase tracking-widest opacity-60">Current Streak</p>
              </div>

              <div className={`rounded-2xl border p-6 text-center space-y-1.5 backdrop-blur-md ${isDark ? 'bg-[#211C19]/80 border-[#312924]' : 'bg-[#FFFBF7]/85 border-[#E6D6D3]'}`}>
                <p className="text-xl">✍️</p>
                <p className="font-[family-name:var(--font-heading)] text-3xl font-semibold">
                  {entries.length}
                </p>
                <p className="text-[10px] uppercase tracking-widest opacity-60">Total Entries</p>
              </div>

              <div className={`md:col-span-2 rounded-2xl border p-6 flex flex-col justify-between gap-3 backdrop-blur-md ${isDark ? 'bg-[#211C19]/80 border-[#312924]' : 'bg-[#FFFBF7]/85 border-[#E6D6D3]'}`}>
                <div>
                  <h2 className="font-[family-name:var(--font-heading)] text-2xl font-semibold">
                    Writing Goal
                  </h2>
                  <p className="text-xs opacity-70">
                    You&apos;re {weeklyPct}% of the way to your weekly goal ({stats.weeklyCount}/{weeklyGoal}).
                  </p>
                </div>
                <div className="h-3 rounded-full bg-current/10 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[#E6B35A] transition-all duration-500"
                    style={{ width: `${weeklyPct}%` }}
                  />
                </div>
              </div>
            </div>

            {/* Recent Notes */}
            <section className="space-y-4">
           <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="font-[family-name:var(--font-heading)] text-2xl font-semibold">
                  Recent Notes
                </h2>
                <div className="flex items-center gap-3">
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search memories..."
                    className="rounded-full border border-current/20 bg-transparent px-4 py-1.5 text-xs outline-none focus:border-[#E6B35A]"
                  />
                  <button
                    type="button"
                    onClick={() => setActiveTab('calendar')}
                    className="text-xs text-[#E6B35A] hover:underline"
                  >
                    View All &rarr;
                  </button>
                </div>
              </div>

              {loading ? (
                <p className="text-sm opacity-60">Decrypting memories...</p>
              ) : entries.length === 0 ? (
                <p className="text-sm opacity-60">No entries yet. Click Start Writing above.</p>
              ) : (
                <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {(searchQuery.trim() ? filteredEntries : entries.slice(0, 6)).map((entry) => (
                    <div
                      key={entry.id}
                      className={`rounded-2xl border p-5 flex flex-col gap-2 transition hover:border-[#E6B35A]/60 backdrop-blur-md ${
                        isDark ? 'bg-[#211C19]/85 border-[#312924]' : 'bg-[#FFFBF7]/90 border-[#E6D6D3]'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => openEntry(entry)}
                        className="text-left space-y-2 flex-1"
                      >
                        <div className="flex items-center justify-between text-[11px] opacity-65">
                          <span>{formatDisplayDate(entry.content.entryDate)}</span>
                          <span className="capitalize">{entry.content.mood ?? 'peaceful'}</span>
                        </div>
                        <p className="font-[family-name:var(--font-heading)] text-xl font-semibold truncate">
                          {entry.content.title}
                        </p>
                        <p className="text-xs opacity-70 line-clamp-2 font-[family-name:var(--font-diary)]">
                          {entry.content.body}
                        </p>
                      </button>

                      <div className="pt-2 border-t border-current/10 flex items-center justify-end gap-2 text-[11px]">
                        <button
                          type="button"
                          onClick={() => openEntry(entry, true)}
                          className="rounded-lg border border-current/20 px-2.5 py-1 hover:border-[#E6B35A]"
                        >
                          Edit
                        </button>
                        {deletingId === entry.id ? (
                          <>
                            <button
                              type="button"
                              onClick={() => handleDeleteEntry(entry.id)}
                              className="rounded-lg bg-rose-600 px-2.5 py-1 text-white"
                            >
                              Confirm
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeletingId(null)}
                              className="rounded-lg border border-current/20 px-2.5 py-1 opacity-75"
                            >
                              Cancel
                            </button>
                          </>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setDeletingId(entry.id)}
                            className="rounded-lg border border-rose-400/50 px-2.5 py-1 text-rose-400 hover:bg-rose-500/10"
                          >
                            Delete
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        )}

        {/* STUDIO DIARY WRITER */}
        {activeTab === 'journal' && (
          <div className="max-w-7xl mx-auto flex flex-col gap-4">
            <div className="flex items-center justify-between px-1">
              <button
                type="button"
                onClick={() => setActiveTab('home')}
                className="rounded-full border border-current/20 px-4 py-1.5 text-xs opacity-80 hover:opacity-100"
              >
                &larr; drafts
              </button>
              <span className="font-[family-name:var(--font-heading)] text-2xl font-semibold tracking-wide text-[#7EE2B8]">
                diary
              </span>
              <div className="flex items-center gap-2">
                {status && <span className="text-[11px] text-[#7EE2B8]">{status}</span>}
                {mode === 'read' && activeEntry ? (
                  <button
                    type="button"
                    onClick={() => setMode('edit')}
                    className="rounded-full bg-[#E6B35A] text-[#1C1612] px-5 py-1.5 text-xs font-semibold"
                  >
                    edit
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={handleSave}
                    disabled={saving || !body.trim()}
                    className="rounded-full bg-[#34D399] hover:bg-[#2BC08A] text-[#062118] px-5 py-1.5 text-xs font-bold shadow-sm transition disabled:opacity-50"
                  >
                    {saving ? 'saving...' : 'save'}
                  </button>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 xl:grid-cols-[220px_1fr_220px] gap-5 items-start">
              {/* Left Studio Tools Panel */}
              <div className="rounded-2xl border border-[#2C2824] bg-[#141212] text-[#E6DDD4] p-4 space-y-5">
                <div className="space-y-1.5">
                  <p className="text-[10px] uppercase tracking-widest text-[#8C837A]">Tools</p>
                  {(
                    [
                      { id: 'ink', label: 'Ink Pen' },
                      { id: 'pencil', label: 'Pencil' },
                      { id: 'highlighter', label: 'Highlighter' },
                      { id: 'text', label: 'Text' },
                    ] as const
                  ).map((tool) => (
                    <button
                      key={tool.id}
                      type="button"
                      onClick={() => setActiveTool(tool.id)}
                      className={`w-full text-left rounded-lg px-3 py-1.5 text-xs transition ${
                        activeTool === tool.id
                          ? 'bg-[#1D2D27] text-[#7EE2B8] border border-[#2E4F42]'
                          : 'text-[#A89E94] hover:bg-[#1E1B1A]'
                      }`}
                    >
                      {tool.label}
                    </button>
                  ))}
                </div>

                <div className="space-y-2">
                  <p className="text-[10px] uppercase tracking-widest text-[#8C837A]">Color</p>
                  <div className="grid grid-cols-4 gap-2">
                    {INK_COLORS.map((hex) => (
                      <button
                        key={hex}
                        type="button"
                        onClick={() => setInkColor(hex)}
                        className={`h-7 rounded-md border-2 transition ${
                          inkColor === hex ? 'border-[#7EE2B8] scale-105' : 'border-transparent'
                        }`}
                        style={{ backgroundColor: hex }}
                        title={hex}
                      />
                    ))}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="flex justify-between text-[10px] text-[#8C837A]">
                    <span>SIZE</span>
                    <span>{fontSize}px</span>
                  </div>
                  <input
                    type="range"
                    min={14}
                    max={26}
                    value={fontSize}
                    onChange={(e) => setFontSize(Number(e.target.value))}
                    className="w-full accent-[#7EE2B8]"
                  />
                </div>

                <div className="space-y-1.5">
                  <p className="text-[10px] uppercase tracking-widest text-[#8C837A]">Font</p>
                  <div className="space-y-1">
                    {(
                      [
                        { id: 'handwriting', label: 'My Handwriting' },
                        { id: 'serif', label: 'Classic Serif' },
                        { id: 'mono', label: 'Typewriter' },
                      ] as const
                    ).map((f) => (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => setFontStyle(f.id)}
                        className={`w-full text-left rounded-lg px-2.5 py-1.5 text-xs ${
                          fontStyle === f.id
                            ? 'bg-[#25211E] text-[#E6B35A]'
                            : 'text-[#8C837A] hover:text-[#E6DDD4]'
                        }`}
                      >
                        {f.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Center Lined Cream Diary Page */}
              <div className="rounded-3xl border border-[#2F4B3E] bg-[#FAF6EE] text-[#2F2626] p-7 lg:p-10 shadow-[0_0_50px_-15px_rgba(126,226,184,0.25)] min-h-[600px] flex flex-col gap-4">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#7D7065] border-b border-[#E5DACB] pb-3">
                  <input
                    type="date"
                    value={entryDate}
                    onChange={(e) => setEntryDate(e.target.value)}
                    disabled={mode === 'read'}
                    className="bg-transparent outline-none"
                  />
                  <div className="flex items-center gap-3">
                    <select
                      value={mood}
                      onChange={(e) => setMood(e.target.value as MoodId)}
                      disabled={mode === 'read'}
                      className="bg-transparent outline-none capitalize"
                    >
                      {MOODS.map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.label}
                        </option>
                      ))}
                    </select>
                    <span>{wordCount} words</span>
                  </div>
                </div>

                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  disabled={mode === 'read'}
                  placeholder="hello dear,"
                  className={`w-full bg-transparent text-2xl lg:text-3xl font-semibold outline-none placeholder:text-[#B0A395] ${fontClass}`}
                  style={{ color: inkColor }}
                />

                <textarea
                  ref={textareaRef}
                  value={body}
                  onChange={(e) => setBody(e.target.value)}
                  readOnly={mode === 'read'}
                  rows={15}
                  placeholder="Write your story here..."
                  className={`flex-1 w-full resize-none bg-transparent leading-8 outline-none placeholder:text-[#B0A395] ${fontClass}`}
                  style={{
                    ...paperStyle,
                    color: inkColor,
                    fontSize: `${fontSize}px`,
                  }}
                />
              </div>

              {/* Right Stickers & Library Panel */}
              <div className="rounded-2xl border border-[#2C2824] bg-[#141212] text-[#E6DDD4] p-4 space-y-4">
                <p className="text-[10px] uppercase tracking-widest text-[#8C837A]">
                  Ethereal Library
                </p>
                <div className="grid grid-cols-3 gap-2">
                  {STICKERS.map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => insertSticker(s)}
                      className="aspect-square rounded-xl border border-[#2A2521] bg-[#1C1918] text-2xl hover:border-[#7EE2B8]/60 hover:scale-105 transition"
                      title="Add sticker to page"
                    >
                      {s}
                    </button>
                  ))}
                </div>
                <p className="text-[11px] text-[#7D746B] leading-relaxed">
                  Click any sticker to place it directly on your diary page.
                </p>
                <button
                  type="button"
                  onClick={() => setActiveTab('home')}
                  className="w-full rounded-xl border border-[#2E2926] py-2 text-[11px] uppercase tracking-widest text-[#A89E94] hover:text-[#F5EFE6]"
                >
                  Close Diary
                </button>
              </div>
            </div>
          </div>
        )}

        {/* CALENDAR */}
        {activeTab === 'calendar' && (
          <div className="max-w-6xl mx-auto space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => {
                    if (calMonth === 0) {
                      setCalMonth(11);
                      setCalYear((y) => y - 1);
                    } else {
                      setCalMonth((m) => m - 1);
                    }
                  }}
                  className="rounded-lg border border-current/20 px-3 py-1 text-xs"
                >
                  &lt;
                </button>
                <h2 className="font-[family-name:var(--font-heading)] text-3xl font-semibold">
                  {monthLabel}
                </h2>
                <button
                  type="button"
                  onClick={() => {
                    if (calMonth === 11) {
                      setCalMonth(0);
                      setCalYear((y) => y + 1);
                    } else {
                      setCalMonth((m) => m + 1);
                    }
                  }}
                  className="rounded-lg border border-current/20 px-3 py-1 text-xs"
                >
                  &gt;
                </button>
              </div>

              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => setMoodFilter('all')}
                  className={`rounded-full px-3 py-1 text-xs ${
                    moodFilter === 'all' ? 'bg-[#E6B35A] text-[#1C1612]' : 'border border-current/20'
                  }`}
                >
                  All
                </button>
                {MOODS.filter((m) => (stats.moodCounts[m.id] ?? 0) > 0).map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setMoodFilter(moodFilter === m.id ? 'all' : m.id)}
                    className={`rounded-full px-3 py-1 text-xs capitalize ${
                      moodFilter === m.id ? 'bg-[#E6B35A] text-[#1C1612]' : 'border border-current/20'
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="hidden lg:grid grid-cols-7 gap-2 text-center text-[11px] uppercase opacity-60">
              {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
                <div key={d}>{d}</div>
              ))}
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2.5">
              {monthCells.map((day, idx) => {
                if (!day) return <div key={`b-${idx}`} className="hidden lg:block min-h-[100px]" />;
                const iso = `${calYear}-${String(calMonth + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
                const list = (entryByDate.get(iso) ?? []).filter((e) =>
                  moodFilter === 'all' ? true : e.content.mood === moodFilter
                );
                const first = list[0];
                return (
                  <div
                    key={iso}
                    className={`min-h-[110px] rounded-2xl border p-3 text-left flex flex-col gap-1 transition hover:border-[#E6B35A] backdrop-blur-md ${
                      isDark ? 'bg-[#211C19]/85 border-[#312924]' : 'bg-[#FFFBF7]/90 border-[#E6D6D3]'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => (first ? openEntry(first) : startNewEntry(iso))}
                      className="text-left flex-1 flex flex-col gap-1"
                    >
                      <div className="flex justify-between items-center w-full">
                        <span className="text-sm font-semibold">{day}</span>
                        {first && (
                          <span
                            className="h-2.5 w-2.5 rounded-full"
                            style={{ backgroundColor: getMoodTheme(first.content.mood).accentHex }}
                          />
                        )}
                      </div>
                      {first ? (
                        <p className="text-[11px] opacity-75 line-clamp-2">{first.content.title}</p>
                      ) : (
                        <span className="text-[10px] opacity-40 mt-auto">+ Write</span>
                      )}
                    </button>

                    {first && (
                      <div className="flex items-center justify-end gap-1.5 pt-1 text-[10px]">
                        <button
                          type="button"
                          onClick={() => openEntry(first, true)}
                          className="opacity-70 hover:opacity-100 underline"
                        >
                          Edit
                        </button>
                        {deletingId === first.id ? (
                          <button
                            type="button"
                            onClick={() => handleDeleteEntry(first.id)}
                            className="text-rose-400 font-semibold"
                          >
                            Confirm
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setDeletingId(first.id)}
                            className="text-rose-400/80 hover:text-rose-400"
                          >
                            Delete
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* INSIGHTS */}
        {activeTab === 'insights' && (
          <div className="max-w-4xl mx-auto space-y-6">
            <h2 className="font-[family-name:var(--font-heading)] text-4xl font-semibold">
              Insights &amp; Mood Balance
            </h2>
            <div className="grid sm:grid-cols-3 gap-4">
              <div className={`rounded-2xl border p-5 backdrop-blur-md ${isDark ? 'bg-[#211C19]/85 border-[#312924]' : 'bg-[#FFFBF7]/90 border-[#E6D6D3]'}`}>
                <p className="text-xs opacity-60">Current Streak</p>
                <p className="font-[family-name:var(--font-heading)] text-3xl font-semibold">
                  {stats.currentStreak} Days
                </p>
              </div>
              <div className={`rounded-2xl border p-5 backdrop-blur-md ${isDark ? 'bg-[#211C19]/85 border-[#312924]' : 'bg-[#FFFBF7]/90 border-[#E6D6D3]'}`}>
                <p className="text-xs opacity-60">Total Entries</p>
                <p className="font-[family-name:var(--font-heading)] text-3xl font-semibold">
                  {entries.length}
                </p>
              </div>
              <div className={`rounded-2xl border p-5 backdrop-blur-md ${isDark ? 'bg-[#211C19]/85 border-[#312924]' : 'bg-[#FFFBF7]/90 border-[#E6D6D3]'}`}>
                <p className="text-xs opacity-60">Total Words</p>
                <p className="font-[family-name:var(--font-heading)] text-3xl font-semibold">
                  {stats.totalWords.toLocaleString()}
                </p>
              </div>
            </div>
          </div>
        )}

        {/* SETTINGS */}
        {activeTab === 'settings' && (
          
          <div className="max-w-2xl mx-auto space-y-5">
            <h2 className="font-[family-name:var(--font-heading)] text-4xl font-semibold">
              Settings
            </h2>
            <div className={`rounded-2xl border p-6 space-y-3 backdrop-blur-md ${isDark ? 'bg-[#211C19]/85 border-[#312924]' : 'bg-[#FFFBF7]/90 border-[#E6D6D3]'}`}>
  <p className="font-semibold">Your Name</p>
  <p className="text-xs opacity-75">
    Used for your daily greeting on the dashboard.
  </p>
  <input
    type="text"
    value={displayName}
    onChange={(e) => {
      setDisplayName(e.target.value);
      localStorage.setItem('evarune-display-name', e.target.value);
    }}
    placeholder="What should we call you?"
    className="w-full rounded-xl border border-current/20 bg-transparent px-3 py-2 text-sm outline-none"
  />
  <div className={`rounded-2xl border p-6 space-y-2 text-xs leading-relaxed backdrop-blur-md ${isDark ? 'bg-[#211C19]/85 border-[#312924]' : 'bg-[#FFFBF7]/90 border-[#E6D6D3]'}`}>
  <p className="text-sm font-semibold">Security &amp; Privacy Model</p>
  <p><strong>Encryption:</strong> Diary content is encrypted locally with AES-GCM before being written to IndexedDB.</p>
  <p><strong>Key Management:</strong> Your master password derives a key using Argon2id and lives only in memory while unlocked. It is never stored on disk.</p>
  <p><strong>Metadata:</strong> Theme choice and display name are stored unencrypted in <code>localStorage</code>. All entry text stays encrypted.</p>
  <p><strong>Sync &amp; Backups:</strong> EVARUNE is local-first with no cloud sync enabled. Moving devices uses passphrase-protected <code>.evarune</code> backup files.</p>
</div>
</div>

            {/* Weekly Writing Goal */}
            <div className={`rounded-2xl border p-6 space-y-3 backdrop-blur-md ${isDark ? 'bg-[#211C19]/85 border-[#312924]' : 'bg-[#FFFBF7]/90 border-[#E6D6D3]'}`}>
              <p className="font-semibold">Weekly Writing Goal</p>
              <div className="flex items-center gap-3">
                <input
                  type="range"
                  min={1}
                  max={7}
                  value={weeklyGoal}
                  onChange={(e) => setWeeklyGoal(Number(e.target.value))}
                  className="w-48 accent-[#E6B35A]"
                />
                <span className="text-sm">{weeklyGoal} days / week</span>
              </div>
            </div>

            {/* Encrypted .evarune Backup */}
            <div className={`rounded-2xl border p-6 space-y-3 backdrop-blur-md ${isDark ? 'bg-[#211C19]/85 border-[#312924]' : 'bg-[#FFFBF7]/90 border-[#E6D6D3]'}`}>
              <p className="font-semibold">Encrypted Backup (.evarune)</p>
              <p className="text-xs opacity-75">
                Download an encrypted snapshot to move your diary between your laptop and phone.
              </p>
              <input
                type="password"
                value={backupPass}
                onChange={(e) => setBackupPass(e.target.value)}
                placeholder="Backup passphrase"
                className="w-full rounded-xl border border-current/20 bg-transparent px-3 py-2 text-sm outline-none"
              />
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={handleExportBackup}
                  className="rounded-xl px-4 py-2 text-sm font-semibold bg-[#E6B35A] text-[#1C1612] hover:brightness-105 transition"
                >
                  Download .evarune Backup
                </button>
                <label className="cursor-pointer rounded-xl border border-current/20 px-4 py-2 text-sm font-medium hover:border-[#E6B35A]">
                  Restore Backup
                  <input
                    type="file"
                    accept=".evarune"
                    onChange={handleImportBackup}
                    className="hidden"
                  />
                </label>
              </div>
              {backupMsg && <p className="text-xs text-[#7EE2B8]">{backupMsg}</p>}
            </div>

            {/* Theme & Lock Controls (handy on mobile since sidebar is hidden) */}
            <div className={`rounded-2xl border p-6 space-y-3 lg:hidden backdrop-blur-md ${isDark ? 'bg-[#211C19]/85 border-[#312924]' : 'bg-[#FFFBF7]/90 border-[#E6D6D3]'}`}>
              <p className="font-semibold">Appearance &amp; Vault</p>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={toggleTheme}
                  className="flex-1 rounded-xl border border-current/20 py-2 text-xs"
                >
                  {isDark ? 'Switch to Ivory' : 'Switch to Midnight'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    lockSession();
                    router.push('/unlock');
                  }}
                  className="flex-1 rounded-xl border border-current/20 py-2 text-xs"
                >
                  Lock Vault
                </button>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Mobile Bottom Navigation Bar */}
      <nav
        className={`fixed bottom-0 left-0 right-0 z-50 flex lg:hidden items-center justify-around border-t px-2 py-2.5 backdrop-blur-lg ${
          isDark
            ? 'bg-[#141110]/90 border-[#2A2320] text-[#F5EFE6]'
            : 'bg-[#FFFBF7]/90 border-[#E6D6D3] text-[#3D3136]'
        }`}
      >
        {navItems.map((item) => {
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                if (item.id === 'journal' && !activeId) {
                  startNewEntry(todayIso);
                } else {
                  setActiveTab(item.id);
                }
              }}
              className={`flex flex-col items-center gap-0.5 rounded-xl px-3 py-1 text-[10px] transition ${
                active
                  ? isDark
                    ? 'bg-[#2B231E] text-[#E6B35A] font-medium'
                    : 'bg-[#F5EAE8] text-[#3D3136] font-medium'
                  : 'opacity-65'
              }`}
            >
              <NavIcon name={item.icon} className="w-4 h-4" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}