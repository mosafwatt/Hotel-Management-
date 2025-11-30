import { Module } from '@nestjs/common';
import { MulterModule } from '@nestjs/platform-express';
import { UploadController } from '../controllers/Upload/UploadController';
import { DigitalOceanSpacesProvider } from '../../providers/DigitalOceanSpacesProvider';

@Module({
  imports: [
    MulterModule.register({
      limits: {
        fileSize: 5 * 1024 * 1024, // 5MB limit
      },
      fileFilter: (req, file, cb) => {
        // Validate file type
        if (file.mimetype.match(/\/(jpg|jpeg|png|gif|webp)$/)) {
          cb(null, true);
        } else {
          cb(new Error('Only image files (JPEG, PNG, GIF, WebP) are allowed'), false);
        }
      },
    }),
  ],
  controllers: [UploadController],
  providers: [DigitalOceanSpacesProvider],
  exports: [DigitalOceanSpacesProvider],
})
export class UploadModule {}