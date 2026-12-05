import {
  IsHexColor,
  IsIn,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
} from 'class-validator';

export class UpdatePreferinteDto {
  @IsIn(['deschis', 'intunecat', 'automat'])
  @IsOptional()
  tema?: string;

  @IsString()
  @IsHexColor()
  @IsOptional()
  culoarePrincipala?: string;

  @IsIn(['compacta', 'confortabila'])
  @IsOptional()
  densitateTabele?: string;

  @IsIn(['normal', 'mare'])
  @IsOptional()
  marimeText?: string;

  @IsIn(['/', '/pasari', '/perechi', '/statistici'])
  @IsOptional()
  paginaImplicita?: string;

  // Iconita aleasa de utilizator pentru tab-ul browserului, ca imagine mica (data URL,
  // redimensionata in browser la 512x512 inainte de trimitere). null = iconita implicita
  // (@IsOptional lasa sa treaca si null, nu doar lipsa campului).
  @IsString()
  @Matches(/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/, {
    message: 'iconitaPersonalizata trebuie sa fie o imagine PNG, JPEG sau WEBP',
  })
  @MaxLength(500_000)
  @IsOptional()
  iconitaPersonalizata?: string | null;
}
