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
        // Check if itemId already exists for this facility type
        const existingFacility = await this.facilityRepository.findOne({
        where: {
            facilityType: createFacilityDto.facilityType,
            titleEn: createFacilityDto.titleEn,
            isActive: true,
        },
        });

        if (existingFacility) {
        throw new BadRequestException(`Facility with itemId "${createFacilityDto.titleEn}" already exists`);
        }

        const facility = this.facilityRepository.create({
        ...createFacilityDto,
        });

        const savedFacility = await this.facilityRepository.save(facility);

        this.logger.info(`Facility created: ${savedFacility.id} (itemId: ${savedFacility.id})`);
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

  async findAll(): Promise<Facility[]> {
    return this.facilityRepository.find({
      where: { isActive: true },
      order: { createdAt: 'ASC' },
    });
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
    const facilities = await this.findAll();

    // Group facilities by type and map to response format
    const amenities = this.filterAndMapFacilities(facilities, FacilityType.AMENITIES, lang);
    const roomService = this.filterAndMapFacilities(facilities, FacilityType.ROOM_SERVICE, lang);
    const luggageService = this.filterAndMapFacilities(facilities, FacilityType.LUGGAGE_SERVICE, lang);
    const dropdownMenList = this.filterAndMapFacilities(facilities, FacilityType.LAUNDRY_MEN, lang);
    const dropdownWomenList = this.filterAndMapFacilities(facilities, FacilityType.LAUNDRY_WOMEN, lang);
    const dropdownKidsList = this.filterAndMapFacilities(facilities, FacilityType.LAUNDRY_KIDS, lang);

    // If no data in database, return default data
    if (facilities.length === 0) {
      return this.getDefaultFacilities(lang);
    }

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

    private getDefaultFacilities(lang: string): any {
    // Generate UUIDs for default data
    const generateId = () => 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
        const r = Math.random() * 16 | 0, v = c == 'x' ? r : (r & 0x3 | 0x8);
        return v.toString(16);
    });

    // Default amenities list with UUIDs
    const defaultAmenities = [
        { id: generateId(), title: lang === 'ar' ? "صابون" : "Soap" },
        { id: generateId(), title: lang === 'ar' ? "ماء" : "Water" },
        { id: generateId(), title: lang === 'ar' ? "شامبو" : "Shampoo" },
        { id: generateId(), title: lang === 'ar' ? "وسادة" : "Pillowcase" },
        { id: generateId(), title: lang === 'ar' ? "لوشن الجسم" : "Body Lotion" },
        { id: generateId(), title: lang === 'ar' ? "مناديل" : "Tissues" },
        { id: generateId(), title: lang === 'ar' ? "فرشاة أسنان" : "Toothbrush" },
        { id: generateId(), title: lang === 'ar' ? "عود أسنان / مبرد أظافر" : "Toothpicks / Nail File" },
        { id: generateId(), title: lang === 'ar' ? "مشط" : "Hair Comb" },
        { id: generateId(), title: lang === 'ar' ? "سكر" : "Sugar" },
        { id: generateId(), title: lang === 'ar' ? "عدة الحلاقة" : "Shaving Kit" },
        { id: generateId(), title: lang === 'ar' ? "عدة الخياطة" : "Sewing Kit" },
        { id: generateId(), title: lang === 'ar' ? "شبشب" : "Slippers" },
        { id: generateId(), title: lang === 'ar' ? "قلم" : "Pen" },
        { id: generateId(), title: lang === 'ar' ? "وسادة" : "Pillow" },
        { id: generateId(), title: lang === 'ar' ? "دفتر" : "Notebook" },
        { id: generateId(), title: lang === 'ar' ? "ملاءات السرير" : "Bed Sheets" },
        { id: generateId(), title: lang === 'ar' ? "أعواد قطنية" : "Cotton Swabs" },
        { id: generateId(), title: lang === 'ar' ? "مجفف شعر" : "Hair Dryer" },
        { id: generateId(), title: lang === 'ar' ? "لحاف" : "Duvet" },
        { id: generateId(), title: lang === 'ar' ? "سرير إضافي" : "Extra Bed" },
        { id: generateId(), title: lang === 'ar' ? "مبيض قهوة" : "Coffee Creamer" },
        { id: generateId(), title: lang === 'ar' ? "كوب" : "Cup" },
        { id: generateId(), title: lang === 'ar' ? "ملعقة قهوة" : "Coffee Spoon" },
        { id: generateId(), title: lang === 'ar' ? "ملمع أحذية" : "Shoe Polish" },
        { id: generateId(), title: lang === 'ar' ? "شاي أخضر" : "Green Tea" },
        { id: generateId(), title: lang === 'ar' ? "كبسولات قهوة" : "Coffee Capsules" },
        { id: generateId(), title: lang === 'ar' ? "لوفة الجسم" : "Body Loofah" },
        { id: generateId(), title: lang === 'ar' ? "أكياس شاي" : "Tea Bags" },
        { id: generateId(), title: lang === 'ar' ? "سرير أطفال (أو مهدة)" : "Baby Cot (or Crib)" }
    ];

    // Default room service list with UUIDs
    const defaultRoomService = [
        { id: generateId(), title: lang === 'ar' ? "تنظيف" : "Cleaning" },
        { id: generateId(), title: lang === 'ar' ? "لا تزعج" : "Do Not Disturb" },
        { id: generateId(), title: lang === 'ar' ? "إرسال مناشف للغرفة" : "Send Towels to the Room" },
        { id: generateId(), title: lang === 'ar' ? "مكالمة إيقاظ" : "Wake-up Call" },
        { id: generateId(), title: lang === 'ar' ? "إرسال عامل الغرفة" : "Send Room Attendant" },
        { id: generateId(), title: lang === 'ar' ? "مساعدة طبية عاجلة" : "Urgent Medical Assistance" },
        { id: generateId(), title: lang === 'ar' ? "تنظيف الغرفة" : "Room Cleaning" },
    ];

    // Default luggage service list with UUIDs
    const defaultLuggageService = [
        { id: generateId(), title: lang === 'ar' ? "من الغرفة إلى الاستقبال" : "Room to Reception" },
        { id: generateId(), title: lang === 'ar' ? "من الاستقبال إلى الغرفة" : "Reception to Room" },
        { id: generateId(), title: lang === 'ar' ? "من الاستقبال إلى المركبة" : "Reception to Vehicle" },
        { id: generateId(), title: lang === 'ar' ? "من المركبة إلى الاستقبال" : "Vehicle to Reception" },
        { id: generateId(), title: lang === 'ar' ? "التعامل مع غرفة الملابس" : "Cloakroom Handling" },
    ];

    // Default dropdown options with UUIDs
    const dropdownOptions = [
        { id: generateId(), title: lang === 'ar' ? "الخيار 1" : "Option 1", values: lang === 'ar' ? "الخيار 1" : "option 1" },
        { id: generateId(), title: lang === 'ar' ? "الخيار 2" : "Option 2", values: lang === 'ar' ? "الخيار 2" : "option 2" },
        { id: generateId(), title: lang === 'ar' ? "الخيار 3" : "Option 3", values: lang === 'ar' ? "الخيار 3" : "option 3" },
    ];

    // Default dropdown men list with UUIDs
    const defaultDropdownMenList = [
        {
        id: generateId(),
        title: lang === 'ar' ? "ثوب - سريع" : "Thobe - Quick",
        options: dropdownOptions
        },
        {
        id: generateId(),
        title: lang === 'ar' ? "ثوب - عادي" : "Thobe - Normal",
        options: dropdownOptions
        },
        {
        id: generateId(),
        title: lang === 'ar' ? "شماغ - سريع" : "Shemagh - Quick",
        options: dropdownOptions
        },
        {
        id: generateId(),
        title: lang === 'ar' ? "شماغ - عادي" : "Shemagh - Normal",
        options: dropdownOptions
        },
        {
        id: generateId(),
        title: lang === 'ar' ? "ملابس داخلية - سريع" : "Underwear - Quick",
        options: dropdownOptions
        },
        {
        id: generateId(),
        title: lang === 'ar' ? "ملابس داخلية - عادي" : "Underwear - Normal",
        options: dropdownOptions
        },
        {
        id: generateId(),
        title: lang === 'ar' ? "بنطلون / بناطيل - عادي" : "Trousers / Pants - Normal",
        options: dropdownOptions
        },
        {
        id: generateId(),
        title: lang === 'ar' ? "بنطلون / بناطيل - سريع" : "Trousers / Pants - Quick",
        options: dropdownOptions
        },
    ];

    // Default dropdown women list with UUIDs
    const defaultDropdownWomenList = [
        {
        id: generateId(),
        title: lang === 'ar' ? "عباية - سريع" : "Abaya - Quick",
        options: dropdownOptions
        },
        {
        id: generateId(),
        title: lang === 'ar' ? "عباية - عادي" : "Abaya - Normal",
        options: dropdownOptions
        },
    ];

    // Default dropdown kids list with UUIDs
    const defaultDropdownKidsList = [
        {
        id: generateId(),
        title: lang === 'ar' ? "قميص أطفال - سريع" : "Kids' Shirt - Quick",
        options: dropdownOptions
        },
        {
        id: generateId(),
        title: lang === 'ar' ? "قميص أطفال - عادي" : "Kids' Shirt - Normal",
        options: dropdownOptions
        },
        {
        id: generateId(),
        title: lang === 'ar' ? "بنطلون أطفال - سريع" : "Kids' Trousers - Quick",
        options: dropdownOptions
        },
        {
        id: generateId(),
        title: lang === 'ar' ? "بنطلون أطفال - عادي" : "Kids' Trousers - Normal",
        options: dropdownOptions
        },
        {
        id: generateId(),
        title: lang === 'ar' ? "فستان/تنورة أطفال - سريع" : "Kids' Dress/Skirt - Quick",
        options: dropdownOptions
        },
        {
        id: generateId(),
        title: lang === 'ar' ? "فستان/تنورة أطفال - عادي" : "Kids' Dress/Skirt - Normal",
        options: dropdownOptions
        },
        {
        id: generateId(),
        title: lang === 'ar' ? "بيجاما أطفال - سريع" : "Kids' Pajamas - Quick",
        options: dropdownOptions
        },
        {
        id: generateId(),
        title: lang === 'ar' ? "بيجاما أطفال - عادي" : "Kids' Pajamas - Normal",
        options: dropdownOptions
        },
        {
        id: generateId(),
        title: lang === 'ar' ? "مجموعة ملابس أطفال - سريع" : "Baby Clothes Set - Quick",
        options: dropdownOptions
        },
        {
        id: generateId(),
        title: lang === 'ar' ? "مجموعة ملابس أطفال - عادي" : "Baby Clothes Set - Normal",
        options: dropdownOptions
        },
    ];

    return {
        amenities: defaultAmenities,
        roomService: defaultRoomService,
        luggageService: defaultLuggageService,
        dropdownMenList: defaultDropdownMenList,
        dropdownWomenList: defaultDropdownWomenList,
        dropdownKidsList: defaultDropdownKidsList,
    };
    }

    async initializeDefaultFacilities(): Promise<void> {
    const defaultFacilities = this.getDefaultFacilities('en');

    // Helper function to create facilities
    const createFacilities = async (items: any[], facilityType: FacilityType) => {
        for (const item of items) {
        await this.createIfNotExists({
            facilityType,
            id: item.id,
            titleEn: item.title,
            titleAr: item.title,
            options: item.options,
        });
        }
    };

    // Initialize all facilities
    await createFacilities(defaultFacilities.amenities, FacilityType.AMENITIES);
    await createFacilities(defaultFacilities.roomService, FacilityType.ROOM_SERVICE);
    await createFacilities(defaultFacilities.luggageService, FacilityType.LUGGAGE_SERVICE);
    await createFacilities(defaultFacilities.dropdownMenList, FacilityType.LAUNDRY_MEN);
    await createFacilities(defaultFacilities.dropdownWomenList, FacilityType.LAUNDRY_WOMEN);
    await createFacilities(defaultFacilities.dropdownKidsList, FacilityType.LAUNDRY_KIDS);

    this.logger.info('Default facilities initialized with UUIDs');
    }

    private async createIfNotExists(facilityData: Partial<CreateFacilityDto> & { id?: string }): Promise<void> {
    if (facilityData.id) {
        const existing = await this.facilityRepository.findOne({
        where: {
            facilityType: facilityData.facilityType,
            id: facilityData.id,
            isActive: true,
        },
        });

        if (!existing && facilityData.facilityType && facilityData.id && facilityData.titleEn) {
        const facility = this.facilityRepository.create(facilityData as CreateFacilityDto);
        if (facilityData.id) {
            facility.id = facilityData.id;
        }
        await this.facilityRepository.save(facility);
        }
    }
    }
}