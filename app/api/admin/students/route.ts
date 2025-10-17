import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getSession } from '@/lib/session';
import { ApplicationPhase, ApplicationStatus, EnrollmentType, Prisma } from '@prisma/client';

export async function GET(req: NextRequest) {
    const session = await getSession();
    if (!session || session.role !== 'ADMIN') {
        return NextResponse.json({ message: 'ไม่ได้รับอนุญาต' }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const search = searchParams.get('search') || '';
    const phase = searchParams.get('phase') as ApplicationPhase | '' || '';
    const status = searchParams.get('status') as ApplicationStatus | '' || '';
    const enrollmentTypeParam = searchParams.get('enrollmentType');
    const page = Number(searchParams.get('page')) || 1;
    const pageSize = 10; // Number of students per page

    const whereClause: Prisma.UserWhereInput = {
        role: 'STUDENT',
        OR: [
            { firstName: { contains: search, mode: 'insensitive' } },
            { lastName: { contains: search, mode: 'insensitive' } },
            { nationalId: { contains: search, mode: 'insensitive' } },
        ],
        application: {},
    };

    if (phase) {
        (whereClause.application as Prisma.ApplicationWhereInput).phase = phase;
    }
    if (status) {
        (whereClause.application as Prisma.ApplicationWhereInput).status = status;
    }
    if (enrollmentTypeParam && enrollmentTypeParam !== 'NONE_SELECTED') {
        (whereClause.application as Prisma.ApplicationWhereInput).enrollmentType = enrollmentTypeParam as EnrollmentType;
    }

    try {
        const totalStudents = await prisma.user.count({
            where: whereClause,
        });

        const students = await prisma.user.findMany({
            where: whereClause,
            include: {
                application: true,
            },
            orderBy: {
                createdAt: 'desc',
            },
            skip: (page - 1) * pageSize,
            take: pageSize,
        });

        const totalPages = Math.ceil(totalStudents / pageSize);

        return NextResponse.json({ students, totalStudents, totalPages }, { status: 200 });

    } catch (error) {
        console.error('[ADMIN_STUDENTS_API]', error);
        return NextResponse.json({ message: 'เกิดข้อผิดพลาดภายในเซิร์ฟเวอร์' }, { status: 500 });
    }
}
