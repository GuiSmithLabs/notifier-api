import { ApiProperty } from "@nestjs/swagger"
import { IsEmail, IsNotEmpty, IsString } from "class-validator"

export class LoginDTO {
    @ApiProperty({ description: 'User e-mail' })
    @IsEmail()
    @IsNotEmpty()
    email: string

    @ApiProperty({ description: 'User password' })
    @IsString()
    @IsNotEmpty()
    password: string
}

export class LoginResponseDTO {
    @ApiProperty({ description: 'authentication bearer token '})
    token: string
}

export class MeResponseDTO {
    @ApiProperty({ format: 'uuid' }) id: string
    @ApiProperty() name: string
    @ApiProperty() email: string
    @ApiProperty({ description: 'Interface language' }) language: string
}
