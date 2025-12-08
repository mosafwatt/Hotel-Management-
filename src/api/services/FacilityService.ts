import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, In } from 'typeorm';
import { Facility, FacilityType, ServiceCategory } from '../models/Facilities.entity';
import { FacilityOption } from '../models/FacilityOption.entity';
import { CreateFacilityDto } from '../controllers/Facilities/requests/CreateFacilityDto';
import { UpdateFacilityDto } from '../controllers/Facilities/requests/UpdateFacilityDto';
import { StructuredFacilitiesDto } from '../controllers/Facilities/responses/StructuredFacilitiesResponse';

@Injectable()
export class FacilityService {
  constructor(
    @InjectRepository(Facility)
    private readonly facilityRepository: Repository<Facility>,
    @InjectRepository(FacilityOption)
    private readonly facilityOptionRepository: Repository<FacilityOption>,
  ) {}

  async create(createFacilityDto: CreateFacilityDto): Promise<Facility> {
    const facility = this.facilityRepository.create(createFacilityDto);
    const savedFacility = await this.facilityRepository.save(facility);

    // Create options if provided
    if (createFacilityDto.options && createFacilityDto.options.length > 0) {
      const options = createFacilityDto.options.map(optionDto => {
        const option = this.facilityOptionRepository.create({
          ...optionDto,
          facilityId: savedFacility.id,
        });
        return option;
      });
      await this.facilityOptionRepository.save(options);
    }

    // Handle subItems (children facilities)
    if (createFacilityDto.subItems && createFacilityDto.subItems.length > 0) {
      const subItems = createFacilityDto.subItems.map(subItemDto => {
        const subItem = this.facilityRepository.create({
          ...subItemDto,
          parentId: savedFacility.id,
          facilityType: savedFacility.facilityType,
        });
        return subItem;
      });
      await this.facilityRepository.save(subItems);
    }

    return this.facilityRepository.findOne({
      where: { id: savedFacility.id },
      relations: ['options', 'children'],
    });
  }

async getStructuredFacilities(lang: string = 'en'): Promise<StructuredFacilitiesDto> {
  const facilities = await this.facilityRepository.find({
    where: { isActive: true },
    relations: ['options', 'children'],
    order: { orderIndex: 'ASC' },
  });

  const structuredData = new StructuredFacilitiesDto();

  // Helper function to get localized title
  const getLocalizedTitle = (facility: Facility, lang: string) => {
    return lang === 'ar' ? facility.titleAr : facility.titleEn;
  };

  // Helper function to create item
  const createItem = (facility: Facility) => ({
    id: facility.id,
    title: getLocalizedTitle(facility, lang),
  });

  // Process all facilities
  for (const facility of facilities) {
    // AMENITIES: Group by type
    if (facility.facilityType === FacilityType.HYGIENE_TOILETRIES) {
      structuredData.hygieneAndToiletries.push(createItem(facility));
    }
    else if (facility.facilityType === FacilityType.FOOD_BEVERAGES) {
      structuredData.foodAndBeverages.push(createItem(facility));
    }

    // ROOM SERVICE: Include items that are children of the main room service
    else if (facility.facilityType === FacilityType.ROOM_SERVICE && facility.parentId) {
      structuredData.roomServiceList.push(createItem(facility));
    }

    // LUGGAGE SERVICE: Include items that are children of the main luggage service
    else if (facility.facilityType === FacilityType.LUGGAGE_SERVICE && facility.parentId) {
      structuredData.luggageServiceList.push(createItem(facility));
    }

    // LAUNDRY: Include laundry items with service_category
    else if (facility.facilityType === FacilityType.LAUNDRY_SERVICE &&
             facility.serviceCategory &&
             facility.hasOptions) {
      const options = facility.options?.map(opt => ({
        id: opt.id,
        title: lang === 'ar' ? opt.titleAr : opt.titleEn,
        values: lang === 'ar' ? opt.titleAr : opt.titleEn,
      })) || [];

      const dropdownItem = {
        ...createItem(facility),
        options,
      };

      switch (facility.serviceCategory) {
        case ServiceCategory.LAUNDRY_MEN:
          structuredData.dropdownMenList.push(dropdownItem);
          break;
        case ServiceCategory.LAUNDRY_WOMEN:
          structuredData.dropdownWomenList.push(dropdownItem);
          break;
        case ServiceCategory.LAUNDRY_KIDS:
          structuredData.dropdownKidsList.push(dropdownItem);
          break;
      }
    }
  }

  // Sort all lists by orderIndex
  structuredData.hygieneAndToiletries.sort((a, b) => {
    const facilityA = facilities.find(f => f.id === a.id);
    const facilityB = facilities.find(f => f.id === b.id);
    return (facilityA?.orderIndex || 0) - (facilityB?.orderIndex || 0);
  });

  structuredData.foodAndBeverages.sort((a, b) => {
    const facilityA = facilities.find(f => f.id === a.id);
    const facilityB = facilities.find(f => f.id === b.id);
    return (facilityA?.orderIndex || 0) - (facilityB?.orderIndex || 0);
  });

  structuredData.roomServiceList.sort((a, b) => {
    const facilityA = facilities.find(f => f.id === a.id);
    const facilityB = facilities.find(f => f.id === b.id);
    return (facilityA?.orderIndex || 0) - (facilityB?.orderIndex || 0);
  });

  structuredData.luggageServiceList.sort((a, b) => {
    const facilityA = facilities.find(f => f.id === a.id);
    const facilityB = facilities.find(f => f.id === b.id);
    return (facilityA?.orderIndex || 0) - (facilityB?.orderIndex || 0);
  });

  return structuredData;
}

