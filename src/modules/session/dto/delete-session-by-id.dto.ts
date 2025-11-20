import { IsInt, IsNotEmpty } from 'class-validator';

export class DeleteSessionByIdDto {
  @IsNotEmpty()
  @IsInt()
  session_model_id!: number;
}
