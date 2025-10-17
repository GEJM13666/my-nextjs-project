import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import * as bcrypt from 'bcryptjs';
import { z } from 'zod';
import { encrypt } from '@/lib/session';

// Define the schema for input validation
const loginSchema = z.object({
  email: z.string().email('Invalid email format'),
  password: z.string().min(1, 'Password is required'),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();

    // 1. Validate input
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { message: parsed.error.issues[0].message },
        { status: 400 }
      );
    }

    const { email, password } = parsed.data;

    // 2. Find the student user in the database
    const user = await prisma.user.findUnique({
      where: {
        email: email,
        role: 'STUDENT',
      },
    });

    if (!user) {
      return NextResponse.json(
        { message: 'Invalid credentials or not a student account.' },
        { status: 401 }
      );
    }

    // 3. Compare the provided password with the stored hash
    const isPasswordValid = await bcrypt.compare(password, user.password);

    if (!isPasswordValid) {
      return NextResponse.json(
        { message: 'Invalid credentials.' },
        { status: 401 }
      );
    }
    
    // 4. Create the session
    const expires = new Date(Date.now() + 60 * 60 * 1000); // 1 hour from now
    const session = await encrypt({ 
        userId: user.id, 
        role: user.role,
    });

    // 5. Create a response and set the session cookie on it
    const response = NextResponse.json({ message: 'Login successful' }, { status: 200 });
    response.cookies.set('session', session, { expires, httpOnly: true, path: '/' });

    return response;

  } catch (error) {
    console.error('[STUDENT_LOGIN_API]', error);
    return NextResponse.json(
      { message: 'Internal Server Error' },
      { status: 500 }
    );
  }
}
