import { Controller, Get, Post, Delete, Body, Param, UseGuards, Request, HttpCode, HttpStatus, Headers } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth, ApiParam, ApiHeader } from '@nestjs/swagger';
import { CartService } from '../../services/CartService';
import { JwtAuthGuard } from '../../middlewares/AuthGuard';
import { AddToCartDto } from './requests/AddToCartDto';
import { CartResponse } from './responses/CartResponse';
import { SuccessMessageResponse } from '../responses/SuccessMessageResponse';

@ApiTags('Cart')
@Controller('cart')
@ApiBearerAuth('JWT-auth')
@UseGuards(JwtAuthGuard)
export class CartController {
  constructor(private readonly cartService: CartService) {}

  @Get()
  @ApiOperation({ summary: 'Get user cart items' })
  @ApiHeader({
    name: 'Accept-Language',
    description: 'Language preference (en/ar)',
    required: false,
    example: 'en',
  })
  @ApiHeader({
    name: 'Accept-Currency',
    description: 'Currency preference (SAR/USD)',
    required: false,
    example: 'SAR',
  })
  @ApiResponse({
    status: 200,
    description: 'Cart retrieved successfully',
    type: CartResponse
  })
  async getCart(
    @Request() req,
    @Headers('Accept-Language') lang: string = 'en',
    @Headers('Accept-Currency') currency: string = 'SAR'
  ): Promise<CartResponse> {
    const userId = req.user.id;
    return this.cartService.getUserCart(userId, lang, currency);
  }

  @Post('add')
  @ApiOperation({ summary: 'Add item to cart' })
  @ApiHeader({
    name: 'Accept-Currency',
    description: 'Currency preference (SAR/USD)',
    required: false,
    example: 'SAR',
  })
  @ApiResponse({
    status: 201,
    description: 'Item added to cart successfully',
    type: SuccessMessageResponse
  })
  @ApiResponse({ status: 400, description: 'Invalid item or quantity' })
  @ApiResponse({ status: 404, description: 'Item not found' })
  async addToCart(
    @Request() req,
    @Body() addToCartDto: AddToCartDto,
    @Headers('Accept-Currency') currency: string = 'SAR'
  ): Promise<SuccessMessageResponse> {
    const userId = req.user.id;
    return this.cartService.addToCart(userId, addToCartDto, currency);
  }

  @Delete('item/:itemId')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Remove item from cart' })
  @ApiParam({ name: 'itemId', description: 'Cart item ID' })
  @ApiResponse({
    status: 200,
    description: 'Item removed from cart successfully',
    type: SuccessMessageResponse
  })
  @ApiResponse({ status: 404, description: 'Cart item not found' })
  async removeCartItem(
    @Request() req,
    @Param('itemId') itemId: string
  ): Promise<SuccessMessageResponse> {
    const userId = req.user.id;
    return this.cartService.removeCartItem(userId, itemId);
  }

  @Delete('clear')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Clear all items from cart' })
  @ApiResponse({
    status: 200,
    description: 'Cart cleared successfully',
    type: SuccessMessageResponse
  })
  async clearCart(@Request() req): Promise<SuccessMessageResponse> {
    const userId = req.user.id;
    return this.cartService.clearCart(userId);
  }
}