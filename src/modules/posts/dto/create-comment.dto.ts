import {
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
} from 'class-validator';

export class CreateCommentDto {
  @IsString({
    message: 'El contenido del comentario debe ser una cadena de texto.',
  })
  @IsNotEmpty({ message: 'El comentario no puede estar vacío.' })
  @MinLength(1, {
    message: 'El comentario debe contener al menos 1 caracter.',
  })
  @MaxLength(500, {
    message: 'El comentario no puede exceder los 500 caracteres.',
  })
  content: string;

  @IsOptional()
  @IsString({
    message: 'El identificador del comentario padre debe ser un texto.',
  })
  parentCommentId?: string;
}
