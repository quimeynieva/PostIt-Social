import {
  Injectable,
  ConflictException,
  NotFoundException,
  BadRequestException,
  OnModuleInit,
  Logger,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import * as bcrypt from 'bcrypt';
import { User, UserDocument } from './schemas/user.schema';
import { CreateUserAdminDto } from './dto/create-user-admin.dto';

@Injectable()
export class UsersService implements OnModuleInit {
  private readonly logger = new Logger(UsersService.name);

  constructor(
    @InjectModel(User.name) private readonly userModel: Model<UserDocument>,
  ) {}

  async onModuleInit(): Promise<void> {
    await this.seedInitialUsers();
  }

  private async seedInitialUsers(): Promise<void> {
    try {
      // 1. Cuenta de Administrador de prueba
      const adminExists = await this.userModel.findOne({
        $or: [{ email: 'admin@postit.com' }, { username: 'admin' }],
      });

      if (!adminExists) {
        const adminPassword = await bcrypt.hash('Admin1234', 10);
        await this.userModel.create({
          firstName: 'Admin',
          lastName: 'PostIt',
          email: 'admin@postit.com',
          username: 'admin',
          password: adminPassword,
          birthdate: '1995-01-01',
          bio: 'Cuenta de administración de PostIt.',
          role: 'administrador',
          isActive: true,
          avatarUrl: '',
        });
        this.logger.log(
          'Cuenta de prueba Administrador (admin@postit.com) creada exitosamente.',
        );
      }

      // 2. Cuenta de Usuario común de prueba
      const userExists = await this.userModel.findOne({
        $or: [{ email: 'usuario@postit.com' }, { username: 'usuario' }],
      });

      if (!userExists) {
        const userPassword = await bcrypt.hash('Usuario1234', 10);
        await this.userModel.create({
          firstName: 'Sofía',
          lastName: 'Pérez',
          email: 'usuario@postit.com',
          username: 'usuario',
          password: userPassword,
          birthdate: '1998-05-15',
          bio: '¡Hola! Me encanta compartir notas en PostIt.',
          role: 'usuario',
          isActive: true,
          avatarUrl: '',
        });
        this.logger.log(
          'Cuenta de prueba Usuario común (usuario@postit.com) creada exitosamente.',
        );
      }
    } catch (error) {
      this.logger.error('Error al verificar/crear cuentas de prueba iniciales:', error);
    }
  }

  async create(userData: Partial<User>): Promise<UserDocument> {
    const existingEmail = await this.userModel.findOne({
      email: userData.email?.toLowerCase(),
    });
    if (existingEmail) {
      throw new ConflictException('El correo electrónico ya está registrado.');
    }

    const existingUsername = await this.userModel.findOne({
      username: userData.username?.toLowerCase(),
    });
    if (existingUsername) {
      throw new ConflictException('El nombre de usuario ya está en uso.');
    }

    const newUser = new this.userModel(userData);
    return await newUser.save();
  }

  async createByAdmin(
    dto: CreateUserAdminDto,
    avatarUrl?: string,
  ): Promise<Partial<User>> {
    const hashedPassword = await bcrypt.hash(dto.password, 10);

    const newUser = await this.create({
      firstName: dto.firstName.trim(),
      lastName: dto.lastName.trim(),
      email: dto.email.trim().toLowerCase(),
      username: dto.username.trim().toLowerCase(),
      password: hashedPassword,
      birthdate: dto.birthdate,
      bio: dto.bio ? dto.bio.trim() : '',
      avatarUrl: avatarUrl || '',
      role: dto.role,
      isActive: true,
    });

    const userObj = newUser.toObject();
    delete userObj.password;
    return userObj;
  }

  async findByEmailOrUsername(identifier: string): Promise<UserDocument | null> {
    const cleanId = identifier.trim().toLowerCase();
    return await this.userModel.findOne({
      $or: [{ email: cleanId }, { username: cleanId }],
    });
  }

  async findById(id: string): Promise<UserDocument> {
    if (!Types.ObjectId.isValid(id)) {
      throw new BadRequestException('Identificador de usuario inválido.');
    }
    const user = await this.userModel.findById(id).select('-password');
    if (!user) {
      throw new NotFoundException('Usuario no encontrado.');
    }
    return user;
  }

  async findAll(): Promise<UserDocument[]> {
    return await this.userModel
      .find()
      .select('-password')
      .sort({ createdAt: -1 });
  }

  async setActiveStatus(id: string, isActive: boolean): Promise<UserDocument> {
    if (!Types.ObjectId.isValid(id)) {
      throw new BadRequestException('Identificador de usuario inválido.');
    }

    const user = await this.userModel
      .findByIdAndUpdate(id, { isActive }, { new: true })
      .select('-password');

    if (!user) {
      throw new NotFoundException('Usuario no encontrado.');
    }

    return user;
  }
}
