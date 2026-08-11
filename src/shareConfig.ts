export const REQUIRED_HASHTAG = "#FramedInGoa";

export const SHARE_COPY = {
  x: `Just framed my Goa moment ✨🌴\n\n${REQUIRED_HASHTAG}`,
  linkedin: `Just framed my Goa moment 🌴✨\n\nCelebrating the memories, the people, and the Goa energy.\n\n${REQUIRED_HASHTAG}`,
  instagram: `Goa, but make it framed 🌴✨\n\n${REQUIRED_HASHTAG}`,
};

export function assertHashtagPresent(text: string) {
  if (!text.includes(REQUIRED_HASHTAG)) {
    throw new Error(`Share text is missing the required hashtag ${REQUIRED_HASHTAG}`);
  }
}

// Validate at module load so a copy edit that drops the hashtag fails fast.
Object.values(SHARE_COPY).forEach(assertHashtagPresent);
