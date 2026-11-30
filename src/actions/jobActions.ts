"use server";

import { auth } from "@clerk/nextjs/server";
import { revalidatePath } from "next/cache";
// import { prisma } from "@/lib/prisma";
import { JobStatus } from "@prisma/client";
import prisma from "@/lib/prisma";

async function getAuthenticatedUser() {
  const { userId } = await auth();

  if (!userId) {
    throw new Error("You must be logged in to perform this action.");
  }

  const user = await prisma.user.findUnique({
    where: {
      clerkId: userId,
    },
    select: {
      id: true,
    },
  });

  if (!user) {
    throw new Error("User not found.");
  }

  return user;
}

async function getOwnedJob(jobId: string, userId: string) {
  const job = await prisma.job.findFirst({
    where: {
      id: jobId,
      createdById: userId,
    },
    select: {
      id: true,
      title: true,
      status: true,
    },
  });

  if (!job) {
    throw new Error("Job not found or you don't have permission to access it.");
  }

  return job;
}

function revalidateJobPages(jobId: string) {
  revalidatePath("/jobs");
  revalidatePath(`/jobs/${jobId}`);
}

export async function activateJobAction(jobId: string) {
  const user = await getAuthenticatedUser();
  const job = await getOwnedJob(jobId, user.id);

  if (job.status === JobStatus.ACTIVE) {
    throw new Error("This job is already active.");
  }

  await prisma.job.update({
    where: {
      id: job.id,
    },
    data: {
      status: JobStatus.ACTIVE,
    },
  });

  revalidateJobPages(jobId);
}

export async function closeJobAction(jobId: string) {
  const user = await getAuthenticatedUser();
  const job = await getOwnedJob(jobId, user.id);

  if (job.status === JobStatus.CLOSED) {
    throw new Error("This job is already closed.");
  }

  await prisma.job.update({
    where: {
      id: job.id,
    },
    data: {
      status: JobStatus.CLOSED,
    },
  });

  revalidateJobPages(jobId);
}

export async function deleteJobAction(jobId: string) {
  const user = await getAuthenticatedUser();
  const job = await getOwnedJob(jobId, user.id);

  await prisma.job.delete({
    where: {
      id: job.id,
    },
  });

  revalidatePath("/jobs");
}
