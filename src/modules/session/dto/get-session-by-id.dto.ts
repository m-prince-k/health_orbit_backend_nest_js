import { IsInt, IsNotEmpty } from 'class-validator';

export class GetSessionByIdDto {
  @IsNotEmpty({message:'session_model_id is required'})
  @IsInt({message:'session_model_id must be an integer'})
  session_model_id: number;
}
