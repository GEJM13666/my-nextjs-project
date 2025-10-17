'use client';

import { useTransition, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { exportStudentData, importStudentData, importFinalists } from '../actions';
import { Loader2, Upload } from 'lucide-react';
import { toast } from "sonner"; // For toast notifications
import { useActionState } from 'react'; // For form state management

interface ImportFormState {
    success: boolean;
    message: string;
}

const initialImportState: ImportFormState = {
    success: false,
    message: '',
};

export function DashboardActions() {
    const [isExporting, startExportTransition] = useTransition();

    const handleExport = () => {
        startExportTransition(async () => {
            const result = await exportStudentData();
            if (result.success && result.file) {
                const byteCharacters = atob(result.file.content);
                const byteNumbers = new Array(byteCharacters.length);
                for (let i = 0; i < byteCharacters.length; i++) {
                    byteNumbers[i] = byteCharacters.charCodeAt(i);
                }
                const byteArray = new Uint8Array(byteNumbers);
                const blob = new Blob([byteArray], { type: result.file.type });

                const link = document.createElement('a');
                link.href = URL.createObjectURL(blob);
                link.download = result.file.name;
                document.body.appendChild(link);
                link.click();
                document.body.removeChild(link);
                toast.success('ส่งออกข้อมูลสำเร็จ');
            } else {
                toast.error(result.message || 'ส่งออกข้อมูลไม่สำเร็จ');
            }
        });
    };

    const [importStudentState, importStudentFormAction] = useActionState(importStudentData, initialImportState);

    useEffect(() => {
        if (importStudentState.message) {
            if (importStudentState.success) {
                toast.success(importStudentState.message);
            } else {
                toast.error(importStudentState.message);
            }
        }
    }, [importStudentState]);

    const [importFinalistsState, importFinalistsFormAction] = useActionState(importFinalists, initialImportState);

    useEffect(() => {
        if (importFinalistsState.message) {
            if (importFinalistsState.success) {
                toast.success(importFinalistsState.message);
            } else {
                toast.error(importFinalistsState.message);
            }
        }
    }, [importFinalistsState]);

    return (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
            {/* Phase 1 Actions Card */}
            <Card>
                <CardHeader>
                    <CardTitle>เฟส 1: การดำเนินการสอบ</CardTitle>
                    <CardDescription>ส่งออกข้อมูลนักเรียน อัปเดตรายละเอียดใน Excel และนำเข้ากลับสู่ระบบ</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                    <Button onClick={handleExport} disabled={isExporting} className="w-full">
                        {isExporting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                        ส่งออกเป็น Excel
                    </Button>
                    <hr />
                    <form action={importStudentFormAction} className="space-y-4">
                        <div className="space-y-2">
                             <Label htmlFor="excel-file">นำเข้าและอัปเดตข้อมูล</Label>
                             <Input 
                                id="excel-file" 
                                name="excel-file" 
                                type="file" 
                                required 
                                accept=".xlsx, .xls"
                             />
                        </div>
                        <Button type="submit" disabled={importStudentState.message === 'pending'} className="w-full">
                            {importStudentState.message === 'pending' ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Upload className="mr-2 h-4 w-4" />}
                            นำเข้าและอัปเดต
                        </Button>
                    </form>
                </CardContent>
            </Card>

            {/* Phase 2 Actions Card */}
            <Card>
                <CardHeader>
                    <CardTitle>เฟส 2: การดำเนินการมอบตัว</CardTitle>
                    <CardDescription>นำเข้ารายชื่อนักเรียนที่ผ่านการสอบเพื่อเริ่มเฟส 2</CardDescription>
                </CardHeader>
                <CardContent>
                    <form action={importFinalistsFormAction} className="space-y-4">
                        <div className="space-y-2">
                            <Label htmlFor="finalists-file">นำเข้ารายชื่อผู้ผ่านเข้ารอบ (.xlsx)</Label>
                            <Input id="finalists-file" name="finalists-file" type="file" accept=".xlsx" required />
                             <p className="text-xs text-muted-foreground">
                                ไฟล์ Excel ควรมีคอลัมน์เดียวที่มีเลขประจำตัวประชาชนของนักเรียน
                            </p>
                        </div>
                        <Button type="submit" className="w-full" disabled={importFinalistsState.message === 'pending'}>
                            {importFinalistsState.message === 'pending' ? (
                                <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> กำลังนำเข้า...</>
                            ) : (
                                'นำเข้ารายชื่อผู้ผ่านเข้ารอบ'
                            )}
                        </Button>
                    </form>
                </CardContent>
            </Card>
        </div>
    );
}
