import { PartialType } from '@nestjs/swagger';
import { CreateRoomDto } from './CreateRoomDto';

export class UpdateRoomDto extends PartialType(CreateRoomDto) {}