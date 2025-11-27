import { Injectable } from '@nestjs/common';
import { IProvider } from './IProviders';
import { env } from '../env';
import { Logger } from '../lib/logger';
import axios from 'axios';

@Injectable()
export class WhatsAppProvider implements IProvider {
  private logger: Logger;

  constructor() {
    this.logger = new Logger('WhatsAppProvider');
  }

  async sendOTP(phoneNumber: string, otpCode: string): Promise<boolean> {
    try {
      this.logger.info(`Sending OTP to ${phoneNumber}`);

      const url = `${env.whatsapp.apiUrl}messages/chat?token=${env.whatsapp.apiToken}`;

      const response = await axios.post(
        url,
        {
          to: phoneNumber,
          body: `Your verification code is: ${otpCode}`,
        },
        {
          headers: {
            'Content-Type': 'application/json',
          },
        }
      );

      if (response.status === 200) {
        this.logger.info(`OTP sent successfully to ${phoneNumber}`);
        return true;
      }

      this.logger.error(`Failed to send OTP to ${phoneNumber}`, response.data);
      return false;
    } catch (error: any) {
      this.logger.error(`Error sending OTP: ${error.message}`, error.response?.data);
      return false;
    }
  }
}

