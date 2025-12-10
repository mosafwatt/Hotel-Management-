export class ArrayHelper {
  static parseCommaSeparated(str?: string): string[] {
    if (!str) return [];
    return str.split(',').map(s => s.trim()).filter(s => s.length > 0);
  }

  static removeDuplicates<T>(arr: T[]): T[] {
    return [...new Set(arr)];
  }
}