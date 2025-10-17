'use server';

import prisma from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import ExcelJS from 'exceljs';
import { ApplicationStatus, EnrollmentType, DocumentVerificationStatus, ApplicationPhase } from "@prisma/client";

// --- EXPORT ACTION (General) ---
export async function exportStudentData() {
    try {
        const students = await prisma.user.findMany({
            where: { role: 'STUDENT' },
            include: { application: true },
            orderBy: { createdAt: 'desc' }
        });

        const workbook = new ExcelJS.Workbook();
        const worksheet = workbook.addWorksheet('Students');

        // Define columns
        worksheet.columns = [
            { header: 'National ID', key: 'nationalId', width: 20 },
            { header: 'Prefix', key: 'prefix', width: 10 },
            { header: 'First Name', key: 'firstName', width: 20 },
            { header: 'Last Name', key: 'lastName', width: 20 },
            { header: 'Email', key: 'email', width: 30 },
            { header: 'School', key: 'schoolName', width: 30 },
            { header: 'Province', key: 'schoolProvince', width: 20 },
            { header: 'Status', key: 'status', width: 20 },
            { header: 'Exam Room', key: 'examRoom', width: 15 },
            { header: 'Seat Number', key: 'seatNumber', width: 15 },
        ];
        
        // Add data rows
        students.forEach(student => {
            worksheet.addRow({
                nationalId: student.nationalId,
                prefix: student.prefix,
                firstName: student.firstName,
                lastName: student.lastName,
                email: student.email,
                schoolName: student.schoolName,
                schoolProvince: student.schoolProvince,
                status: student.application?.status,
                examRoom: student.application?.examRoom,
                seatNumber: student.application?.seatNumber
            });
        });
        
        const buffer = await workbook.xlsx.writeBuffer();
        
        // Return file data as a base64 string for the client to handle
        return {
            success: true,
            file: {
                content: Buffer.from(buffer).toString('base64'),
                type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
                name: `student-export-${new Date().toISOString().split('T')[0]}.xlsx`
            }
        };

    } catch (error) {
        console.error("Export failed:", error);
        return { success: false, message: 'ส่งออกข้อมูลไม่สำเร็จ' };
    }
}

// --- IMPORT ACTION (General) ---
interface StudentUpdateData {
    nationalId: string;
    status?: ApplicationStatus;
    examRoom?: string;
    seatNumber?: string;
}

interface ImportStudentFormState {
    success: boolean;
    message: string;
}

export async function importStudentData(prevState: ImportStudentFormState, formData: FormData): Promise<ImportStudentFormState> {
    const file = formData.get('excel-file') as File;
    if (!file) {
        return { success: false, message: 'ไม่ได้อัปโหลดไฟล์' };
    }

    try {
        const fileBytes = await file.arrayBuffer();
        const buffer = Buffer.from(fileBytes);

        const workbook = new ExcelJS.Workbook();
        
        // This is a deliberate workaround for a stubborn type inference issue in this specific
        // Next.js Server Action + Docker environment. The linter rule is disabled for this line only.
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        await workbook.xlsx.load(buffer as any);

        const worksheet = workbook.getWorksheet(1);
        if (!worksheet) {
            return { success: false, message: 'ไม่พบเวิร์กชีตในไฟล์' };
        }

        const updates: StudentUpdateData[] = [];
        // Iterate over all rows that have values in a worksheet
        worksheet.eachRow({ includeEmpty: false }, (row, rowNumber) => {
            // Skip header row
            if (rowNumber === 1) return;

            // Assuming the columns are in the same order as the export
            const nationalId = String(row.getCell(1).value);
            const status = row.getCell(8).value as ApplicationStatus;
            const examRoom = String(row.getCell(9).value || '');
            const seatNumber = String(row.getCell(10).value || '');

            if (nationalId && nationalId.length === 13) {
                 updates.push({ nationalId, status, examRoom, seatNumber });
            }
        });
        
        // Perform database updates in a transaction
        const transactionPromises = updates.map(update =>
            prisma.user.update({
                where: { nationalId: update.nationalId },
                data: {
                    application: {
                        update: {
                            status: update.status,
                            examRoom: update.examRoom,
                            seatNumber: update.seatNumber
                        }
                    }
                }
            })
        );
        
        await prisma.$transaction(transactionPromises);

        revalidatePath('/admin/dashboard');
        revalidatePath('/admin/students'); // Revalidate students page as well
        return { success: true, message: `อัปเดต ${updates.length} รายการสำเร็จ` };

    } catch (error) {
        console.error("Import failed:", error);
        return { success: false, message: 'ประมวลผลไฟล์ที่นำเข้าไม่สำเร็จ' };
    }
}


