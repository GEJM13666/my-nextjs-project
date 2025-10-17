import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getSession } from '@/lib/session';
import nodemailer from 'nodemailer';

export async function POST(req: NextRequest) {
    const session = await getSession();
    if (!session || session.role !== 'ADMIN') {
        return NextResponse.json({ message: 'ไม่ได้รับอนุญาต' }, { status: 401 });
    }

    try {
        const { studentId, missingDocuments, customMessage } = await req.json();

        if (!studentId || !Array.isArray(missingDocuments)) {
            return NextResponse.json({ message: 'ข้อมูลคำขอไม่ถูกต้อง' }, { status: 400 });
        }

        const student = await prisma.user.findUnique({
            where: { id: studentId },
            select: { email: true, firstName: true, application: { select: { id: true } } }
        });

        if (!student || !student.application) {
            return NextResponse.json({ message: 'ไม่พบนักเรียนหรือใบสมัคร' }, { status: 404 });
        }

        // Update the missingDocuments array in the application
        await prisma.application.update({
            where: { id: student.application.id },
            data: { missingDocuments: { set: missingDocuments } }
        });

        // Configure Nodemailer (replace with your actual email service details)
        const transporter = nodemailer.createTransport({
            host: process.env.EMAIL_SERVER_HOST,
            port: Number(process.env.EMAIL_SERVER_PORT),
            secure: process.env.EMAIL_SERVER_SECURE === 'true', // Use 'true' for 465, 'false' for 587
            auth: {
                user: process.env.EMAIL_SERVER_USER,
                pass: process.env.EMAIL_SERVER_PASSWORD,
            },
        });

        const missingDocsList = missingDocuments.length > 0
            ? `<ul>${missingDocuments.map((doc: string) => `<li>${doc.replace(/_/g, ' ')}</li>`).join('')}</ul>`
            : 'เอกสารที่จำเป็นทั้งหมด';

        const emailContent = `
            <p>เรียนคุณ ${student.firstName},</p>
            <p>นี่คือการแจ้งเตือนเกี่ยวกับสถานะการสมัครมอบตัวเฟส 2 ของคุณ</p>
            ${customMessage ? `<p>${customMessage}</p>` : ''}
            <p>เอกสารต่อไปนี้ขาดหายไปหรือต้องการการตรวจสอบ:</p>
            ${missingDocsList}
            <p>โปรดเข้าสู่ระบบแดชบอร์ดนักเรียนของคุณเพื่ออัปโหลดหรือตรวจสอบเอกสารที่จำเป็น</p>
            <p>ขอขอบคุณ</p>
            <p>ทีมงานฝ่ายรับสมัคร</p>
        `;

        await transporter.sendMail({
            from: process.env.EMAIL_FROM,
            to: student.email,
            subject: 'สำคัญ: เอกสารการมอบตัวเฟส 2 ของคุณต้องการการตรวจสอบ',
            html: emailContent,
        });

        return NextResponse.json({ success: true, message: 'ส่งอีเมลสำเร็จและอัปเดตใบสมัครแล้ว' }, { status: 200 });

    } catch (error) {
        console.error('[SEND_EMAIL_API]', error);
        return NextResponse.json({ message: 'ส่งอีเมลไม่สำเร็จ' }, { status: 500 });
    }
}
