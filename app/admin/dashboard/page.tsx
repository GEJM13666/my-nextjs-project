import prisma from "@/lib/prisma";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import Link from "next/link";
import { ApplicationStatus } from "@prisma/client";
import { ImportFinalistsClientForm } from "./ImportFinalistsClientForm"; // Import the client component

// Tell Next.js to render this page dynamically at request time
export const dynamic = 'force-dynamic';

export default async function AdminDashboardPage() {
    
    const students = await prisma.user.findMany({
        where: {
            role: 'STUDENT'
        },
        include: {
            application: true
        },
        orderBy: {
            createdAt: 'desc'
        }
    });

    // Fetch counts for Phase 2 statuses
    const confirmedCount = await prisma.application.count({
        where: { status: ApplicationStatus.PHASE_TWO_CONFIRMED },
    });
    const waivedCount = await prisma.application.count({
        where: { status: ApplicationStatus.PHASE_TWO_WAIVED },
    });
    const waitingListCount = await prisma.application.count({
        where: { status: ApplicationStatus.PHASE_TWO_WAITING_LIST },
    });
    const eligibleCount = await prisma.application.count({
        where: { status: ApplicationStatus.PHASE_TWO_ELIGIBLE },
    });
    const pendingDocumentsCount = await prisma.application.count({
        where: { status: ApplicationStatus.PHASE_TWO_PENDING_DOCUMENTS },
    });
    const documentsIncompleteCount = await prisma.application.count({
        where: { status: ApplicationStatus.PHASE_TWO_DOCUMENTS_INCOMPLETE },
    });


    return (
        <div className="min-h-screen bg-gray-50 p-4 sm:p-8">
            <header className="max-w-7xl mx-auto flex justify-between items-center mb-8">
                <h1 className="text-2xl font-bold text-gray-800">แดชบอร์ดผู้ดูแลระบบ</h1>
                 <form action="/api/auth/logout" method="post">
                    <Button type="submit" variant="outline">
                        ออกจากระบบ
                    </Button>
                </form>
            </header>

            <main className="max-w-7xl mx-auto space-y-8">
                {/* Phase 2 Summary Cards */}
                <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                    <Card>
                        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                            <CardTitle className="text-sm font-medium">การมอบตัวที่ยืนยันแล้ว</CardTitle>
                            {/* Icon can be added here */}
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold">{confirmedCount}</div>
                            <p className="text-xs text-muted-foreground">นักเรียนได้ยืนยันการมอบตัวแล้ว</p>
                        </CardContent>
                    </Card>
                    <Card>
                        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                            <CardTitle className="text-sm font-medium">สละสิทธิ์</CardTitle>
                            {/* Icon can be added here */}
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold">{waivedCount}</div>
                            <p className="text-xs text-muted-foreground">นักเรียนได้สละสิทธิ์การมอบตัวแล้ว</p>
                        </CardContent>
                    </Card>
                    <Card>
                        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                            <CardTitle className="text-sm font-medium">รอกเรียก</CardTitle>
                            {/* Icon can be added here */}
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold">{waitingListCount}</div>
                            <p className="text-xs text-muted-foreground">นักเรียนอยู่ในรายชื่อรอเรียก</p>
                        </CardContent>
                    </Card>
                    <Card>
                        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                            <CardTitle className="text-sm font-medium">มีสิทธิ์สำหรับเฟส 2</CardTitle>
                            {/* Icon can be added here */}
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold">{eligibleCount}</div>
                            <p className="text-xs text-muted-foreground">นักเรียนมีสิทธิ์สำหรับการมอบตัวเฟส 2</p>
                        </CardContent>
                    </Card>
                    <Card>
                        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                            <CardTitle className="text-sm font-medium">เอกสารรอดำเนินการ</CardTitle>
                            {/* Icon can be added here */}
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold">{pendingDocumentsCount}</div>
                            <p className="text-xs text-muted-foreground">นักเรียนยืนยันแล้วแต่เอกสารรอดำเนินการตรวจสอบ</p>
                        </CardContent>
                    </Card>
                    <Card>
                        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                            <CardTitle className="text-sm font-medium">เอกสารไม่สมบูรณ์</CardTitle>
                            {/* Icon can be added here */}
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold">{documentsIncompleteCount}</div>
                            <p className="text-xs text-muted-foreground">นักเรียนมีเอกสารไม่สมบูรณ์สำหรับเฟส 2</p>
                        </CardContent>
                    </Card>
                </div>

                {/* Import Finalists Section */}
                <ImportFinalistsClientForm />

                <Card>
                    <CardHeader>
                        <CardTitle>ใบสมัครนักเรียน</CardTitle>
                        <CardDescription>
                            รายชื่อนักเรียนทั้งหมดที่ลงทะเบียนในระบบ
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>ชื่อเต็ม</TableHead>
                                    <TableHead>อีเมล</TableHead>
                                    <TableHead>โรงเรียน</TableHead>
                                    <TableHead>สถานะการสมัคร</TableHead>
                                    <TableHead className="text-right">การดำเนินการ</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {students.length > 0 ? (
                                    students.map(student => (
                                        <TableRow key={student.id}>
                                            <TableCell className="font-medium">{`${student.prefix}${student.firstName} ${student.lastName}`}</TableCell>
                                            <TableCell>{student.email}</TableCell>
                                            <TableCell>{student.schoolName}</TableCell>
                                            <TableCell>
                                                <span className="px-2 py-1 text-xs font-semibold rounded-full bg-blue-100 text-blue-800">
                                                    {student.application?.status.replace(/_/g, ' ') || 'N/A'}
                                                </span>
                                            </TableCell>
                                            <TableCell className="text-right">
                                                <Button asChild variant="ghost" size="sm">
                                                    <Link href={`/admin/students?id=${student.id}`}>ดูรายละเอียด</Link>
                                                </Button>
                                            </TableCell>
                                        </TableRow>
                                    ))
                                ) : (
                                    <TableRow>
                                        <TableCell colSpan={5} className="text-center">
                                            ไม่พบใบสมัครนักเรียน
                                        </TableCell>
                                    </TableRow>
                                )}
                            </TableBody>
                        </Table>
                    </CardContent>
                </Card>
            </main>
        </div>
    );
}
