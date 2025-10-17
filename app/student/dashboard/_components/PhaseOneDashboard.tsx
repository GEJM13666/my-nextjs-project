import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Application, Document, User, DocumentType } from "@prisma/client";
import Link from "next/link";
import prisma from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import fs from 'fs/promises';
import path from 'path';
import { getSession } from "@/lib/session";

type ApplicationWithDocumentsAndUser = Application & { documents: Document[], user: User };

interface PhaseOneDashboardProps {
    application: ApplicationWithDocumentsAndUser;
}

export function PhaseOneDashboard({ application }: PhaseOneDashboardProps) {

    // Server action to handle the actual file upload
    async function handleFileUpload(formData: FormData) {
        'use server';

        const session = await getSession();
        if (!session || session.role !== 'STUDENT') {
            console.error('Unauthorized.');
            return;
        }

        if (!application || !session) return;

        const examFile = formData.get('exam-confirmation') as File;
        const paymentSlip = formData.get('payment-slip') as File;

        if (!examFile || examFile.size === 0 || !paymentSlip || paymentSlip.size === 0) {
            console.error('ไม่พบไฟล์อย่างน้อยหนึ่งไฟล์');
            return;
        }

        // Create a unique directory for the user inside the public folder
        const uploadDir = path.join(process.cwd(), 'public', 'uploads', session.userId);
        await fs.mkdir(uploadDir, { recursive: true });

        try {
            // Process and save Exam Confirmation file
            const examFileBuffer = Buffer.from(await examFile.arrayBuffer());
            const examFileName = `${Date.now()}-${examFile.name}`; // Add timestamp to avoid name conflicts
            await fs.writeFile(path.join(uploadDir, examFileName), examFileBuffer);

            // Process and save Payment Slip file
            const paymentSlipBuffer = Buffer.from(await paymentSlip.arrayBuffer());
            const paymentSlipName = `${Date.now()}-${paymentSlip.name}`;
            await fs.writeFile(path.join(uploadDir, paymentSlipName), paymentSlipBuffer);

            // Update database, creating or updating documents
            await prisma.$transaction([
                // Upsert Exam Confirmation
                prisma.document.upsert({
                    where: { applicationId_documentType: { applicationId: application.id, documentType: DocumentType.EXAM_CONFIRMATION } },
                    update: { fileName: examFileName, fileUrl: `/uploads/${session.userId}/${examFileName}` },
                    create: {
                        applicationId: application.id,
                        fileName: examFileName,
                        fileUrl: `/uploads/${session.userId}/${examFileName}`,
                        documentType: DocumentType.EXAM_CONFIRMATION,
                    },
                }),
                // Upsert Payment Slip
                prisma.document.upsert({
                    where: { applicationId_documentType: { applicationId: application.id, documentType: DocumentType.PAYMENT_SLIP } },
                    update: { fileName: paymentSlipName, fileUrl: `/uploads/${session.userId}/${paymentSlipName}` },
                    create: {
                        applicationId: application.id,
                        fileName: paymentSlipName,
                        fileUrl: `/uploads/${session.userId}/${paymentSlipName}`,
                        documentType: DocumentType.PAYMENT_SLIP,
                    },
                }),
            ]);
            
            console.log('อัปโหลดไฟล์และอัปเดตฐานข้อมูลสำเร็จ!');

        } catch (error) {
            console.error('เกิดข้อผิดพลาดในการอัปโหลดไฟล์:', error);
            return;
        }

        // Refresh the page data
        revalidatePath('/student/dashboard');
    }

    return (
        <>
            <header className="max-w-4xl mx-auto flex justify-between items-center mb-8">
                <h1 className="text-2xl font-bold text-gray-800">แดชบอร์ดนักเรียน</h1>
                 <form action="/api/auth/logout" method="post">
                    <Button type="submit" variant="outline">
                        ออกจากระบบ
                    </Button>
                </form>
            </header>
            <main className="max-w-4xl mx-auto space-y-8">
                <Card>
                    <CardHeader>
                        <CardTitle>สถานะการสมัคร: เฟส 1 (การสอบ)</CardTitle>
                        <CardDescription>
                            สถานะการสมัครปัจจุบันของคุณคือ: <span className="font-semibold text-blue-600">{application.status.replace(/_/g, ' ')}</span>
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        {application.examRoom && application.seatNumber ? (
                            <div className="mt-4 p-4 bg-green-500/10 border border-green-200 rounded-lg">
                            <h3 className="font-semibold text-green-800">คุณมีสิทธิ์สอบ!</h3>
                            <p className="text-sm text-green-700 mt-1">ห้องสอบ: {application.examRoom}</p>
                            <p className="text-sm text-green-700">เลขที่นั่งสอบ: {application.seatNumber}</p>
                        </div>
                    ) : (
                         <p className="text-sm text-gray-600">โปรดอัปโหลดเอกสารของคุณเพื่อดำเนินการต่อ รายละเอียดการสอบของคุณจะปรากฏที่นี่เมื่อได้รับการอนุมัติ</p>
                    )}
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader>
                        <CardTitle>การส่งเอกสาร (เฟส 1)</CardTitle>
                        <CardDescription>
                           โปรดอัปโหลดเอกสารที่จำเป็นสำหรับเฟสการสอบ การอัปโหลดซ้ำจะแทนที่ไฟล์เดิม
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        <form action={handleFileUpload} className="space-y-6">
                            <div className="space-y-2">
                                <Label htmlFor="exam-confirmation">1. เอกสารยืนยันสิทธิ์สอบ (PDF, JPG, PNG)</Label>
                                <Input id="exam-confirmation" name="exam-confirmation" type="file" required />
                            </div>
                             <div className="space-y-2">
                                <Label htmlFor="payment-slip">2. สลิปชำระเงิน (PDF, JPG, PNG)</Label>
                                <Input id="payment-slip" name="payment-slip" type="file" required />
                            </div>
                            <Button type="submit" className="w-full">อัปโหลดเอกสาร</Button>
                        </form>
                    </CardContent>
                </Card>
                 <Card>
                    <CardHeader>
                        <CardTitle>เอกสารที่อัปโหลด</CardTitle>
                    </CardHeader>
                    <CardContent>
                        {application.documents.length > 0 ? (
                            <ul className="list-disc pl-5 space-y-2 text-sm">
                                {application.documents.filter(d => d.documentType === DocumentType.EXAM_CONFIRMATION || d.documentType === DocumentType.PAYMENT_SLIP).map(doc => (
                                    <li key={doc.id}>
                                        <Link href={doc.fileUrl} target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline">
                                            {doc.fileName}
                                        </Link>
                                        <span className="text-gray-500 ml-2">({doc.documentType.replace(/_/g, ' ')})</span>
                                    </li>
                                ))}
                            </ul>
                        ) : (
                            <p className="text-sm text-gray-500">ยังไม่มีเอกสารอัปโหลดสำหรับเฟส 1</p>
                        )}
                    </CardContent>
                </Card>
            </main>
        </>
    );
}
