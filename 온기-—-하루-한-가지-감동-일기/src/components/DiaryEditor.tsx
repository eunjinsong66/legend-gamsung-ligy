import {Calendar, Feather, RotateCcw} from 'lucide-react';
import {EMOTION_MAP, EMOTIONS} from '../constants/emotions';
import type {EmotionId} from '../types/diary';
import {formatKoreanDate, getTodayDateString} from '../utils/storage';

interface DiaryEditorProps {
  selectedDate: string;
  onChangeDate: (nextDate: string) => void;
  selectedEmotion: EmotionId;
  onSelectEmotion: (emotion: EmotionId) => void;
  content: string;
  onChangeContent: (nextContent: string) => void;
  onSubmit: () => void;
  isGenerating: boolean;
  hasExistingEntry: boolean;
  validationError: string | null;
}

const MAX_LENGTH = 1000;

const SAMPLE_PROMPTS: Record<EmotionId, string> = {
  peaceful: '퇴근길 버스 창밖으로 노을이 천천히 번지던 10분이 유난히 고요하고 따뜻했습니다. 아무 생각 없이 숨을 깊게 들이마셨더니 하루의 긴장이 스르르 풀렸어요.',
  touched: '비가 갑작스럽게 쏟아진 저녁, 편의점 앞에서 우산이 없어 망설이고 있었는데 낯선 분이 남는 우산을 건네며 먼저 뛰어가셨어요. 작은 호의 덕분에 마음이 한참 따뜻했습니다.',
  grateful: '바쁜 하루 끝에 책상 위에 놓여 있던 동료의 짧은 응원 메모와 따뜻한 차 한 잔을 발견했어요. 누군가 내 수고를 알아봐 주었다는 사실이 큰 힘이 되었습니다.',
  nostalgic: '오래된 골목에서 풍겨온 군고구마 냄새에 어릴 적 가족들과 함께 걷던 겨울 밤이 문득 떠올랐어요. 그 시절의 다정함이 아직 마음속에 남아 있음을 느꼈습니다.',
  tired: '오늘 유독 몸도 마음도 무거웠는데, 집에 돌아와 미지근한 물로 샤워를 하고 깨끗한 이불에 눕자마자 오늘 하루를 무사히 건너왔다는 안도감이 밀려왔어요.',
  excited: '오랫동안 망설이던 작은 취미 모임에 드디어 첫 신청을 완료했어요. 서툴더라도 새로운 계절에 무언가를 시작한다는 사실이 마음을 간질거리게 합니다.',
  lingering: '잠깐 스쳐 지나간 라디오의 한 구절과 가로등 아래 길고양이의 느린 발걸음이 집까지 돌아오는 내내 조용한 여운으로 남았습니다.',
};

