import { Type } from 'class-transformer';
import { IsDate, IsEnum, IsOptional } from 'class-validator';
import { StatusOu } from '../../generated/prisma/enums';

export class UpdateOuDto {
  @IsEnum(StatusOu)
  @IsOptional()
  status?: StatusOu;

  // Orice data: trecut, prezent sau viitor.
  @IsDate()
  @Type(() => Date)
  @IsOptional()
  dataDepunere?: Date;
}
