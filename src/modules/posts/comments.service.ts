import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  BadRequestException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Comment, CommentDocument } from './schemas/comment.schema';
import { Post, PostDocument } from './schemas/post.schema';
import { CreateCommentDto } from './dto/create-comment.dto';
import { UpdateCommentDto } from './dto/update-comment.dto';

@Injectable()
export class CommentsService {
  constructor(
    @InjectModel(Comment.name) private readonly commentModel: Model<CommentDocument>,
    @InjectModel(Post.name) private readonly postModel: Model<PostDocument>,
  ) {}

  async findByPost(postId: string, limitParam?: string, offsetParam?: string, pageParam?: string) {
    if (!Types.ObjectId.isValid(postId)) {
      throw new BadRequestException('Identificador de publicación inválido.');
    }

    const postExists = await this.postModel.findOne({
      _id: new Types.ObjectId(postId),
      isDeleted: false,
    });
    if (!postExists) {
      throw new NotFoundException('Publicación no encontrada.');
    }

    const limit = limitParam ? Math.max(1, parseInt(limitParam, 10)) : 5;
    let offset = 0;

    if (offsetParam !== undefined) {
      offset = Math.max(0, parseInt(offsetParam, 10));
    } else if (pageParam !== undefined) {
      const pageNum = Math.max(1, parseInt(pageParam, 10));
      offset = (pageNum - 1) * limit;
    }

    const filter = { post: new Types.ObjectId(postId), isDeleted: false };
    const total = await this.commentModel.countDocuments(filter);
    const totalPages = Math.ceil(total / limit) || 1;
    const currentPage = Math.floor(offset / limit) + 1;

    // Ordenar con los más recientes primero
    const comments = await this.commentModel
      .find(filter)
      .sort({ createdAt: -1 })
      .skip(offset)
      .limit(limit)
      .populate('author', 'firstName lastName username avatarUrl role')
      .exec();

    const hasMore = offset + comments.length < total;

    return {
      comments,
      total,
      page: currentPage,
      totalPages,
      limit,
      hasMore,
    };
  }

  async create(postId: string, authorId: string, createCommentDto: CreateCommentDto): Promise<CommentDocument> {
    if (!Types.ObjectId.isValid(postId)) {
      throw new BadRequestException('Identificador de publicación inválido.');
    }

    const post = await this.postModel.findOne({
      _id: new Types.ObjectId(postId),
      isDeleted: false,
    });
    if (!post) {
      throw new NotFoundException('Publicación no encontrada.');
    }

    const newComment = new this.commentModel({
      post: new Types.ObjectId(postId),
      author: new Types.ObjectId(authorId),
      content: createCommentDto.content.trim(),
      isEdited: false,
      isDeleted: false,
    });

    const saved = await newComment.save();
    return await saved.populate('author', 'firstName lastName username avatarUrl role');
  }

  async update(commentId: string, authorId: string, updateCommentDto: UpdateCommentDto): Promise<CommentDocument> {
    if (!Types.ObjectId.isValid(commentId)) {
      throw new BadRequestException('Identificador de comentario inválido.');
    }

    const comment = await this.commentModel.findOne({
      _id: new Types.ObjectId(commentId),
      isDeleted: false,
    });

    if (!comment) {
      throw new NotFoundException('Comentario no encontrado.');
    }

    if (comment.author.toString() !== authorId) {
      throw new ForbiddenException('Solo el autor del comentario puede modificarlo.');
    }

    comment.content = updateCommentDto.content.trim();
    comment.isEdited = true;

    const saved = await comment.save();
    return await saved.populate('author', 'firstName lastName username avatarUrl role');
  }
}
