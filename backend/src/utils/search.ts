export function escapeSearch(input: string): string {
  return [...input].map(char => /[a-zA-Z0-9 ]/.test(char) ? char : `\\${char}`).join('');
}
