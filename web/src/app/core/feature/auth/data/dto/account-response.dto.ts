import { AccountStatus } from '../enum';

export interface AccountResponseDto {
  id: string;
  status: AccountStatus;
  createdAt: string;
  updatedAt: string;
}
