import * as bycrypt from 'bcrypt';

export class BcryptUtils {

    static compare(password: string, hash: string): Promise<boolean> {
        return bycrypt.compare(password, hash);
    }

    static async hash(password: string, saltRounds: number = 10): Promise<string> {
        return bycrypt.hash(password, saltRounds);
    }
}

    export function generateOTP(length: number = 6): string {
        const digits = '0123456789';
        let otp = '';
        for (let i = 0; i < length; i++) {
            otp += digits.charAt(Math.floor(Math.random() * digits.length));
        }
        return otp;
    }

