import { NextRequest, NextResponse } from 'next/server';
import path from 'path';
import fs from 'fs'; // Import the core Node.js file system module
import * as XLSX from 'xlsx';

// Define the structure of the row we expect in the Excel file
// ขยาย Interface ให้รองรับข้อมูลทั้งหมดที่ต้องการดึง
interface ExcelRow {
  'เลขประจำตัวประชาชน': string;
  'คำนำหน้าชื่อ': string;
  'ชื่อ': string;
  'นามสกุล': string;
  'โรงเรียนปัจจุบัน': string;
  'จังหวัดโรงเรียนปัจจุบัน': string;
  'วันเดือนปีเกิด': string | number; // Excel can store dates as strings or numbers
  'ผลการเรียนเฉลี่ยรวม': number;
  'ผลการเรียนเฉลี่ยคณิตศาสตร์': number;
  'ผลการเรียนเฉลี่ยวิทยาศาสตร์': number;
}

// Function to handle Excel date serial number
const excelDateToJSDate = (serial: number) => {
  const utc_days  = Math.floor(serial - 25569);
  const utc_value = utc_days * 86400;                                        
  const date_info = new Date(utc_value * 1000);

  const fractional_day = serial - Math.floor(serial) + 0.0000001;

  let total_seconds = Math.floor(86400 * fractional_day);

  const seconds = total_seconds % 60;
  total_seconds -= seconds;

  const hours = Math.floor(total_seconds / (60 * 60));
  const minutes = Math.floor(total_seconds / 60) % 60;

  return new Date(date_info.getFullYear(), date_info.getMonth(), date_info.getDate(), hours, minutes, seconds);
}


export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const nationalId = searchParams.get('nationalId');

    if (!nationalId || nationalId.length !== 13) {
      return NextResponse.json({ message: 'Valid 13-digit National ID is required' }, { status: 400 });
    }

    const filePath = path.resolve(process.cwd(), 'data', 'students.xlsx');
    
    // --- NEW, MORE ROBUST METHOD ---
    // Step 1: Read the file into a buffer using Node.js's built-in 'fs' module.
    // This directly confirms file accessibility.
    const fileBuffer = fs.readFileSync(filePath);

    // Step 2: Parse the buffer with XLSX instead of the file path.
    const workbook = XLSX.read(fileBuffer, { type: 'buffer' });
    // --- END OF NEW METHOD ---

    const sheetName = workbook.SheetNames[0];
    const worksheet = workbook.Sheets[sheetName];
    // Use raw: false to ensure dates are parsed if possible
    const data: ExcelRow[] = XLSX.utils.sheet_to_json(worksheet, { raw: false });

    // Find the student by National ID
    const studentData = data.find(row => String(row['เลขประจำตัวประชาชน']) === nationalId);

    if (!studentData) {
      return NextResponse.json({ message: 'Student with this National ID not found in the list.' }, { status: 404 });
    }
    
    // Handle date conversion
    let birthDateStr = '';
    const excelBirthDate = studentData['วันเดือนปีเกิด'];
    if (typeof excelBirthDate === 'number') {
        const date = excelDateToJSDate(excelBirthDate);
        birthDateStr = date.toISOString().split('T')[0]; // Format to YYYY-MM-DD
    } else if (typeof excelBirthDate === 'string') {
        // Assuming DD/MM/YYYY format from the example
        const parts = excelBirthDate.split('/');
        if (parts.length === 3) {
            birthDateStr = `${parts[2]}-${parts[1]}-${parts[0]}`;
        }
    }


    // Map the Excel column names to our desired field names, including all new fields
    const result = {
      prefix: studentData['คำนำหน้าชื่อ'],
      firstName: studentData['ชื่อ'],
      lastName: studentData['นามสกุล'],
      schoolName: studentData['โรงเรียนปัจจุบัน'],
      schoolProvince: studentData['จังหวัดโรงเรียนปัจจุบัน'],
      birthDate: birthDateStr,
      gpaOverall: studentData['ผลการเรียนเฉลี่ยรวม'],
      gpaMath: studentData['ผลการเรียนเฉลี่ยคณิตศาสตร์'],
      gpaScience: studentData['ผลการเรียนเฉลี่ยวิทยาศาสตร์'],
    };

    return NextResponse.json({ student: result }, { status: 200 });

  } catch (error) {
    console.error('[CHECK_ID_API] Error processing Excel file:', error);
    return NextResponse.json({ message: 'An error occurred while processing the request.' }, { status: 500 });
  }
}

