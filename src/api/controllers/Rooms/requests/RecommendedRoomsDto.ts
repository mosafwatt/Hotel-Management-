import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsOptional, IsInt, Min } from 'class-validator';

export class RecommendedRoomsDto{
    @ApiProperty({
        example: '123e432-ea3c-21d3-as3d-32323243',
        description: 'Room ID to get recommendations for (optional)',
        required: false
    })
    @IsString()
    @IsOptional()
    roomId?: string;

    @ApiProperty({
        example: 'el_souq',
        description: 'filter by building (optional)',
        required: false
    })
    @IsString()
    @IsOptional()
    building?: string;

    @ApiProperty({
        example: 'twin',
        description: 'filter by room type (optional)',
        required: false
    })
    @IsOptional()
    @IsString()
    roomType?: string;
}