  async getLaundryServices(lang: string = 'en'): Promise<any> {
    const laundryFacilities = await this.facilityRepository.find({
      where: {
        facilityType: FacilityType.LAUNDRY_SERVICE,
        isActive: true,
      },
      relations: ['options'],
      order: { orderIndex: 'ASC' },
    });

    const getLocalizedTitle = (facility: Facility, lang: string) => {
      return lang === 'ar' ? facility.titleAr : facility.titleEn;
    };

    const result = {
      dropdownMenList: [],
      dropdownWomenList: [],
      dropdownKidsList: [],
    };

    for (const facility of laundryFacilities) {
      const title = getLocalizedTitle(facility, lang);
      const options = facility.options?.map(opt => ({
        id: opt.id,
        title: lang === 'ar' ? opt.titleAr : opt.titleEn,
        values: lang === 'ar' ? opt.titleAr : opt.titleEn,
      })) || [];

      const dropdownItem = {
        id: facility.id,
        title,
        titleAr: facility.titleAr,
        titleEn: facility.titleEn,
        priceSar: facility.priceSar,
        options,
      };

      switch (facility.serviceCategory) {
        case ServiceCategory.LAUNDRY_MEN:
          result.dropdownMenList.push(dropdownItem);
          break;
        case ServiceCategory.LAUNDRY_WOMEN:
          result.dropdownWomenList.push(dropdownItem);
          break;
        case ServiceCategory.LAUNDRY_KIDS:
          result.dropdownKidsList.push(dropdownItem);
          break;
      }
    }

    return result;
  }

  async findOne(id: string, lang: string = 'en'): Promise<Facility> {
    const facility = await this.facilityRepository.findOne({
      where: { id, isActive: true },
      relations: ['options', 'children'],
    });

    if (!facility) {
      throw new NotFoundException(`Facility with ID ${id} not found`);
    }

    return facility;
  }

  async update(id: string, updateFacilityDto: UpdateFacilityDto): Promise<Facility> {
    const facility = await this.facilityRepository.findOne({ where: { id } });

    if (!facility) {
      throw new NotFoundException(`Facility with ID ${id} not found`);
    }

    Object.assign(facility, updateFacilityDto);
    await this.facilityRepository.save(facility);

    return this.facilityRepository.findOne({
      where: { id },
      relations: ['options', 'children'],
    });
  }

  async remove(id: string): Promise<void> {
    const facility = await this.facilityRepository.findOne({ where: { id } });

    if (!facility) {
      throw new NotFoundException(`Facility with ID ${id} not found`);
    }

    // Soft delete by setting isActive to false
    facility.isActive = false;
    await this.facilityRepository.save(facility);
  }
}