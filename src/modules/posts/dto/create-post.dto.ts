import { IsNotEmpty, IsString, MaxLength, MinLength } from 'class-validator';

export class CreatePostDto {
  @IsString({ message: 'El título debe ser una cadena de texto.' })
  @IsNotEmpty({ message: 'El título es obligatorio.' })
  @MinLength(2, { message: 'El título debe tener al menos 2 caracteres.' })
  @MaxLength(120, { message: 'El título no puede superar los 120 caracteres.' })
  title: string;

  @IsString({ message: 'El contenido debe ser una cadena de texto.' })
  @IsNotEmpty({ message: 'El contenido de la nota es obligatorio.' })
  @MinLength(2, { message: 'El mensaje debe tener al menos 2 caracteres.' })
  content: string;
}
