'use client';

import { importFinalists } from "../actions"; // Import the server action
import { toast } from "sonner"; // For toast notifications
import { useActionState } from "react"; // For form state management
import { useEffect } from "react"; // For side effects
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

interface ImportFormState {
    success: boolean;
    message: string;
}

const initialImportState: ImportFormState = {
    success: false,
    message: '',
};

export function ImportFinalistsClientForm() {
    const [state, formAction] = useActionState(importFinalists, initialImportState);

    useEffect(() => {
        if (state.message) {
            if (state.success) {
                toast.success(state.message);
            } else {
                toast.error(state.message);
            }
        }
    }, [state]);

    return (
        <Card>
            <CardHeader>
                <CardTitle>นำเข้ารายชื่อผู้ผ่านเข้ารอบ (เฟส 2)</CardTitle>
                <CardDescription>อัปโหลดไฟล์ Excel ที่มีรายชื่อนักเรียนที่ผ่านเข้ารอบ (ตัวจริง/สำรอง) เพื่ออัปเดตสถานะในระบบ</CardDescription>
            </CardHeader>
            <CardContent>
                <form action={formAction} className="space-y-4">
                    <div className="space-y-2">
                        <Label htmlFor="finalists-file">ไฟล์ Excel รายชื่อนักเรียน</Label>
                        <Input id="finalists-file" name="finalists-file" type="file" accept=".xlsx, .xls" required />
                    </div>
                    <Button type="submit" className="w-full">นำเข้าไฟล์</Button>
                </form>
            </CardContent>
        </Card>
    );
}