// Define a type for the form state for type safety
interface ImportFinalistsFormState {
    success: boolean;
    message: string;
}

// --- NEW ACTION: IMPORT FINALISTS FOR PHASE 2 ---
export async function importFinalists(prevState: ImportFinalistsFormState, formData: FormData): Promise<ImportFinalistsFormState> {
    const file = formData.get('finalists-file') as File;
    if (!file) {
        return { success: false, message: 'ไม่ได้อัปโหลดไฟล์' };
    }

    try {
        const fileBytes = await file.arrayBuffer();
        const buffer = Buffer.from(fileBytes);

        const workbook = new ExcelJS.Workbook();
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        await workbook.xlsx.load(buffer as any);

        const worksheet = workbook.getWorksheet(1);
        if (!worksheet) {
            return { success: false, message: 'ไม่พบเวิร์กชีตในไฟล์' };
        }

        const updates: { nationalId: string; enrollmentType: EnrollmentType }[] = [];
        worksheet.eachRow({ includeEmpty: false }, (row, rowNumber) => {
            if (rowNumber === 1) return; // Skip header

            const nationalId = String(row.getCell(1).value); // Assuming National ID is in the first column
            const enrollmentTypeRaw = String(row.getCell(2).value).trim(); // Assuming Enrollment Type is in the second column

            let enrollmentType: EnrollmentType | undefined;
            if (enrollmentTypeRaw === 'ตัวจริง') {
                enrollmentType = EnrollmentType.MAIN_ROUND;
            } else if (enrollmentTypeRaw === 'สำรอง') {
                enrollmentType = EnrollmentType.RESERVE_ROUND;
            }

            if (nationalId && nationalId.length === 13 && enrollmentType) {
                updates.push({ nationalId, enrollmentType });
            }
        });

        if (updates.length === 0) {
            return { success: false, message: 'ไม่พบเลขประจำตัวประชาชนหรือประเภทการมอบตัวที่ถูกต้องในไฟล์' };
        }

        const transactionPromises = updates.map(update =>
            prisma.user.update({
                where: { nationalId: update.nationalId },
                data: {
                    application: {
                        update: {
                            phase: 'PHASE_TWO_ENROLLMENT',
                            status: ApplicationStatus.PHASE_TWO_ELIGIBLE, // Set initial status for Phase 2
                            enrollmentType: update.enrollmentType,
                        }
                    }
                }
            })
        );
        
        await prisma.$transaction(transactionPromises);

        revalidatePath('/admin/dashboard');
        revalidatePath('/admin/students'); // Revalidate students page as well
        return { success: true, message: `อัปเดตนักเรียน ${updates.length} คนสำหรับเฟส 2 สำเร็จ` };

    } catch (error) {
        console.error("Finalists import failed:", error);
        return { success: false, message: 'ประมวลผลไฟล์ผู้ผ่านเข้ารอบไม่สำเร็จ' };
    }
}

