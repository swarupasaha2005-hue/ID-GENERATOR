export const REQUIRED_HASHTAG = "#FramedInGoa";

export const SHARE_COPY = {
  x: `Just framed my Goa moment ✨🌴\n\n${REQUIRED_HASHTAG}`,
};

export function assertHashtagPresent(text: string) {
  if (!text.includes(REQUIRED_HASHTAG)) {
    throw new Error(`Share text is missing the required hashtag ${REQUIRED_HASHTAG}`);
  }
}

// Validate at module load so a copy edit that drops the hashtag fails fast.
assertHashtagPresent(SHARE_COPY.x);
