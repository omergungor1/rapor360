// Reserve the last 10% for splitting the transcript into patient reports.
// Estimate only the current request; the server confirms each completed part.
export function estimateProgress({
  end,
  duration,
  splitting,
  elapsed,
  secondsPerAudioSecond,
}) {
  if (splitting)
    return Math.min(99, 90 + Math.floor(10 * (1 - Math.exp(-elapsed / 8))));
  if (!(duration > 0)) return 1 + Math.floor(8 * (1 - Math.exp(-elapsed / 15)));
  const total = duration;
  const remaining = Math.max(0, total - end);
  // The server cuts at the first suitable pause after 170 s.
  const span = remaining <= 215 ? remaining : 170;
  const expected = 2 + span * secondsPerAudioSecond;
  const fraction = Math.min(0.94, 1 - Math.exp(-elapsed / expected));
  return Math.min(
    89,
    Math.max(1, Math.floor((90 * (end + span * fraction)) / total)),
  );
}
