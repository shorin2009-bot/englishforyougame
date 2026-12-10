export type Q = {
  word: string; vi: string; obj: 'box' | 'table' | 'boxes'; noun: string;
  bg: [string, string]; accent: string;
  cat: {x: number; bottom: number; size: number; layer: 'inside' | 'behind' | 'front'};
  objX: number;
};
export const FLOOR = 600;
export const QS: Q[] = [
  {word: 'in', vi: 'trong', obj: 'box', noun: 'the box.', bg: ['#4FC3F7', '#0288D1'], accent: '#FF4D8D', objX: 430,
    cat: {x: 430, bottom: FLOOR - 150, size: 220, layer: 'inside'}},
  {word: 'on', vi: 'trên', obj: 'table', noun: 'the table.', bg: ['#81E6A6', '#20A464'], accent: '#7C3AED', objX: 430,
    cat: {x: 430, bottom: FLOOR - 228, size: 200, layer: 'front'}},
  {word: 'under', vi: 'dưới', obj: 'table', noun: 'the table.', bg: ['#FFB4D9', '#E8508F'], accent: '#0EA5E9', objX: 430,
    cat: {x: 430, bottom: FLOOR, size: 175, layer: 'front'}},
  {word: 'behind', vi: 'phía sau', obj: 'box', noun: 'the box.', bg: ['#C4B5FD', '#7C3AED'], accent: '#F97316', objX: 390,
    cat: {x: 525, bottom: FLOOR - 55, size: 220, layer: 'behind'}},
  {word: 'next to', vi: 'bên cạnh', obj: 'box', noun: 'the box.', bg: ['#FFD166', '#F59E0B'], accent: '#E11D48', objX: 290,
    cat: {x: 600, bottom: FLOOR, size: 220, layer: 'front'}},
  {word: 'between', vi: 'ở giữa', obj: 'boxes', noun: 'the boxes.', bg: ['#7FDBDA', '#0F9D9A'], accent: '#DB2777', objX: 430,
    cat: {x: 430, bottom: FLOOR, size: 200, layer: 'front'}},
];
