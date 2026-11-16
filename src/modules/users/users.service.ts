import { Injectable, ConflictException, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { User, UserDocument } from './schemas/user.schema';

@Injectable()
export class UsersService {
  constructor(
    @InjectModel(User.name) private readonly userModel: Model<UserDocument>,
  ) {}

  async create(userData: Partial<User>): Promise<UserDocument> {
    const existingEmail = await this.userModel.findOne({ email: userData.email.toLowerCase() });
    if (existingEmail) {
      throw new ConflictException('El correo electrónico ya está registrado.');
    }

    const existingUsername = await this.userModel.findOne({ username: userData.username.toLowerCase() });
    if (existingUsername) {
      throw new ConflictException('El nombre de usuario ya está en uso.');
    }

    const newUser = new this.userModel(userData);
    return await newUser.save();
  }

  async findByEmailOrUsername(identifier: string): Promise<UserDocument | null> {
    const cleanId = identifier.trim().toLowerCase();
    return await this.userModel.findOne({
      $or: [{ email: cleanId }, { username: cleanId }],
    });
  }

  async findById(id: string): Promise<UserDocument> {
    const user = await this.userModel.findById(id).select('-password');
    if (!user) {
      throw new NotFoundException('Usuario no encontrado.');
    }
    return user;
  }

  async findAll(): Promise<UserDocument[]> {
    return await this.userModel.find().select('-password');
  }
}
