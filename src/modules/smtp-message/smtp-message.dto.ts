import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import { Type } from "class-transformer";
import {
  IsDate,
  IsEmail,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
} from "class-validator";
import { PaginationQueryDto } from "../../common/dtos/pagination.dto.js";
import { SmtpMessageStatus } from "../../generated/prisma/enums.js";

const PROJECT_ID_DESCRIPTION =
  "Required with an admin JWT. With a project token it is taken from the token and, if sent, must match it";

export class CreateSmtpMessageDto {
  @ApiPropertyOptional({ description: PROJECT_ID_DESCRIPTION, format: "uuid" })
  @IsOptional()
  @IsUUID()
  projectId?: string;

  @ApiProperty({
    description: "ID of the SMTP configuration used to send the message",
    format: "uuid",
  })
  @IsUUID()
  configurationId: string;

  @ApiProperty({ description: "recipient e-mail address" })
  @IsEmail()
  recipient: string;

  @ApiProperty({ description: "subject of the message" })
  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  subject: string;

  @ApiProperty({ description: "rendered HTML content of the message" })
  @IsString()
  @IsNotEmpty()
  html: string;

  @ApiPropertyOptional({
    format: "date-time",
    description: "when the message should be sent",
  })
  @IsOptional()
  @Type(() => Date)
  @IsDate()
  scheduledAt?: Date;
}

export class SmtpMessageQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ description: PROJECT_ID_DESCRIPTION, format: "uuid" })
  @IsOptional()
  @IsUUID()
  projectId?: string;
}

export class SmtpMessageItemListDTO {
  @ApiProperty({ format: "uuid" }) id: string;
  @ApiProperty({ format: "uuid" }) configurationId: string;
  @ApiProperty({ enum: SmtpMessageStatus }) status: SmtpMessageStatus;
  @ApiProperty() recipient: string;
  @ApiProperty() subject: string;
  @ApiProperty({ description: "HTML compiled from the template" }) html: string;
  @ApiProperty({ format: "date-time" }) createdAt: Date;
  @ApiProperty({ format: "date-time", nullable: true, type: Date }) scheduledAt: Date | null;
  @ApiProperty({ format: "date-time", nullable: true, type: Date }) startedProcessingAt: Date | null;
}

export class SmtpMessageAttemptItemListDTO {
  @ApiProperty({ format: "uuid" }) id: string;
  @ApiProperty({ format: "uuid" }) messageId: string;
  @ApiProperty({ format: "date-time" }) createdAt: Date;
  @ApiProperty() success: boolean;
  @ApiProperty({ type: String, nullable: true }) error: string | null;
}
