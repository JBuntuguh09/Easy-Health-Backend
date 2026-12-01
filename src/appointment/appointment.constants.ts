import { AppointmentStatusEnum as S } from 'src/common/enum/enums.enum';

/** Appointment states that no longer occupy a time slot. */
export const NON_BLOCKING_APPOINTMENT_STATUSES: S[] = [
  S.CANCELLED,
  S.NO_SHOW,
  S.RESCHEDULED,
];
