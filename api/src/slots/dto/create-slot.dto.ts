import { IsDateString, IsInt, Matches } from 'class-validator';

/** "HH:MM", 24-hour. Rejects 9:00, 09:60 and 24:00. */
const HHMM = /^([01]\d|2[0-3]):[0-5]\d$/;

export class CreateSlotDto {
  @IsInt()
  rentalId!: number;

  /** The collection date, ISO string, e.g. "2026-12-21". */
  @IsDateString()
  date!: string;

  @Matches(HHMM, { message: 'startTime must be HH:MM in 24-hour time' })
  startTime!: string;

  @Matches(HHMM, { message: 'endTime must be HH:MM in 24-hour time' })
  endTime!: string;
}
