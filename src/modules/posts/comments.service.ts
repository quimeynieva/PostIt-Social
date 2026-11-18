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
    @InjectModel(Comment.name)
    private readonly commentModel: Model<CommentDocument>,
    @InjectModel(Post.name) private readonly postModel: Model<PostDocument>,
  ) {}

  async findByPost(
    postId: string,
    limitParam?: string,
    offsetParam?: string,
    pageParam?: string,
  ): Promise<any> {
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

    // Paginamos exclusivamente comentarios raíz (parentComment: null)
    const filter = {
      post: new Types.ObjectId(postId),
      isDeleted: false,
      parentComment: null,
    };

    const total = await this.commentModel.countDocuments(filter);
    const totalPages = Math.ceil(total / limit) || 1;
    const currentPage = Math.floor(offset / limit) + 1;

    // Ordenar comentarios raíz con los más recientes primero
    const rootComments = await this.commentModel
      .find(filter)
      .sort({ createdAt: -1 })
      .skip(offset)
      .limit(limit)
      .populate('author', 'firstName lastName username avatarUrl role')
      .lean()
      .exec();

    // Obtener respuestas activas para todos los comentarios raíz cargados
    const rootIds = rootComments.map((c) => c._id);
    const allReplies = await this.commentModel
      .find({
        parentComment: { $in: rootIds },
        isDeleted: false,
      })
      .sort({ createdAt: 1 })
      .populate('author', 'firstName lastName username avatarUrl role')
      .lean()
      .exec();

    const repliesMap: Record<string, any[]> = {};
    for (const reply of allReplies) {
      const pId = reply.parentComment?.toString();
      if (pId) {
        if (!repliesMap[pId]) repliesMap[pId] = [];
        repliesMap[pId].push(reply);
      }
    }

    const commentsWithReplies = rootComments.map((c) => ({
      ...c,
      replies: repliesMap[c._id.toString()] || [],
    }));

    const hasMore = offset + rootComments.length < total;

    return {
      comments: commentsWithReplies,
      total,
      page: currentPage,
      totalPages,
      limit,
      hasMore,
    };
  }

  async create(
    postId: string,
    authorId: string,
    createCommentDto: CreateCommentDto,
  ): Promise<CommentDocument> {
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

    let parentCommentId: Types.ObjectId | null = null;
    if (createCommentDto.parentCommentId) {
      if (!Types.ObjectId.isValid(createCommentDto.parentCommentId)) {
        throw new BadRequestException(
          'Identificador de comentario padre inválido.',
        );
      }

      const parentComment = await this.commentModel.findOne({
        _id: new Types.ObjectId(createCommentDto.parentCommentId),
        post: new Types.ObjectId(postId),
        isDeleted: false,
      });

      if (!parentComment) {
        throw new NotFoundException(
          'El comentario al que intentas responder no existe o fue eliminado.',
        );
      }

      parentCommentId = parentComment._id as Types.ObjectId;
    }

    const newComment = new this.commentModel({
      post: new Types.ObjectId(postId),
      author: new Types.ObjectId(authorId),
      content: createCommentDto.content.trim(),
      parentComment: parentCommentId,
      isEdited: false,
      isDeleted: false,
    });

    const saved = await newComment.save();
    return await saved.populate(
      'author',
      'firstName lastName username avatarUrl role',
    );
  }

  async update(
    commentId: string,
    authorId: string,
    updateCommentDto: UpdateCommentDto,
  ): Promise<CommentDocument> {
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
      throw new ForbiddenException(
        'Solo el autor del comentario puede modificarlo.',
      );
    }

    comment.content = updateCommentDto.content.trim();
    comment.isEdited = true;

    const saved = await comment.save();
    return await saved.populate(
      'author',
      'firstName lastName username avatarUrl role',
    );
  }
}
