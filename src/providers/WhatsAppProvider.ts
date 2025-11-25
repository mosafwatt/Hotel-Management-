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

      // Build URL using .env variables
      const url = `${env.whatsapp.apiUrl}messages/chat`;

      const response = await axios.post(
        url,
        {
          token: env.whatsapp.apiToken,
          to: phoneNumber,
          body: `Your verification code is: ${otpCode}`,
        },
        {
          headers: {
            'Content-Type': 'application/x-www-form-urlencoded',
          },
        }
      );

      if (response.status === 200) {
        this.logger.info(`OTP sent successfully to ${phoneNumber}`);
        return true;
      }

      this.logger.error(`Failed to send OTP to ${phoneNumber}`, response.data);
      return false;
    } catch (error) {
      this.logger.error(`Error sending OTP: ${error.message}`, error);
      return false;
    }
  }
}