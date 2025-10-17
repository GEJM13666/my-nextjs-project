'use server';

import prisma from "@/lib/prisma";
import { getSession } from "@/lib/session";
import { revalidatePath } from "next/cache";
import fs from 'fs/promises';
import path from 'path';
import { Application, Document, DocumentType, ApplicationStatus } from "@prisma/client";

// Define a type for the form state for type safety
interface PhaseTwoFormState {
    success: boolean;
    message: string;
}

// Helper function to handle file upload and DB update
async function uploadAndSaveDocument(
    file: File, 
    application: Application, 
    userId: string, 
    documentType: DocumentType
): Promise<Omit<Document, 'id' | 'applicationId' | 'uploadedAt' | 'verificationStatus' | 'rejectionReason'>> {
    if (!file || file.size === 0) {
        throw new Error(`File for ${documentType} is missing.`);
    }

    const uploadDir = path.join(process.cwd(), 'public', 'uploads', userId);
    await fs.mkdir(uploadDir, { recursive: true });

    const fileBuffer = Buffer.from(await file.arrayBuffer());
    const fileName = `${Date.now()}-${file.name}`;
    await fs.writeFile(path.join(uploadDir, fileName), fileBuffer);

    const fileUrl = `/uploads/${userId}/${fileName}`;
    
    // Upsert the document record in the database
    await prisma.document.upsert({
        where: { applicationId_documentType: { applicationId: application.id, documentType } },
        update: { fileName, fileUrl, verificationStatus: 'PENDING' }, // Reset verification status on re-upload
        create: {
            applicationId: application.id,
            fileName,
            fileUrl,
            documentType,
            verificationStatus: 'PENDING',
        },
    });

    return { fileName, fileUrl, documentType };
}


export async function submitPhaseTwoDocuments(prevState: PhaseTwoFormState, formData: FormData): Promise<PhaseTwoFormState> {
    const session = await getSession();
    if (!session || session.role !== 'STUDENT') {
        return { success: false, message: 'ไม่ได้รับอนุญาต' };
    }

    const application = await prisma.application.findUnique({
        where: { userId: session.userId },
    });

    if (!application || application.phase !== 'PHASE_TWO_ENROLLMENT') {
        return { success: false, message: 'สถานะการสมัครไม่ถูกต้อง' };
    }

    const intent = formData.get('intent') as 'VERIFY' | 'WAIVE';
    
    const confirmationOfRights = formData.get('confirmation-letter') as File;
    const enrollmentForm = formData.get('registration-form') as File;
    const transcript = formData.get('agreement-form') as File; // Renamed for clarity
    const photo = formData.get('other-doc') as File; // Renamed for clarity

    try {
        // According to the requirement, the confirmation letter is always needed.
        await uploadAndSaveDocument(confirmationOfRights, application, session.userId, DocumentType.CONFIRMATION_OF_RIGHTS);

        if (intent === 'VERIFY') {
            // If verifying, all 4 documents are required
            await uploadAndSaveDocument(enrollmentForm, application, session.userId, DocumentType.ENROLLMENT_FORM);
            await uploadAndSaveDocument(transcript, application, session.userId, DocumentType.TRANSCRIPT);
            await uploadAndSaveDocument(photo, application, session.userId, DocumentType.PHOTO);

            // Update application status to PHASE_TWO_PENDING_DOCUMENTS
            await prisma.application.update({
                where: { id: application.id },
                data: { status: ApplicationStatus.PHASE_TWO_PENDING_DOCUMENTS }
            });
            revalidatePath('/student/dashboard');
            return { success: true, message: 'คุณได้ยืนยันการมอบตัวและส่งเอกสารเพื่อตรวจสอบเรียบร้อยแล้ว!' };
        } 
        
        if (intent === 'WAIVE') {
            // If waiving, only the confirmation letter is needed.
            // Update application status to PHASE_TWO_WAIVED
            await prisma.application.update({
                where: { id: application.id },
                data: { status: ApplicationStatus.PHASE_TWO_WAIVED }
            });
            revalidatePath('/student/dashboard');
            return { success: true, message: 'คุณได้สละสิทธิ์การมอบตัวเรียบร้อยแล้ว' };
        }

        return { success: false, message: 'การดำเนินการไม่ถูกต้อง' };

    } catch (error) {
        const err = error as Error;
        console.error("Phase 2 submission failed:", err);
        return { success: false, message: err.message || 'เกิดข้อผิดพลาดที่ไม่คาดคิด' };
    }
}
