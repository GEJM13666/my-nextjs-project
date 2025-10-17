'use server';

import prisma from "@/lib/prisma";
import { ApplicationStatus } from "@prisma/client";
import { revalidatePath } from "next/cache";

// Define a type for the form state for type safety
interface UpdateApplicationFormState {
    success: boolean;
    message: string;
}

// This is a dedicated Server Action to handle the form submission
export async function updateApplicationAction(prevState: UpdateApplicationFormState, formData: FormData): Promise<UpdateApplicationFormState> {
    const status = formData.get('status') as ApplicationStatus;
    const examRoom = formData.get('examRoom') as string;
    const seatNumber = formData.get('seatNumber') as string;
    const applicationId = formData.get('applicationId') as string;
    const studentId = formData.get('studentId') as string;

    if (!applicationId || !studentId) {
        return { success: false, message: 'ข้อมูลฟอร์มที่จำเป็นขาดหายไป' };
    }

    try {
        await prisma.application.update({
            where: { id: applicationId },
            data: {
                status,
                examRoom,
                seatNumber
            }
        });
        revalidatePath(`/admin/students?id=${studentId}`);
        revalidatePath(`/admin/dashboard`);
        return { success: true, message: 'อัปเดตสถานะการสมัครสำเร็จ' };
    } catch (error) {
        console.error('Failed to update application:', error);
        return { success: false, message: 'อัปเดตสถานะการสมัครไม่สำเร็จ' };
    }
}
