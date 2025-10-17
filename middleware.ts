import { NextRequest, NextResponse } from 'next/server';
import { decrypt } from '@/lib/session';

// 1. Specify protected and public routes
const protectedAdminRoutes = ['/admin/dashboard'];
const protectedStudentRoutes = ['/student/dashboard'];
const publicRoutes = ['/login', '/sign-up', '/admin/login'];

export default async function middleware(req: NextRequest) {
  const path = req.nextUrl.pathname;
  const isProtectedAdminRoute = protectedAdminRoutes.includes(path);
  const isProtectedStudentRoute = protectedStudentRoutes.includes(path);
  const isPublicRoute = publicRoutes.includes(path);

  // 2. Decrypt the session from the cookie
  const cookie = req.cookies.get('session')?.value;
  const session = await decrypt(cookie || '');

  // 3. Admin Redirect Logic
  if (isProtectedAdminRoute && (!session || session.role !== 'ADMIN')) {
    return NextResponse.redirect(new URL('/admin/login', req.nextUrl));
  }

  // 4. Student Redirect Logic
  if (isProtectedStudentRoute && (!session || session.role !== 'STUDENT')) {
    return NextResponse.redirect(new URL('/login', req.nextUrl));
  }
  
  // 5. Public Route Logic for Logged-in Users
  if (isPublicRoute && session) {
      if (session.role === 'ADMIN') {
        return NextResponse.redirect(new URL('/admin/dashboard', req.nextUrl));
      }
      if (session.role === 'STUDENT') {
        return NextResponse.redirect(new URL('/student/dashboard', req.nextUrl));
      }
  }

  return NextResponse.next();
}

// 6. Matcher to run middleware only on specific paths
export const config = {
  matcher: ['/admin/:path*', '/student/:path*', '/login', '/sign-up'],
};
