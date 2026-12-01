import type { SkImage } from '@shopify/react-native-skia';

export const SWAMP_IMAGE_ASSETS = {
  goldfish: require('../../../../../../assets/images/swamp_theme/goldfish/goldfish.png'),
  goldfishBlankMask: require('../../../../../../assets/images/swamp_theme/goldfish/blank-mask.png'),
  algaeBubble: require('../../../../../../assets/images/swamp_theme/bubble/algae-bubble-top.png'),
  bubbles: {
    1: require('../../../../../../assets/images/swamp_theme/bubble/bubble1.png'),
    2: require('../../../../../../assets/images/swamp_theme/bubble/bubble2.png'),
    3: require('../../../../../../assets/images/swamp_theme/bubble/bubble3.png'),
    4: require('../../../../../../assets/images/swamp_theme/bubble/bubble4.png'),
    5: require('../../../../../../assets/images/swamp_theme/bubble/bubble5.png'),
    6: require('../../../../../../assets/images/swamp_theme/bubble/bubble6.png'),
    7: require('../../../../../../assets/images/swamp_theme/bubble/bubble7.png'),
  },
  seafloor: require('../../../../../../assets/images/swamp_theme/seafloor/swampbottom.png'),
  stones: {
    1: require('../../../../../../assets/images/swamp_theme/stones/swamp_stone1.png'),
    2: require('../../../../../../assets/images/swamp_theme/stones/swamp_stone2.png'),
    3: require('../../../../../../assets/images/swamp_theme/stones/swamp_stone3.png'),
    4: require('../../../../../../assets/images/swamp_theme/stones/swamp_stone4.png'),
    5: require('../../../../../../assets/images/swamp_theme/stones/swamp_stone5.png'),
    6: require('../../../../../../assets/images/swamp_theme/stones/swamp_stone6.png'),
    7: require('../../../../../../assets/images/swamp_theme/stones/swamp_stone7.png'),
    8: require('../../../../../../assets/images/swamp_theme/stones/swamp_stone8.png'),
    9: require('../../../../../../assets/images/swamp_theme/stones/swamp_stone9.png'),
    10: require('../../../../../../assets/images/swamp_theme/stones/swamp_stone10.png'),
  },
  drops: {
    1: require('../../../../../../assets/images/swamp_theme/drops/drop1.png'),
    2: require('../../../../../../assets/images/swamp_theme/drops/drop2.png'),
    3: require('../../../../../../assets/images/swamp_theme/drops/drop3.png'),
  },
  algae: {
    1: require('../../../../../../assets/images/swamp_theme/algae/algae1.png'),
    2: require('../../../../../../assets/images/swamp_theme/algae/algae2.png'),
    3: require('../../../../../../assets/images/swamp_theme/algae/algae3.png'),
    4: require('../../../../../../assets/images/swamp_theme/algae/algae4.png'),
    5: require('../../../../../../assets/images/swamp_theme/algae/algae5.png'),
    6: require('../../../../../../assets/images/swamp_theme/algae/algae6.png'),
    7: require('../../../../../../assets/images/swamp_theme/algae/algae7.png'),
    8: require('../../../../../../assets/images/swamp_theme/algae/algae8.png'),
    9: require('../../../../../../assets/images/swamp_theme/algae/algae9.png'),
    10: require('../../../../../../assets/images/swamp_theme/algae/algae10.png'),
    11: require('../../../../../../assets/images/swamp_theme/algae/algae11.png'),
    12: require('../../../../../../assets/images/swamp_theme/algae/algae12.png'),
    13: require('../../../../../../assets/images/swamp_theme/algae/algae13.png'),
    14: require('../../../../../../assets/images/swamp_theme/algae/algae14.png'),
    15: require('../../../../../../assets/images/swamp_theme/algae/algae15.png'),
    16: require('../../../../../../assets/images/swamp_theme/algae/algae16.png'),
    17: require('../../../../../../assets/images/swamp_theme/algae/algae17.png'),
    18: require('../../../../../../assets/images/swamp_theme/algae/algae18.png'),
    19: require('../../../../../../assets/images/swamp_theme/algae/algae19.png'),
    20: require('../../../../../../assets/images/swamp_theme/algae/algae20.png'),
    21: require('../../../../../../assets/images/swamp_theme/algae/algae21.png'),
  },
  lillies: {
    center: require('../../../../../../assets/images/swamp_theme/lillies/lilly_center.png'),
    ring1: require('../../../../../../assets/images/swamp_theme/lillies/lilly_ring1.png'),
    ring2: require('../../../../../../assets/images/swamp_theme/lillies/lilly_ring2.png'),
    ring3: require('../../../../../../assets/images/swamp_theme/lillies/lilly_ring3.png'),
    leaf1: require('../../../../../../assets/images/swamp_theme/lillies/lillie_leaf1.png'),
    leaf2: require('../../../../../../assets/images/swamp_theme/lillies/lillie_leaf2.png'),
    leaf3: require('../../../../../../assets/images/swamp_theme/lillies/lillie_leaf3.png'),
    leaf4: require('../../../../../../assets/images/swamp_theme/lillies/lillie_leaf4.png'),
    leaf5: require('../../../../../../assets/images/swamp_theme/lillies/lillie_leaf5.png'),
  },
} as const;

export type StoneVariant = keyof typeof SWAMP_IMAGE_ASSETS.stones;
export type AlgaeVariant = keyof typeof SWAMP_IMAGE_ASSETS.algae;
export type DropVariant = keyof typeof SWAMP_IMAGE_ASSETS.drops;
export type LilyAssetKey = keyof typeof SWAMP_IMAGE_ASSETS.lillies;
export type BubbleVariant = keyof typeof SWAMP_IMAGE_ASSETS.bubbles;

