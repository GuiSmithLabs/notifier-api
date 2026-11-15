import { ApiProperty, PartialType } from "@nestjs/swagger";
import { IsEmail, IsNotEmpty, IsString, MaxLength, MinLength } from "class-validator";

export class CreateUserDTO {
    @ApiProperty({ description: 'User name'})
    @IsString()
    @IsNotEmpty()
    @MinLength(2)
    @MaxLength(255)
    name: string

    @ApiProperty({ description: 'User email'})
    @IsString()
    @IsNotEmpty()
    @IsEmail()
    email: string

    @ApiProperty({ description: 'User password' })
    @IsString()
    @IsNotEmpty()
    @MinLength(6)
    password: string
}

export class UpdateUserDTO extends PartialType(CreateUserDTO, { skipNullProperties: false }) {}

export class UserListItemDTO {
    @ApiProperty({ description: 'User ID'})
    id: string
    
    @ApiProperty({ description: 'User active status'})
    active: boolean
    
    @ApiProperty({ description: 'User name'})
    name: string

    @ApiProperty({ description: "User's email" })
    email: string

    @ApiProperty({ description: "User's creation date", format: 'date-time' })
    createdAt: Date

    @ApiProperty({ description: "User's last update date", format: 'date-time' })
    updatedAt: Date

    @ApiProperty({ description: 'User last logged in date', format: 'date-time', type: Date })
    lastLoggedAt: Date | null
}
