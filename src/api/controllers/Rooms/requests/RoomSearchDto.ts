import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsInt, Min, IsOptional, IsEnum } from 'class-validator';
import { Type } from 'class-transformer';

export enum Building {
    EL_SOUQ = 'el_souq',
    GARDEN = 'garden'
}

export enum RoomType{
    SINGLE = 'single',
    DOUBLE = 'double',
    TWIN = 'twin',
    SUITE = 'suite'
}

export enum Availability{
    AVAILABLE = 'available',
    UNAVAILABLE = 'unavailable'
}

export enum Season{
    LOW = 'low',
    MEDIUM = 'medium',
    HIGH = 'high'
}

export class RoomSearchDto{
    @ApiProperty({enum: Building, example: Building.EL_SOUQ, description: 'filter by building'})
    @IsEnum(Building)
    @IsOptional()
    building?: Building;

    @ApiProperty({enum: Availability, example: Availability.AVAILABLE, description: 'filter by Availability'})
    @IsEnum(Availability)
    @IsOptional()
    availability? : Availability;

    @ApiProperty({example: 2, description:'Filter by minimum number of guests', required:false})
    @IsInt()
    @Min(1)
    @Type(()=> Number)
    @IsOptional()
    guests?: number;

    @ApiProperty({enum: RoomType, example: RoomType.DOUBLE, description: 'filter by Room Type'})
    @IsEnum(RoomType)
    @IsOptional()
    roomType?: RoomType;

    @ApiProperty({enum: Season, example: Season.HIGH, description: 'Filter by Season', required: false})
    @IsEnum(Season)
    @IsOptional()
    season?: Season;

    @ApiProperty({example: 1, description:'Filter by room count', required:false})
    @IsInt()
    @Min(1)
    @Type(()=> Number)
    @IsOptional()
    roomCount?: number;

    @ApiProperty({example: 'Deluxe', description:'Search by room name (English or Arabic)', required:false})
    @IsString()
    @IsOptional()
    search?: string;

}