import { ApiProperty } from '@nestjs/swagger';
import { IsInt, Min, IsOptional, IsEnum, IsDateString } from 'class-validator';

export enum Building {
    EL_SOUQ = 'el_souq',
    GARDEN = 'garden'
}

export enum BuildingType{
    EL_SOUQ = 'el_souq',
    GARDEN = 'garden'
}

export class BuildingSearchDto{
    @ApiProperty({ enum:BuildingType, example: BuildingType.EL_SOUQ, description: 'Building Type (required)'})
    @IsEnum(BuildingType)
    building: BuildingType;

    @ApiProperty({ example:'2024-01-01', description: 'Check-out date (optional)', required: false})
    @IsDateString()
    @IsOptional()
    checkinDate?: string;

    @ApiProperty({ example:'2024-01-20', description: 'Check-out date (optional)', required: false})
    @IsDateString()
    @IsOptional()
    checkoutDate?: string;

    @ApiProperty({ example: 2, description: 'Number of Persons (optional)', required: false})
    @IsInt()
    @Min(1)
    @IsOptional()
    persons?: number;



}