export function DiaryEditor({
  selectedDate,
  onChangeDate,
  selectedEmotion,
  onSelectEmotion,
  content,
  onChangeContent,
  onSubmit,
  isGenerating,
  hasExistingEntry,
  validationError,
}: DiaryEditorProps) {
  const emotionMeta = EMOTION_MAP[selectedEmotion];
  const todayStr = getTodayDateString();

  const handleInsertSample = () => {
    if (!isGenerating) {
      onChangeContent(SAMPLE_PROMPTS[selectedEmotion]);
    }
  };

  return (
    <section
      aria-label="오늘의 감동 일기 작성"
      className="flex flex-1 flex-col justify-between rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-6 md:p-8"
    >
      <div>
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-hairline)] pb-4">
          <div className="flex items-center gap-2 text-xs text-[var(--ink-secondary)] tabular-nums">
            <span>{formatKoreanDate(selectedDate)}</span>
            {selectedDate === todayStr && (
              <>
                <span aria-hidden="true">·</span>
                <span className="font-medium text-[var(--accent-primary)]">오늘</span>
              </>
            )}
          </div>

          <label className="inline-flex min-h-[36px] items-center gap-2 text-xs text-[var(--ink-muted)] hover:text-[var(--ink-primary)] cursor-pointer">
            <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
            <span>날짜 변경</span>
            <input
              type="date"
              value={selectedDate}
              max={todayStr}
              onChange={(e) => {
                if (e.target.value) {
                  onChangeDate(e.target.value);
                }
              }}
              className="bg-transparent text-xs text-[var(--ink-primary)] tabular-nums focus:outline-none cursor-pointer"
              aria-label="일기 날짜 선택"
            />
          </label>
        </div>

        <h1 className="font-serif-editorial mt-6 text-2xl font-semibold leading-snug tracking-tight text-[var(--ink-primary)] text-balance md:text-[28px]">
          오늘 마음이 따뜻해졌던
          <br />
          단 한 가지 순간을 남겨보세요
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-[var(--ink-secondary)]">
          거창한 일이 아니어도 좋습니다. 하루를 버티게 해준 작은 말 한마디, 다정한 풍경 하나면 충분해요.
        </p>

        <div className="mt-7">
          <div className="flex items-baseline justify-between gap-2">
            <span className="text-xs font-medium text-[var(--ink-secondary)]">
              1. 지금 마음에 가까운 감정 고르기
            </span>
            <span className="text-xs text-[var(--ink-muted)]">{emotionMeta.shortNote}</span>
          </div>

          <div
            role="radiogroup"
            aria-label="오늘의 감정 선택"
            className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3"
          >
            {EMOTIONS.map((emotion) => {
              const isSelected = emotion.id === selectedEmotion;
              return (
                <button
                  key={emotion.id}
                  type="button"
                  role="radio"
                  aria-checked={isSelected}
                  onClick={() => onSelectEmotion(emotion.id)}
                  className={`flex min-h-[44px] items-center justify-between rounded-xl border px-3.5 py-2.5 text-left text-sm transition-all duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-primary)] ${
                    isSelected
                      ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)] font-medium text-[var(--ink-primary)]'
                      : 'border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[var(--ink-secondary)] hover:border-[var(--ink-muted)] hover:text-[var(--ink-primary)]'
                  }`}
                >
                  <span className="truncate">{emotion.label}</span>
                  <span
                    aria-hidden="true"
                    className={`ml-2 h-2 w-2 shrink-0 rounded-full transition-opacity ${
                      isSelected ? 'opacity-100' : 'opacity-30'
                    }`}
                    style={{
                      backgroundColor: emotion.toneColorLight,
                    }}
                  />
                </button>
              );
            })}
          </div>
        </div>

        <div className="mt-7">
          <div className="flex items-center justify-between gap-2">
            <label
              htmlFor="diary-moment-input"
              className="text-xs font-medium text-[var(--ink-secondary)]"
            >
              2. 오늘의 감동적인 일 한 가지
            </label>
            <button
              type="button"
              onClick={handleInsertSample}
              disabled={isGenerating}
              className="inline-flex min-h-[32px] items-center gap-1 text-xs text-[var(--ink-muted)] underline decoration-[var(--border-hairline)] underline-offset-4 transition-colors hover:text-[var(--ink-primary)] disabled:opacity-40 cursor-pointer"
            >
              <RotateCcw className="h-3 w-3" aria-hidden="true" />
              <span>예시 문장 채우기</span>
            </button>
          </div>

          <textarea
            id="diary-moment-input"
            value={content}
            onChange={(e) => onChangeContent(e.target.value.slice(0, MAX_LENGTH))}
            placeholder={emotionMeta.promptHint}
            rows={6}
            maxLength={MAX_LENGTH}
            disabled={isGenerating}
            className="mt-2.5 w-full resize-y rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-4 text-[15px] leading-[1.75] text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:border-[var(--accent-primary)] focus:outline-none disabled:opacity-60"
          />

          <div className="mt-2 flex items-center justify-between text-xs text-[var(--ink-muted)]">
            <span>
              {hasExistingEntry
                ? '이 날짜의 기록이 브라우저에 저장되어 있습니다.'
                : '작성한 일기는 이 브라우저에만 안전하게 저장됩니다.'}
            </span>
            <span className="tabular-nums">
              {content.length} / {MAX_LENGTH}자
            </span>
          </div>
        </div>
      </div>

      <div className="mt-6 pt-2">
        {validationError && (
          <p role="alert" className="mb-3 text-xs font-medium text-rose-600 dark:text-rose-400">
            {validationError}
          </p>
        )}

        <button
          type="button"
          onClick={onSubmit}
          disabled={isGenerating}
          className="inline-flex min-h-[48px] w-full items-center justify-center gap-2.5 rounded-xl bg-[var(--accent-primary)] px-6 py-3 text-sm font-medium text-white transition-all duration-150 hover:bg-[var(--accent-primary-hover)] active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-primary)]"
        >
          <Feather className="h-4 w-4" aria-hidden="true" />
          <span>
            {isGenerating
              ? '위로의 편지를 적는 중...'
              : hasExistingEntry
                ? '내용 다듬고 새 위로 편지 받기'
                : '위로의 편지와 음악 받기'}
          </span>
        </button>
      </div>
    </section>
  );
}
