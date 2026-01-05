import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, In } from 'typeorm';
import { Facility, FacilityType, ServiceCategory } from '../models/Facilities.entity';
import { Rooms } from '../models/Room.entity';
import { Logger } from '../../lib/logger/Logger';
import { FacilityOption } from '../models/FacilityOption.entity';
import { CreateFacilityDto } from '../controllers/Facilities/requests/CreateFacilityDto';
import { UpdateFacilityDto } from '../controllers/Facilities/requests/UpdateFacilityDto';
import { StructuredFacilitiesDto } from '../controllers/Facilities/responses/StructuredFacilitiesResponse';

@Injectable()
export class FacilityService {
    private logger: Logger;

  constructor(
    @InjectRepository(Facility)
    private readonly facilityRepository: Repository<Facility>,
    @InjectRepository(FacilityOption)
    private readonly facilityOptionRepository: Repository<FacilityOption>,
    @InjectRepository(Rooms)
    private readonly roomRepository: Repository<Rooms>,
  ) {
        this.logger = new Logger('RoomFacilityService');
  }

  async create(createFacilityDto: CreateFacilityDto): Promise<Facility> {
    // Set default quantity to 1 if not provided
    if (createFacilityDto.quantity === undefined) {
      createFacilityDto.quantity = 1;
    }

    const facility = this.facilityRepository.create(createFacilityDto);
    const savedFacility = await this.facilityRepository.save(facility);

    // Create options if provided
    if (createFacilityDto.options && createFacilityDto.options.length > 0) {
      const options = createFacilityDto.options.map(optionDto => {
        // Set default quantity to 1 for options if not provided
        if (optionDto.quantity === undefined) {
          optionDto.quantity = 1;
        }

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
        // Set default quantity to 1 for sub-items if not provided
        if (subItemDto.quantity === undefined) {
          subItemDto.quantity = 1;
        }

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

    // Helper function to create item with quantity
    const createItem = (facility: Facility) => {
      const item: any = {
        id: facility.id,
        title: getLocalizedTitle(facility, lang),
        titleAr: facility.titleAr,
        titleEn: facility.titleEn,
        priceSar: facility.priceSar
      };

      // Only add quantity for hygiene_toiletries and food_beverages
      if (facility.facilityType === FacilityType.HYGIENE_TOILETRIES ||
          facility.facilityType === FacilityType.FOOD_BEVERAGES) {
        item.quantity = facility.quantity || 1;
      }

      return item;
    };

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
        // Room service items don't need quantity
        structuredData.roomServiceList.push({
          id: facility.id,
          title: getLocalizedTitle(facility, lang),
          titleAr: facility.titleAr,
          titleEn: facility.titleEn,
          priceSar: facility.priceSar
        });
      }

      // LUGGAGE SERVICE: Include items that are children of the main luggage service
      else if (facility.facilityType === FacilityType.LUGGAGE_SERVICE && facility.parentId) {
        // Luggage service items don't need quantity
        structuredData.luggageServiceList.push({
          id: facility.id,
          title: getLocalizedTitle(facility, lang),
          titleAr: facility.titleAr,
          titleEn: facility.titleEn,
          priceSar: facility.priceSar
        });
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
          id: facility.id,
          title: getLocalizedTitle(facility, lang),
          titleAr: facility.titleAr,
          titleEn: facility.titleEn,
          priceSar: facility.priceSar,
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

    // If quantity is not provided in update, keep existing value or default to 1
    if (updateFacilityDto.quantity === undefined &&
        (facility.facilityType === FacilityType.HYGIENE_TOILETRIES ||
         facility.facilityType === FacilityType.FOOD_BEVERAGES)) {
      updateFacilityDto.quantity = facility.quantity || 1;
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

  async addFacilitiesToRoom(
    roomId: string,
    facilityIds: string[]
  ): Promise<Rooms> {
    this.logger.debug(`Adding facilities to room: ${roomId}`, { facilityIds });

    // Find the room
    const room = await this.roomRepository.findOne({
      where: { id: roomId, isActive: true },
      relations: ['facilities']
    });

    if (!room) {
      throw new NotFoundException('Room not found');
    }

    // Find all requested facilities
    const facilities = await this.facilityRepository.find({
      where: {
        id: In(facilityIds),
        isActive: true
      }
    });

    if (facilities.length !== facilityIds.length) {
      const foundIds = facilities.map(f => f.id);
      const missingIds = facilityIds.filter(id => !foundIds.includes(id));
      throw new BadRequestException(`Some facilities not found: ${missingIds.join(', ')}`);
    }

    // Add facilities to room (avoid duplicates)
    const existingFacilityIds = room.facilities?.map(f => f.id) || [];
    const newFacilities = facilities.filter(f => !existingFacilityIds.includes(f.id));

    if (newFacilities.length > 0) {
      room.facilities = [...(room.facilities || []), ...newFacilities];
      await this.roomRepository.save(room);

      this.logger.info(`Added ${newFacilities.length} facilities to room: ${roomId}`);
    }

    // Return room with populated facilities
    return this.roomRepository.findOne({
      where: { id: roomId },
      relations: ['facilities']
    });
  }

  /**
   * Remove facilities from a room
   */
  async removeFacilitiesFromRoom(
    roomId: string,
    facilityIds: string[]
  ): Promise<Rooms> {
    this.logger.debug(`Removing facilities from room: ${roomId}`, { facilityIds });

    const room = await this.roomRepository.findOne({
      where: { id: roomId, isActive: true },
      relations: ['facilities']
    });

    if (!room) {
      throw new NotFoundException('Room not found');
    }

    if (!room.facilities || room.facilities.length === 0) {
      return room;
    }

    // Filter out the facilities to remove
    room.facilities = room.facilities.filter(
      facility => !facilityIds.includes(facility.id)
    );

    await this.roomRepository.save(room);
    this.logger.info(`Removed ${facilityIds.length} facilities from room: ${roomId}`);

    return this.roomRepository.findOne({
      where: { id: roomId },
      relations: ['facilities']
    });
  }

  /**
   * Replace all facilities for a room
   */
  async setRoomFacilities(
    roomId: string,
    facilityIds: string[]
  ): Promise<Rooms> {
    this.logger.debug(`Setting facilities for room: ${roomId}`, { facilityIds });

    const room = await this.roomRepository.findOne({
      where: { id: roomId, isActive: true }
    });

    if (!room) {
      throw new NotFoundException('Room not found');
    }

    // Find all requested facilities
    const facilities = await this.facilityRepository.find({
      where: {
        id: In(facilityIds),
        isActive: true
      }
    });

    if (facilities.length !== facilityIds.length) {
      const foundIds = facilities.map(f => f.id);
      const missingIds = facilityIds.filter(id => !foundIds.includes(id));
      throw new BadRequestException(`Some facilities not found: ${missingIds.join(', ')}`);
    }

    // Set the facilities
    room.facilities = facilities;
    await this.roomRepository.save(room);

    this.logger.info(`Set ${facilities.length} facilities for room: ${roomId}`);

    return this.roomRepository.findOne({
      where: { id: roomId },
      relations: ['facilities']
    });
  }

  /**
   * Get all facilities for a room
   */
  async getRoomFacilities(
    roomId: string,
    lang: string = 'en'
  ): Promise<{
    roomId: string;
    roomName: string;
    roomNameAr: string;
    facilities: Array<{
      id: string;
      name: string;
      nameAr: string;
      facilityType: string;
      icon?: string;
      priceSar?: number;
      quantity?: number; // Add quantity to room facilities response
    }>;
  }> {
    const room = await this.roomRepository.findOne({
      where: { id: roomId, isActive: true },
      relations: ['facilities']
    });

    if (!room) {
      throw new NotFoundException('Room not found');
    }

    const facilities = (room.facilities || []).map(facility => {
      const facilityData: any = {
        id: facility.id,
        name: lang === 'ar' ? facility.titleAr : facility.titleEn,
        nameAr: facility.titleAr,
        facilityType: facility.facilityType,
        icon: facility.icon,
        priceSar: facility.priceSar
      };

      // Only add quantity for hygiene_toiletries and food_beverages
      if (facility.facilityType === FacilityType.HYGIENE_TOILETRIES ||
          facility.facilityType === FacilityType.FOOD_BEVERAGES) {
        facilityData.quantity = facility.quantity || 1;
      }

      return facilityData;
    });

    return {
      roomId,
      roomName: room.nameEn,
      roomNameAr: room.nameAr,
      facilities
    };
  }

  /**
   * Get rooms that have specific facilities
   */
  async getRoomsByFacilities(
    facilityIds: string[],
    building?: string,
    lang: string = 'en'
  ): Promise<{
    rooms: Array<{
      id: string;
      name: string;
      nameAr: string;
      buildingType: string;
      roomType: string;
      maxGuests: number;
      priceSar: number;
      isAvailable: boolean;
      matchedFacilities: string[];
    }>;
    totalRooms: number;
  }> {
    if (!facilityIds || facilityIds.length === 0) {
      return { rooms: [], totalRooms: 0 };
    }

    // Build query to find rooms with ALL specified facilities
    const queryBuilder = this.roomRepository.createQueryBuilder('room')
      .innerJoin('room.facilities', 'facility')
      .where('facility.id IN (:...facilityIds)', { facilityIds })
      .andWhere('room.isActive = :isActive', { isActive: true })
      .groupBy('room.id')
      .having('COUNT(DISTINCT facility.id) = :count', { count: facilityIds.length });

    if (building) {
      queryBuilder.andWhere('room.buildingType = :building', { building });
    }

    const rooms = await queryBuilder.getMany();

    const roomsWithFacilities = await Promise.all(
      rooms.map(async (room) => {
        const roomWithFacilities = await this.roomRepository.findOne({
          where: { id: room.id },
          relations: ['facilities']
        });

        const matchedFacilities = roomWithFacilities?.facilities
          ?.filter(f => facilityIds.includes(f.id))
          .map(f => f.id) || [];

        return {
          id: room.id,
          name: lang === 'ar' ? room.nameAr : room.nameEn,
          nameAr: room.nameAr,
          buildingType: room.buildingType,
          roomType: room.roomType,
          maxGuests: room.maxGuests,
          priceSar: Number(room.priceSar),
          isAvailable: room.isAvailable,
          matchedFacilities
        };
      })
    );

    return {
      rooms: roomsWithFacilities,
      totalRooms: roomsWithFacilities.length
    };
  }

  /**
   * Remove all facilities from a room
   */
  async clearRoomFacilities(roomId: string): Promise<Rooms> {
    const room = await this.roomRepository.findOne({
      where: { id: roomId, isActive: true },
      relations: ['facilities']
    });

    if (!room) {
      throw new NotFoundException('Room not found');
    }

    room.facilities = [];
    await this.roomRepository.save(room);

    this.logger.info(`Cleared all facilities from room: ${roomId}`);

    return this.roomRepository.findOne({
      where: { id: roomId },
      relations: ['facilities']
    });
  }

  /**
   * Check if room has specific facilities
   */
  async checkRoomHasFacilities(
    roomId: string,
    facilityIds: string[]
  ): Promise<{
    roomId: string;
    hasAllFacilities: boolean;
    missingFacilities: string[];
    existingFacilities: string[];
  }> {
    const room = await this.roomRepository.findOne({
      where: { id: roomId, isActive: true },
      relations: ['facilities']
    });

    if (!room) {
      throw new NotFoundException('Room not found');
    }

    const existingFacilityIds = room.facilities?.map(f => f.id) || [];
    const missingFacilities = facilityIds.filter(id => !existingFacilityIds.includes(id));

    return {
      roomId,
      hasAllFacilities: missingFacilities.length === 0,
      missingFacilities,
      existingFacilities: existingFacilityIds
    };
  }
}