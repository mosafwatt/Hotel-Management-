import { Injectable } from '@nestjs/common';
import { Facility } from '../../models/Facilities.entity';
import { FacilityOption } from '../../models/FacilityOption.entity';

@Injectable()
export class FacilityMapper {
  mapFacility(facility: Facility, lang: string = 'en'): any {
    const baseFacility = {
      id: facility.id,
      title: lang === 'ar' ? facility.titleAr : facility.titleEn,
      titleAr: facility.titleAr,
      titleEn: facility.titleEn,
      facilityType: facility.facilityType,
      icon: facility.icon,
      price: facility.priceSar ? `${facility.priceSar} SAR` : null,
      description: lang === 'ar' ? facility.descriptionAr : facility.descriptionEn,
      descriptionAr: facility.descriptionAr,
      descriptionEn: facility.descriptionEn,
      serviceCategory: facility.serviceCategory,
      serviceType: facility.serviceType,
      hasOptions: facility.hasOptions,
      orderIndex: facility.orderIndex,
      parentId: facility.parentId,
    };

    // Map options if they exist
    if (facility.options && facility.options.length > 0) {
      baseFacility['options'] = this.mapOptions(facility.options, lang);
    }

    // Map children as subItems if they exist (using parent-child relationship)
    if (facility.children && facility.children.length > 0) {
      baseFacility['subItems'] = this.mapChildren(facility.children, lang);
    }

    return baseFacility;
  }

  mapFacilities(facilities: Facility[], lang: string = 'en'): any[] {
    return facilities.map(facility => this.mapFacility(facility, lang));
  }

  mapOptions(options: FacilityOption[], lang: string = 'en'): any[] {
    return options.map(option => ({
      id: option.id,
      title: lang === 'ar' ? option.titleAr : option.titleEn,
      titleAr: option.titleAr,
      titleEn: option.titleEn,
      price: option.priceSar ? `${option.priceSar} SAR` : null,
      description: lang === 'ar' ? option.descriptionAr : option.descriptionEn,
      descriptionAr: option.descriptionAr,
      descriptionEn: option.descriptionEn,
      isAvailable: option.isAvailable,
      orderIndex: option.orderIndex,
    }));
  }

  mapChildren(children: Facility[], lang: string = 'en'): any[] {
    return children.map(child => ({
      id: child.id,
      title: lang === 'ar' ? child.titleAr : child.titleEn,
      titleAr: child.titleAr,
      titleEn: child.titleEn,
      price: child.priceSar ? `${child.priceSar} SAR` : null,
      serviceType: child.serviceType,
    }));
  }

  // Additional method for structured response
  mapToStructuredResponse(facilities: Facility[], lang: string = 'en'): any {
    const structuredData = {
      amenitiesList: [],
      roomServiceList: [],
      luggageServiceList: [],
      dropdownMenList: [],
      dropdownWomenList: [],
      dropdownKidsList: [],
    };

    // Helper function to get localized title
    const getLocalizedTitle = (facility: Facility) => {
      return lang === 'ar' ? facility.titleAr : facility.titleEn;
    };

    facilities.forEach(facility => {
      // Skip if it's a child item
      if (facility.parentId) return;

      const mappedItem = {
        id: facility.id,
        title: getLocalizedTitle(facility),
        titleAr: facility.titleAr,
        titleEn: facility.titleEn,
        priceSar: facility.priceSar,
      };

      // Categorize by facility type
      switch (facility.facilityType) {
        case 'hygiene_toiletries':
        case 'food_beverages':
          // For amenities, we might want to include both parent and children
          structuredData.amenitiesList.push(mappedItem);

          // Also add children if they exist
          if (facility.children && facility.children.length > 0) {
            facility.children.forEach(child => {
              structuredData.amenitiesList.push({
                id: child.id,
                title: getLocalizedTitle(child),
                titleAr: child.titleAr,
                titleEn: child.titleEn,
                priceSar: child.priceSar,
              });
            });
          }
          break;

        case 'room_service':
          structuredData.roomServiceList.push(mappedItem);
          break;

        case 'luggage_service':
          structuredData.luggageServiceList.push(mappedItem);
          break;

        case 'laundry_service':
          // For laundry services, we need to map options too
          const dropdownItem = {
            ...mappedItem,
            options: facility.options ? this.mapOptions(facility.options, lang) : [],
          };

          // Categorize by service category
          switch (facility.serviceCategory) {
            case 'laundry_men':
              structuredData.dropdownMenList.push(dropdownItem);
              break;
            case 'laundry_women':
              structuredData.dropdownWomenList.push(dropdownItem);
              break;
            case 'laundry_kids':
              structuredData.dropdownKidsList.push(dropdownItem);
              break;
          }
          break;
      }
    });

    return structuredData;
  }
}