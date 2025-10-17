'use client';

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Application, Document, User, ApplicationStatus } from "@prisma/client";
import Link from "next/link";
import { useActionState } from 'react';
import { submitPhaseTwoDocuments } from "../../actions";
import { useEffect } from "react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { AlertCircle, Loader2 } from "lucide-react";
import { useFormStatus } from 'react-dom';

type ApplicationWithDocumentsAndUser = Application & { documents: Document[], user: User };

interface PhaseTwoDashboardProps {
    application: ApplicationWithDocumentsAndUser;
}

const initialState = {
  message: '',
  success: false,
};

function SubmitButtons() {
    const { pending } = useFormStatus();
    return (
        <div className="flex flex-col sm:flex-row gap-4">
            <Button type="submit" name="intent" value="VERIFY" className="flex-1" disabled={pending}>
                {pending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                ยืนยันสิทธิ์
            </Button>
            <Button type="submit" name="intent" value="WAIVE" variant="destructive" className="flex-1" disabled={pending}>
                {pending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                สละสิทธิ์
            </Button>
        </div>
    )
}

export function PhaseTwoDashboard({ application }: PhaseTwoDashboardProps) {
    const [state, formAction] = useActionState(submitPhaseTwoDocuments, initialState);

    useEffect(() => {
        if (state.message) {
            // Here you can use a toast library like sonner or react-hot-toast
            alert(state.message);
        }
    }, [state]);

    // Check if the student has already completed this phase
    const isCompleted = application.status === ApplicationStatus.PHASE_TWO_CONFIRMED || application.status === ApplicationStatus.PHASE_TWO_WAIVED || application.status === ApplicationStatus.PHASE_TWO_PENDING_DOCUMENTS;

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
                        <CardTitle>สถานะการสมัคร: เฟส 2 (การมอบตัว)</CardTitle>
                        <CardDescription>
                            ขอแสดงความยินดีที่ผ่านการสอบ! สถานะการมอบตัวปัจจุบันของคุณคือ: <span className="font-semibold text-green-600">{application.status.replace(/_/g, ' ')}</span>
                        </CardDescription>
                    </CardHeader>
                     <CardContent>
                        {isCompleted ? (
                             <div className="p-4 bg-green-50 border border-green-200 rounded-lg">
                                <h3 className="font-semibold text-green-800">ดำเนินการเสร็จสิ้น</h3>
                                <p className="text-sm text-green-700 mt-1">คุณได้ดำเนินการสำหรับเฟสนี้แล้ว สถานะของคุณคือ: {application.status.replace(/_/g, ' ')}.</p>
                            </div>
                        ) : (
                             <p className="text-sm text-gray-600">โปรดส่งเอกสารที่จำเป็นเพื่อยืนยันหรือสละสิทธิ์การมอบตัวของคุณ</p>
                        )}
                    </CardContent>
                </Card>

                {!isCompleted && (
                    <Card>
                        <CardHeader>
                            <CardTitle>การส่งเอกสาร (เฟส 2)</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <form action={formAction} className="space-y-6">
                                <div className="space-y-2">
                                    <Label htmlFor="confirmation-letter" className="font-semibold">1. หนังสือยืนยันสิทธิ์ (ต้องแนบเสมอ ไม่ว่าจะยืนยันหรือสละสิทธิ์)</Label>
                                    <Input id="confirmation-letter" name="confirmation-letter" type="file" required />
                                </div>
                                <div className="space-y-2">
                                    <Label htmlFor="registration-form">2. ใบมอบตัว (สำหรับผู้ที่ยืนยันสิทธิ์)</Label>
                                    <Input id="registration-form" name="registration-form" type="file" />
                                </div>
                                 <div className="space-y-2">
                                    <Label htmlFor="agreement-form">3. ใบรับรองผลการเรียน (สำหรับผู้ที่ยืนยันสิทธิ์)</Label>
                                    <Input id="agreement-form" name="agreement-form" type="file" />
                                </div>
                                 <div className="space-y-2">
                                    <Label htmlFor="other-doc">4. รูปถ่าย (สำหรับผู้ที่ยืนยันสิทธิ์)</Label>
                                    <Input id="other-doc" name="other-doc" type="file" />
                                </div>

                                {state.message && !state.success && (
                                     <Alert variant="destructive">
                                        <AlertCircle className="h-4 w-4" />
                                        <AlertTitle>การส่งล้มเหลว</AlertTitle>
                                        <AlertDescription>{state.message}</AlertDescription>
                                    </Alert>
                                )}
                                
                                <SubmitButtons />

                            </form>
                        </CardContent>
                    </Card>
                )}

                 <Card>
                    <CardHeader>
                        <CardTitle>เอกสารที่อัปโหลด</CardTitle>
                    </CardHeader>
                    <CardContent>
                        {application.documents.length > 0 ? (
                            <ul className="list-disc pl-5 space-y-2 text-sm">
                                {application.documents.map(doc => (
                                    <li key={doc.id}>
                                        <Link href={doc.fileUrl} target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline">
                                            {doc.fileName}
                                        </Link>
                                        <span className="text-gray-500 ml-2">({doc.documentType.replace(/_/g, ' ')})</span>
                                    </li>
                                ))}
                            </ul>
                        ) : (
                            <p className="text-sm text-gray-500">ยังไม่มีเอกสารอัปโหลด</p>
                        )}
                    </CardContent>
                </Card>
            </main>
        </>
    );
}
