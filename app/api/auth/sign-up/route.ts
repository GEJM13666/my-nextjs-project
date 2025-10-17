import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import * as bcrypt from 'bcryptjs';
import { z } from 'zod';

// Zod schema for validation
const signUpSchema = z.object({
  nationalId: z.string().length(13),
  prefix: z.string().min(1),
  firstName: z.string().min(1),
  middleName: z.string().optional(),
  lastName: z.string().min(1),
  birthDate: z.string().min(1), // Assuming YYYY-MM-DD from <input type="date">
  laserCode: z.string().min(1),
  schoolProvince: z.string().min(1),
  schoolName: z.string().min(1),
  email: z.string().email(),
  password: z.string().min(8),
  gpaOverall: z.coerce.number().min(0).max(4),
  gpaMath: z.coerce.number().min(0).max(4),
  gpaScience: z.coerce.number().min(0).max(4),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();

    // 1. Validate input
    const validation = signUpSchema.safeParse(body);
    if (!validation.success) {
      return NextResponse.json({ message: 'Invalid input', errors: validation.error.flatten() }, { status: 400 });
    }

    const { email, nationalId, password, ...restOfData } = validation.data;

    // 2. Check if user already exists
    const existingUser = await prisma.user.findFirst({
      where: { OR: [{ email }, { nationalId }] },
    });

    if (existingUser) {
      const message = existingUser.email === email
        ? 'An account with this email already exists.'
        : 'An account with this National ID already exists.';
      return NextResponse.json({ message }, { status: 409 }); // 409 Conflict
    }

    // 3. Hash the password
    const hashedPassword = await bcrypt.hash(password, 10);

    // 4. Create the new user in the database
    const newUser = await prisma.user.create({
      data: {
        ...restOfData,
        nationalId,
        email,
        password: hashedPassword,
        birthDate: new Date(restOfData.birthDate), // Convert string to Date object
        role: 'STUDENT', // Default role for sign-ups
      },
    });

    // Create the initial application record for the student in Phase One
    await prisma.application.create({
        data: {
            userId: newUser.id,
            phase: 'PHASE_ONE_EXAM',
            status: 'PENDING_REVIEW',
        }
    });

    return NextResponse.json({ message: 'User created successfully', userId: newUser.id }, { status: 201 });

  } catch (error) {
    console.error('[SIGN_UP_API]', error);
    return NextResponse.json({ message: 'Internal Server Error' }, { status: 500 });
  }
}
