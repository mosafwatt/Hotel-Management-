export interface IProvider{
    sendOTP(phoneNumber: string, otpCode: string): Promise<boolean>;
}