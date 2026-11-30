import {useEffect, useMemo, useState} from 'react';
import {Archive, BarChart3, BookOpen} from 'lucide-react';
import {ArchiveSection} from './components/ArchiveSection';
import {ComfortDisplay} from './components/ComfortDisplay';
import {DiaryEditor} from './components/DiaryEditor';
import {HeaderBar, type ActiveTab} from './components/HeaderBar';
import {EMOTION_MAP} from './constants/emotions';
import type {ComfortApiResponse, DiaryEntry, EmotionId} from './types/diary';
import {ambientEngine} from './utils/ambientAudio';
import {
  deleteDiaryEntry,
  getTodayDateString,
  loadDiaryEntries,
  loadThemePreference,
  saveDiaryEntries,
  saveThemePreference,
  upsertDiaryEntry,
} from './utils/storage';

export default function App() {
  const [theme, setTheme] = useState<'light' | 'dark'>(() => loadThemePreference());
  const [activeTab, setActiveTab] = useState<ActiveTab>('today');
  const [entries, setEntries] = useState<DiaryEntry[]>(() => loadDiaryEntries());

  const [selectedDate, setSelectedDate] = useState<string>(() => getTodayDateString());
  const existingForDate = useMemo(
    () => entries.find((item) => item.date === selectedDate) ?? null,
    [entries, selectedDate]
  );

  const [selectedEmotion, setSelectedEmotion] = useState<EmotionId>(
    () => existingForDate?.emotion ?? 'peaceful'
  );
  const [content, setContent] = useState<string>(() => existingForDate?.content ?? '');
  const [activeEntry, setActiveEntry] = useState<DiaryEntry | null>(() => existingForDate);

  const [isGenerating, setIsGenerating] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [apiError, setApiError] = useState<string | null>(null);

  const [isAmbientPlaying, setIsAmbientPlaying] = useState(false);
  const [ambientVolume, setAmbientVolume] = useState(() => ambientEngine.getVolume());

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    saveThemePreference(theme);
  }, [theme]);

  useEffect(() => {
    return () => {
      ambientEngine.stop();
    };
  }, []);

  const handleChangeDate = (nextDate: string) => {
    setSelectedDate(nextDate);
    setValidationError(null);
    setApiError(null);
    const matched = entries.find((item) => item.date === nextDate) ?? null;
    if (matched) {
      setSelectedEmotion(matched.emotion);
      setContent(matched.content);
      setActiveEntry(matched);
      ambientEngine.switchEmotion(matched.emotion);
    } else {
      setContent('');
      setActiveEntry(null);
    }
  };

  const handleSelectEmotion = (nextEmotion: EmotionId) => {
    setSelectedEmotion(nextEmotion);
    setValidationError(null);
    ambientEngine.switchEmotion(nextEmotion);
  };

  const handleSubmit = async () => {
    const trimmed = content.trim();
    if (!trimmed) {
      setValidationError('오늘 마음이 따뜻해졌던 일 한 가지를 먼저 적어 주세요.');
      return;
    }

    setValidationError(null);
    setApiError(null);
    setIsGenerating(true);

    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 25000);

    try {
      const emotionMeta = EMOTION_MAP[selectedEmotion];
      const response = await fetch('/api/diary/comfort', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        signal: controller.signal,
        body: JSON.stringify({
          date: selectedDate,
          emotion: selectedEmotion,
          emotionLabel: emotionMeta.label,
          content: trimmed,
        }),
      });

      const payload = (await response.json()) as Partial<ComfortApiResponse> & {error?: string};
      if (!response.ok || !payload.comfortLetter || !payload.musicRecommendations) {
        throw new Error(payload.error || '답장을 생성하지 못했습니다. 잠시 후 다시 시도해 주세요.');
      }

      const savedEntry: DiaryEntry = {
        id: selectedDate,
        date: selectedDate,
        emotion: selectedEmotion,
        content: trimmed,
        comfortLetter: payload.comfortLetter,
        musicRecommendations: payload.musicRecommendations,
        updatedAt: new Date().toISOString(),
      };

      const nextEntries = upsertDiaryEntry(savedEntry);
      setEntries(nextEntries);
      setActiveEntry(savedEntry);
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        setApiError('응답 시간이 조금 길어지고 있어요. 아래 버튼을 눌러 다시 요청해 주세요.');
      } else {
        setApiError(
          err instanceof Error
            ? err.message
            : '네트워크 연결을 확인한 뒤 다시 시도해 주세요.'
        );
      }
    } finally {
      window.clearTimeout(timeoutId);
      setIsGenerating(false);
    }
  };

  const handleToggleAmbient = async () => {
    if (isAmbientPlaying) {
      ambientEngine.stop();
      setIsAmbientPlaying(false);
    } else {
      const targetEmotion = activeEntry?.emotion ?? selectedEmotion;
      const started = await ambientEngine.start(targetEmotion);
      setIsAmbientPlaying(started);
    }
  };

  const handleChangeAmbientVolume = (nextVol: number) => {
    setAmbientVolume(nextVol);
    ambientEngine.setVolume(nextVol);
  };

  const handleOpenArchiveEntry = (entry: DiaryEntry) => {
    setSelectedDate(entry.date);
    setSelectedEmotion(entry.emotion);
    setContent(entry.content);
    setActiveEntry(entry);
    setValidationError(null);
    setApiError(null);
    ambientEngine.switchEmotion(entry.emotion);
    setActiveTab('today');
    window.scrollTo({top: 0, behavior: 'smooth'});
  };

  const handleDeleteEntry = (id: string) => {
    const next = deleteDiaryEntry(id);
    setEntries(next);
    if (activeEntry?.id === id) {
      setActiveEntry(null);
      setContent('');
    }
  };

  const handleImportEntries = (imported: DiaryEntry[]) => {
    const mergedMap = new Map<string, DiaryEntry>();
    for (const item of entries) {
      mergedMap.set(item.date, item);
    }
    for (const item of imported) {
      mergedMap.set(item.date, item);
    }
    const merged = Array.from(mergedMap.values()).sort(
      (a, b) => b.date.localeCompare(a.date) || b.updatedAt.localeCompare(a.updatedAt)
    );
    saveDiaryEntries(merged);
    setEntries(merged);
    const matched = merged.find((item) => item.date === selectedDate) ?? null;
    if (matched) {
      setSelectedEmotion(matched.emotion);
      setContent(matched.content);
      setActiveEntry(matched);
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-[var(--bg-canvas)] text-[var(--ink-primary)] pb-16 md:pb-0">
      <HeaderBar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        theme={theme}
        onToggleTheme={() => setTheme((prev) => (prev === 'light' ? 'dark' : 'light'))}
        entryCount={entries.length}
      />

      <main className="mx-auto w-full max-w-[1200px] flex-1 px-5 py-8 md:px-8 md:py-10">
        {activeTab === 'today' ? (
          <div className="grid grid-cols-1 items-stretch gap-6 lg:grid-cols-12 lg:gap-8">
            <div className="flex flex-col lg:col-span-5">
              <DiaryEditor
                selectedDate={selectedDate}
                onChangeDate={handleChangeDate}
                selectedEmotion={selectedEmotion}
                onSelectEmotion={handleSelectEmotion}
                content={content}
                onChangeContent={(val) => {
                  setContent(val);
                  if (validationError) setValidationError(null);
                }}
                onSubmit={() => void handleSubmit()}
                isGenerating={isGenerating}
                hasExistingEntry={Boolean(existingForDate)}
                validationError={validationError}
              />
            </div>

            <div className="flex flex-col lg:col-span-7">
              <ComfortDisplay
                entry={activeEntry}
                selectedEmotion={selectedEmotion}
                isGenerating={isGenerating}
                apiError={apiError}
                onRetry={() => void handleSubmit()}
                isAmbientPlaying={isAmbientPlaying}
                onToggleAmbient={() => void handleToggleAmbient()}
                ambientVolume={ambientVolume}
                onChangeAmbientVolume={handleChangeAmbientVolume}
              />
            </div>
          </div>
        ) : (
          <ArchiveSection
            mode={activeTab}
            entries={entries}
            onOpenEntry={handleOpenArchiveEntry}
            onDeleteEntry={handleDeleteEntry}
            onImportEntries={handleImportEntries}
          />
        )}
      </main>

      <footer className="hidden md:block border-t border-[var(--border-hairline)] py-6 text-center text-xs text-[var(--ink-muted)]">
        <div className="mx-auto flex max-w-[1200px] items-center justify-between px-8">
          <span>온기 · 하루 한 가지 감동 일기</span>
          <span>모든 일기는 현재 웹 브라우저에만 안전하게 저장됩니다.</span>
        </div>
      </footer>

      <nav
        aria-label="모바일 하단 메뉴"
        className="fixed bottom-0 left-0 right-0 z-40 grid h-14 grid-cols-3 border-t border-[var(--border-hairline)] bg-[var(--bg-canvas)]/95 backdrop-blur-md md:hidden"
      >
        <button
          type="button"
          onClick={() => setActiveTab('today')}
          className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium cursor-pointer ${
            activeTab === 'today' ? 'text-[var(--accent-primary)]' : 'text-[var(--ink-muted)]'
          }`}
        >
          <BookOpen className="h-4 w-4" aria-hidden="true" />
          <span>오늘의 기록</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('archive')}
          className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium cursor-pointer tabular-nums ${
            activeTab === 'archive' ? 'text-[var(--accent-primary)]' : 'text-[var(--ink-muted)]'
          }`}
        >
          <Archive className="h-4 w-4" aria-hidden="true" />
          <span>지난 기록 ({entries.length})</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('stats')}
          className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium cursor-pointer ${
            activeTab === 'stats' ? 'text-[var(--accent-primary)]' : 'text-[var(--ink-muted)]'
          }`}
        >
          <BarChart3 className="h-4 w-4" aria-hidden="true" />
          <span>통계 · 백업</span>
        </button>
      </nav>
    </div>
  );
}
