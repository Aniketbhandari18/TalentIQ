import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import prisma from "@/lib/prisma";
import { Suspense } from "react";
import Loader from "@/components/Loader";
import CandidatesView from "@/components/candidates/candidatesView";

export default async function CandidatesPage() {
  return (
    <Suspense fallback={<Loader />}>
      <CandidatesPageContent />
    </Suspense>
  );
}

async function CandidatesPageContent() {
  const { userId } = await auth();

  if (!userId) {
    redirect("/sign-in");
  }

  const user = await prisma.user.findUnique({
    where: { clerkId: userId },
    select: { id: true },
  });

  if (!user) {
    redirect("/sign-in");
  }

  const resumes = await prisma.resume.findMany({
    where: {
      uploadedById: user.id,
    },
    include: {
      candidate: {
        include: {
          experience: true,
          skillEvidence: true,
        },
      },
    },
    orderBy: {
      createdAt: "desc",
    },
  });

  return <CandidatesView resumes={resumes} />;
}
