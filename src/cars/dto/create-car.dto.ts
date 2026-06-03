import { IsOptional, IsString, IsInt, IsNumber } from "class-validator";
import { ApiProperty } from "@nestjs/swagger";

export class CreateCarDto {

    @ApiProperty({
        example: "Toyota Corolla",
        required: false,
    })
    @IsOptional()
    @IsString()
    name?: string;

    @ApiProperty({
        example: "Toyota",
        required: false,
    })
    @IsOptional()
    @IsString()
    make?: string;

    @ApiProperty({
        example: "Corolla",
        required: false,
    })
    @IsOptional()
    @IsString()
    model?: string;

    @ApiProperty({
        example: 2022,
        required: false,
    })
    @IsOptional()
    @IsInt()
    year?: number;

    @ApiProperty({
        example: "Black",
        required: false,
    })
    @IsOptional()
    @IsString()
    color?: string;

    @ApiProperty({
        example: "Petrol",
        required: false,
    })
    @IsOptional()
    @IsString()
    fuelType?: string;

    // 👇 important
    @ApiProperty({
        example: 123,
        required: false,
    })
    @IsOptional()
    @IsNumber()
    userId?: number;
}