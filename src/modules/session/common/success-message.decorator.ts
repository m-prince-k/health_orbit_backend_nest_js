import { SetMetadata } from '@nestjs/common';

export const SUCCESS_MESSAGE_KEY = 'success_message_options';

export interface SuccessMessageOptions {
  message: string;
  includeData?: boolean;
  code?: number;
}

export const SuccessMessage = (options: SuccessMessageOptions) =>
  SetMetadata(SUCCESS_MESSAGE_KEY, options);
