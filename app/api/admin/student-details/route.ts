import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getSession } from '@/lib/session';

export async function GET(req: NextRequest) {
    // 1. Check for admin session
    const session = await getSession();
    if (!session || session.role !== 'ADMIN') {
        return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
    }

    // 2. Get student ID from URL
    const { searchParams } = new URL(req.url);
    const studentId = searchParams.get('id');

    if (!studentId) {
        return NextResponse.json({ message: 'Student ID is required' }, { status: 400 });
    }

    // 3. Fetch student data from database
    try {
        const student = await prisma.user.findUnique({
            where: { id: studentId, role: 'STUDENT' },
            include: {
                application: {
                    include: {
                        documents: true,
                    }
                }
            },
        });

        if (!student) {
            return NextResponse.json({ message: 'Student not found' }, { status: 404 });
        }

        return NextResponse.json({ student }, { status: 200 });

    } catch (error) {
        console.error('[STUDENT_DETAILS_API]', error);
        return NextResponse.json({ message: 'Internal Server Error' }, { status: 500 });
    }
}
