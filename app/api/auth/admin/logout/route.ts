import { cookies } from 'next/headers';
import { NextRequest, NextResponse } from 'next/server';

export async function POST(req: NextRequest) {
  // Clear the session cookie
  (await cookies()).set('session', '', { expires: new Date(0) });
  
  // Redirect to the login page
  return NextResponse.redirect(new URL('/admin/login', req.nextUrl), {
    status: 303, // See Other: indicates the new URI is a temporary replacement
  });
}
