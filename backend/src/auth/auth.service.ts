import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { UsersService } from '../users/users.service';

@Injectable()
export class AuthService {
  constructor(
    private readonly usersService: UsersService,
    private readonly jwtService: JwtService,
  ) {}

async validateUser(email: string, password: string) {
  console.log('=== DEBUGGING LOGIN ===');
  console.log('1. Trying to log in with email:', email);

  const user = await this.usersService.findByEmail(email);
  
  if (!user) {
    console.log('❌ FAIL: No user found with this email in the DB!');
    throw new UnauthorizedException('Kredencialet janë të gabuara');
  }

  console.log('2. User found successfully!');
  console.log('3. Is user active (isActive)?:', user.isActive);
  console.log('4. Password you typed:', password);
  console.log('5. Password stored in DB:', user.password);

  if (!user.isActive) {
    console.log('❌ FAIL: User is found, but isActive is false/0!');
    throw new UnauthorizedException('Kredencialet janë të gabuara');
  }

  const valid = await bcrypt.compare(password, user.password);
  console.log('6. Does Bcrypt match?:', valid);

  if (!valid) {
    console.log('❌ FAIL: Password does not match the hash!');
    throw new UnauthorizedException('Kredencialet janë të gabuara');
  }

  console.log('✅ SUCCESS: Everything matches!');
  return user;
}

  async login(user: any) {
    const payload = { sub: user.id, email: user.email, role: user.role, name: user.name };
    return {
      access_token: this.jwtService.sign(payload),
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    };
  }

  async getProfile(userId: number) {
    return this.usersService.findOne(userId);
  }
}
