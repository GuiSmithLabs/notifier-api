import { Module } from '@nestjs/common';
import { SmtpConfigurationService } from './smtp-configuration.service.js';
import { SmtpConfigurationController } from './smtp-configuration.controller.js';
import { EncryptionService } from '../../common/services/encryption.service.js';

@Module({
  controllers: [SmtpConfigurationController],
  providers: [SmtpConfigurationService, EncryptionService],
})
export class SmtpConfigurationModule {}
