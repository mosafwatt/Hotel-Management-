import { Injectable, BadRequestException } from '@nestjs/common';
import { S3 } from 'aws-sdk';
import { v4 as uuidv4 } from 'uuid';
import { env } from '../env';
import { Logger } from '../lib/logger';

@Injectable()
export class DigitalOceanSpacesProvider {
  private s3: S3;
  private logger: Logger;

  constructor() {
    this.s3 = new S3({
      endpoint: env.digitalOcean.endpoint,
      region: env.digitalOcean.region,
      credentials: {
        accessKeyId: env.digitalOcean.key,
        secretAccessKey: env.digitalOcean.secret,
      },
    });
    this.logger = new Logger('DigitalOceanSpacesProvider');
  }

  async uploadBase64Image(base64Data: string, folder: string = 'general'): Promise<string> {
    try {
      // Validate base64 string
      if (!base64Data || !base64Data.includes('base64,')) {
        throw new BadRequestException('Invalid base64 image data');
      }

      const matches = base64Data.match(/^data:([A-Za-z-+\/]+);base64,(.+)$/);
      if (!matches || matches.length !== 3) {
        throw new BadRequestException('Invalid base64 image format');
      }

      const mimeType = matches[1];
      const base64Image = matches[2];

      // Validate image type
      const allowedMimeTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp'];
      if (!allowedMimeTypes.includes(mimeType)) {
        throw new BadRequestException('Invalid image type. Allowed types: JPEG, PNG, GIF, WebP');
      }

      // Validate file size (max 5MB)
      const buffer = Buffer.from(base64Image, 'base64');
      if (buffer.length > 5 * 1024 * 1024) {
        throw new BadRequestException('Image size too large. Maximum size is 5MB');
      }

      const fileExtension = this.getFileExtension(mimeType);
      const fileName = `${folder}/${uuidv4()}.${fileExtension}`;

      const uploadParams: S3.PutObjectRequest = {
        Bucket: env.digitalOcean.bucket,
        Key: fileName,
        Body: buffer,
        ContentType: mimeType,
        ACL: 'public-read',
      };

      const result = await this.s3.upload(uploadParams).promise();

      this.logger.info(`Image uploaded successfully: ${result.Key}`);
      return result.Location; // Returns the URL as string
    } catch (error) {
      this.logger.error('Failed to upload image to DigitalOcean Spaces', error);
      throw new BadRequestException(`Failed to upload image: ${error.message}`);
    }
  }

  async deleteImage(imageUrl: string): Promise<void> {
    try {
      if (!imageUrl) return;

      const key = this.extractKeyFromUrl(imageUrl);
      if (!key) return;

      const deleteParams: S3.DeleteObjectRequest = {
        Bucket: env.digitalOcean.bucket,
        Key: key,
      };

      await this.s3.deleteObject(deleteParams).promise();
      this.logger.info(`Image deleted successfully: ${key}`);
    } catch (error) {
      this.logger.error('Failed to delete image from DigitalOcean Spaces', error);
      // Don't throw error for delete failures to avoid breaking main operations
    }
  }

  private getFileExtension(mimeType: string): string {
    const extensions: { [key: string]: string } = {
      'image/jpeg': 'jpg',
      'image/jpg': 'jpg',
      'image/png': 'png',
      'image/gif': 'gif',
      'image/webp': 'webp',
    };
    return extensions[mimeType] || 'jpg';
  }

  private extractKeyFromUrl(url: string): string | null {
    try {
      const urlObj = new URL(url);
      // Remove leading slash from pathname
      return urlObj.pathname.substring(1);
    } catch {
      return null;
    }
  }

  async uploadMultipleImages(base64Images: string[], folder: string = 'general'): Promise<string[]> {
    const uploadPromises = base64Images.map(image => this.uploadBase64Image(image, folder));
    return Promise.all(uploadPromises);
  }
}