export type SwampThemeImages = {
  goldfish: SkImage;
  goldfishBlankMask: SkImage;
  algaeBubble: SkImage;
  bubbles: Record<BubbleVariant, SkImage>;
  seafloor: SkImage;
  stones: Record<StoneVariant, SkImage>;
  algae: Record<AlgaeVariant, SkImage>;
  drops: Record<DropVariant, SkImage>;
  lilies: Record<LilyAssetKey, SkImage>;
};

export const SWAMP_PRIORITY_IMAGE_SOURCE = SWAMP_IMAGE_ASSETS.seafloor;

export const SWAMP_STONE_SOURCES: Array<[StoneVariant, number]> = [
  [1, SWAMP_IMAGE_ASSETS.stones[1]],
  [2, SWAMP_IMAGE_ASSETS.stones[2]],
  [3, SWAMP_IMAGE_ASSETS.stones[3]],
  [4, SWAMP_IMAGE_ASSETS.stones[4]],
  [5, SWAMP_IMAGE_ASSETS.stones[5]],
  [6, SWAMP_IMAGE_ASSETS.stones[6]],
  [7, SWAMP_IMAGE_ASSETS.stones[7]],
  [8, SWAMP_IMAGE_ASSETS.stones[8]],
  [9, SWAMP_IMAGE_ASSETS.stones[9]],
  [10, SWAMP_IMAGE_ASSETS.stones[10]],
];

export const SWAMP_ALGAE_SOURCES: Array<[AlgaeVariant, number]> = [
  [1, SWAMP_IMAGE_ASSETS.algae[1]],
  [2, SWAMP_IMAGE_ASSETS.algae[2]],
  [3, SWAMP_IMAGE_ASSETS.algae[3]],
  [4, SWAMP_IMAGE_ASSETS.algae[4]],
  [5, SWAMP_IMAGE_ASSETS.algae[5]],
  [6, SWAMP_IMAGE_ASSETS.algae[6]],
  [7, SWAMP_IMAGE_ASSETS.algae[7]],
  [8, SWAMP_IMAGE_ASSETS.algae[8]],
  [9, SWAMP_IMAGE_ASSETS.algae[9]],
  [10, SWAMP_IMAGE_ASSETS.algae[10]],
  [11, SWAMP_IMAGE_ASSETS.algae[11]],
  [12, SWAMP_IMAGE_ASSETS.algae[12]],
  [13, SWAMP_IMAGE_ASSETS.algae[13]],
  [14, SWAMP_IMAGE_ASSETS.algae[14]],
  [15, SWAMP_IMAGE_ASSETS.algae[15]],
  [16, SWAMP_IMAGE_ASSETS.algae[16]],
  [17, SWAMP_IMAGE_ASSETS.algae[17]],
  [18, SWAMP_IMAGE_ASSETS.algae[18]],
  [19, SWAMP_IMAGE_ASSETS.algae[19]],
  [20, SWAMP_IMAGE_ASSETS.algae[20]],
  [21, SWAMP_IMAGE_ASSETS.algae[21]],
];

export const SWAMP_DROP_SOURCES: Array<[DropVariant, number]> = [
  [1, SWAMP_IMAGE_ASSETS.drops[1]],
  [2, SWAMP_IMAGE_ASSETS.drops[2]],
  [3, SWAMP_IMAGE_ASSETS.drops[3]],
];

export const SWAMP_LILY_SOURCES: Array<[LilyAssetKey, number]> = [
  ['center', SWAMP_IMAGE_ASSETS.lillies.center],
  ['ring1', SWAMP_IMAGE_ASSETS.lillies.ring1],
  ['ring2', SWAMP_IMAGE_ASSETS.lillies.ring2],
  ['ring3', SWAMP_IMAGE_ASSETS.lillies.ring3],
  ['leaf1', SWAMP_IMAGE_ASSETS.lillies.leaf1],
  ['leaf2', SWAMP_IMAGE_ASSETS.lillies.leaf2],
  ['leaf3', SWAMP_IMAGE_ASSETS.lillies.leaf3],
  ['leaf4', SWAMP_IMAGE_ASSETS.lillies.leaf4],
  ['leaf5', SWAMP_IMAGE_ASSETS.lillies.leaf5],
];

export const SWAMP_BUBBLE_SOURCES: Array<[BubbleVariant, number]> = [
  [1, SWAMP_IMAGE_ASSETS.bubbles[1]],
  [2, SWAMP_IMAGE_ASSETS.bubbles[2]],
  [3, SWAMP_IMAGE_ASSETS.bubbles[3]],
  [4, SWAMP_IMAGE_ASSETS.bubbles[4]],
  [5, SWAMP_IMAGE_ASSETS.bubbles[5]],
  [6, SWAMP_IMAGE_ASSETS.bubbles[6]],
  [7, SWAMP_IMAGE_ASSETS.bubbles[7]],
];

export const SWAMP_IMAGE_COUNT =
  4 +
  SWAMP_BUBBLE_SOURCES.length +
  SWAMP_STONE_SOURCES.length +
  SWAMP_ALGAE_SOURCES.length +
  SWAMP_DROP_SOURCES.length +
  SWAMP_LILY_SOURCES.length;

export const SWAMP_PRELOAD_TOTAL = SWAMP_IMAGE_COUNT;
