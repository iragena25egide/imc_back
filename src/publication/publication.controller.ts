import { Controller, Get, Post, Body, Patch, Param, Delete, UseInterceptors, UploadedFile } from '@nestjs/common';
import { PublicationService } from './publication.service';
import { FileInterceptor } from '@nestjs/platform-express';
import { memoryStorage } from 'multer';
import { uploadToR2 } from '../utils/r2.upload';

@Controller('publication')
export class PublicationController {
  constructor(private readonly publicationService: PublicationService) {}

  @Patch(':id')
  update(@Param('id') id: string, @Body() body: any) {
    return this.publicationService.update(+id, body);
  }

  @Post('upload')
  @UseInterceptors(FileInterceptor('file', { storage: memoryStorage() }))
  async uploadFile(@UploadedFile() file: Express.Multer.File, @Body('title') title: string) {
    const fileUrl = await uploadToR2(file);
    return this.publicationService.create({
      fileUrl,
      title
    });
  }

  @Get()
  findAll() {
    return this.publicationService.findAll();
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.publicationService.remove(+id);
  }
}
