import {
  Controller,
  Get,
  Query,
  UseGuards,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { StatsService } from './stats.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { AdminGuard } from '../auth/guards/admin.guard';

@Controller('stats')
@UseGuards(JwtAuthGuard, AdminGuard)
export class StatsController {
  constructor(private readonly statsService: StatsService) {}

  @Get('posts-by-user')
  @HttpCode(HttpStatus.OK)
  async getPostsByUser(
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
  ) {
    return this.statsService.getPostsByUser(startDate, endDate);
  }

  @Get('comments-by-date')
  @HttpCode(HttpStatus.OK)
  async getCommentsByDate(
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
  ) {
    return this.statsService.getCommentsByDate(startDate, endDate);
  }

  @Get('comments-by-post')
  @HttpCode(HttpStatus.OK)
  async getCommentsByPost(
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
  ) {
    return this.statsService.getCommentsByPost(startDate, endDate);
  }
}
