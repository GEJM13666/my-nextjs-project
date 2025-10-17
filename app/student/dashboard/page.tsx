import { getSession } from "@/lib/session";
import { redirect } from "next/navigation";
import { PhaseTwoDashboard } from "./_components/PhaseTwoDashboard";
import { ApplicationPhase } from "@prisma/client";
import { PhaseOneDashboard } from "./_components/PhaseOneDashboard";
import prisma from "@/lib/prisma";

// Server component to fetch session and application status
export default async function StudentDashboardPage() {
    const session = await getSession();

    if(!session || session.role !== 'STUDENT'){
        redirect('/login');
    }

    const application = await prisma.application.findUnique({
        where: { userId: session.userId },
        include: { documents: true, user: true } // Include user for PhaseTwoDashboard
    });

    if (!application) {
        return <div>เกิดข้อผิดพลาด: ไม่พบข้อมูลการสมัคร</div>
    }

    return (
        <div className="min-h-screen bg-gray-50 p-4 sm:p-8">
            {application.phase === ApplicationPhase.PHASE_TWO_ENROLLMENT ? (
                <PhaseTwoDashboard application={application} />
            ) : (
                <PhaseOneDashboard application={application} />
            )}
        </div>
    );
}
