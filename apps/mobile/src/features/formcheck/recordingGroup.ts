/** Recordings of the same exercise share one limit (no platform variant, so web and native import the same file). */
export const recordingGroup = (r: { item?: string; label?: string; exercise: string }) => r.item ?? r.label ?? r.exercise;
