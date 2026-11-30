import { auth } from "@clerk/nextjs/server";
import { notFound, redirect } from "next/navigation";
import prisma from "@/lib/prisma";
import CandidateProfile from "@/components/candidates/candidateProfile";
import { Suspense } from "react";
import Loader from "@/components/Loader";
import { supabase } from "@/lib/supabase/server";

type PageProps = {
  params: Promise<{ id: string }>;
};

export default async function CandidateProfilePage({ params }: PageProps) {
  return (
    <Suspense fallback={<Loader />}>
      <CandidateProfilePageContent params={params} />
    </Suspense>
  );
}

async function CandidateProfilePageContent({ params }: PageProps) {
  const { userId } = await auth();

  if (!userId) {
    redirect("/sign-in");
  }

  const { id } = await params;

  const user = await prisma.user.findUnique({
    where: { clerkId: userId },
    select: { id: true },
  });

  if (!user) {
    notFound();
  }

  const candidate = await prisma.candidate.findFirst({
    where: {
      id,
      uploadedById: user.id,
    },
    include: {
      resume: true,
      skillEvidence: true,
      experience: true,
      projects: true,
      education: true,
      candidateMatches: {
        include: {
          job: true,
        },
      },
    },
  });

  if (!candidate) {
    notFound();
  }

  let resumeSignedUrl: string | null = null;
  let resumeDownloadUrl: string | null = null;

  if (candidate.resume?.fileUrl) {
    const { data: previewData, error: previewError } = await supabase.storage
      .from("Resumes")
      .createSignedUrl(candidate.resume.fileUrl, 60 * 10);

    if (previewError) {
      console.error("Preview URL error:", previewError.message);
    } else {
      resumeSignedUrl = previewData.signedUrl;
    }

    const { data: downloadData, error: downloadError } = await supabase.storage
      .from("Resumes")
      .createSignedUrl(candidate.resume.fileUrl, 60 * 10, {
        download: candidate.resume.fileName,
      });

    if (downloadError) {
      console.error("Download URL error:", downloadError.message);
    } else {
      resumeDownloadUrl = downloadData.signedUrl;
    }
  } else {
    console.error("Resume file path is missing for candidate:", candidate.id);
  }

  return (
    <CandidateProfile
      candidate={candidate}
      resumeSignedUrl={resumeSignedUrl}
      resumeDownloadUrl={resumeDownloadUrl}
    />
  );
}
