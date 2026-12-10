import { BEERS } from "@/data/beers";

export const HERO_SLIDER = {
  slidePos: 0,
  speed: 0,
  cans: BEERS.map((_, i) => ({
    off: i === 0 ? 0 : 1,
    side: i === 0 ? 1 : 1,
  })),
};
