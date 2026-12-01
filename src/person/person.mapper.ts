import { Images } from 'src/images/entities/image.entity';
import { CreatePersonDto } from './dto/create-person.dto';
import { Person } from './entities/person.entity';

/**
 * Maps a nested CreatePersonDto onto a Person entity shape
 * (dates parsed, imageId → image relation, audit fields applied).
 */
export function toPersonEntity(
  dto: CreatePersonDto,
  audit: { createdBy?: string; updatedBy?: string },
): Person {
  const { imageId, dateOfBirth, ...fields } = dto;
  delete fields.createdBy;
  delete fields.updatedBy;
  const person: Person = { ...fields, ...audit };
  if (dateOfBirth !== undefined)
    person.dateOfBirth = dateOfBirth ? new Date(dateOfBirth) : undefined;
  if (imageId !== undefined) person.image = { id: imageId } as Images;
  return person;
}

/** "First Middle Last", skipping empty parts (never prints "undefined"). */
export function fullName(
  person?: Pick<Person, 'firstName' | 'middleName' | 'lastName'> | null,
): string {
  return [person?.firstName, person?.middleName, person?.lastName]
    .filter((part) => part && part.trim())
    .join(' ');
}
