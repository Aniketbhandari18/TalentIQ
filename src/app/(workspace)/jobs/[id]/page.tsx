import { auth } from "@clerk/nextjs/server";
import { notFound, redirect } from "next/navigation";
import { Prisma } from "@prisma/client";

import prisma from "@/lib/prisma";
import JobDetailsView from "@/components/jobs/jobDetailsView";
import { Suspense } from "react";
import Loader from "@/components/Loader";

type PageProps = {
  params: Promise<{ id: string }>;
};

export default async function JobDetailsPage({ params }: PageProps) {
  return (
    <Suspense fallback={<Loader />}>
      <JobDetailsPageContent params={params} />
    </Suspense>
  );
}

async function JobDetailsPageContent({ params }: PageProps) {
  const { id } = await params;

  const { userId } = await auth();

  if (!userId) {
    redirect("/sign-in");
  }

  const user = await prisma.user.findUnique({
    where: {
      clerkId: userId,
    },
  });

  if (!user) {
    notFound();
  }

  const job = await prisma.job.findFirst({
    where: {
      id,
      createdById: user.id,
    },
    include: {
      skillGroups: {
        include: {
          skills: true,
        },
      },
      educationRequirement: {
        include: {
          acceptedDegrees: true,
        },
      },
      JobResponsibilities: {
        select: {
          id: true,
          responsibility: true,
          weight: true,
        },
      },
    },
  });

  if (!job) {
    notFound();
  }

  const matchWhere: Prisma.CandidateMatchWhereInput = {
    jobId: job.id,
    candidate: {
      uploadedById: user.id,
    },
  };

  const [
    candidatePoolSize,
    evaluatedCount,
    strongMatchesCount,
    otherMatchesCount,
    latestMatch,
    topMatches,
  ] = await Promise.all([
    prisma.candidate.count({
      where: {
        uploadedById: user.id,
      },
    }),

    prisma.candidateMatch.count({
      where: matchWhere,
    }),

    prisma.candidateMatch.count({
      where: {
        ...matchWhere,
        overallScore: {
          gte: 75,
        },
      },
    }),

    prisma.candidateMatch.count({
      where: {
        ...matchWhere,
        overallScore: {
          lt: 75,
        },
      },
    }),

    prisma.candidateMatch.findFirst({
      where: matchWhere,
      orderBy: {
        createdAt: "desc",
      },
      select: {
        createdAt: true,
      },
    }),

    prisma.candidateMatch.findMany({
      where: matchWhere,
      orderBy: [
        {
          overallScore: {
            sort: "desc",
            nulls: "last",
          },
        },
        {
          createdAt: "asc",
        },
      ],
      take: 5,
      select: {
        id: true,
        candidateId: true,
        overallScore: true,
        skillScore: true,
        experienceScore: true,
        responsibilityScore: true,
        educationScore: true,
        candidate: {
          select: {
            id: true,
            name: true,
          },
        },
      },
    }),
  ]);

  return (
    <JobDetailsView
      job={job}
      candidatePoolSize={candidatePoolSize}
      evaluatedCount={evaluatedCount}
      strongMatchesCount={strongMatchesCount}
      otherMatchesCount={otherMatchesCount}
      latestMatchCreatedAt={latestMatch?.createdAt ?? null}
      topMatches={topMatches}
    />
  );
}
