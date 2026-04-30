import { IsOptional, IsString, IsInt, IsNumber } from "class-validator";

export class CreateCarDto {

    @IsOptional()
    @IsString()
    name?: string;

    @IsOptional()
    @IsString()
    make?: string;

    @IsOptional()
    @IsString()
    model?: string;

    @IsOptional()
    @IsInt()
    year?: number;

    @IsOptional()
    @IsString()
    color?: string;

    @IsOptional()
    @IsString()
    fuelType?: string;

    // 👇 important
    @IsOptional()
    @IsNumber()
    userId?: number;
}