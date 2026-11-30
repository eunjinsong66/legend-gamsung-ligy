import {useRef, useState} from 'react';
import {Download, FileCode2, Trash2, Upload} from 'lucide-react';
import {EMOTION_MAP, EMOTIONS} from '../constants/emotions';
import type {DiaryEntry, EmotionId} from '../types/diary';
import {exportDiaryAsJson, exportDiaryAsSingleHtml} from '../utils/exportHtml';
import {formatKoreanDate, parseImportedEntries} from '../utils/storage';

interface ArchiveSectionProps {
  mode: 'archive' | 'stats';
  entries: DiaryEntry[];
  onOpenEntry: (entry: DiaryEntry) => void;
  onDeleteEntry: (id: string) => void;
  onImportEntries: (imported: DiaryEntry[]) => void;
}

export function ArchiveSection({
  mode,
  entries,
  onOpenEntry,
  onDeleteEntry,
  onImportEntries,
}: ArchiveSectionProps) {
  const [emotionFilter, setEmotionFilter] = useState<'all' | EmotionId>('all');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [backupFeedback, setBackupFeedback] = useState<{type: 'ok' | 'err'; message: string} | null>(
    null
  );
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const filteredEntries =
    emotionFilter === 'all'
      ? entries
      : entries.filter((item) => item.emotion === emotionFilter);

  const emotionCounts = EMOTIONS.map((emotion) => {
    const count = entries.filter((e) => e.emotion === emotion.id).length;
    const ratio = entries.length > 0 ? Math.round((count / entries.length) * 100) : 0;
    return {
      ...emotion,
      count,
      ratio,
    };
  }).sort((a, b) => b.count - a.count);

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const text = await file.text();
      const imported = parseImportedEntries(text);
      onImportEntries(imported);
      setBackupFeedback({
        type: 'ok',
        message: `${imported.length}편의 기록을 브라우저에 성공적으로 불러왔습니다.`,
      });
    } catch (err) {
      setBackupFeedback({
        type: 'err',
        message: err instanceof Error ? err.message : '파일을 읽는 중 오류가 발생했습니다.',
      });
    }
  };

  if (mode === 'stats') {
    return (
      <section className="mx-auto max-w-[1000px] space-y-8">
        <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-6 md:p-8">
          <div className="flex flex-wrap items-baseline justify-between gap-4 border-b border-[var(--border-hairline)] pb-4">
            <div>
              <h1 className="font-serif-editorial text-2xl font-semibold text-[var(--ink-primary)]">
                마음의 결 · 감정 통계
              </h1>
              <p className="mt-1 text-sm text-[var(--ink-secondary)]">
                지금까지 브라우저에 쌓인 총{' '}
                <span className="font-semibold text-[var(--ink-primary)] tabular-nums">
                  {entries.length}
                </span>
                편의 감동 기록을 감정별로 모아봅니다.
              </p>
            </div>
          </div>

          {entries.length === 0 ? (
            <p className="py-10 text-center text-sm text-[var(--ink-muted)]">
              아직 기록된 감동 일기가 없습니다. 오늘의 첫 기록을 남기면 감정 분포가 그려집니다.
            </p>
          ) : (
            <ul className="mt-6 space-y-4">
              {emotionCounts.map((item) => (
                <li key={item.id} className="space-y-1.5">
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-medium text-[var(--ink-primary)]">{item.label}</span>
                    <span className="text-xs text-[var(--ink-secondary)] tabular-nums">
                      {item.count}편 · {item.ratio}%
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--bg-surface)]">
                    <div
                      className="h-full rounded-full transition-all duration-300"
                      style={{
                        width: `${item.ratio}%`,
                        backgroundColor: item.toneColorLight,
                      }}
                    />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-6 md:p-8">
          <h2 className="font-serif-editorial text-xl font-semibold text-[var(--ink-primary)]">
            내 브라우저 기록 보관 · 단일 HTML 내보내기
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-[var(--ink-secondary)]">
            모든 일기는 현재 웹 브라우저(localStorage)에 저장됩니다. 기기를 옮기거나 영구 소장하고 싶을 때는 아래 버튼으로 단일 HTML 일기장이나 JSON 백업 파일을 내려받으세요.
          </p>

          <div className="mt-6 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => {
                exportDiaryAsSingleHtml(entries);
                setBackupFeedback({
                  type: 'ok',
                  message: '오프라인에서도 열어볼 수 있는 단일 HTML 일기장 파일을 저장했습니다.',
                });
              }}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[var(--accent-primary)] px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[var(--accent-primary-hover)] whitespace-nowrap shrink-0 cursor-pointer"
            >
              <FileCode2 className="h-4 w-4" aria-hidden="true" />
              <span>단일 HTML 일기장으로 저장</span>
            </button>

            <button
              type="button"
              onClick={() => {
                exportDiaryAsJson(entries);
                setBackupFeedback({
                  type: 'ok',
                  message: '복원 가능한 JSON 백업 파일을 저장했습니다.',
                });
              }}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-5 py-2.5 text-sm font-medium text-[var(--ink-primary)] transition-colors hover:border-[var(--accent-primary)] whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="h-4 w-4" aria-hidden="true" />
              <span>JSON 백업 내보내기</span>
            </button>

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-5 py-2.5 text-sm font-medium text-[var(--ink-primary)] transition-colors hover:border-[var(--accent-primary)] whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Upload className="h-4 w-4" aria-hidden="true" />
              <span>JSON 백업 불러오기</span>
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json,.json"
              onChange={handleImportFile}
              className="hidden"
              aria-label="JSON 백업 파일 선택"
            />
          </div>

          {backupFeedback && (
            <p
              role="status"
              className={`mt-4 text-xs font-medium ${
                backupFeedback.type === 'ok'
                  ? 'text-[var(--accent-primary)]'
                  : 'text-rose-600 dark:text-rose-400'
              }`}
            >
              {backupFeedback.message}
            </p>
          )}
        </div>
      </section>
    );
  }

  return (
    <section className="mx-auto max-w-[1000px]">
      <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-6 md:p-8">
        <div className="flex flex-wrap items-baseline justify-between gap-4 border-b border-[var(--border-hairline)] pb-5">
          <div>
            <h1 className="font-serif-editorial text-2xl font-semibold text-[var(--ink-primary)]">
              지난 감동의 기록함
            </h1>
            <p className="mt-1 text-sm text-[var(--ink-secondary)]">
              원하는 날의 카드를 누르면 그날의 일기와 온기의 편지, 추천 음악을 다시 꺼내 볼 수 있어요.
            </p>
          </div>
          <span className="text-xs text-[var(--ink-muted)] tabular-nums">
            총 {filteredEntries.length}편 표시 중
          </span>
        </div>

        <div
          role="tablist"
          aria-label="감정별 기록 필터"
          className="mt-5 flex flex-wrap items-center gap-1.5"
        >
          <button
            type="button"
            role="tab"
            aria-selected={emotionFilter === 'all'}
            onClick={() => setEmotionFilter('all')}
            className={`min-h-[36px] rounded-lg px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              emotionFilter === 'all'
                ? 'bg-[var(--accent-primary)] text-white'
                : 'bg-[var(--bg-surface)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
            }`}
          >
            전체 ({entries.length})
          </button>
          {EMOTIONS.map((emotion) => {
            const count = entries.filter((item) => item.emotion === emotion.id).length;
            const isSelected = emotionFilter === emotion.id;
            return (
              <button
                key={emotion.id}
                type="button"
                role="tab"
                aria-selected={isSelected}
                onClick={() => setEmotionFilter(emotion.id)}
                className={`min-h-[36px] rounded-lg px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer tabular-nums ${
                  isSelected
                    ? 'bg-[var(--accent-primary)] text-white'
                    : 'bg-[var(--bg-surface)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                }`}
              >
                {emotion.label} ({count})
              </button>
            );
          })}
        </div>

        {filteredEntries.length === 0 ? (
          <div className="py-14 text-center">
            <p className="font-serif-editorial text-lg text-[var(--ink-primary)]">
              아직 해당 감정의 기록이 남아있지 않아요
            </p>
            <p className="mt-2 text-sm text-[var(--ink-muted)]">
              오늘의 기록 화면에서 하루 한 가지 감동적인 순간을 남겨보세요.
            </p>
          </div>
        ) : (
          <ul className="mt-6 divide-y divide-[var(--border-hairline)]">
            {filteredEntries.map((item) => {
              const meta = EMOTION_MAP[item.emotion];
              const isConfirming = confirmDeleteId === item.id;
              return (
                <li key={item.id} className="py-5 first:pt-2 last:pb-0">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <button
                      type="button"
                      onClick={() => onOpenEntry(item)}
                      className="min-w-0 flex-1 text-left group cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--accent-primary)]"
                    >
                      <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--ink-muted)] tabular-nums">
                        <span>{formatKoreanDate(item.date)}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-medium text-[var(--ink-secondary)]">{meta.label}</span>
                        <span aria-hidden="true">·</span>
                        <span>선곡 {item.musicRecommendations.length}곡</span>
                      </div>
                      <p className="mt-2 line-clamp-2 text-[15px] leading-relaxed text-[var(--ink-primary)] group-hover:text-[var(--accent-primary)] transition-colors">
                        {item.content}
                      </p>
                      <p className="font-serif-editorial mt-1.5 line-clamp-1 text-xs text-[var(--ink-secondary)]">
                        “{item.comfortLetter.closing}”
                      </p>
                    </button>

                    <div className="flex items-center gap-2 shrink-0">
                      {isConfirming ? (
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              onDeleteEntry(item.id);
                              setConfirmDeleteId(null);
                            }}
                            className="min-h-[36px] rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-rose-700 cursor-pointer"
                          >
                            삭제 확인
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="min-h-[36px] rounded-lg border border-[var(--border-hairline)] px-3 py-1.5 text-xs font-medium text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] cursor-pointer"
                          >
                            취소
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(item.id)}
                          aria-label={`${item.date} 기록 삭제`}
                          className="inline-flex min-h-[36px] min-w-[36px] items-center justify-center rounded-lg text-[var(--ink-muted)] transition-colors hover:bg-[var(--bg-surface)] hover:text-rose-600 cursor-pointer"
                        >
                          <Trash2 className="h-4 w-4" aria-hidden="true" />
                        </button>
                      )}
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </section>
  );
}
