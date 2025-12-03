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

      const facility = this.facilityRepository.create({
        ...createFacilityDto,
      });

      const savedFacility = await this.facilityRepository.save(facility);

      this.logger.info(`Facility created: ${savedFacility.id} (title: ${savedFacility.titleEn})`);
      return savedFacility;
    } catch (error) {
      this.logger.error('Failed to create facility', error);

      // Check for specific database errors
      if (error.message.includes('uuid')) {
        throw new BadRequestException('Invalid data format. Please check your input.');
      }
      if (error instanceof BadRequestException) {
        throw error;
      }

      // For other errors, throw a generic error
      throw new BadRequestException('Failed to create facility');
    }
  }

  async findAll(lang: string = 'en'): Promise<Facility[]> {
    const facilities = await this.facilityRepository.find({
      where: { isActive: true },
      order: { createdAt: 'ASC' },
    });

    // If no data in database, return default data
    if (facilities.length === 0) {
      return this.getDefaultFacilitiesFromMemory(lang);
    }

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

    return {
      amenities,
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
      .map(f => ({
        id: f.id,
        title: lang === 'ar' ? f.titleAr : f.titleEn,
        options: f.options?.map(opt => ({
          id: opt.id,
          title: lang === 'ar' ? opt.titleAr : opt.titleEn,
          values: opt.values,
        })) || undefined,
      }));
  }

  private getDefaultFacilitiesFromMemory(lang: string): any[] {
    // Generate consistent UUIDs for default data (same for both languages)
    const generateId = (seed: string): string => {
      const hex = '0123456789abcdef';
      let hash = 0;
      for (let i = 0; i < seed.length; i++) {
        hash = seed.charCodeAt(i) + ((hash << 5) - hash);
      }

      let uuid = '';
      for (let i = 0; i < 32; i++) {
        if (i === 8 || i === 12 || i === 16 || i === 20) {
          uuid += '-';
        }
        const value = (hash >> (i * 4)) & 0xf;
        uuid += hex[value];
      }

      // Set version (4) and variant (8, 9, a, or b)
      uuid = uuid.substring(0, 14) + '4' + uuid.substring(15);
      uuid = uuid.substring(0, 19) + '8' + uuid.substring(20);

      return uuid;
    };

    // Default data with consistent UUIDs
    const defaultFacilities = [
      // Amenities
      { id: generateId('amenity_soap'), titleEn: "Soap", titleAr: "صابون", facilityType: FacilityType.AMENITIES },
      { id: generateId('amenity_water'), titleEn: "Water", titleAr: "ماء", facilityType: FacilityType.AMENITIES },
      // ... add all other amenities with consistent IDs

      // Room Service
      { id: generateId('room_cleaning'), titleEn: "Cleaning", titleAr: "تنظيف", facilityType: FacilityType.ROOM_SERVICE },
      // ... add all other room service items

      // Luggage Service
      { id: generateId('luggage_room_reception'), titleEn: "Room to Reception", titleAr: "من الغرفة إلى الاستقبال", facilityType: FacilityType.LUGGAGE_SERVICE },
      // ... add all other luggage service items

      // Laundry Men
      { id: generateId('laundry_men_thobe_quick'), titleEn: "Thobe - Quick", titleAr: "ثوب - سريع", facilityType: FacilityType.LAUNDRY_MEN },
      // ... add all other laundry items
    ];

    // Map to Facility entities based on language
    return defaultFacilities.map(f => ({
      id: f.id,
      titleEn: f.titleEn,
      titleAr: f.titleAr,
      facilityType: f.facilityType,
      isActive: true,
      createdAt: new Date(),
      updatedAt: new Date(),
      // Return based on language preference
      title: lang === 'ar' ? f.titleAr : f.titleEn,
    }));
  }

async initializeDefaultFacilities(): Promise<void> {
  // First, let's check what's already in the database
  const existingFacilities = await this.facilityRepository.find();
  this.logger.info(`Found ${existingFacilities.length} existing facilities in database`);

  // Define all default facilities with Arabic translations
  const allDefaultFacilities = [
    // AMENITIES (30 items)
    { id: '9e8f7a6b-5c4d-4e3f-2a1b-0c9d8e7f6a5b', titleEn: "Soap", titleAr: "صابون", facilityType: FacilityType.AMENITIES },
    { id: '8d7c6b5a-4f3e-2d1c-0b9a-8e7d6c5b4a3f', titleEn: "Water", titleAr: "ماء", facilityType: FacilityType.AMENITIES },
    { id: '7c6b5a4f-3e2d-1c0b-9a8e-7d6c5b4a3f2e', titleEn: "Shampoo", titleAr: "شامبو", facilityType: FacilityType.AMENITIES },
    { id: '6b5a4f3e-2d1c-0b9a-8e7d-6c5b4a3f2e1d', titleEn: "Pillowcase", titleAr: "وسادة", facilityType: FacilityType.AMENITIES },
    { id: '5a4f3e2d-1c0b-9a8e-7d6c-5b4a3f2e1d0c', titleEn: "Body Lotion", titleAr: "لوشن الجسم", facilityType: FacilityType.AMENITIES },
    { id: '4f3e2d1c-0b9a-8e7d-6c5b-4a3f2e1d0c9b', titleEn: "Tissues", titleAr: "مناديل", facilityType: FacilityType.AMENITIES },
    { id: '3e2d1c0b-9a8e-7d6c-5b4a-3f2e1d0c9b8a', titleEn: "Toothbrush", titleAr: "فرشاة أسنان", facilityType: FacilityType.AMENITIES },
    { id: '2d1c0b9a-8e7d-6c5b-4a3f-2e1d0c9b8a7e', titleEn: "Toothpicks / Nail File", titleAr: "عود أسنان / مبرد أظافر", facilityType: FacilityType.AMENITIES },
    { id: '1c0b9a8e-7d6c-5b4a-3f2e-1d0c9b8a7e6d', titleEn: "Hair Comb", titleAr: "مشط", facilityType: FacilityType.AMENITIES },
    { id: '0b9a8e7d-6c5b-4a3f-2e1d-0c9b8a7e6d5c', titleEn: "Sugar", titleAr: "سكر", facilityType: FacilityType.AMENITIES },
    { id: '9a8e7d6c-5b4a-3f2e-1d0c-9b8a7e6d5c4b', titleEn: "Shaving Kit", titleAr: "عدة الحلاقة", facilityType: FacilityType.AMENITIES },
    { id: '8e7d6c5b-4a3f-2e1d-0c9b-8a7e6d5c4b3a', titleEn: "Sewing Kit", titleAr: "عدة الخياطة", facilityType: FacilityType.AMENITIES },
    { id: '7d6c5b4a-3f2e-1d0c-9b8a-7e6d5c4b3a2f', titleEn: "Slippers", titleAr: "شبشب", facilityType: FacilityType.AMENITIES },
    { id: '6c5b4a3f-2e1d-0c9b-8a7e-6d5c4b3a2f1e', titleEn: "Pen", titleAr: "قلم", facilityType: FacilityType.AMENITIES },
    { id: '5b4a3f2e-1d0c-9b8a-7e6d-5c4b3a2f1e0d', titleEn: "Pillow", titleAr: "وسادة", facilityType: FacilityType.AMENITIES },
    { id: '4a3f2e1d-0c9b-8a7e-6d5c-4b3a2f1e0d9c', titleEn: "Notebook", titleAr: "دفتر", facilityType: FacilityType.AMENITIES },
    { id: '3f2e1d0c-9b8a-7e6d-5c4b-3a2f1e0d9c8b', titleEn: "Bed Sheets", titleAr: "ملاءات السرير", facilityType: FacilityType.AMENITIES },
    { id: '2e1d0c9b-8a7e-6d5c-4b3a-2f1e0d9c8b7a', titleEn: "Cotton Swabs", titleAr: "أعواد قطنية", facilityType: FacilityType.AMENITIES },
    { id: '1d0c9b8a-7e6d-5c4b-3a2f-1e0d9c8b7a6f', titleEn: "Hair Dryer", titleAr: "مجفف شعر", facilityType: FacilityType.AMENITIES },
    { id: '0c9b8a7e-6d5c-4b3a-2f1e-0d9c8b7a6f5e', titleEn: "Duvet", titleAr: "لحاف", facilityType: FacilityType.AMENITIES },
    { id: '9b8a7e6d-5c4b-3a2f-1e0d-9c8b7a6f5e4d', titleEn: "Extra Bed", titleAr: "سرير إضافي", facilityType: FacilityType.AMENITIES },
    { id: '8a7e6d5c-4b3a-2f1e-0d9c-8b7a6f5e4d3c', titleEn: "Coffee Creamer", titleAr: "مبيض قهوة", facilityType: FacilityType.AMENITIES },
    { id: '7e6d5c4b-3a2f-1e0d-9c8b-7a6f5e4d3c2b', titleEn: "Cup", titleAr: "كوب", facilityType: FacilityType.AMENITIES },
    { id: '6d5c4b3a-2f1e-0d9c-8b7a-6f5e4d3c2b1a', titleEn: "Coffee Spoon", titleAr: "ملعقة قهوة", facilityType: FacilityType.AMENITIES },
    { id: '5c4b3a2f-1e0d-9c8b-7a6f-5e4d3c2b1a0f', titleEn: "Shoe Polish", titleAr: "ملمع أحذية", facilityType: FacilityType.AMENITIES },
    { id: '4b3a2f1e-0d9c-8b7a-6f5e-4d3c2b1a0f9e', titleEn: "Green Tea", titleAr: "شاي أخضر", facilityType: FacilityType.AMENITIES },
    { id: '3a2f1e0d-9c8b-7a6f-5e4d-3c2b1a0f9e8d', titleEn: "Coffee Capsules", titleAr: "كبسولات قهوة", facilityType: FacilityType.AMENITIES },
    { id: '2f1e0d9c-8b7a-6f5e-4d3c-2b1a0f9e8d7c', titleEn: "Body Loofah", titleAr: "لوفة الجسم", facilityType: FacilityType.AMENITIES },
    { id: '1e0d9c8b-7a6f-5e4d-3c2b-1a0f9e8d7c6b', titleEn: "Tea Bags", titleAr: "أكياس شاي", facilityType: FacilityType.AMENITIES },
    { id: '0d9c8b7a-6f5e-4d3c-2b1a-0f9e8d7c6b5a', titleEn: "Baby Cot (or Crib)", titleAr: "سرير أطفال (أو مهدة)", facilityType: FacilityType.AMENITIES },

    // ROOM_SERVICE (7 items)
    { id: '7f6e5d4c-3b2a-1f0e-9d8c-7b6a5f4e3d2c', titleEn: "Cleaning", titleAr: "تنظيف", facilityType: FacilityType.ROOM_SERVICE },
    { id: '6e5d4c3b-2a1f-0e9d-8c7b-6a5f4e3d2c1b', titleEn: "Do Not Disturb", titleAr: "لا تزعج", facilityType: FacilityType.ROOM_SERVICE },
    { id: '5d4c3b2a-1f0e-9d8c-7b6a-5f4e3d2c1b0a', titleEn: "Send Towels to the Room", titleAr: "إرسال مناشف للغرفة", facilityType: FacilityType.ROOM_SERVICE },
    { id: '4c3b2a1f-0e9d-8c7b-6a5f-4e3d2c1b0a9f', titleEn: "Wake-up Call", titleAr: "مكالمة إيقاظ", facilityType: FacilityType.ROOM_SERVICE },
    { id: '3b2a1f0e-9d8c-7b6a-5f4e-3d2c1b0a9f8e', titleEn: "Send Room Attendant", titleAr: "إرسال عامل الغرفة", facilityType: FacilityType.ROOM_SERVICE },
    { id: '2a1f0e9d-8c7b-6a5f-4e3d-2c1b0a9f8e7d', titleEn: "Urgent Medical Assistance", titleAr: "مساعدة طبية عاجلة", facilityType: FacilityType.ROOM_SERVICE },
    { id: '1f0e9d8c-7b6a-5f4e-3d2c-1b0a9f8e7d6c', titleEn: "Room Cleaning", titleAr: "تنظيف الغرفة", facilityType: FacilityType.ROOM_SERVICE },

    // LUGGAGE_SERVICE (5 items)
    { id: '9e8d7c6b-5a4f-3e2d-1c0b-9a8e7d6c5b4a', titleEn: "Room to Reception", titleAr: "من الغرفة إلى الاستقبال", facilityType: FacilityType.LUGGAGE_SERVICE },
    { id: '8d7c6b5a-4f3e-2d1c-0b9a-8e7d6c5b4a3f', titleEn: "Reception to Room", titleAr: "من الاستقبال إلى الغرفة", facilityType: FacilityType.LUGGAGE_SERVICE },
    { id: '7c6b5a4f-3e2d-1c0b-9a8e-7d6c5b4a3f2e', titleEn: "Reception to Vehicle", titleAr: "من الاستقبال إلى المركبة", facilityType: FacilityType.LUGGAGE_SERVICE },
    { id: '6b5a4f3e-2d1c-0b9a-8e7d-6c5b4a3f2e1d', titleEn: "Vehicle to Reception", titleAr: "من المركبة إلى الاستقبال", facilityType: FacilityType.LUGGAGE_SERVICE },
    { id: '5a4f3e2d-1c0b-9a8e-7d6c-5b4a3f2e1d0c', titleEn: "Cloakroom Handling", titleAr: "التعامل مع غرفة الملابس", facilityType: FacilityType.LUGGAGE_SERVICE },

    // LAUNDRY_MEN (8 items)
    { id: '4f3e2d1c-0b9a-8e7d-6c5b-4a3f2e1d0c9b', titleEn: "Thobe - Quick", titleAr: "ثوب - سريع", facilityType: FacilityType.LAUNDRY_MEN },
    { id: '3e2d1c0b-9a8e-7d6c-5b4a-3f2e1d0c9b8a', titleEn: "Thobe - Normal", titleAr: "ثوب - عادي", facilityType: FacilityType.LAUNDRY_MEN },
    { id: '2d1c0b9a-8e7d-6c5b-4a3f-2e1d0c9b8a7e', titleEn: "Shemagh - Quick", titleAr: "شماغ - سريع", facilityType: FacilityType.LAUNDRY_MEN },
    { id: '1c0b9a8e-7d6c-5b4a-3f2e-1d0c9b8a7e6d', titleEn: "Shemagh - Normal", titleAr: "شماغ - عادي", facilityType: FacilityType.LAUNDRY_MEN },
    { id: '0b9a8e7d-6c5b-4a3f-2e1d-0c9b8a7e6d5c', titleEn: "Underwear - Quick", titleAr: "ملابس داخلية - سريع", facilityType: FacilityType.LAUNDRY_MEN },
    { id: '9a8e7d6c-5b4a-3f2e-1d0c-9b8a7e6d5c4b', titleEn: "Underwear - Normal", titleAr: "ملابس داخلية - عادي", facilityType: FacilityType.LAUNDRY_MEN },
    { id: '8e7d6c5b-4a3f-2e1d-0c9b-8a7e6d5c4b3a', titleEn: "Trousers / Pants - Normal", titleAr: "بنطلون / بناطيل - عادي", facilityType: FacilityType.LAUNDRY_MEN },
    { id: '7d6c5b4a-3f2e-1d0c-9b8a-7e6d5c4b3a2f', titleEn: "Trousers / Pants - Quick", titleAr: "بنطلون / بناطيل - سريع", facilityType: FacilityType.LAUNDRY_MEN },

    // LAUNDRY_WOMEN (2 items)
    { id: '6c5b4a3f-2e1d-0c9b-8a7e-6d5c4b3a2f1e', titleEn: "Abaya - Quick", titleAr: "عباية - سريع", facilityType: FacilityType.LAUNDRY_WOMEN },
    { id: '5b4a3f2e-1d0c-9b8a-7e6d-5c4b3a2f1e0d', titleEn: "Abaya - Normal", titleAr: "عباية - عادي", facilityType: FacilityType.LAUNDRY_WOMEN },

    // LAUNDRY_KIDS (10 items)
    { id: '4a3f2e1d-0c9b-8a7e-6d5c-4b3a2f1e0d9c', titleEn: "Kids' Shirt - Quick", titleAr: "قميص أطفال - سريع", facilityType: FacilityType.LAUNDRY_KIDS },
    { id: '3f2e1d0c-9b8a-7e6d-5c4b-3a2f1e0d9c8b', titleEn: "Kids' Shirt - Normal", titleAr: "قميص أطفال - عادي", facilityType: FacilityType.LAUNDRY_KIDS },
    { id: '2e1d0c9b-8a7e-6d5c-4b3a-2f1e0d9c8b7a', titleEn: "Kids' Trousers - Quick", titleAr: "بنطلون أطفال - سريع", facilityType: FacilityType.LAUNDRY_KIDS },
    { id: '1d0c9b8a-7e6d-5c4b-3a2f-1e0d9c8b7a6f', titleEn: "Kids' Trousers - Normal", titleAr: "بنطلون أطفال - عادي", facilityType: FacilityType.LAUNDRY_KIDS },
    { id: '0c9b8a7e-6d5c-4b3a-2f1e-0d9c8b7a6f5e', titleEn: "Kids' Dress/Skirt - Quick", titleAr: "فستان/تنورة أطفال - سريع", facilityType: FacilityType.LAUNDRY_KIDS },
    { id: '9b8a7e6d-5c4b-3a2f-1e0d-9c8b7a6f5e4d', titleEn: "Kids' Dress/Skirt - Normal", titleAr: "فستان/تنورة أطفال - عادي", facilityType: FacilityType.LAUNDRY_KIDS },
    { id: '8a7e6d5c-4b3a-2f1e-0d9c-8b7a6f5e4d3c', titleEn: "Kids' Pajamas - Quick", titleAr: "بيجاما أطفال - سريع", facilityType: FacilityType.LAUNDRY_KIDS },
    { id: '7e6d5c4b-3a2f-1e0d-9c8b-7a6f5e4d3c2b', titleEn: "Kids' Pajamas - Normal", titleAr: "بيجاما أطفال - عادي", facilityType: FacilityType.LAUNDRY_KIDS },
    { id: '6d5c4b3a-2f1e-0d9c-8b7a-6f5e4d3c2b1a', titleEn: "Baby Clothes Set - Quick", titleAr: "مجموعة ملابس أطفال - سريع", facilityType: FacilityType.LAUNDRY_KIDS },
    { id: '5c4b3a2f-1e0d-9c8b-7a6f-5e4d3c2b1a0f', titleEn: "Baby Clothes Set - Normal", titleAr: "مجموعة ملابس أطفال - عادي", facilityType: FacilityType.LAUNDRY_KIDS }
  ];

  // Define options for laundry items
  const laundryOptions = [
    { id: 'a1b2c3d4-e5f6-4a7b-8c9d-0e1f2a3b4c5d', titleEn: "Option 1", titleAr: "الخيار 1", values: "option_1" },
    { id: 'b2c3d4e5-f6a7-4b8c-9d0e-1f2a3b4c5d6e', titleEn: "Option 2", titleAr: "الخيار 2", values: "option_2" },
    { id: 'c3d4e5f6-a7b8-4c9d-0e1f-2a3b4c5d6e7f', titleEn: "Option 3", titleAr: "الخيار 3", values: "option_3" }
  ];

  let createdCount = 0;
  let updatedCount = 0;

  // Create or update all facilities
  for (const facilityData of allDefaultFacilities) {
    try {
      // Check if facility already exists by ID or by title+type
      let existingFacility = await this.facilityRepository.findOne({
        where: { id: facilityData.id, isActive: true }
      });

      if (!existingFacility) {
        // Also check by title and type
        existingFacility = await this.facilityRepository.findOne({
          where: {
            facilityType: facilityData.facilityType,
            titleEn: facilityData.titleEn,
            isActive: true
          }
        });
      }

      if (existingFacility) {
        // Update existing facility with Arabic title
        existingFacility.titleAr = facilityData.titleAr;
        await this.facilityRepository.save(existingFacility);
        updatedCount++;
        this.logger.debug(`Updated facility: ${facilityData.titleEn}`);
      } else {
        // Create new facility
        const facility = this.facilityRepository.create({
          id: facilityData.id,
          facilityType: facilityData.facilityType,
          titleEn: facilityData.titleEn,
          titleAr: facilityData.titleAr,
          isActive: true,
          createdAt: new Date(),
          updatedAt: new Date(),
        });

        // Add options for laundry items
        if (
          facilityData.facilityType === FacilityType.LAUNDRY_MEN ||
          facilityData.facilityType === FacilityType.LAUNDRY_WOMEN ||
          facilityData.facilityType === FacilityType.LAUNDRY_KIDS
        ) {
          facility.options = laundryOptions;
        }

        await this.facilityRepository.save(facility);
        createdCount++;
        this.logger.debug(`Created facility: ${facilityData.titleEn}`);
      }
    } catch (error) {
      this.logger.error(`Error processing facility ${facilityData.titleEn}:`, error);
    }
  }

  this.logger.info(`Initialization complete. Created: ${createdCount}, Updated: ${updatedCount}, Total: ${allDefaultFacilities.length}`);
}

private async createIfNotExists(facilityData: Partial<CreateFacilityDto> & { id?: string }): Promise<Facility | null> {
  if (facilityData.id && facilityData.facilityType && facilityData.titleEn) {
    const existing = await this.facilityRepository.findOne({
      where: {
        facilityType: facilityData.facilityType,
        titleEn: facilityData.titleEn,
        isActive: true,
      },
    });

    if (!existing) {
      const facility = this.facilityRepository.create(facilityData as CreateFacilityDto);
      if (facilityData.id) {
        facility.id = facilityData.id;
      }
      return await this.facilityRepository.save(facility);
    }
  }
  return null;
}


}