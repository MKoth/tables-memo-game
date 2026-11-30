export const BUBBLE_DIAMETER_RATIO = 0.65;

export type BubbleSelection = {
  word: string;
  fishIndex: number;
  originX: number;
  originY: number;
};

export type RoamerSwimZoneBubbleTarget = {
  centerX: number;
  centerY: number;
  diameter?: number;
};
