/** Name for a duplicated skin that is not taken yet: "Stage copy", "Stage copy 2", … */
export function copyName(name: string, taken: string[]): string {
  const used = new Set(taken)
  let candidate = `${name} copy`
  for (let n = 2; used.has(candidate); n++) candidate = `${name} copy ${n}`
  return candidate
}
