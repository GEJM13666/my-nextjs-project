import { NextRequest, NextResponse } from 'next/server';

export async function POST(req: NextRequest) {
  // 1. Create a response object to redirect the user
  const response = NextResponse.redirect(new URL('/login', req.nextUrl), {
    status: 303, // See Other: indicates the new URI is a temporary replacement
  });
  
  // 2. Clear the session cookie on that response object
  response.cookies.set('session', '', { expires: new Date(0), path: '/' });

  // 3. Return the response with the cleared cookie
  return response;
}
