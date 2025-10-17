'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { AlertCircle, Loader2 } from 'lucide-react';
import { useRouter } from 'next/navigation';

// --- FIX 1: อัปเดต Interface ให้รู้จักข้อมูลใหม่ทั้งหมด ---
interface StudentData {
  prefix: string;
  firstName: string;
  lastName: string;
  schoolName: string;
  schoolProvince: string;
  birthDate: string;
  gpaOverall: number;
  gpaMath: number;
  gpaScience: number;
}

export default function SignUpPage() {
  const router = useRouter();
  const [nationalId, setNationalId] = useState('');
  const [isIdLoading, setIsIdLoading] = useState(false);
  const [idError, setIdError] = useState<string | null>(null);

  const [formData, setFormData] = useState({
    prefix: '',
    firstName: '',
    middleName: '',
    lastName: '',
    birthDate: '',
    laserCode: '',
    schoolProvince: '',
    schoolName: '',
    email: '',
    password: '',
    confirmPassword: '',
    gpaOverall: '',
    gpaMath: '',
    gpaScience: '',
  });

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isIdFound, setIsIdFound] = useState(false);

  const handleNationalIdChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value.replace(/\D/g, ''); // Allow only digits
    setNationalId(value);
    if (value.length !== 13) {
      setIsIdFound(false);
      setIdError('National ID must be 13 digits.');
    } else {
      setIdError(null);
    }
  };

  const handleFetchStudentData = async () => {
    if (nationalId.length !== 13) {
      setIdError('Please enter a valid 13-digit National ID.');
      return;
    }
    setIsIdLoading(true);
    setIdError(null);
    try {
      const response = await fetch(`/api/students/check-id?nationalId=${nationalId}`);
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Student not found');
      }
      
      const student: StudentData = data.student;
      
      // --- FIX 2: อัปเดต State ด้วยข้อมูลใหม่ทั้งหมดที่ได้รับมา ---
      setFormData(prev => ({
        ...prev,
        prefix: student.prefix || '',
        firstName: student.firstName || '',
        lastName: student.lastName || '',
        schoolName: student.schoolName || '',
        schoolProvince: student.schoolProvince || '',
        birthDate: student.birthDate || '',
        gpaOverall: String(student.gpaOverall || ''),
        gpaMath: String(student.gpaMath || ''),
        gpaScience: String(student.gpaScience || ''),
      }));
      setIsIdFound(true);

    } catch (err) {
      const error = err as Error;
      setIdError(error.message);
      setIsIdFound(false);
    } finally {
      setIsIdLoading(false);
    }
  };
  
  const handleFormChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { id, value } = e.target;
    setFormData(prev => ({ ...prev, [id]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (formData.password !== formData.confirmPassword) {
      setSubmitError("Passwords do not match.");
      return;
    }
    setIsSubmitting(true);
    setSubmitError(null);

    try {
      const response = await fetch('/api/auth/sign-up', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ nationalId, ...formData }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.message || 'Registration failed');
      }
      alert('Registration successful! Please log in.');
      router.push('/login'); // Redirect to student login page (to be created)
    } catch (err) {
      const error = err as Error;
      setSubmitError(error.message);
    } finally {
      setIsSubmitting(false);
    }
  };


  return (
    <main className="flex justify-center py-12 px-4 bg-gray-100">
      <Card className="w-full max-w-4xl">
        <CardHeader>
          <CardTitle className="text-3xl">Student Registration</CardTitle>
          <CardDescription>
            Start by entering your 13-digit National ID to retrieve your information.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-8">
            {/* National ID Section */}
            <div className="space-y-2">
              <Label htmlFor="nationalId" className="text-lg">Step 1: Verify Your Identity</Label>
              <div className="flex items-center gap-2">
                <Input
                  id="nationalId"
                  placeholder="Enter your 13-digit National ID"
                  value={nationalId}
                  onChange={handleNationalIdChange}
                  maxLength={13}
                  className="flex-grow"
                />
                <Button type="button" onClick={handleFetchStudentData} disabled={isIdLoading || nationalId.length !== 13}>
                  {isIdLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  Fetch Data
                </Button>
              </div>
               {idError && <p className="text-sm text-red-500">{idError}</p>}
            </div>

            {/* Form Section - Disabled until ID is verified */}
            {isIdFound && (
            <div className="space-y-6 animate-in fade-in-50 duration-500">
                <div className="space-y-2">
                    <Label className="text-lg">Step 2: Complete Your Registration</Label>
                    <p className="text-sm text-muted-foreground">Please review the information below and fill in the remaining fields.</p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="space-y-2"><Label>Prefix</Label><Input id="prefix" value={formData.prefix} onChange={handleFormChange} required disabled /></div>
                    <div className="space-y-2"><Label>First Name</Label><Input id="firstName" value={formData.firstName} onChange={handleFormChange} required disabled /></div>
                    <div className="space-y-2"><Label>Last Name</Label><Input id="lastName" value={formData.lastName} onChange={handleFormChange} required disabled /></div>
                    <div className="space-y-2"><Label>Middle Name (Optional)</Label><Input id="middleName" value={formData.middleName} onChange={handleFormChange} /></div>
                    <div className="space-y-2"><Label>Date of Birth</Label><Input id="birthDate" type="date" value={formData.birthDate} onChange={handleFormChange} required /></div>
                    <div className="space-y-2"><Label>Laser Code (Back of ID)</Label><Input id="laserCode" value={formData.laserCode} onChange={handleFormChange} required /></div>
                    <div className="space-y-2"><Label>School Province</Label><Input id="schoolProvince" value={formData.schoolProvince} onChange={handleFormChange} required disabled /></div>
                    <div className="space-y-2"><Label>School Name</Label><Input id="schoolName" value={formData.schoolName} onChange={handleFormChange} required disabled /></div>
                    <div className="space-y-2"><Label>Email</Label><Input id="email" type="email" value={formData.email} onChange={handleFormChange} required /></div>
                    <div className="space-y-2"><Label>Password (min 8 characters)</Label><Input id="password" type="password" value={formData.password} onChange={handleFormChange} required /></div>
                    <div className="space-y-2"><Label>Confirm Password</Label><Input id="confirmPassword" type="password" value={formData.confirmPassword} onChange={handleFormChange} required /></div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                     <div className="space-y-2"><Label>GPA (Overall)</Label><Input id="gpaOverall" type="number" step="0.01" value={formData.gpaOverall} onChange={handleFormChange} required /></div>
                     <div className="space-y-2"><Label>GPA (Math)</Label><Input id="gpaMath" type="number" step="0.01" value={formData.gpaMath} onChange={handleFormChange} required /></div>
                     <div className="space-y-2"><Label>GPA (Science & Tech)</Label><Input id="gpaScience" type="number" step="0.01" value={formData.gpaScience} onChange={handleFormChange} required /></div>
                </div>
                
                {submitError && (
                    <Alert variant="destructive">
                        <AlertCircle className="h-4 w-4" />
                        <AlertTitle>Registration Failed</AlertTitle>
                        <AlertDescription>{submitError}</AlertDescription>
                    </Alert>
                )}

                <Button type="submit" className="w-full" disabled={isSubmitting}>
                    {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                    Create Account
                </Button>
            </div>
            )}
          </form>
        </CardContent>
      </Card>
    </main>
  );
}
