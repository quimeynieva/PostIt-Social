import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Post, PostDocument } from '../posts/schemas/post.schema';
import { Comment, CommentDocument } from '../posts/schemas/comment.schema';
import { User, UserDocument } from '../users/schemas/user.schema';

@Injectable()
export class StatsService {
  constructor(
    @InjectModel(Post.name) private readonly postModel: Model<PostDocument>,
    @InjectModel(Comment.name)
    private readonly commentModel: Model<CommentDocument>,
    @InjectModel(User.name) private readonly userModel: Model<UserDocument>,
  ) {}

  private buildDateFilter(startDate?: string, endDate?: string): any {
    const filter: any = {};
    if (startDate || endDate) {
      filter.createdAt = {};
      if (startDate) {
        const start = new Date(startDate);
        start.setUTCHours(0, 0, 0, 0);
        filter.createdAt.$gte = start;
      }
      if (endDate) {
        const end = new Date(endDate);
        end.setUTCHours(23, 59, 59, 999);
        filter.createdAt.$lte = end;
      }
    }
    return filter;
  }

  async getPostsByUser(startDate?: string, endDate?: string) {
    const dateFilter = this.buildDateFilter(startDate, endDate);
    const matchStage: any = { isDeleted: false, ...dateFilter };

    return await this.postModel.aggregate([
      { $match: matchStage },
      {
        $group: {
          _id: '$author',
          count: { $sum: 1 },
        },
      },
      {
        $lookup: {
          from: 'users',
          localField: '_id',
          foreignField: '_id',
          as: 'author',
        },
      },
      { $unwind: { path: '$author', preserveNullAndEmptyArrays: true } },
      {
        $project: {
          _id: 1,
          count: 1,
          userId: '$_id',
          username: { $ifNull: ['$author.username', 'Usuario'] },
          fullName: {
            $trim: {
              input: {
                $concat: [
                  { $ifNull: ['$author.firstName', ''] },
                  ' ',
                  { $ifNull: ['$author.lastName', ''] },
                ],
              },
            },
          },
        },
      },
      { $sort: { count: -1 } },
    ]);
  }

  async getCommentsByDate(startDate?: string, endDate?: string) {
    const dateFilter = this.buildDateFilter(startDate, endDate);
    const matchStage: any = { isDeleted: false, ...dateFilter };

    return await this.commentModel.aggregate([
      { $match: matchStage },
      {
        $lookup: {
          from: 'posts',
          localField: 'post',
          foreignField: '_id',
          as: 'postDoc',
        },
      },
      { $unwind: '$postDoc' },
      { $match: { 'postDoc.isDeleted': false } },
      {
        $group: {
          _id: {
            $dateToString: {
              format: '%Y-%m-%d',
              date: '$createdAt',
            },
          },
          count: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
      {
        $project: {
          date: '$_id',
          count: 1,
          _id: 0,
        },
      },
    ]);
  }

  async getCommentsByPost(startDate?: string, endDate?: string) {
    const dateFilter = this.buildDateFilter(startDate, endDate);
    const matchStage: any = { isDeleted: false, ...dateFilter };

    return await this.commentModel.aggregate([
      { $match: matchStage },
      {
        $group: {
          _id: '$post',
          count: { $sum: 1 },
        },
      },
      {
        $lookup: {
          from: 'posts',
          localField: '_id',
          foreignField: '_id',
          as: 'post',
        },
      },
      { $unwind: '$post' },
      { $match: { 'post.isDeleted': false } },
      {
        $project: {
          _id: 1,
          count: 1,
          postId: '$_id',
          postTitle: { $ifNull: ['$post.title', 'Publicación sin título'] },
        },
      },
      { $sort: { count: -1 } },
      { $limit: 10 },
    ]);
  }
}
