import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  BadRequestException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Post, PostDocument } from './schemas/post.schema';
import { Comment, CommentDocument } from './schemas/comment.schema';
import { CreatePostDto } from './dto/create-post.dto';
import { QueryPostsDto } from './dto/query-posts.dto';

@Injectable()
export class PostsService {
  constructor(
    @InjectModel(Post.name) private readonly postModel: Model<PostDocument>,
    @InjectModel(Comment.name)
    private readonly commentModel: Model<CommentDocument>,
  ) {}

  async create(
    createPostDto: CreatePostDto,
    authorId: string,
    imageUrl?: string,
  ): Promise<PostDocument> {
    const newPost = new this.postModel({
      title: createPostDto.title.trim(),
      content: createPostDto.content.trim(),
      imageUrl: imageUrl || '',
      author: new Types.ObjectId(authorId),
      likes: [],
      isDeleted: false,
    });

    const saved = await newPost.save();
    return await saved.populate(
      'author',
      'firstName lastName username avatarUrl role',
    );
  }

  async findAll(query: QueryPostsDto) {
    const limit = query.limit ? Math.max(1, parseInt(query.limit, 10)) : 6;
    let offset = 0;

    if (query.offset !== undefined) {
      offset = Math.max(0, parseInt(query.offset, 10));
    } else if (query.page !== undefined) {
      const pageNum = Math.max(1, parseInt(query.page, 10));
      offset = (pageNum - 1) * limit;
    }

    const filter: any = { isDeleted: false };
    if (query.authorId) {
      if (!Types.ObjectId.isValid(query.authorId)) {
        throw new BadRequestException('El ID del autor no es válido.');
      }
      filter.author = new Types.ObjectId(query.authorId);
    }

    const total = await this.postModel.countDocuments(filter);
    const totalPages = Math.ceil(total / limit) || 1;
    const currentPage = Math.floor(offset / limit) + 1;

    let rawPosts: any[] = [];

    if (query.sort === 'likes') {
      rawPosts = await this.postModel.aggregate([
        { $match: filter },
        {
          $addFields: {
            likesCount: { $size: { $ifNull: ['$likes', []] } },
          },
        },
        { $sort: { likesCount: -1, createdAt: -1 } },
        { $skip: offset },
        { $limit: limit },
        {
          $lookup: {
            from: 'users',
            localField: 'author',
            foreignField: '_id',
            as: 'author',
          },
        },
        { $unwind: '$author' },
        {
          $project: {
            title: 1,
            content: 1,
            imageUrl: 1,
            likes: 1,
            likesCount: 1,
            isDeleted: 1,
            createdAt: 1,
            updatedAt: 1,
            'author._id': 1,
            'author.firstName': 1,
            'author.lastName': 1,
            'author.username': 1,
            'author.avatarUrl': 1,
            'author.role': 1,
          },
        },
      ]);
    } else {
      rawPosts = await this.postModel
        .find(filter)
        .sort({ createdAt: -1 })
        .skip(offset)
        .limit(limit)
        .populate('author', 'firstName lastName username avatarUrl role')
        .exec();
    }

    // Calcular comentarios activos para cada publicación
    const postIds = rawPosts.map((p) => p._id);
    const commentCounts = await this.commentModel.aggregate([
      {
        $match: {
          post: { $in: postIds },
          isDeleted: false,
        },
      },
      {
        $group: {
          _id: '$post',
          count: { $sum: 1 },
        },
      },
    ]);

    const countMap: Record<string, number> = {};
    for (const item of commentCounts) {
      countMap[item._id.toString()] = item.count;
    }

    const posts = rawPosts.map((p) => {
      const pObj = typeof p.toObject === 'function' ? p.toObject() : { ...p };
      return {
        ...pObj,
        likesCount:
          pObj.likesCount !== undefined
            ? pObj.likesCount
            : pObj.likes?.length || 0,
        commentsCount: countMap[pObj._id.toString()] || 0,
      };
    });

    return {
      posts,
      total,
      page: currentPage,
      totalPages,
      limit,
    };
  }

