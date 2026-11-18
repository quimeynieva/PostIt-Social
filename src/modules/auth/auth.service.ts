import {
  Injectable,
  UnauthorizedException,
  ForbiddenException,
  BadRequestException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { UsersService } from '../users/users.service';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';

@Injectable()
export class AuthService {
  constructor(
    private readonly usersService: UsersService,
    private readonly jwtService: JwtService,
  ) {}

  async register(registerDto: RegisterDto, avatarPath?: string) {
    const hashedPassword = await bcrypt.hash(registerDto.password, 10);

    const newUser = await this.usersService.create({
      firstName: registerDto.firstName.trim(),
      lastName: registerDto.lastName.trim(),
      email: registerDto.email.trim().toLowerCase(),
      username: registerDto.username.trim().toLowerCase(),
      password: hashedPassword,
      birthdate: registerDto.birthdate,
      bio: registerDto.bio ? registerDto.bio.trim() : '',
      avatarUrl: avatarPath || '',
      role: registerDto.role === 'administrador' ? 'administrador' : 'usuario',
      isActive: true,
    });

    const userObj = newUser.toObject();
    delete userObj.password;

    const payload = {
      sub: userObj._id.toString(),
      email: userObj.email,
      username: userObj.username,
      role: userObj.role,
    };

    const accessToken = await this.jwtService.signAsync(payload);

    return {
      message: 'Usuario registrado exitosamente.',
      user: userObj,
      accessToken,
    };
  }

  async login(loginDto: LoginDto) {
    const user = await this.usersService.findByEmailOrUsername(loginDto.login);
    if (!user) {
      throw new UnauthorizedException('Credenciales incorrectas.');
    }

    if (!user.isActive) {
      throw new ForbiddenException(
        'Tu cuenta se encuentra deshabilitada. No estás autorizado a ingresar.',
      );
    }

    const isPasswordMatching = await bcrypt.compare(
      loginDto.password,
      user.password,
    );
    if (!isPasswordMatching) {
      throw new UnauthorizedException('Credenciales incorrectas.');
    }

    const userObj = user.toObject();
    delete userObj.password;

    const payload = {
      sub: userObj._id.toString(),
      email: userObj.email,
      username: userObj.username,
      role: userObj.role,
    };

    const accessToken = await this.jwtService.signAsync(payload);

    return {
      message: 'Inicio de sesión exitoso.',
      user: userObj,
      accessToken,
    };
  }

  async authorize(userPayload: any) {
    const user = await this.usersService.findById(userPayload.sub);
    return {
      valid: true,
      user,
    };
  }

  async refresh(userPayload: any) {
    const newPayload = {
      sub: userPayload.sub,
      email: userPayload.email,
      username: userPayload.username,
      role: userPayload.role,
    };
    const accessToken = await this.jwtService.signAsync(newPayload);
    return {
      accessToken,
    };
  }
}
