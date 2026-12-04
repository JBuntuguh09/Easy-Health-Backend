export enum TransactionStatusEnum {
  PENDING = 'Pending',
  PAID = 'Paid',
  PARTIAL = 'Partially Paid',
  UNPAID = 'Unpaid',
  OVERDUE = 'Overdue',
  REFUNDED = 'Refunded',
}

export enum LedgerTypeEnum {
  REVENUE = 'Revenue',
  EXPENSE = 'Expense',
  ASSET = 'Asset',
  LIABILITY = 'Liability',
  EQUITY = 'Equity',
}

export enum LedgerNameEnum {
  STUDENTBILL = 'Student Bill',
  TEACHERBIL = 'Teacher Bill',
  STAFFBILL = 'Staff Bill',
  GUARDIANBILL = 'Guardian Bill',
  CONTRACTORBILL = 'Contractor Bill',
}

export enum AudienceType {
  ALL = 'All',
  STUDENT = 'Student',
  GUARDIAN = 'Guardian',
  TEACHER = 'Teacher',
  STAFF = 'Staff',
  CONTRACTOR = 'Contractor',
}

export enum StatusType {
  Active = 'Active',
  Pending = 'Pending',
  Inactive = 'Inactive',
  All = 'All',
}

export enum PeriodType {
  Daily = 'Daily',
  Monthly = 'Monthly',
  Termly = 'Termly',
  Yearly = 'Yearly',
}

export enum OTPType {
  OTP = 'otp',
  RESET_PASSWORD = 'reset_password',
}

export enum ApprovalStatus {
  PENDING = 'Pending',
  APPROVED = 'Approved',
  REJECTED = 'Rejected',
}

export enum DeliveryStatus {
  SUCCESSFUL = 'Successful',
  FAILED = 'Failed',
  REJECTED = 'Rejected',
}

export enum CollectionStatus {
  SUBMITTED = 'Submitted',
  NOTSUBMITTED = 'Not Submitted',
}

export enum PriorityType {
  PRIORITY = 'Priority',
  ORDER = 'Order',
}

export enum ActionTypeEnum {
  INSERT = 'Insert',
  UPDATE = 'Update',
  DELETE = 'Delete',
}

export enum AttendanceStatus {
  PRESENT = 'present',
  ABSENT = 'absent',
  LATE = 'late',
  EXCUSED = 'excused',
}

export enum CalendarEventType {
  ACADEMIC = 'academic',
  EXAM = 'exam',
  HOLIDAY = 'holiday',
  MEETING = 'meeting',
  SPORTS = 'sports',
  EVENT = 'event',
  DEADLINE = 'deadline',
  OTHER = 'other',
}

export enum PaymentType {
  Partial = 'Partial',
  Full = 'Full',
  Advance = 'Advance',
  Deposit = 'Deposit',
  Prepayment = 'Prepayment',
  Overpayment = 'Overpayment',
}

export enum PaymentMethod {
  Cash = 'Cash',
  BankTransfer = 'Bank Transfer',
  MobileMoney = 'Mobile Money',
  Cheque = 'Cheque',
  CreditCard = 'Credit Card',
  DebitCard = 'Debit Card',
  OnlinePayment = 'Online Payment',
  Other = 'Other',
}
export enum StaffTypeEnum {
  DOCTOR = 'Doctor',
  NURSE = 'Nurse',
  PHARMACIST = 'Pharmacist',
  LAB_TECHNICIAN = 'Lab Technician',
  RADIOLOGIST = 'Radiologist',
  RECEPTIONIST = 'Receptionist',
  ACCOUNTANT = 'Accountant',
  ADMINISTRATOR = 'Administrator',
  OTHER = 'Other',
}

export enum EmploymentTypeEnum {
  FULL_TIME = 'Full Time',
  PART_TIME = 'Part Time',
  CONTRACT = 'Contract',
  LOCUM = 'Locum',
  INTERN = 'Intern',
  VOLUNTEER = 'Volunteer',
}

export enum BranchTypeEnum {
  HOSPITAL = 'Hospital',
  CLINIC = 'Clinic',
  PHARMACY = 'Pharmacy',
  LABORATORY = 'Laboratory',
  DIAGNOSTIC_CENTER = 'Diagnostic Center',
  MATERNITY = 'Maternity Home',
  OTHER = 'Other',
}

export enum BloodGroupEnum {
  A_POSITIVE = 'A+',
  A_NEGATIVE = 'A-',
  B_POSITIVE = 'B+',
  B_NEGATIVE = 'B-',
  AB_POSITIVE = 'AB+',
  AB_NEGATIVE = 'AB-',
  O_POSITIVE = 'O+',
  O_NEGATIVE = 'O-',
  UNKNOWN = 'Unknown',
}

export enum GenotypeEnum {
  AA = 'AA',
  AS = 'AS',
  AC = 'AC',
  SS = 'SS',
  SC = 'SC',
  CC = 'CC',
  UNKNOWN = 'Unknown',
}

export enum AppointmentStatusEnum {
  SCHEDULED = 'Scheduled',
  CONFIRMED = 'Confirmed',
  CHECKED_IN = 'Checked In',
  IN_PROGRESS = 'In Progress',
  COMPLETED = 'Completed',
  CANCELLED = 'Cancelled',
  NO_SHOW = 'No Show',
  RESCHEDULED = 'Rescheduled',
}

