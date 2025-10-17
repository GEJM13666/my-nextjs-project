import { ApplicationStatus, DocumentType, DocumentVerificationStatus, EnrollmentType } from "@prisma/client";

export const applicationStatusTranslations: Record<ApplicationStatus, string> = {
    [ApplicationStatus.PENDING_REVIEW]: "รอดำเนินการตรวจสอบ",
    [ApplicationStatus.INCOMPLETE]: "เอกสารไม่ครบ",
    [ApplicationStatus.NOT_PROCESSED]: "ไม่ดำเนินการ",
    [ApplicationStatus.PHASE_TWO_ELIGIBLE]: "ผ่านเข้ารอบ (เฟส 2)",
    [ApplicationStatus.PHASE_TWO_CONFIRMED]: "ยืนยันสิทธิ์ (เฟส 2)",
    [ApplicationStatus.PHASE_TWO_WAIVED]: "สละสิทธิ์ (เฟส 2)",
    [ApplicationStatus.PHASE_TWO_PENDING_DOCUMENTS]: "รอดำเนินการตรวจสอบเอกสาร (เฟส 2)",
    [ApplicationStatus.PHASE_TWO_DOCUMENTS_INCOMPLETE]: "เอกสารไม่สมบูรณ์ (เฟส 2)",
    [ApplicationStatus.PHASE_TWO_WAITING_LIST]: "รอเรียก (เฟส 2)",
};

export const documentTypeTranslations: Record<DocumentType, string> = {
    [DocumentType.EXAM_CONFIRMATION]: "เอกสารยืนยันสิทธิ์สอบ",
    [DocumentType.PAYMENT_SLIP]: "สลิปชำระเงิน",
    [DocumentType.CONFIRMATION_OF_RIGHTS]: "หนังสือยืนยันสิทธิ์",
    [DocumentType.ENROLLMENT_FORM]: "ใบมอบตัว",
    [DocumentType.TRANSCRIPT]: "ใบรับรองผลการเรียน",
    [DocumentType.PHOTO]: "รูปถ่าย",
};

export const documentVerificationStatusTranslations: Record<DocumentVerificationStatus, string> = {
    [DocumentVerificationStatus.PENDING]: "รอดำเนินการ",
    [DocumentVerificationStatus.APPROVED]: "อนุมัติแล้ว",
    [DocumentVerificationStatus.REJECTED]: "ถูกปฏิเสธ",
};

export const enrollmentTypeTranslations: Record<EnrollmentType, string> = {
    [EnrollmentType.MAIN_ROUND]: "ตัวจริง",
    [EnrollmentType.RESERVE_ROUND]: "สำรอง",
};
