import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Facility } from '../models/Facilities.entity';
import { CreateFacilityDto, FacilityType } from '../controllers/Facilities/requests/CreateFacilityDto';
import { UpdateFacilityDto } from '../controllers/Facilities/requests/UpdateFacilityDto';
import { Logger } from '../../lib/logger';

@Injectable()
export class FacilityService {
  private logger: Logger;

  constructor(
    @InjectRepository(Facility)
    private facilityRepository: Repository<Facility>,
  ) {
    this.logger = new Logger('FacilityService');
  }


async create(createFacilityDto: CreateFacilityDto): Promise<Facility> {
  try {
    // Check if facility with same English title already exists for this type
    const existingFacility = await this.facilityRepository.findOne({
      where: {
        facilityType: createFacilityDto.facilityType,
        titleEn: createFacilityDto.titleEn,
        isActive: true,
      },
    });

    if (existingFacility) {
      throw new BadRequestException(`Facility with title "${createFacilityDto.titleEn}" already exists for this type`);
    }

    // Create the facility with the DTO data
    const facility = this.facilityRepository.create({
      ...createFacilityDto,
      // Ensure options is properly formatted
      options: createFacilityDto.options || [],
    });

    const savedFacility = await this.facilityRepository.save(facility);

    // Ensure options are properly parsed after save
    if (savedFacility.options && typeof savedFacility.options === 'string') {
      try {
        savedFacility.options = JSON.parse(savedFacility.options);
      } catch (e) {
        console.error('Failed to parse options after save:', e);
        savedFacility.options = [];
      }
    }

    // Handle nested array issue
    if (Array.isArray(savedFacility.options) &&
        savedFacility.options.length === 1 &&
        Array.isArray(savedFacility.options[0])) {
      savedFacility.options = savedFacility.options[0];
    }

    this.logger.info(`Facility created: ${savedFacility.id} (title: ${savedFacility.titleEn})`);
    return savedFacility;
  } catch (error) {
    this.logger.error('Failed to create facility', error);

    if (error.message.includes('uuid')) {
      throw new BadRequestException('Invalid data format. Please check your input.');
    }
    if (error instanceof BadRequestException) {
      throw error;
    }

    throw new BadRequestException('Failed to create facility');
  }
}

async findAll(lang: string = 'en'): Promise<Facility[]> {
  const facilities = await this.facilityRepository.find({
    where: { isActive: true },
    order: { createdAt: 'ASC' },
  });

  // Ensure options are properly parsed
  facilities.forEach(facility => {
    if (facility.options) {
      if (typeof facility.options === 'string') {
        try {
          facility.options = JSON.parse(facility.options);
        } catch (e) {
          console.error(`Failed to parse options for facility ${facility.id}:`, e);
          facility.options = [];
        }
      }

      // Handle the nested empty array issue
      if (Array.isArray(facility.options) &&
          facility.options.length === 1 &&
          Array.isArray(facility.options[0]) &&
          facility.options[0].length === 0) {
        console.warn(`Found nested empty array in findAll for facility ${facility.id}`);
        facility.options = [];
      }
    }
  });

  return facilities;
}

  async findOne(id: string): Promise<Facility> {
    const facility = await this.facilityRepository.findOne({
      where: { id, isActive: true },
    });

    if (!facility) {
      throw new NotFoundException('Facility not found');
    }

    return facility;
  }

async update(id: string, updateFacilityDto: UpdateFacilityDto): Promise<Facility> {
  const facility = await this.findOne(id);
  const updatedFacility = this.facilityRepository.merge(facility, updateFacilityDto);
  const savedFacility = await this.facilityRepository.save(updatedFacility);
  this.logger.info(`Facility updated: ${id}`);
  return savedFacility;
}

  async remove(id: string): Promise<void> {
    const facility = await this.findOne(id);
    facility.isActive = false;
    await this.facilityRepository.save(facility);

    this.logger.info(`Facility soft deleted: ${id}`);
  }

 async getAllFacilities(lang: string = 'en'): Promise<any> {
    const facilities = await this.findAll(lang);

    // Group facilities by type and map to response format
    const amenities = this.filterAndMapFacilities(facilities, FacilityType.AMENITIES, lang);
    const roomService = this.filterAndMapFacilities(facilities, FacilityType.ROOM_SERVICE, lang);
    const luggageService = this.filterAndMapFacilities(facilities, FacilityType.LUGGAGE_SERVICE, lang);
    const dropdownMenList = this.filterAndMapFacilities(facilities, FacilityType.LAUNDRY_MEN, lang);
    const dropdownWomenList = this.filterAndMapFacilities(facilities, FacilityType.LAUNDRY_WOMEN, lang);
    const dropdownKidsList = this.filterAndMapFacilities(facilities, FacilityType.LAUNDRY_KIDS, lang);

    // Group amenities by category
    const groupedAmenities = {
      hygieneAndToiletries: amenities.filter(a => a.category === 'Hygiene and Toiletries'),
      foodAndBeverages: amenities.filter(a => a.category === 'Food and Beverages'),
    };

    return {
      amenities: groupedAmenities,
      roomService,
      luggageService,
      dropdownMenList,
      dropdownWomenList,
      dropdownKidsList,
    };
  }

private filterAndMapFacilities(facilities: Facility[], type: FacilityType, lang: string): any[] {
  return facilities
    .filter(f => f.facilityType === type)
    .map(f => {
      // Ensure options is an array and properly formatted
      let options = f.options || [];

      // Handle the case where options might be stored as string
      if (typeof options === 'string') {
        try {
          options = JSON.parse(options);
        } catch (e) {
          console.error(`Failed to parse options for facility ${f.id}:`, e);
          options = [];
        }
      }

      // Also check if it's an array but the first element is an empty array (your current issue)
      if (Array.isArray(options) && options.length === 1 && Array.isArray(options[0]) && options[0].length === 0) {
        console.warn(`Found nested empty array for facility ${f.id}, resetting options`);
        options = [];
      }

      // If options is still not an array, reset it
      if (!Array.isArray(options)) {
        console.warn(`Options is not an array for facility ${f.id}, resetting`);
        options = [];
      }

      // Map options with correct language
      const mappedOptions = options.map((opt: any) => {
        // Check if opt is a valid object
        if (!opt || typeof opt !== 'object') {
          console.warn(`Invalid option object for facility ${f.id}:`, opt);
          return null;
        }

        const option: any = {
          id: opt.id || `option-${Math.random().toString(36).substr(2, 9)}`,
          title: lang === 'ar' ? (opt.titleAr || opt.title || '') : (opt.titleEn || opt.title || ''),
        };

        // Include values if it exists
        if (opt.values !== undefined && opt.values !== null) {
          option.values = opt.values;
        }

        return option;
      }).filter(opt => opt !== null); // Remove null options

      const result: any = {
        id: f.id,
        title: lang === 'ar' ? f.titleAr : f.titleEn,
      };

      // Only include options if they exist
      if (mappedOptions.length > 0) {
        result.options = mappedOptions;
      }

      // Include category and serviceType if they exist
      if (f.category) {
        result.category = f.category;
      }
      if (f.serviceType) {
        result.serviceType = f.serviceType;
      }

      return result;
    });
}
}