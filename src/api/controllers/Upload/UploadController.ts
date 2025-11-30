import { Controller, Post, Body, HttpCode, HttpStatus, UseInterceptors, UploadedFile,BadRequestException, UseGuards,} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiConsumes, ApiBody, ApiBearerAuth,} from '@nestjs/swagger';
import { FileInterceptor } from '@nestjs/platform-express';
import { DigitalOceanSpacesProvider } from '../../../providers/DigitalOceanSpacesProvider';
import { SuccessMessageResponse } from '../responses/SuccessMessageResponse';
import { Base64ImageDto, MultipleBase64ImagesDto } from '../../../utils/ImageUploadDto';
//import { CustomerAuthorizationMiddleware } from '../../middlewares/CustomerAuthorizationMiddleware';

@ApiTags('Upload')
@Controller('upload')
export class UploadController {
  constructor(
    private digitalOceanSpacesProvider: DigitalOceanSpacesProvider,
  ) {}

  @Post('image')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Upload image as base64 and get URL',
    description: 'Upload a base64 encoded image to DigitalOcean Spaces and get the public URL. Supported formats: JPEG, PNG, GIF, WebP. Max size: 5MB.'
  })
  @ApiResponse({
    status: 200,
    description: 'Image uploaded successfully',
    schema: {
      type: 'object',
      properties: {
        url: {
          type: 'string',
          example: 'https://swipebay-media.fra1.digitaloceanspaces.com/general/123e4567-e89b-12d3-a456-426614174000.jpg'
        },
        message: { type: 'string', example: 'Image uploaded successfully' },
        success: { type: 'boolean', example: true }
      }
    }
  })
  @ApiResponse({
    status: 400,
    description: 'Invalid image data - must be valid base64 image string'
  })
  async uploadBase64Image(
    @Body() base64ImageDto: Base64ImageDto,
  ): Promise<{ url: string; message: string; success: boolean }> {
    try {
      const url = await this.digitalOceanSpacesProvider.uploadBase64Image(
        base64ImageDto.image,
        'general'
      );

      return {
        url,
        message: 'Image uploaded successfully',
        success: true,
      };
    } catch (error) {
      throw new BadRequestException(error.message);
    }
  }

  @Post('image/file')
  @UseInterceptors(FileInterceptor('image'))
  @ApiConsumes('multipart/form-data')
  @ApiOperation({
    summary: 'Upload image file and get URL',
    description: 'Upload an image file directly and get the DigitalOcean Spaces URL. Useful for testing file uploads in Swagger.'
  })
  @ApiBody({
    description: 'Image file to upload',
    schema: {
      type: 'object',
      properties: {
        image: {
          type: 'string',
          format: 'binary',
          description: 'Image file (JPEG, PNG, GIF, WebP) max 5MB',
        },
        folder: {
          type: 'string',
          description: 'Folder to store the image in (optional)',
          example: 'general',
        },
      },
    },
  })
  @ApiResponse({
    status: 200,
    description: 'Image uploaded successfully',
    schema: {
      type: 'object',
      properties: {
        url: { type: 'string' },
        message: { type: 'string', example: 'Image uploaded successfully' },
        success: { type: 'boolean', example: true }
      }
    }
  })
  @ApiResponse({ status: 400, description: 'Invalid file or file too large' })
  async uploadImageFile(
    @UploadedFile() file: Express.Multer.File,
    @Body('folder') folder: string = 'general',
  ): Promise<{ url: string; message: string; success: boolean }> {
    if (!file) {
      throw new BadRequestException('No image file provided');
    }

    try {
      // Convert file to base64 and upload
      const base64 = `data:${file.mimetype};base64,${file.buffer.toString('base64')}`;
      const url = await this.digitalOceanSpacesProvider.uploadBase64Image(base64, folder);

      return {
        url,
        message: 'Image uploaded successfully',
        success: true,
      };
    } catch (error) {
      throw new BadRequestException(error.message);
    }
  }

  @Post('image/convert')
  @UseInterceptors(FileInterceptor('image'))
  @ApiConsumes('multipart/form-data')
  @ApiOperation({
    summary: 'Convert image file to base64',
    description: 'Upload an image file and get the base64 string. Useful for testing base64 conversion.'
  })
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        image: {
          type: 'string',
          format: 'binary',
        },
      },
    },
  })
  @ApiResponse({
    status: 200,
    description: 'Image converted to base64 successfully',
    schema: {
      type: 'object',
      properties: {
        base64: { type: 'string' },
        message: { type: 'string', example: 'Image converted to base64 successfully' },
        success: { type: 'boolean', example: true }
      }
    }
  })
  async convertImageToBase64(
    @UploadedFile() file: Express.Multer.File,
  ): Promise<{ base64: string; message: string; success: boolean }> {
    if (!file) {
      throw new BadRequestException('No image file provided');
    }

    // Convert file to base64
    const base64 = `data:${file.mimetype};base64,${file.buffer.toString('base64')}`;

    return {
      base64,
      message: 'Image converted to base64 successfully',
      success: true,
    };
  }

  @Post('images/multiple')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Upload multiple base64 images',
    description: 'Upload multiple base64 encoded images and get their URLs in the same order.'
  })
  @ApiResponse({
    status: 200,
    description: 'Images uploaded successfully',
    schema: {
      type: 'object',
      properties: {
        urls: {
          type: 'array',
          items: { type: 'string' },
          example: [
            'https://swipebay-media.fra1.digitaloceanspaces.com/general/uuid1.jpg',
            'https://swipebay-media.fra1.digitaloceanspaces.com/general/uuid2.png'
          ]
        },
        message: { type: 'string', example: 'Images uploaded successfully' },
        success: { type: 'boolean', example: true }
      }
    }
  })
  async uploadMultipleBase64Images(
    @Body() multipleImagesDto: MultipleBase64ImagesDto,
  ): Promise<{ urls: string[]; message: string; success: boolean }> {
    try {
      const urls = await this.digitalOceanSpacesProvider.uploadMultipleImages(
        multipleImagesDto.images,
        'general'
      );

      return {
        urls,
        message: 'Images uploaded successfully',
        success: true,
      };
    } catch (error) {
      throw new BadRequestException(error.message);
    }
  }

  @Post('image/rooms')
  @UseInterceptors(FileInterceptor('image'))
  @ApiConsumes('multipart/form-data')
  @ApiOperation({
    summary: 'Upload room image  ',
    description: 'Upload an image specifically for rooms. Requires authentication.'
  })
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        image: {
          type: 'string',
          format: 'binary',
        },
      },
    },
  })
  @ApiResponse({
    status: 200,
    description: 'Room image uploaded successfully',
    schema: {
      type: 'object',
      properties: {
        url: { type: 'string' },
        message: { type: 'string', example: 'Room image uploaded successfully' },
        success: { type: 'boolean', example: true }
      }
    }
  })
  async uploadRoomImage(
    @UploadedFile() file: Express.Multer.File,
  ): Promise<{ url: string; message: string; success: boolean }> {
    if (!file) {
      throw new BadRequestException('No image file provided');
    }

    try {
      const base64 = `data:${file.mimetype};base64,${file.buffer.toString('base64')}`;
      const url = await this.digitalOceanSpacesProvider.uploadBase64Image(base64, 'rooms');

      return {
        url,
        message: 'Room image uploaded successfully',
        success: true,
      };
    } catch (error) {
      throw new BadRequestException(error.message);
    }
  }

  @Post('image/packages')
  @UseInterceptors(FileInterceptor('image'))
  @ApiConsumes('multipart/form-data')
  @ApiOperation({
    summary: 'Upload package image  ',
    description: 'Upload an image specifically for packages. Requires authentication.'
  })
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        image: {
          type: 'string',
          format: 'binary',
        },
      },
    },
  })
  @ApiResponse({
    status: 200,
    description: 'Package image uploaded successfully',
    schema: {
      type: 'object',
      properties: {
        url: { type: 'string' },
        message: { type: 'string', example: 'Package image uploaded successfully' },
        success: { type: 'boolean', example: true }
      }
    }
  })
  async uploadPackageImage(
    @UploadedFile() file: Express.Multer.File,
  ): Promise<{ url: string; message: string; success: boolean }> {
    if (!file) {
      throw new BadRequestException('No image file provided');
    }

    try {
      const base64 = `data:${file.mimetype};base64,${file.buffer.toString('base64')}`;
      const url = await this.digitalOceanSpacesProvider.uploadBase64Image(base64, 'packages');

      return {
        url,
        message: 'Package image uploaded successfully',
        success: true,
      };
    } catch (error) {
      throw new BadRequestException(error.message);
    }
  }

  @Post('image/buildings')
  @UseInterceptors(FileInterceptor('image'))
  @ApiConsumes('multipart/form-data')
  @ApiOperation({
    summary: 'Upload building image ',
    description: 'Upload an image specifically for buildings. Requires authentication.'
  })
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        image: {
          type: 'string',
          format: 'binary',
        },
      },
    },
  })
  @ApiResponse({
    status: 200,
    description: 'Building image uploaded successfully',
    schema: {
      type: 'object',
      properties: {
        url: { type: 'string' },
        message: { type: 'string', example: 'Building image uploaded successfully' },
        success: { type: 'boolean', example: true }
      }
    }
  })
  async uploadBuildingImage(
    @UploadedFile() file: Express.Multer.File,
  ): Promise<{ url: string; message: string; success: boolean }> {
    if (!file) {
      throw new BadRequestException('No image file provided');
    }

    try {
      const base64 = `data:${file.mimetype};base64,${file.buffer.toString('base64')}`;
      const url = await this.digitalOceanSpacesProvider.uploadBase64Image(base64, 'buildings');

      return {
        url,
        message: 'Building image uploaded successfully',
        success: true,
      };
    } catch (error) {
      throw new BadRequestException(error.message);
    }
  }
}