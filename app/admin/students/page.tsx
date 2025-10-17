'use client';

import { useSearchParams } from 'next/navigation';
import { useEffect, useState, Suspense, useCallback, useActionState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import Link from 'next/link';
import { Badge } from '@/components/ui/badge';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ApplicationPhase, ApplicationStatus, Document, User, EnrollmentType, Application, DocumentType, DocumentVerificationStatus } from '@prisma/client';
import { updateApplicationAction } from './actions';
import { updateDocumentVerificationStatus, exportStudentsByPhase, importStudentData } from '../../admin/actions';
import { Loader2, Mail, XCircle, CheckCircle2, Download, Upload } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useDebouncedCallback } from 'use-debounce';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';
import { Checkbox } from '@/components/ui/checkbox';
import { toast } from 'sonner';
import { applicationStatusTranslations, documentTypeTranslations, documentVerificationStatusTranslations, enrollmentTypeTranslations } from '@/lib/translations';

// Combine types for easier management
type StudentDetails = User & {
    application: Application & {
        documents: Document[];
    }
}

interface StudentListProps {
    students: StudentDetails[];
    currentPage: number;
    totalPages: number;
    totalStudents: number;
}

function StudentList({ students, currentPage, totalPages, totalStudents }: StudentListProps) {
    const router = useRouter();
    const searchParams = useSearchParams();

    const handlePageChange = (page: number) => {
        const params = new URLSearchParams(searchParams.toString());
        params.set('page', String(page));
        router.push(`/admin/students?${params.toString()}`);
    };

    return (
        <Card>
            <CardHeader>
                <CardTitle>นักเรียนทั้งหมด ({totalStudents})</CardTitle>
                <CardDescription>จัดการใบสมัครและรายละเอียดนักเรียน</CardDescription>
            </CardHeader>
            <CardContent>
                <div className="overflow-x-auto">
                    <table className="min-w-full divide-y divide-gray-200">
                        <thead className="bg-gray-50">
                            <tr>
                                <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                                    เลขประจำตัวประชาชน
                                </th>
                                <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                                    ชื่อ
                                </th>
                                <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                                    เฟส
                                </th>
                                <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                                    สถานะ
                                </th>
                                <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                                    ประเภทการมอบตัว
                                </th>
                                <th scope="col" className="relative px-6 py-3">
                                    <span className="sr-only">ดู</span>
                                </th>
                            </tr>
                        </thead>
                        <tbody className="bg-white divide-y divide-gray-200">
                            {students.map((student) => (
                                <tr key={student.id}>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                                        {student.nationalId}
                                    </td>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                                        {`${student.prefix}${student.firstName} ${student.lastName}`}
                                    </td>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                                        <Badge variant="secondary">{student.application?.phase === ApplicationPhase.PHASE_ONE_EXAM ? "เฟส 1 (การสอบ)" : "เฟส 2 (การมอบตัว)"}</Badge>
                                    </td>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                                        <Badge variant="secondary">{student.application?.status ? applicationStatusTranslations[student.application.status] : 'N/A'}</Badge>
                                    </td>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                                        {student.application?.enrollmentType ? (
                                            <Badge variant="secondary">{enrollmentTypeTranslations[student.application.enrollmentType]}</Badge>
                                        ) : (
                                            <span className="text-gray-400">-</span>
                                        )}
                                    </td>
                                    <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                                        <Link href={`/admin/students?id=${student.id}`} passHref>
                                            <Button variant="link" size="sm">ดู</Button>
                                        </Link>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
                <div className="flex justify-between items-center mt-4">
                    <Button
                        onClick={() => handlePageChange(currentPage - 1)}
                        disabled={currentPage <= 1}
                        variant="outline"
                    >
                        ก่อนหน้า
                    </Button>
                    <span>หน้า {currentPage} จาก {totalPages}</span>
                    <Button
                        onClick={() => handlePageChange(currentPage + 1)}
                        disabled={currentPage >= totalPages}
                        variant="outline"
                    >
                        ถัดไป
                    </Button>
                </div>
            </CardContent>
        </Card>
    );
}

export default function AdminStudentsPage() {
    return (
        <Suspense fallback={<div className="flex justify-center items-center h-screen"><Loader2 className="h-8 w-8 animate-spin" /></div>}>
            <AdminStudentsContent />
        </Suspense>
    );
}

function AdminStudentsContent() {
    const searchParams = useSearchParams();
    const studentId = searchParams.get('id');
    const initialSearch = searchParams.get('search') || '';
    const initialPhase = searchParams.get('phase') || '';
    const initialStatus = searchParams.get('status') || '';
    const initialEnrollmentType = searchParams.get('enrollmentType') || '';
    const initialPage = Number(searchParams.get('page')) || 1;
    const [students, setStudents] = useState<StudentDetails[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [totalStudents, setTotalStudents] = useState(0);
    const [totalPages, setTotalPages] = useState(1);
    const [exportLoading, setExportLoading] = useState(false);

    const router = useRouter();

    const handleExport = async () => {
        setExportLoading(true);
        try {
            const phaseToExport = initialPhase === 'ALL_PHASES' ? undefined : initialPhase as ApplicationPhase;
            if (!phaseToExport) {
                toast.error('โปรดเลือกเฟสการสมัครที่เฉพาะเจาะจงเพื่อส่งออก');
                return;
            }
            const result = await exportStudentsByPhase(phaseToExport);
            if (result.success && result.file) {
                const link = document.createElement('a');
                link.href = `data:${result.file.type};base64,${result.file.content}`;
                link.download = result.file.name;
                document.body.appendChild(link);
                link.click();
                document.body.removeChild(link);
                toast.success('ส่งออกข้อมูลสำเร็จ');
            } else {
                toast.error(result.message || 'ส่งออกข้อมูลไม่สำเร็จ');
            }
        } catch (error) {
            console.error('Export error:', error);
            toast.error('เกิดข้อผิดพลาดในการส่งออกข้อมูล');
        } finally {
            setExportLoading(false);
        }
    };

    const fetchStudents = useCallback(async (search: string, phase: string, status: string, enrollmentType: string, page: number) => {
        setLoading(true);
        setError(null);
        try {
            const params = new URLSearchParams();
            if (search) params.set('search', search);
            if (phase) params.set('phase', phase);
            if (status) params.set('status', status);
            if (enrollmentType) params.set('enrollmentType', enrollmentType);
            params.set('page', String(page));

            const response = await fetch(`/api/admin/students?${params.toString()}`);
            if (!response.ok) {
                const data = await response.json();
                throw new Error(data.message || 'ไม่สามารถดึงข้อมูลนักเรียนได้');
            }
            const data = await response.json();
            setStudents(data.students);
            setTotalStudents(data.totalStudents);
            setTotalPages(data.totalPages);
        } catch (err) {
            const castedErr = err as Error;
            setError(castedErr.message);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchStudents(initialSearch, initialPhase, initialStatus, initialEnrollmentType, initialPage);
    }, [fetchStudents, initialSearch, initialPhase, initialStatus, initialEnrollmentType, initialPage]);

    const handleSearch = useDebouncedCallback((term: string) => {
        const params = new URLSearchParams(searchParams.toString());
        if (term) {
            params.set('search', term);
        } else {
            params.delete('search');
        }
        params.set('page', '1');
        router.push(`/admin/students?${params.toString()}`);
    }, 300);

    const handleFilterChange = (name: string, value: string) => {
        const params = new URLSearchParams(searchParams.toString());
        if (value) {
            params.set(name, value);
        } else {
            params.delete(name);
        }
        params.set('page', '1');
        router.push(`/admin/students?${params.toString()}`);
    };

    if (studentId) {
        return (
            <StudentDetailsView />
        );
    }

    if (loading) {
        return <div className="flex justify-center items-center h-screen"><Loader2 className="h-8 w-8 animate-spin" /></div>;
    }

    if (error) {
        return <div className="text-red-500 p-8">{error}</div>;
    }

    return (
        <div className="min-h-screen bg-gray-50 p-4 sm:p-8">
            <header className="max-w-6xl mx-auto mb-8">
                <h1 className="text-3xl font-bold text-gray-800">การจัดการนักเรียน</h1>
            </header>

            <main className="max-w-6xl mx-auto space-y-8">
                <Card>
                    <CardHeader>
                        <CardTitle>ตัวกรอง</CardTitle>
                    </CardHeader>
                    <CardContent className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                        <div className="space-y-2">
                            <Label htmlFor="search">ค้นหาด้วยชื่อ/รหัส</Label>
                            <Input
                                id="search"
                                type="text"
                                placeholder="ค้นหานักเรียน..."
                                defaultValue={initialSearch}
                                onChange={(e) => handleSearch(e.target.value)}
                            />
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="phase">เฟสการสมัคร</Label>
                            <Select
                                name="phase"
                                defaultValue={initialPhase}
                                onValueChange={(value) => handleFilterChange('phase', value)}
                            >
                                <SelectTrigger id="phase">
                                    <SelectValue placeholder="เลือกเฟส" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="ALL_PHASES">ทุกเฟส</SelectItem>
                                    {Object.values(ApplicationPhase).map(phase => (
                                        <SelectItem key={phase} value={phase}>
                                            {phase === ApplicationPhase.PHASE_ONE_EXAM ? "เฟส 1 (การสอบ)" : "เฟส 2 (การมอบตัว)"}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="status">สถานะการสมัคร</Label>
                            <Select
                                name="status"
                                defaultValue={initialStatus}
                                onValueChange={(value) => handleFilterChange('status', value)}
                            >
                                <SelectTrigger id="status">
                                    <SelectValue placeholder="เลือกสถานะ" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="ALL_STATUSES">ทุกสถานะ</SelectItem>
                                    {Object.values(ApplicationStatus).map(status => (
                                        <SelectItem key={status} value={status}>
                                            {applicationStatusTranslations[status]}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="enrollmentType">ประเภทการมอบตัว</Label>
                            <Select
                                name="enrollmentType"
                                defaultValue={initialEnrollmentType === '' ? undefined : initialEnrollmentType}
                                onValueChange={(value) => handleFilterChange('enrollmentType', value)}
                            >
                                <SelectTrigger id="enrollmentType">
                                    <SelectValue placeholder="เลือกประเภท" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="NONE_SELECTED">ทุกประเภท</SelectItem>
                                    {Object.values(EnrollmentType).map(type => (
                                        <SelectItem key={type} value={type}>
                                            {enrollmentTypeTranslations[type]}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>
                    </CardContent>
                    <CardFooter className="flex justify-end space-x-4">
                        <ImportPhaseOneDataForm />
                        <Button 
                            onClick={handleExport} 
                            disabled={exportLoading}
                            className="flex items-center"
                        >
                            {exportLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Download className="mr-2 h-4 w-4" />}
                            ส่งออกข้อมูลนักเรียน (ตามตัวกรอง)
                        </Button>
                    </CardFooter>
                </Card>
                <StudentList
                    students={students}
                    currentPage={initialPage}
                    totalPages={totalPages}
                    totalStudents={totalStudents}
                />
            </main>
        </div>
    );
}

interface ImportStudentFormState {
    success: boolean;
    message: string;
}

const initialImportStudentState: ImportStudentFormState = {
    success: false,
    message: '',
};

function ImportPhaseOneDataForm() {
    const [state, formAction] = useActionState(importStudentData, initialImportStudentState);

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
        <form action={formAction} className="flex items-center space-x-2">
            <Label htmlFor="excel-file" className="sr-only">นำเข้าและอัปเดตข้อมูลเฟส 1</Label>
            <Input 
                id="excel-file" 
                name="excel-file" 
                type="file" 
                required 
                accept=".xlsx, .xls"
                className="max-w-[200px]"
            />
            <Button type="submit" disabled={state.message === 'pending'} className="flex items-center">
                {state.message === 'pending' ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Upload className="mr-2 h-4 w-4" />}
                นำเข้าเฟส 1
            </Button>
        </form>
    );
}

// This is the inner component that does all the work for individual student details
function StudentDetailsView() {
    const searchParams = useSearchParams();
    const studentId = searchParams.get('id');

    const [student, setStudent] = useState<StudentDetails | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [rejectionReason, setRejectionReason] = useState<string>('');
    const [selectedMissingDocs, setSelectedMissingDocs] = useState<DocumentType[]>([]);
    const [customEmailMessage, setCustomEmailMessage] = useState<string>('');

    const fetchStudentData = useCallback(async () => {
        if (!studentId) {
            setError('ไม่พบรหัสนักเรียนใน URL');
            setLoading(false);
            return;
        }
        try {
            setLoading(true);
            const response = await fetch(`/api/admin/student-details?id=${studentId}`);
            if (!response.ok) {
                const data = await response.json();
                throw new Error(data.message || 'ไม่สามารถดึงข้อมูลนักเรียนได้');
            }
            const data = await response.json();
            setStudent(data.student);
            setSelectedMissingDocs(data.student.application?.missingDocuments || []);
        } catch (err) {
            const castedErr = err as Error;
            setError(castedErr.message);
        } finally {
            setLoading(false);
        }
    }, [studentId]);

    const [updateApplicationState, updateApplicationFormAction] = useActionState(updateApplicationAction, { success: false, message: '' });

    useEffect(() => {
        fetchStudentData();
    }, [fetchStudentData]);

    useEffect(() => {
        if (updateApplicationState.message) {
            if (updateApplicationState.success) {
                toast.success(updateApplicationState.message);
                fetchStudentData(); // Refresh data after successful update
            } else {
                toast.error(updateApplicationState.message);
            }
        }
    }, [updateApplicationState, fetchStudentData]);

    if (loading) {
        return <div className="flex justify-center items-center h-screen"><Loader2 className="h-8 w-8 animate-spin" /></div>;
    }

    if (error) {
        return <div className="text-red-500 p-8">{error}</div>;
    }

    if (!student || !student.application) {
        return <div className="p-8">ไม่พบนักเรียน</div>;
    }

    const { application } = student;

    const handleVerifyDocument = async (documentId: string, status: DocumentVerificationStatus, reason?: string) => {
        const result = await updateDocumentVerificationStatus(documentId, status, reason);
        if (result.success) {
            toast.success(result.message);
            fetchStudentData();
        } else {
            toast.error(result.message);
        }
    };

    const handleMissingDocChange = (docType: DocumentType, checked: boolean) => {
        setSelectedMissingDocs(prev =>
            checked ? [...prev, docType] : prev.filter(d => d !== docType)
        );
    };

    const handleSendEmail = async () => {
        if (!studentId) {
            toast.error('ไม่พบรหัสนักเรียน');
            return;
        }
        if (selectedMissingDocs.length === 0 && !customEmailMessage) {
            toast.error('โปรดเลือกเอกสารที่ขาดหายไปอย่างน้อยหนึ่งรายการหรือระบุข้อความที่กำหนดเอง');
            return;
        }

        try {
            const response = await fetch('/api/admin/send-email', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    studentId: student.id,
                    missingDocuments: selectedMissingDocs,
                    customMessage: customEmailMessage,
                }),
            });

            const data = await response.json();
            if (data.success) {
                toast.success(data.message);
                setCustomEmailMessage('');
                setSelectedMissingDocs([]);
                fetchStudentData(); // Refresh data to show updated missing documents
            } else {
                toast.error(data.message);
            }
        } catch (error) {
            console.error('Failed to send email:', error);
            toast.error('ส่งอีเมลไม่สำเร็จ');
        }
    };

    return (
         <div className="min-h-screen bg-gray-50 p-4 sm:p-8">
            <header className="max-w-4xl mx-auto mb-8">
                 <Button asChild variant="outline" size="sm" className="mb-4">
                    <Link href="/admin/students">← กลับไปที่หน้ารายชื่อนักเรียน</Link>
                </Button>
                <h1 className="text-3xl font-bold text-gray-800">
                    รายละเอียดนักเรียน
                </h1>
            </header>

            <main className="max-w-4xl mx-auto grid grid-cols-1 lg:grid-cols-3 gap-8">
                {/* Left Column: Student Info & Documents */}
                <div className="lg:col-span-2 space-y-8">
                    <Card>
                        <CardHeader>
                            <CardTitle>{`${student.prefix}${student.firstName} ${student.lastName}`}</CardTitle>
                            <CardDescription>{student.email}</CardDescription>
                        </CardHeader>
                        <CardContent className="text-sm space-y-2">
                            <p><strong>เลขประจำตัวประชาชน:</strong> {student.nationalId}</p>
                            <p><strong>โรงเรียน:</strong> {student.schoolName}, {student.schoolProvince}</p>
                            <p><strong>เกรดเฉลี่ย (รวม):</strong> {student.gpaOverall}</p>
                            {application.enrollmentType && (
                                <p><strong>ประเภทการมอบตัว:</strong> <Badge variant="secondary">{enrollmentTypeTranslations[application.enrollmentType]}</Badge></p>
                            )}
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader>
                            <CardTitle>เอกสารที่อัปโหลด</CardTitle>
                            <CardDescription>คลิกเพื่อดูเอกสารที่นักเรียนส่งมา</CardDescription>
                        </CardHeader>
                         <CardContent>
                            {application.documents.length > 0 ? (
                                <ul className="list-disc pl-5 space-y-2 text-sm">
                                    {application.documents.map(doc => (
                                        <li key={doc.id}>
                                            <Link href={doc.fileUrl} target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline">
                                                {doc.fileName}
                                            </Link>
                                            <Badge variant="secondary" className="ml-2">{documentTypeTranslations[doc.documentType]}</Badge>
                                            <Badge variant="outline" className="ml-2">
                                                {doc.documentType === DocumentType.EXAM_CONFIRMATION || doc.documentType === DocumentType.PAYMENT_SLIP ? "เฟส 1" : "เฟส 2"}
                                            </Badge>
                                            {application.phase === ApplicationPhase.PHASE_TWO_ENROLLMENT && application.status === ApplicationStatus.PHASE_TWO_CONFIRMED && (
                                                <Badge variant="success" className="ml-2">ยืนยันสิทธิ์</Badge>
                                            )}
                                            {application.phase === ApplicationPhase.PHASE_TWO_ENROLLMENT && application.status === ApplicationStatus.PHASE_TWO_WAIVED && (
                                                <Badge variant="destructive" className="ml-2">สละสิทธิ์</Badge>
                                            )}
                                            <Badge variant={doc.verificationStatus === DocumentVerificationStatus.APPROVED ? "success" : doc.verificationStatus === DocumentVerificationStatus.REJECTED ? "destructive" : "outline"} className="ml-2">
                                                {documentVerificationStatusTranslations[doc.verificationStatus]}
                                            </Badge>
                                            {doc.rejectionReason && (
                                                <span className="ml-2 text-red-500 text-xs">เหตุผล: {doc.rejectionReason}</span>
                                            )}
                                            <div className="flex gap-2 mt-1">
                                                <Button
                                                    variant="outline"
                                                    size="sm"
                                                    onClick={() => handleVerifyDocument(doc.id, DocumentVerificationStatus.APPROVED)}
                                                    disabled={doc.verificationStatus === DocumentVerificationStatus.APPROVED}
                                                >
                                                    <CheckCircle2 className="h-4 w-4 mr-1" /> อนุมัติ
                                                </Button>
                                                <Dialog>
                                                    <DialogTrigger asChild>
                                                        <Button
                                                            variant="outline"
                                                            size="sm"
                                                            disabled={doc.verificationStatus === DocumentVerificationStatus.REJECTED}
                                                        >
                                                            <XCircle className="h-4 w-4 mr-1" /> ปฏิเสธ
                                                        </Button>
                                                    </DialogTrigger>
                                                    <DialogContent>
                                                        <DialogHeader>
                                                            <DialogTitle>ปฏิเสธเอกสาร</DialogTitle>
                                                            <DialogDescription>
                                                                ระบุเหตุผลในการปฏิเสธเอกสารนี้
                                                            </DialogDescription>
                                                        </DialogHeader>
                                                        <Textarea
                                                            placeholder="เหตุผลในการปฏิเสธ..."
                                                            value={rejectionReason}
                                                            onChange={(e) => setRejectionReason(e.target.value)}
                                                        />
                                                        <DialogFooter>
                                                            <Button
                                                                variant="destructive"
                                                                onClick={() => handleVerifyDocument(doc.id, DocumentVerificationStatus.REJECTED, rejectionReason)}
                                                            >
                                                                ยืนยันการปฏิเสธ
                                                            </Button>
                                                        </DialogFooter>
                                                    </DialogContent>
                                                </Dialog>
                                            </div>
                                        </li>
                                    ))}
                                </ul>
                            ) : (
                                <p className="text-sm text-gray-500">ยังไม่มีเอกสารอัปโหลด</p>
                            )}
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader>
                            <CardTitle>ส่งอีเมลถึงนักเรียน</CardTitle>
                            <CardDescription>ส่งอีเมลถึงนักเรียนเกี่ยวกับเอกสารที่ขาดหายไป</CardDescription>
                        </CardHeader>
                        <CardContent>
                            <div className="space-y-4">
                                <Label>เอกสารที่ขาดหายไป:</Label>
                                <div className="grid grid-cols-2 gap-2">
                                    {Object.values(DocumentType).map(type => (
                                        <div key={type} className="flex items-center space-x-2">
                                            <Checkbox
                                                id={type}
                                                checked={selectedMissingDocs.includes(type)}
                                                onCheckedChange={(checked: boolean) => handleMissingDocChange(type, checked)}
                                            />
                                            <Label htmlFor={type}>{documentTypeTranslations[type]}</Label>
                                        </div>
                                    ))}
                                </div>
                                <div className="space-y-2">
                                    <Label htmlFor="customMessage">ข้อความที่กำหนดเอง (ไม่บังคับ)</Label>
                                    <Textarea
                                        id="customMessage"
                                        placeholder="เพิ่มข้อความที่กำหนดเองลงในอีเมล..."
                                        value={customEmailMessage}
                                        onChange={(e) => setCustomEmailMessage(e.target.value)}
                                    />
                                </div>
                                <Button onClick={handleSendEmail} className="w-full">
                                    <Mail className="h-4 w-4 mr-2" /> ส่งอีเมล
                                </Button>
                            </div>
                        </CardContent>
                    </Card>
                </div>

                {/* Right Column: Admin Actions */}
                <div className="lg:col-span-1">
                    <Card>
                        <CardHeader>
                            <CardTitle>การดำเนินการของแอดมิน</CardTitle>
                            <CardDescription>อัปเดตสถานะการสมัครและรายละเอียดการสอบ</CardDescription>
                        </CardHeader>
                        <CardContent>
                            <form action={updateApplicationFormAction} className="space-y-6">
                                <input type="hidden" name="applicationId" value={application.id} />
                                <input type="hidden" name="studentId" value={student.id} />
                                <div className="space-y-2">
                                    <Label htmlFor="status">สถานะการสมัคร</Label>
                                    <Select name="status" defaultValue={application.status}>
                                        <SelectTrigger id="status">
                                            <SelectValue placeholder="เลือกสถานะ" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            {Object.values(ApplicationStatus).map(status => (
                                                <SelectItem key={status} value={status}>
                                                    {applicationStatusTranslations[status]}
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                </div>
                                <div className="space-y-2">
                                    <Label htmlFor="enrollmentType">ประเภทการมอบตัว</Label>
                                    <Select name="enrollmentType" defaultValue={application.enrollmentType || ''}>
                                        <SelectTrigger id="enrollmentType">
                                            <SelectValue placeholder="เลือกประเภทการมอบตัว" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="NONE_SELECTED">ทุกประเภท</SelectItem>
                                            {Object.values(EnrollmentType).map(type => (
                                                <SelectItem key={type} value={type}>
                                                    {enrollmentTypeTranslations[type]}
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                </div>
                                <div className="space-y-2">
                                    <Label htmlFor="examRoom">ห้องสอบ</Label>
                                    <Input id="examRoom" name="examRoom" defaultValue={application.examRoom || ''} />
                                </div>
                                <div className="space-y-2">
                                    <Label htmlFor="seatNumber">เลขที่นั่งสอบ</Label>
                                    <Input id="seatNumber" name="seatNumber" defaultValue={application.seatNumber || ''} />
                                </div>
                                <Button type="submit" className="w-full">บันทึกการเปลี่ยนแปลง</Button>
                            </form>
                        </CardContent>
                    </Card>
                </div>
            </main>
        </div>
    );
}