export enum AppointmentTypeEnum {
  CONSULTATION = 'Consultation',
  FOLLOW_UP = 'Follow Up',
  CHECK_UP = 'Check Up',
  LAB_TEST = 'Lab Test',
  VACCINATION = 'Vaccination',
  PROCEDURE = 'Procedure',
  ANTENATAL = 'Antenatal',
  EMERGENCY = 'Emergency',
  TELEMEDICINE = 'Telemedicine',
  OTHER = 'Other',
}

export enum AppointmentPriorityEnum {
  NORMAL = 'Normal',
  URGENT = 'Urgent',
  EMERGENCY = 'Emergency',
}

export enum CategoryTypeEnum {
  DRUG = 'Drug',
  LAB_TEST = 'Lab Test',
  SERVICE = 'Service',
  SUPPLY = 'Supply',
  EQUIPMENT = 'Equipment',
  EXPENSE = 'Expense',
  OTHER = 'Other',
}

export enum SpecimenTypeEnum {
  WHOLE_BLOOD = 'Whole Blood',
  SERUM = 'Serum',
  PLASMA = 'Plasma',
  URINE = 'Urine',
  STOOL = 'Stool',
  SWAB = 'Swab',
  SPUTUM = 'Sputum',
  CSF = 'CSF',
  SALIVA = 'Saliva',
  TISSUE = 'Tissue',
  SEMEN = 'Semen',
  OTHER = 'Other',
}

export enum LabSectionEnum {
  HAEMATOLOGY = 'Haematology',
  CLINICAL_CHEMISTRY = 'Clinical Chemistry',
  MICROBIOLOGY = 'Microbiology',
  SEROLOGY = 'Serology / Immunology',
  PARASITOLOGY = 'Parasitology',
  URINALYSIS = 'Urinalysis',
  HISTOPATHOLOGY = 'Histopathology',
  MOLECULAR = 'Molecular',
  BLOOD_BANK = 'Blood Bank',
  OTHER = 'Other',
}

export enum LabResultTypeEnum {
  NUMERIC = 'Numeric',
  TEXT = 'Text',
  POSITIVE_NEGATIVE = 'Positive/Negative',
  OPTIONS = 'Options',
}

export enum LabTestStatusEnum {
  ORDERED = 'Ordered',
  SAMPLE_COLLECTED = 'Sample Collected',
  SAMPLE_RECEIVED = 'Sample Received',
  IN_PROGRESS = 'In Progress',
  COMPLETED = 'Completed',
  VERIFIED = 'Verified',
  SAMPLE_REJECTED = 'Sample Rejected',
  CANCELLED = 'Cancelled',
}

export enum LabTestPriorityEnum {
  ROUTINE = 'Routine',
  URGENT = 'Urgent',
  STAT = 'STAT',
}

export enum LabResultFlagEnum {
  NORMAL = 'Normal',
  LOW = 'Low',
  HIGH = 'High',
  CRITICAL_LOW = 'Critical Low',
  CRITICAL_HIGH = 'Critical High',
  ABNORMAL = 'Abnormal',
}

export enum StaffScheduleTypeEnum {
  /** Repeats every week on dayOfWeek */
  RECURRING = 'Recurring',
  /** A single shift on a specific date (extra cover, swap) */
  ONE_OFF = 'One-Off',
  /** Unavailable from date to endDate (leave, training …) */
  TIME_OFF = 'Time Off',
}

export enum ShiftTypeEnum {
  MORNING = 'Morning',
  AFTERNOON = 'Afternoon',
  NIGHT = 'Night',
  FULL_DAY = 'Full Day',
  ON_CALL = 'On Call',
}

export enum TimeOffTypeEnum {
  ANNUAL_LEAVE = 'Annual Leave',
  SICK_LEAVE = 'Sick Leave',
  MATERNITY_LEAVE = 'Maternity Leave',
  PATERNITY_LEAVE = 'Paternity Leave',
  STUDY_LEAVE = 'Study Leave',
  TRAINING = 'Training',
  EMERGENCY = 'Emergency',
  PUBLIC_HOLIDAY = 'Public Holiday',
  OTHER = 'Other',
}

export enum DayOfWeekEnum {
  SUNDAY = 0,
  MONDAY = 1,
  TUESDAY = 2,
  WEDNESDAY = 3,
  THURSDAY = 4,
  FRIDAY = 5,
  SATURDAY = 6,
}

export enum StaffAvailabilityTypeEnum {
  /** Repeats every week on dayOfWeek */
  RECURRING = 'Recurring',
  /** Applies to one date only */
  SPECIFIC_DATE = 'Specific Date',
}

export enum ConsultationModeEnum {
  IN_PERSON = 'In Person',
  VIRTUAL = 'Virtual',
  BOTH = 'Both',
}

/** How a virtual appointment reaches the patient (values match MeetingChannelEnum) */
export enum AppointmentContactTypeEnum {
  VIDEO = 'Video',
  AUDIO = 'Audio Call',
  CHAT = 'Chat',
}

/** How a meeting mode reaches the patient */
export enum MeetingChannelEnum {
  /** At the facility */
  IN_PERSON = 'In Person',
  /** Clinician goes to the patient */
  HOME_VISIT = 'Home Visit',
  VIDEO = 'Video',
  AUDIO = 'Audio Call',
  CHAT = 'Chat',
}

/** Channels where the patient and clinician are not in the same place */
export const VIRTUAL_MEETING_CHANNELS: MeetingChannelEnum[] = [
  MeetingChannelEnum.VIDEO,
  MeetingChannelEnum.AUDIO,
  MeetingChannelEnum.CHAT,
];
