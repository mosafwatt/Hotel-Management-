import { applyDecorators } from '@nestjs/common';
import { ApiHeader, ApiQuery, ApiOperation, ApiResponse, ApiBearerAuth, ApiConsumes, ApiBody, } from '@nestjs/swagger';
import { UseInterceptors } from '@nestjs/common';
import { Building, RoomType, BedType, Availability, Season } from '../api/controllers/Rooms/requests/RoomSearchDto';
import { RoomResponse } from '../api/controllers/Rooms/responses/RoomResponse';
import { FileInterceptor } from '@nestjs/platform-express';


// Common decorators
export function ApiLanguageHeader() {
  return applyDecorators(
    ApiHeader({
      name: 'Accept-Language',
      description: 'Language preference (en/ar)',
      required: false,
      example: 'en',
    })
  );
}

export function ApiCurrencyHeader() {
  return applyDecorators(
    ApiHeader({
      name: 'Currency',
      description: 'Currency preference (SAR/USD)',
      required: false,
      example: 'SAR',
    })
  );
}

export function ApiAuthHeader() {
  return applyDecorators(ApiBearerAuth('JWT-auth'));
}

// Search decorators
export function ApiRoomSearchFilters() {
  return applyDecorators(
    ApiQuery({ name: 'building', enum: Building, required: false }),
    ApiQuery({ name: 'availability', enum: Availability, required: false }),
    ApiQuery({ name: 'guests', type: Number, required: false }),
    ApiQuery({
      name: 'roomType',
      enum: RoomType,
      description: 'Room types',
      required: false
    }),
    ApiQuery({
      name: 'bedType',
      enum: BedType,
      description: 'Bed types',
      required: false
    }),
    ApiQuery({ name: 'season', enum: Season, required: false }),
    ApiQuery({ name: 'roomCount', type: Number, required: false }),
    ApiQuery({ name: 'search', type: String, required: false })
  );
}

// Response decorators
export function ApiRoomResponse() {
  return applyDecorators(
    ApiResponse({
      status: 200,
      description: 'Success',
      type: RoomResponse,
    })
  );
}

export function ApiRoomsResponse() {
  return applyDecorators(
    ApiResponse({
      status: 200,
      description: 'Success',
      type: [RoomResponse],
    })
  );
}

// Image upload decorators
export function ApiImageUpload() {
  return applyDecorators(
    UseInterceptors(FileInterceptor('image')),
    ApiConsumes('multipart/form-data')
  );
}