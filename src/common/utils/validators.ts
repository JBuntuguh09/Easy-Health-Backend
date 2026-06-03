import {
  ValidatorConstraint,
  ValidatorConstraintInterface,
} from 'class-validator';

@ValidatorConstraint({ name: 'emailOrPhone' })
export class EmailOrPhoneValidator
  implements ValidatorConstraintInterface
{
  validate(_: any, args: any) {
    const dto = args.object;

    return !!dto.email || !!dto.phone;
  }

  defaultMessage() {
    return 'Either email or phone is required';
  }
}