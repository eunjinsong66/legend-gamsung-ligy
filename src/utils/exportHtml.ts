import {EMOTION_MAP} from '../constants/emotions';
import type {DiaryEntry} from '../types/diary';
import {formatKoreanDate, getTodayDateString} from './storage';

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function exportDiaryAsJson(entries: DiaryEntry[]): void {
  const blob = new Blob([JSON.stringify(entries, null, 2)], {type: 'application/json;charset=utf-8'});
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `ongi-backup-${getTodayDateString()}.json`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function exportDiaryAsSingleHtml(entries: DiaryEntry[]): void {
  const cardsHtml = entries
    .map((entry) => {
      const emotionLabel = EMOTION_MAP[entry.emotion]?.label ?? entry.emotion;
      const bodyParagraphs = entry.comfortLetter.body
        .split(/\n{2,}|\n/)
        .map((p) => p.trim())
        .filter(Boolean)
        .map((p) => `<p>${escapeHtml(p)}</p>`)
        .join('');

      const tracksHtml = entry.musicRecommendations
        .map(
          (t, idx) => `
          <li>
            <strong>0${idx + 1}. ${escapeHtml(t.title)} — ${escapeHtml(t.artist)}</strong>
            <span class="meta">${escapeHtml(t.moodTag)}</span>
            <p>${escapeHtml(t.reason)}</p>
          </li>`
        )
        .join('');

      return `
      <article class="entry">
        <div class="entry-meta">${escapeHtml(formatKoreanDate(entry.date))} · ${escapeHtml(emotionLabel)}</div>
        <section class="user-story">
          <h2>오늘의 감동적인 순간</h2>
          <p>${escapeHtml(entry.content).replace(/\n/g, '<br />')}</p>
        </section>
        <section class="ai-letter">
          <h3>온기의 위로 편지</h3>
          <p class="greeting">${escapeHtml(entry.comfortLetter.greeting)}</p>
          ${bodyParagraphs}
          <p class="closing">${escapeHtml(entry.comfortLetter.closing)}</p>
        </section>
        <section class="music">
          <h3>그날의 감정에 어울리는 선곡</h3>
          <ul>${tracksHtml}</ul>
        </section>
      </article>`;
    })
    .join('\n');

  const html = `<!doctype html>
<html lang="ko">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>온기 — 나의 감성일기 아카이브</title>
  <style>
    body { margin: 0; padding: 48px 20px; background: #faf8f5; color: #1f1e1c; font-family: -apple-system, BlinkMacSystemFont, "Noto Sans KR", sans-serif; line-height: 1.75; }
    main { max-width: 720px; margin: 0 auto; }
    header { padding-bottom: 32px; border-bottom: 1px solid rgba(31,30,28,0.1); margin-bottom: 48px; }
    h1 { font-family: Georgia, serif; font-size: 28px; margin: 0 0 8px; font-weight: 600; }
    .sub { color: #5c5852; font-size: 14px; margin: 0; }
    .entry { padding-bottom: 48px; margin-bottom: 48px; border-bottom: 1px solid rgba(31,30,28,0.1); }
    .entry-meta { font-size: 13px; color: #5c5852; margin-bottom: 16px; }
    h2, h3 { font-family: Georgia, serif; font-size: 18px; margin: 24px 0 10px; font-weight: 600; }
    .ai-letter { background: #f2efe9; padding: 24px; border-radius: 12px; margin-top: 20px; }
    .greeting { font-weight: 600; }
    .closing { font-style: italic; color: #3d5a4c; margin-bottom: 0; }
    ul { list-style: none; padding: 0; margin: 12px 0 0; }
    li { padding: 12px 0; border-top: 1px solid rgba(31,30,28,0.08); }
    li .meta { display: block; font-size: 12px; color: #5c5852; margin-top: 2px; }
    li p { margin: 6px 0 0; font-size: 14px; color: #5c5852; }
  </style>
</head>
<body>
  <main>
    <header>
      <h1>온기 — 나의 감성일기 아카이브</h1>
      <p class="sub">총 ${entries.length}편의 기록 · 내보낸 날짜 ${escapeHtml(getTodayDateString())}</p>
    </header>
    ${cardsHtml || '<p>저장된 일기가 아직 없습니다.</p>'}
  </main>
</body>
</html>`;

  const blob = new Blob([html], {type: 'text/html;charset=utf-8'});
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `ongi-archive-${getTodayDateString()}.html`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
