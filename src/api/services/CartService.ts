import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Cart } from '../models/Cart.entity';
import { Rooms } from '../models/Room.entity';
import { Package } from '../models/Package.entity';
import { AddToCartDto } from '../controllers/Cart/requests/AddToCartDto';
import { CartResponse, CartItemResponse } from '../controllers/Cart/responses/CartResponse';
import { SuccessMessageResponse } from '../controllers/responses/SuccessMessageResponse';
import { Logger } from '../../lib/logger';

@Injectable()
export class CartService {
  private logger: Logger;

  constructor(
    @InjectRepository(Cart)
    private cartRepository: Repository<Cart>,
    @InjectRepository(Rooms)
    private roomRepository: Repository<Rooms>,
    @InjectRepository(Package)
    private packageRepository: Repository<Package>,
  ) {
    this.logger = new Logger('CartService');
  }

  async getUserCart(userId: string, lang: string = 'en', currency: string = 'SAR'): Promise<CartResponse> {
    // Validate currency
    const validCurrency = this.validateCurrency(currency);

    const cartItems = await this.cartRepository.find({
      where: { userId, currency: validCurrency },
      relations: ['room', 'package'],
      order: { createdAt: 'DESC' },
    });

    const items = await Promise.all(
      cartItems.map(async (cartItem) => {
        if (cartItem.itemType === 'room' && cartItem.room) {
          const room = cartItem.room;
          return {
            id: cartItem.id,
            type: 'room' as const,
            itemId: room.id,
            title: lang === 'ar' ? room.nameAr : room.nameEn,
            description: lang === 'ar' ? room.nameEn : room.nameAr, 
            price: validCurrency === 'SAR' ? Number(room.priceSar) : Number(room.priceUsd),
            rating: 5, // Default rating
            image: room.mainImage,
            quantity: cartItem.quantity,
            currency: validCurrency,
          };
        } else if (cartItem.itemType === 'package' && cartItem.package) {
          const pkg = cartItem.package;
          return {
            id: cartItem.id,
            type: 'package' as const,
            itemId: pkg.id,
            title: lang === 'ar' ? (pkg.nameAr || '') : (pkg.nameEn || ''),
            description: lang === 'ar' ? pkg.descriptionAr : pkg.descriptionEn,
            price: validCurrency === 'SAR' ? Number(pkg.priceSar) : Number(pkg.priceUsd),
            image: pkg.image,
            quantity: cartItem.quantity,
            currency: validCurrency,
          };
        }
        return null;
      }).filter(item => item !== null)
    );

    // Calculate totals
    const subtotal = items.reduce((sum, item) => sum + (item.price * item.quantity), 0);
    const vatRate = 0.15; // 15% VAT
    const vat = Math.round(subtotal * vatRate);
    const total = subtotal + vat;

    return {
      items,
      subtotal,
      vat,
      total,
    };
  }

  async addToCart(userId: string, addToCartDto: AddToCartDto, currency: string = 'SAR'): Promise<SuccessMessageResponse> {
    const { itemType, itemId, quantity } = addToCartDto;
    const validCurrency = this.validateCurrency(currency);

    let item: Rooms | Package;
    let priceSar: number;
    let priceUsd: number;

    if (itemType === 'room') {
      item = await this.roomRepository.findOne({
        where: { id: itemId, isActive: true, isAvailable: true }
      });

      if (!item) {
        throw new NotFoundException('Room not found or not available');
      }

      priceSar = Number(item.priceSar);
      priceUsd = Number(item.priceUsd);
    } else if (itemType === 'package') {
      item = await this.packageRepository.findOne({
        where: { id: itemId, isActive: true }
      });

      if (!item) {
        throw new NotFoundException('Package not found');
      }

      priceSar = Number(item.priceSar);
      priceUsd = Number(item.priceUsd);
    } else {
      throw new BadRequestException('Invalid item type');
    }

    // Check if item already in cart with same currency
    const existingCartItem = await this.cartRepository.findOne({
      where: {
        userId,
        itemType,
        [itemType === 'room' ? 'roomId' : 'packageId']: itemId,
        currency: validCurrency,
      },
    });

    if (existingCartItem) {
      // Update quantity if already exists
      existingCartItem.quantity += quantity;
      await this.cartRepository.save(existingCartItem);

      this.logger.info(`Updated quantity for ${itemType} in cart for user: ${userId}`);
    } else {
      // Create new cart item
      const cartItem = this.cartRepository.create({
        userId,
        itemType,
        roomId: itemType === 'room' ? itemId : null,
        packageId: itemType === 'package' ? itemId : null,
        quantity,
        priceSar: priceSar, // Store both currencies
        priceUsd: priceUsd,
        currency: validCurrency,
      });

      await this.cartRepository.save(cartItem);
      this.logger.info(`Added ${itemType} to cart for user: ${userId} in ${validCurrency}`);
    }

    return {
      success: true,
      message: 'Item added to cart successfully',
    };
  }

  async removeCartItem(userId: string, cartItemId: string): Promise<SuccessMessageResponse> {
    const cartItem = await this.cartRepository.findOne({
      where: { id: cartItemId, userId },
    });

    if (!cartItem) {
      throw new NotFoundException('Cart item not found');
    }

    await this.cartRepository.remove(cartItem);
    this.logger.info(`Removed cart item for user: ${userId}`);

    return {
      success: true,
      message: 'Item removed from cart successfully',
    };
  }

  async clearCart(userId: string): Promise<SuccessMessageResponse> {
    const cartItems = await this.cartRepository.find({ where: { userId } });

    if (cartItems.length === 0) {
      return {
        success: true,
        message: 'Cart is already empty',
      };
    }

    await this.cartRepository.remove(cartItems);
    this.logger.info(`Cleared cart for user: ${userId}`);

    return {
      success: true,
      message: 'Cart cleared successfully',
    };
  }

  private validateCurrency(currency: string): 'SAR' | 'USD' {
    const upperCurrency = currency.toUpperCase();
    if (upperCurrency === 'SAR' || upperCurrency === 'USD') {
      return upperCurrency as 'SAR' | 'USD';
    }
    return 'SAR'; // Default to SAR
  }
}