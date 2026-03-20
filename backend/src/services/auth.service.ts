import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export class AuthService {
  async register(data: any) {
    const existingUser = await prisma.user.findUnique({ where: { email: data.email } });
    if (existingUser) {
      throw new Error('Email already in use');
    }

    const hashedPassword = await bcrypt.hash(data.password, 10);
    const user = await prisma.user.create({
      data: { ...data, password: hashedPassword }
    });

    return { id: user.id, email: user.email, name: user.name };
  }

  async login(email: string, pass: string) {
    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) {
      throw new Error('Invalid credentials');
    }

    const isValid = await bcrypt.compare(pass, user.password);
    if (!isValid) {
      throw new Error('Invalid credentials');
    }

    const accessToken = jwt.sign({ userId: user.id }, process.env.JWT_ACCESS_SECRET!, { expiresIn: '15m' });
    const refreshToken = jwt.sign({ userId: user.id }, process.env.JWT_REFRESH_SECRET!, { expiresIn: '7d' });

    // Save refresh token to database
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + 7); // Valid for 7 days

    await prisma.refreshToken.create({
      data: {
        token: refreshToken,
        userId: user.id,
        expiresAt
      }
    });

    return { 
      user: { id: user.id, email: user.email, name: user.name }, 
      accessToken, 
      refreshToken 
    };
  }

  async refresh(oldToken: string) {
    const storedToken = await prisma.refreshToken.findUnique({ where: { token: oldToken } });
    
    if (!storedToken) throw new Error('Invalid refresh token');
    if (new Date() > storedToken.expiresAt) {
      await prisma.refreshToken.delete({ where: { token: oldToken } });
      throw new Error('Refresh token expired, please login again');
    }

    try {
      const payload = jwt.verify(oldToken, process.env.JWT_REFRESH_SECRET!) as { userId: string };
      const accessToken = jwt.sign({ userId: payload.userId }, process.env.JWT_ACCESS_SECRET!, { expiresIn: '15m' });
      return { accessToken };
    } catch (error) {
      throw new Error('Invalid refresh token');
    }
  }

  async logout(token: string) {
    await prisma.refreshToken.delete({ where: { token } }).catch(() => null);
  }
}
