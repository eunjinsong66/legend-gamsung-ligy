import {ExternalLink, Headphones, Pause, Play, RefreshCw, Volume2} from 'lucide-react';
import {EMOTION_MAP} from '../constants/emotions';
import type {DiaryEntry, EmotionId} from '../types/diary';
import {formatKoreanDate} from '../utils/storage';

interface ComfortDisplayProps {
  entry: DiaryEntry | null;
  selectedEmotion: EmotionId;
  isGenerating: boolean;
  apiError: string | null;
  onRetry: () => void;
  isAmbientPlaying: boolean;
  onToggleAmbient: () => void;
  ambientVolume: number;
  onChangeAmbientVolume: (volume: number) => void;
}

export function ComfortDisplay({
  entry,
  selectedEmotion,
  isGenerating,
  apiError,
  onRetry,
  isAmbientPlaying,
  onToggleAmbient,
  ambientVolume,
  onChangeAmbientVolume,
}: ComfortDisplayProps) {
  const activeEmotionMeta = EMOTION_MAP[entry?.emotion ?? selectedEmotion];

  return (
    <section
      aria-label="AI 위로 편지 및 감정 맞춤 음악 추천"
      className="flex flex-1 flex-col justify-between rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6 md:p-8"
    >
      <div>
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-hairline)] pb-4">
          <div className="flex items-center gap-2 text-xs text-[var(--ink-secondary)] tabular-nums">
            <span>{entry ? formatKoreanDate(entry.date) : '온기의 답장'}</span>
            <span aria-hidden="true">·</span>
            <span>{activeEmotionMeta.label}</span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onToggleAmbient}
              className="inline-flex min-h-[36px] items-center gap-2 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-3 py-1.5 text-xs font-medium text-[var(--ink-primary)] transition-colors duration-150 hover:border-[var(--accent-primary)] whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-primary)]"
              aria-pressed={isAmbientPlaying}
            >
              {isAmbientPlaying ? (
                <>
                  <Pause className="h-3.5 w-3.5 text-[var(--accent-primary)]" aria-hidden="true" />
                  <span>배경음 끄기</span>
                </>
              ) : (
                <>
                  <Play className="h-3.5 w-3.5 text-[var(--accent-primary)]" aria-hidden="true" />
                  <span>{activeEmotionMeta.ambientLabel} 듣기</span>
                </>
              )}
            </button>
          </div>
        </div>

        {isAmbientPlaying && (
          <div className="mt-3 flex items-center justify-between gap-4 border-b border-[var(--border-hairline)] pb-3 text-xs text-[var(--ink-secondary)]">
            <div className="flex items-center gap-2">
              <Headphones className="h-3.5 w-3.5 text-[var(--accent-primary)]" aria-hidden="true" />
              <span>현재 감정에 맞춘 앰비언트 선율이 흐르고 있어요</span>
            </div>
            <label className="flex items-center gap-2 shrink-0">
              <Volume2 className="h-3.5 w-3.5 text-[var(--ink-muted)]" aria-hidden="true" />
              <input
                type="range"
                min={0.05}
                max={0.6}
                step={0.05}
                value={ambientVolume}
                onChange={(e) => onChangeAmbientVolume(Number(e.target.value))}
                aria-label="배경음 음량 조절"
                className="w-20 accent-[var(--accent-primary)] cursor-pointer"
              />
            </label>
          </div>
        )}

        {isGenerating && (
          <div className="py-12" aria-live="polite">
            <p className="font-serif-editorial text-lg text-[var(--ink-primary)]">
              오늘의 이야기를 천천히 읽고, 마음과 어울리는 음악을 고르고 있어요...
            </p>
            <div className="mt-6 space-y-3 animate-pulse">
              <div className="h-4 w-2/3 rounded bg-[var(--border-hairline)]" />
              <div className="h-4 w-full rounded bg-[var(--border-hairline)]" />
              <div className="h-4 w-11/12 rounded bg-[var(--border-hairline)]" />
              <div className="h-4 w-4/5 rounded bg-[var(--border-hairline)]" />
            </div>
            <div className="mt-10 space-y-4 animate-pulse">
              <div className="h-14 w-full rounded-xl bg-[var(--border-hairline)]" />
              <div className="h-14 w-full rounded-xl bg-[var(--border-hairline)]" />
            </div>
          </div>
        )}

        {!isGenerating && apiError && (
          <div
            role="alert"
            className="my-8 rounded-xl border border-rose-300/60 bg-[var(--bg-elevated)] p-6 dark:border-rose-500/30"
          >
            <p className="text-sm font-medium text-rose-700 dark:text-rose-300">
              답장을 전하는 도중 잠시 멈췄습니다
            </p>
            <p className="mt-1.5 text-sm leading-relaxed text-[var(--ink-secondary)]">{apiError}</p>
            <button
              type="button"
              onClick={onRetry}
              className="mt-4 inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-4 py-2 text-xs font-medium text-[var(--ink-primary)] hover:border-[var(--accent-primary)] cursor-pointer"
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>다시 편지 요청하기</span>
            </button>
          </div>
        )}

        {!isGenerating && !apiError && !entry && (
          <div className="flex flex-col items-center justify-center py-14 text-center">
            <svg
              width="112"
              height="96"
              viewBox="0 0 112 96"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              aria-hidden="true"
              className="text-[var(--accent-primary)] opacity-80"
            >
              <rect
                x="18"
                y="24"
                width="76"
                height="54"
                rx="8"
                stroke="currentColor"
                strokeWidth="1.4"
              />
              <path
                d="M19 28L56 54L93 28"
                stroke="currentColor"
                strokeWidth="1.4"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d="M72 13C67.5 13 64 16.5 64 21C64 25.5 67.5 29 72 29C74.2 29 76.2 28.1 77.6 26.6C74.1 26.2 71.4 23.2 71.4 19.6C71.4 16.9 72.9 14.5 75.2 13.3C74.2 13.1 73.1 13 72 13Z"
                stroke="currentColor"
                strokeWidth="1.4"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d="M36 44C36 44 38 36 44 34"
                stroke="currentColor"
                strokeWidth="1.2"
                strokeLinecap="round"
                opacity="0.55"
              />
            </svg>
            <h2 className="font-serif-editorial mt-5 text-xl font-semibold text-[var(--ink-primary)] text-balance">
              오늘의 감동을 들려주시면,
              <br />
              따뜻한 답장과 음악이 도착합니다
            </h2>
            <p className="mt-2.5 max-w-sm text-sm leading-relaxed text-[var(--ink-secondary)]">
              왼쪽에서 오늘 마음에 가까운 감정을 고르고, 소중했던 순간 한 가지를 편하게 적어보세요.
            </p>
          </div>
        )}

        {!isGenerating && !apiError && entry && (
          <div className="mt-6 space-y-8">
            <article aria-label="온기의 위로 편지">
              <p className="font-serif-editorial text-lg font-semibold leading-relaxed text-[var(--ink-primary)]">
                {entry.comfortLetter.greeting}
              </p>

              <div className="mt-4 space-y-4 text-[15px] leading-[1.85] text-[var(--ink-primary)]">
                {entry.comfortLetter.body
                  .split(/\n{2,}|\n/)
                  .map((paragraph) => paragraph.trim())
                  .filter(Boolean)
                  .map((paragraph, index) => (
                    <p key={index}>{paragraph}</p>
                  ))}
              </div>

              <p className="font-serif-editorial mt-6 text-[15px] font-medium text-[var(--accent-primary)]">
                {entry.comfortLetter.closing}
              </p>
            </article>

            <div className="border-t border-[var(--border-hairline)] pt-7">
              <div className="flex items-baseline justify-between gap-3">
                <h2 className="font-serif-editorial text-lg font-semibold text-[var(--ink-primary)]">
                  이 감정에 어울리는 선곡 3선
                </h2>
                <span className="text-xs text-[var(--ink-muted)]">
                  {activeEmotionMeta.label} 맞춤 추천
                </span>
              </div>

              <ul className="mt-4 divide-y divide-[var(--border-hairline)]">
                {entry.musicRecommendations.map((track, idx) => (
                  <li key={`${track.title}-${idx}`} className="py-4 first:pt-2 last:pb-0">
                    <div className="flex flex-col gap-2.5 sm:flex-row sm:items-start sm:justify-between">
                      <div className="min-w-0">
                        <div className="flex items-baseline gap-2.5">
                          <span className="text-xs font-medium text-[var(--ink-muted)] tabular-nums">
                            0{idx + 1}
                          </span>
                          <p className="truncate text-[15px] font-semibold text-[var(--ink-primary)]">
                            {track.title}
                          </p>
                        </div>
                        <p className="mt-0.5 pl-6 text-xs text-[var(--ink-secondary)]">
                          <span>{track.artist}</span>
                          <span aria-hidden="true" className="mx-1.5">
                            ·
                          </span>
                          <span className="text-[var(--ink-muted)]">{track.moodTag}</span>
                        </p>
                        <p className="mt-2 pl-6 text-sm leading-relaxed text-[var(--ink-secondary)]">
                          {track.reason}
                        </p>
                      </div>

                      <div className="flex items-center gap-2 pl-6 sm:pl-3 shrink-0">
                        <a
                          href={track.youtubeSearchUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-3 py-1.5 text-xs font-medium text-[var(--ink-primary)] transition-colors hover:border-[var(--accent-primary)] whitespace-nowrap shrink-0"
                        >
                          <span>YouTube Music</span>
                          <ExternalLink className="h-3 w-3 text-[var(--ink-muted)]" aria-hidden="true" />
                        </a>
                        <a
                          href={track.spotifySearchUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-3 py-1.5 text-xs font-medium text-[var(--ink-primary)] transition-colors hover:border-[var(--accent-primary)] whitespace-nowrap shrink-0"
                        >
                          <span>Spotify</span>
                          <ExternalLink className="h-3 w-3 text-[var(--ink-muted)]" aria-hidden="true" />
                        </a>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        )}
      </div>

      {!isGenerating && !apiError && entry && (
        <div className="mt-8 flex justify-end border-t border-[var(--border-hairline)] pt-4">
          <button
            type="button"
            onClick={onRetry}
            className="inline-flex min-h-[36px] items-center gap-1.5 text-xs font-medium text-[var(--ink-muted)] transition-colors hover:text-[var(--ink-primary)] cursor-pointer"
          >
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>같은 내용으로 다른 편지와 음악 추천받기</span>
          </button>
        </div>
      )}
    </section>
  );
}
