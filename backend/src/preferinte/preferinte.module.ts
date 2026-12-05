import { Module } from '@nestjs/common';
import { PreferinteController } from './preferinte.controller';
import { PreferintePubliceController } from './preferinte-publice.controller';
import { PreferinteService } from './preferinte.service';

@Module({
  controllers: [PreferinteController, PreferintePubliceController],
  providers: [PreferinteService],
})
export class PreferinteModule {}
