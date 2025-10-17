import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import * as bcrypt from 'bcryptjs';
import { z } from 'zod';
import { encrypt } from '@/lib/session';

// Define the schema for input validation
const loginSchema = z.object({
  username: z.string().min(1, 'Username is required'),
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

    const { username, password } = parsed.data;
    const adminEmail = `${username}@admin.local`;

    // 2. Find the admin user in the database
    const admin = await prisma.user.findUnique({
      where: {
        email: adminEmail,
        role: 'ADMIN',
      },
    });

    if (!admin) {
      return NextResponse.json(
        { message: 'Invalid credentials' },
        { status: 401 }
      );
    }

    // 3. Compare the provided password with the stored hash
    const isPasswordValid = await bcrypt.compare(password, admin.password);

    if (!isPasswordValid) {
      return NextResponse.json(
        { message: 'Invalid credentials' },
        { status: 401 }
      );
    }
    
    // 4. Create the session payload
    const expires = new Date(Date.now() + 60 * 60 * 1000); // 1 hour from now
    const session = await encrypt({ 
        userId: admin.id, 
        role: admin.role,
        // The 'expires' property is set inside the encrypt function itself
    });

    // 5. Create a response and set the session cookie on it
    const response = NextResponse.json({ message: 'Login successful' }, { status: 200 });
    response.cookies.set('session', session, { expires, httpOnly: true });

    // Return the response with the cookie
    return response;

  } catch (error) {
    console.error('[ADMIN_LOGIN_API]', error);
    return NextResponse.json(
      { message: 'Internal Server Error' },
      { status: 500 }
    );
  }
}

