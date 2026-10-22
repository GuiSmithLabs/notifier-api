import { ApiProperty, ApiPropertyOptional, PartialType } from "@nestjs/swagger";
import { IsBoolean, ValidateIf } from "class-validator";

export class TokenResponseDto {
    @ApiProperty({ format: 'uuid' }) id: string;

    @ApiProperty() active: boolean;

    @ApiProperty() projectId: string;
    
    @ApiProperty({ format: 'date-time' }) createdAt: Date;
    
    @ApiProperty({ 
        type: Date,
        format: 'date-time',
        nullable: true
    }) lastUsedAt: Date | null;
}

export class TokenUpdateDto {
    @ApiPropertyOptional({ type: 'boolean', default: true })
    @IsBoolean()
    @ValidateIf((_, value) => value !== undefined)
    active: boolean;
}

export class CreatedTokenResponseDto extends TokenResponseDto {
    @ApiProperty({
        description: 'Plain token. Shown only once; store it safely',
        minLength: 43,
        maxLength: 43,
        example: '3a7bd3e2360a3d29eea436fcfb7e44c735d117c42d1'
    }) token: string;
}
