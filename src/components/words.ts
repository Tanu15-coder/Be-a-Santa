const NUMBERS = ["no", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten"];

const numberWord = (count: number) => NUMBERS[count] ?? String(count);

export function countPhrase(count: number, singular: string, plural: string, none: string): string {
  if (count === 0) return none;
  const word = numberWord(count);
  return `${word.charAt(0).toUpperCase()}${word.slice(1)} ${count === 1 ? singular : plural}`;
}