export async function updateDocumentVerificationStatus(documentId: string, status: DocumentVerificationStatus, rejectionReason?: string) {
    try {
        await prisma.document.update({
            where: { id: documentId },
            data: {
                verificationStatus: status,
                rejectionReason: status === DocumentVerificationStatus.REJECTED ? rejectionReason : null,
            },
        });
        revalidatePath('/admin/students');
        return { success: true, message: 'สถานะการตรวจสอบเอกสารอัปเดตสำเร็จ' };
    } catch (error) {
        console.error("Update document verification status failed:", error);
        return { success: false, message: 'อัปเดตสถานะการตรวจสอบเอกสารไม่สำเร็จ' };
    }
}

// --- NEW ACTION: EXPORT STUDENTS BY PHASE ---
interface ExportStudentsByPhaseResult {
    success: boolean;
    message?: string;
    file?: {
        content: string; // base64 encoded Excel file
        type: string;
        name: string;
    };
}

export async function exportStudentsByPhase(phase: ApplicationPhase): Promise<ExportStudentsByPhaseResult> {
    try {
        const students = await prisma.user.findMany({
            where: { 
                role: 'STUDENT',
                application: {
                    phase: phase
                }
            },
            include: { application: true },
            orderBy: { createdAt: 'desc' }
        });

        const workbook = new ExcelJS.Workbook();
        const worksheet = workbook.addWorksheet(`Students_Phase_${phase}`);

        // Define columns based on the phase
        if (phase === ApplicationPhase.PHASE_ONE_EXAM) {
            worksheet.columns = [
                { header: 'National ID', key: 'nationalId', width: 20 },
                { header: 'Prefix', key: 'prefix', width: 10 },
                { header: 'First Name', key: 'firstName', width: 20 },
                { header: 'Last Name', key: 'lastName', width: 20 },
                { header: 'Status', key: 'status', width: 20 },
                { header: 'Exam Room', key: 'examRoom', width: 15 },
                { header: 'Seat Number', key: 'seatNumber', width: 15 },
            ];
        } else if (phase === ApplicationPhase.PHASE_TWO_ENROLLMENT) {
            worksheet.columns = [
                { header: 'National ID', key: 'nationalId', width: 20 },
                { header: 'Prefix', key: 'prefix', width: 10 },
                { header: 'First Name', key: 'firstName', width: 20 },
                { header: 'Last Name', key: 'lastName', width: 20 },
                { header: 'Status', key: 'status', width: 20 },
                { header: 'Enrollment Type', key: 'enrollmentType', width: 20 },
            ];
        } else {
            return { success: false, message: 'เฟสการสมัครไม่ถูกต้องสำหรับการส่งออก' };
        }
        
interface ExportRowData {
    nationalId: string;
    prefix: string;
    firstName: string;
    lastName: string;
    status?: ApplicationStatus;
    examRoom?: string;
    seatNumber?: string;
    enrollmentType?: EnrollmentType;
}

        // Add data rows
        students.forEach(student => {
            const rowData: ExportRowData = {
                nationalId: student.nationalId,
                prefix: student.prefix,
                firstName: student.firstName,
                lastName: student.lastName,
                status: student.application?.status,
            };

            if (phase === ApplicationPhase.PHASE_ONE_EXAM) {
                rowData.examRoom = student.application?.examRoom || undefined;
                rowData.seatNumber = student.application?.seatNumber || undefined;
            } else if (phase === ApplicationPhase.PHASE_TWO_ENROLLMENT) {
                rowData.enrollmentType = student.application?.enrollmentType || undefined;
            }
            worksheet.addRow(rowData);
        });
        
        const buffer = await workbook.xlsx.writeBuffer();
        
        return {
            success: true,
            file: {
                content: Buffer.from(buffer).toString('base64'),
                type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
                name: `students-phase-${phase.toLowerCase()}-export-${new Date().toISOString().split('T')[0]}.xlsx`
            }
        };

    } catch (error) {
        console.error(`Export students for phase ${phase} failed:`, error);
        return { success: false, message: `ส่งออกข้อมูลนักเรียนสำหรับเฟส ${phase} ไม่สำเร็จ` };
    }
}
