import type {EmotionId, EmotionMeta} from '../types/diary';

export const EMOTIONS: EmotionMeta[] = [
  {
    id: 'peaceful',
    label: '평온함',
    shortNote: '고요히 가라앉은 마음',
    promptHint: '오늘 하루 중 유난히 숨을 깊게 쉬게 했던 평온한 장면은 무엇이었나요?',
    ambientLabel: '맑은 아침 Cmaj9 화음',
    chordFrequencies: [261.63, 329.63, 392.0, 493.88, 587.33],
    pulseSeconds: 6.5,
    toneColorLight: '#3D5A4C',
    toneColorDark: '#7FA390',
  },
  {
    id: 'touched',
    label: '벅참 · 감동',
    shortNote: '가슴이 뭉클해진 순간',
    promptHint: '마음 한구석이 따뜻해지거나 코끝이 찡했던 작은 순간을 들려주세요.',
    ambientLabel: '포근한 Fmaj7 울림',
    chordFrequencies: [174.61, 220.0, 261.63, 329.63, 440.0],
    pulseSeconds: 5.5,
    toneColorLight: '#7A543E',
    toneColorDark: '#C99E82',
  },
  {
    id: 'grateful',
    label: '감사함',
    shortNote: '고마움이 머문 자리',
    promptHint: '누군가의 작은 배려나 당연하지 않았던 오늘의 선물 하나를 적어보세요.',
    ambientLabel: '따스한 G6 어쿠스틱 톤',
    chordFrequencies: [196.0, 246.94, 293.66, 329.63, 392.0],
    pulseSeconds: 5.8,
    toneColorLight: '#5C6438',
    toneColorDark: '#A8B37B',
  },
  {
    id: 'nostalgic',
    label: '그리움',
    shortNote: '오래된 온기가 떠오를 때',
    promptHint: '오늘 문득 누군가나 지나간 계절을 떠올리게 만든 다정한 기억이 있었나요?',
    ambientLabel: '밤비 같은 Dm9 잔향',
    chordFrequencies: [146.83, 220.0, 261.63, 329.63, 349.23],
    pulseSeconds: 7.2,
    toneColorLight: '#3F4E6B',
    toneColorDark: '#8DA2C9',
  },
  {
    id: 'tired',
    label: '지침 · 위로 필요',
    shortNote: '다독임이 필요한 저녁',
    promptHint: '고단했던 하루 속에서도 나를 버티게 해준 아주 작고 고마운 일 한 가지를 남겨보세요.',
    ambientLabel: '낮고 부드러운 Am7 자장가',
    chordFrequencies: [220.0, 261.63, 329.63, 392.0, 440.0],
    pulseSeconds: 7.5,
    toneColorLight: '#574B60',
    toneColorDark: '#A799B3',
  },
  {
    id: 'excited',
    label: '설렘',
    shortNote: '두근거리는 작은 기대',
    promptHint: '오늘 내일을 기대하게 만들었던 반짝이는 말이나 풍경은 무엇이었나요?',
    ambientLabel: '산뜻한 Dmaj7 선율',
    chordFrequencies: [293.66, 369.99, 440.0, 554.37, 587.33],
    pulseSeconds: 4.8,
    toneColorLight: '#855836',
    toneColorDark: '#D6A47E',
  },
  {
    id: 'lingering',
    label: '잔잔한 여운',
    shortNote: '오래 남는 조용한 감동',
    promptHint: '크지 않지만 하루가 끝날 때까지 계속 마음에 맴돌던 순간을 기록해 보세요.',
    ambientLabel: '은은한 Em9 밤공기',
    chordFrequencies: [164.81, 246.94, 293.66, 369.99, 392.0],
    pulseSeconds: 6.8,
    toneColorLight: '#425B5E',
    toneColorDark: '#85A8AC',
  },
];

export const EMOTION_MAP: Record<EmotionId, EmotionMeta> = EMOTIONS.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<EmotionId, EmotionMeta>
);
