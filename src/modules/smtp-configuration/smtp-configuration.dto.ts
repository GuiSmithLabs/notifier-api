import { ApiProperty, PartialType } from "@nestjs/swagger";
import { IsBoolean, IsEmail, IsNotEmpty, IsOptional, IsString, IsUUID, MaxLength } from "class-validator";

export class CreateSmtpConfigurationDTO {
    @ApiProperty({ description: 'ID of the project', format: 'uuid' })
    @IsString()
    @IsNotEmpty()
    projectId: string;

    @ApiProperty({ description: 'name of the SMTP configuration' })
    @IsString()
    @IsNotEmpty()
    @MaxLength(100)
    name: string;
    
    @ApiProperty({ description: 'reason for the SMTP configuration' })
    @IsString()
    @IsNotEmpty()
    description: string;

    @ApiProperty({ description: 'name that appears for who receives the e-mail'})
    @IsString()
    @IsNotEmpty()
    fromName: string;

    @ApiProperty({ description: 'name that appears for who receives the e-mail'})
    @IsString()
    @IsNotEmpty()
    @IsEmail()
    fromEmail: string;

    @ApiProperty({ description: 'host provider of the SMTP configuration' })
    @IsString()
    @IsNotEmpty()
    host: string;

    @ApiProperty({ description: 'port of the SMTP configuration' })
    @IsString()
    @IsNotEmpty()
    port: string;

    @ApiProperty({ description: 'username of the SMTP configuration' })
    @IsString()
    @IsNotEmpty()
    username: string;

    @ApiProperty({ description: 'password of the SMTP configuration' })
    @IsString()
    @IsNotEmpty()
    password: string;

}

export class UpdateSmtpConfigurationDto extends PartialType(CreateSmtpConfigurationDTO, { skipNullProperties: false }) {
    @ApiProperty()
    @IsBoolean()
    @IsOptional()
    active?: boolean;
}

export class SmtpConfigurationListItemDTO {
    @ApiProperty({ format: 'uuid' }) id: string;
    @ApiProperty() name: string;
    @ApiProperty() fromName: string;
    @ApiProperty() fromEmail: string;
    @ApiProperty() active: boolean;
    @ApiProperty({ format: 'uuid' }) projectId: string;
    @ApiProperty() description: string;
    @ApiProperty() host: string;
    @ApiProperty() port: string;
    @ApiProperty() username: string;
    @ApiProperty({ format: 'date-time' }) createdAt: Date;
    @ApiProperty({ format: 'date-time' }) updatedAt: Date;
}

export class SmtpConfigurationTestListItemDTO {
    @ApiProperty({ format: 'uuid' }) id: string;
    @ApiProperty({ format: 'uuid' }) smtpConfigurationId: string;
    @ApiProperty() success: boolean;
    @ApiProperty() createdAt: Date;
    @ApiProperty({ type: String }) error: string | null;
}