  async findLatestByUser(authorId: string): Promise<any[]> {
    if (!Types.ObjectId.isValid(authorId)) {
      throw new BadRequestException('Identificador de usuario inválido.');
    }

    const posts = await this.postModel
      .find({ author: new Types.ObjectId(authorId), isDeleted: false })
      .sort({ createdAt: -1 })
      .limit(3)
      .populate('author', 'firstName lastName username avatarUrl role')
      .exec();

    const postIds = posts.map((p) => p._id);
    const commentCounts = await this.commentModel.aggregate([
      {
        $match: {
          post: { $in: postIds },
          isDeleted: false,
        },
      },
      {
        $group: {
          _id: '$post',
          count: { $sum: 1 },
        },
      },
    ]);

    const countMap: Record<string, number> = {};
    for (const item of commentCounts) {
      countMap[item._id.toString()] = item.count;
    }

    return posts.map((p) => {
      const pObj = p.toObject();
      return {
        ...pObj,
        likesCount: pObj.likes?.length || 0,
        commentsCount: countMap[pObj._id.toString()] || 0,
      };
    });
  }

  async findById(id: string): Promise<any> {
    if (!Types.ObjectId.isValid(id)) {
      throw new BadRequestException('Identificador de publicación inválido.');
    }

    const post = await this.postModel
      .findOne({ _id: new Types.ObjectId(id), isDeleted: false })
      .populate('author', 'firstName lastName username avatarUrl role')
      .exec();

    if (!post) {
      throw new NotFoundException('Publicación no encontrada.');
    }

    const commentsCount = await this.commentModel.countDocuments({
      post: post._id,
      isDeleted: false,
    });

    const postObj = post.toObject();
    return {
      ...postObj,
      likesCount: postObj.likes?.length || 0,
      commentsCount,
    };
  }

  async softDelete(
    id: string,
    userId: string,
    userRole: string,
  ): Promise<{ message: string }> {
    if (!Types.ObjectId.isValid(id)) {
      throw new BadRequestException('Identificador de publicación inválido.');
    }

    const post = await this.postModel.findOne({
      _id: new Types.ObjectId(id),
      isDeleted: false,
    });

    if (!post) {
      throw new NotFoundException('Publicación no encontrada o ya eliminada.');
    }

    const isAuthor = post.author.toString() === userId;
    const isAdmin = userRole === 'administrador';

    if (!isAuthor && !isAdmin) {
      throw new ForbiddenException(
        'No tienes permisos para eliminar esta publicación.',
      );
    }

    post.isDeleted = true;
    await post.save();

    // Baja lógica en cascada: marcar también los comentarios asociados como eliminados
    await this.commentModel.updateMany(
      { post: post._id },
      { $set: { isDeleted: true } },
    );

    return {
      message: 'Publicación eliminada correctamente.',
    };
  }

  async addLike(
    id: string,
    userId: string,
  ): Promise<{ message: string; likesCount: number; isLiked: boolean }> {
    if (!Types.ObjectId.isValid(id)) {
      throw new BadRequestException('Identificador de publicación inválido.');
    }

    const userObjectId = new Types.ObjectId(userId);

    const updated = await this.postModel.findOneAndUpdate(
      { _id: new Types.ObjectId(id), isDeleted: false },
      { $addToSet: { likes: userObjectId } },
      { new: true },
    );

    if (!updated) {
      throw new NotFoundException('Publicación no encontrada.');
    }

    return {
      message: 'Me gusta agregado.',
      likesCount: updated.likes.length,
      isLiked: true,
    };
  }

  async removeLike(
    id: string,
    userId: string,
  ): Promise<{ message: string; likesCount: number; isLiked: boolean }> {
    if (!Types.ObjectId.isValid(id)) {
      throw new BadRequestException('Identificador de publicación inválido.');
    }

    const userObjectId = new Types.ObjectId(userId);

    const updated = await this.postModel.findOneAndUpdate(
      { _id: new Types.ObjectId(id), isDeleted: false },
      { $pull: { likes: userObjectId } },
      { new: true },
    );

    if (!updated) {
      throw new NotFoundException('Publicación no encontrada.');
    }

    return {
      message: 'Me gusta eliminado.',
      likesCount: updated.likes.length,
      isLiked: false,
    };
  }
}
