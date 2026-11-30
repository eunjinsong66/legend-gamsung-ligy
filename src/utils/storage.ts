import {EMOTION_MAP} from '../constants/emotions';
import type {DiaryEntry, EmotionId} from '../types/diary';

const DIARY_STORAGE_KEY = 'ongi_diary_v1';
const THEME_STORAGE_KEY = 'ongi_theme_v1';

export function getTodayDateString(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function formatKoreanDate(dateStr: string): string {
  const parts = dateStr.split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) {
    return dateStr;
  }
  const [year, month, day] = parts;
  const dateObj = new Date(year, month - 1, day);
  const weekdays = ['일요일', '월요일', '화요일', '수요일', '목요일', '금요일', '토요일'];
  const weekday = weekdays[dateObj.getDay()] ?? '';
  return `${year}. ${String(month).padStart(2, '0')}. ${String(day).padStart(2, '0')} · ${weekday}`;
}

function isValidEmotion(val: unknown): val is EmotionId {
  return typeof val === 'string' && val in EMOTION_MAP;
}

function isValidEntry(item: unknown): item is DiaryEntry {
  if (typeof item !== 'object' || item === null) return false;
  const e = item as Record<string, unknown>;
  return (
    typeof e.id === 'string' &&
    typeof e.date === 'string' &&
    isValidEmotion(e.emotion) &&
    typeof e.content === 'string' &&
    typeof e.comfortLetter === 'object' &&
    e.comfortLetter !== null &&
    typeof (e.comfortLetter as Record<string, unknown>).greeting === 'string' &&
    typeof (e.comfortLetter as Record<string, unknown>).body === 'string' &&
    typeof (e.comfortLetter as Record<string, unknown>).closing === 'string' &&
    Array.isArray(e.musicRecommendations) &&
    typeof e.updatedAt === 'string'
  );
}

export function loadDiaryEntries(): DiaryEntry[] {
  try {
    const raw = window.localStorage.getItem(DIARY_STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(isValidEntry)
      .sort((a, b) => b.date.localeCompare(a.date) || b.updatedAt.localeCompare(a.updatedAt));
  } catch {
    return [];
  }
}

export function saveDiaryEntries(entries: DiaryEntry[]): void {
  try {
    const sorted = [...entries].sort(
      (a, b) => b.date.localeCompare(a.date) || b.updatedAt.localeCompare(a.updatedAt)
    );
    window.localStorage.setItem(DIARY_STORAGE_KEY, JSON.stringify(sorted));
  } catch {
    // Storage quota or restricted browser context
  }
}

export function upsertDiaryEntry(entry: DiaryEntry): DiaryEntry[] {
  const existing = loadDiaryEntries();
  const filtered = existing.filter((item) => item.date !== entry.date && item.id !== entry.id);
  const next = [entry, ...filtered].sort(
    (a, b) => b.date.localeCompare(a.date) || b.updatedAt.localeCompare(a.updatedAt)
  );
  saveDiaryEntries(next);
  return next;
}

export function deleteDiaryEntry(id: string): DiaryEntry[] {
  const existing = loadDiaryEntries();
  const next = existing.filter((item) => item.id !== id);
  saveDiaryEntries(next);
  return next;
}

export function parseImportedEntries(rawJson: string): DiaryEntry[] {
  const parsed: unknown = JSON.parse(rawJson);
  if (!Array.isArray(parsed)) {
    throw new Error('올바른 일기 백업 배열 형식이 아닙니다.');
  }
  const valid = parsed.filter(isValidEntry);
  if (valid.length === 0 && parsed.length > 0) {
    throw new Error('유효한 일기 데이터를 찾지 못했습니다.');
  }
  return valid;
}

export function loadThemePreference(): 'light' | 'dark' {
  try {
    const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === 'dark' || saved === 'light') return saved;
  } catch {
    // ignore
  }
  return 'light';
}

export function saveThemePreference(theme: 'light' | 'dark'): void {
  try {
    window.localStorage.setItem(THEME_STORAGE_KEY, theme);
  } catch {
    // ignore
  }
}
