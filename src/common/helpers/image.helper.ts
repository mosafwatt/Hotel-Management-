import { DigitalOceanSpacesProvider } from '../../providers/DigitalOceanSpacesProvider';
import { Logger } from '../../lib/logger';

export class ImageHelper {
  private static logger = new Logger('ImageHelper');

  /**
   * Check if image is a base64 data URL
   */
  static isBase64Image(image: string | undefined): boolean {
    return !!image?.startsWith('data:');
  }

  /**
   * Check if image is hosted on DigitalOcean Spaces
   */
  static isDigitalOceanImage(image: string | undefined): boolean {
    return !!image?.includes('digitaloceanspaces.com');
  }

  /**
   * Upload base64 image if needed
   */
  static async uploadIfNeeded(
    image: string | undefined,
    folder: string,
    provider: DigitalOceanSpacesProvider
  ): Promise<string | undefined> {
    if (!image || !this.isBase64Image(image)) {
      return image;
    }

    try {
      const uploadedImage = await provider.uploadBase64Image(image, folder);
      this.logger.info(`Image uploaded successfully: ${uploadedImage}`);
      return uploadedImage;
    } catch (error) {
      this.logger.error('Failed to upload image:', error);
      return image;
    }
  }

  /**
   * Replace image: upload new one and delete old one
   */
  static async replaceImage(
    oldImage: string | undefined,
    newImage: string,
    folder: string,
    provider: DigitalOceanSpacesProvider
  ): Promise<string> {
    const uploadedImage = await provider.uploadBase64Image(newImage, folder);
    await this.deleteIfExists(oldImage, provider);
    return uploadedImage;
  }

  /**
   * Delete image if it exists on DigitalOcean Spaces
   */
  static async deleteIfExists(
    image: string | undefined,
    provider: DigitalOceanSpacesProvider
  ): Promise<void> {
    if (this.isDigitalOceanImage(image)) {
      await provider.deleteImage(image!);
    }
  }

  /**
   * Convert uploaded file to base64 data URL
   */
  static fileToBase64DataUrl(file: Express.Multer.File): string {
    return `data:${file.mimetype};base64,${file.buffer.toString('base64')}`;
  }
}