import * as crypto from 'crypto';

export class CryptoUtils {
  static hashToken(token: string): string {
    return crypto.createHash('sha256').update(token).digest('hex');
  }

    static generateRandomToken(length: number = 32): string {
    return crypto.randomBytes(length).toString('hex');
  }
}