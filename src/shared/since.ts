const RELATIVE_SINCE_RE = /^(\d+(?:\.\d+)?)(s|m|h|d|w)$/i;
const UNIT_MS: Record<string, number> = {
  s: 1_000,
  m: 60_000,
  h: 3_600_000,
  d: 86_400_000,
  w: 604_800_000,
};

/** Parse an absolute ISO timestamp or a relative age such as `7d`. */
export function parseSince(value: string | null | undefined, now = Date.now()): number | undefined {
  if (value == null || value.trim() === "") return undefined;
  const input = value.trim();
  const relative = RELATIVE_SINCE_RE.exec(input);
  if (relative) {
    const amount = Number(relative[1]);
    const unitMs = UNIT_MS[relative[2]!.toLowerCase()]!;
    const timestamp = now - amount * unitMs;
    if (Number.isFinite(timestamp)) return timestamp;
  }

  const timestamp = Date.parse(input);
  if (!Number.isNaN(timestamp)) return timestamp;
  throw new Error(`Invalid since value: ${input}`);
}
