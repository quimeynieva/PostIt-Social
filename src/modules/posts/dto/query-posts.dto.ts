import { IsIn, IsNumberString, IsOptional, IsString } from 'class-validator';

export class QueryPostsDto {
  @IsOptional()
  @IsNumberString({}, { message: 'El límite debe ser un número.' })
  limit?: string;

  @IsOptional()
  @IsNumberString({}, { message: 'El desplazamiento (offset) debe ser un número.' })
  offset?: string;

  @IsOptional()
  @IsNumberString({}, { message: 'La página debe ser un número.' })
  page?: string;

  @IsOptional()
  @IsIn(['recent', 'likes'], {
    message: 'El ordenamiento solo puede ser "recent" o "likes".',
  })
  sort?: 'recent' | 'likes';

  @IsOptional()
  @IsString({ message: 'El identificador del autor debe ser una cadena.' })
  authorId?: string;
}
