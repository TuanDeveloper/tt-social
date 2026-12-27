import { IsBoolean } from 'class-validator';

export class AssistantScheduleDto {
  @IsBoolean()
  enabled: boolean;
}
