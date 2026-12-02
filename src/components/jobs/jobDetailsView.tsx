"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { Prisma } from "@prisma/client";
import {
  AlertCircle,
  Archive,
  ArrowLeft,
  Briefcase,
  CalendarDays,
  Check,
  GraduationCap,
  Loader2,
  MapPin,
  Play,
  Sparkles,
  Trash2,
  Users,
} from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import {
  SectionCard,
  StatCard,
  RequirementTypeBadge,
} from "@/components/shared/primitives";
import {
  ExtractionStatusPill,
  JobStatusPill,
  ScoreRing,
} from "@/components/shared/status";
import {
  EDUCATION_LEVEL_LABEL,
  SKILL_GROUP_TYPE_INFO,
  formatDate,
  formatExperienceRange,
  formatRelative,
} from "@/lib/talentUtils";
import { JobConfirmDialogs, activateJob } from "@/components/jobs/jobActions";
import { useBreadcrumbContext } from "../app/BreadcrumbContext";
import ReactMarkdown from "react-markdown";

type JobDetailsJob = Prisma.JobGetPayload<{
  include: {
    skillGroups: {
      include: {
        skills: true;
      };
    };
    educationRequirement: {
      include: {
        acceptedDegrees: true;
      };
    };
    JobResponsibilities: {
      select: {
        id: true;
        responsibility: true;
        weight: true;
      };
    };
  };
}>;

type JobDetailsMatch = Prisma.CandidateMatchGetPayload<{
  select: {
    id: true;
    candidateId: true;
    overallScore: true;
    skillScore: true;
    experienceScore: true;
    responsibilityScore: true;
    educationScore: true;
    candidate: {
      select: {
        id: true;
        name: true;
      };
    };
  };
}>;

type JobDetailsViewProps = {
  job: JobDetailsJob;
  candidatePoolSize: number;
  evaluatedCount: number;
  strongMatchesCount: number;
  otherMatchesCount: number;
  latestMatchCreatedAt: Date | null;
  topMatches: JobDetailsMatch[];
};

export default function JobDetailsView({
  job,
  candidatePoolSize,
  evaluatedCount,
  strongMatchesCount,
  otherMatchesCount,
  latestMatchCreatedAt,
  topMatches,
}: JobDetailsViewProps) {
  const { setJobTitle } = useBreadcrumbContext();

  useEffect(() => {
    setJobTitle(job.title);
  }, [job.title, setJobTitle]);

  const [confirm, setConfirm] = useState<null | "delete" | "close">(null);
  const [isEvaluating, setIsEvaluating] = useState(false);
  const [isActivating, setIsActivating] = useState(false);

  const router = useRouter();

  const isExtractionInProgress =
    job.extractionStatus === "PENDING" || job.extractionStatus === "PROCESSING";

  const hasUnevaluatedCandidates = candidatePoolSize > evaluatedCount;

  const canEvaluate =
    job.extractionStatus === "COMPLETED" &&
    job.skillGroups.length > 0 &&
    candidatePoolSize > 0 &&
    hasUnevaluatedCandidates;

  const canViewResults = evaluatedCount > 0;

  const isEvaluationButtonDisabled =
    isEvaluating || (!canEvaluate && !canViewResults);

  let evaluationTooltipMessage: string | null = null;

  if (isEvaluating) {
    evaluationTooltipMessage = "Evaluation is being started.";
  } else if (isExtractionInProgress) {
    evaluationTooltipMessage =
      "Wait for requirement extraction to complete before evaluating candidates.";
  } else if (job.extractionStatus === "FAILED") {
    evaluationTooltipMessage =
      "Requirement extraction failed. Fix the job requirements before evaluating candidates.";
  } else if (job.skillGroups.length === 0) {
    evaluationTooltipMessage =
      "Add skill requirements before evaluating candidates.";
  } else if (candidatePoolSize === 0) {
    evaluationTooltipMessage = "There are no candidates available to evaluate.";
  } else if (!hasUnevaluatedCandidates && canViewResults) {
    evaluationTooltipMessage =
      "All candidates have been evaluated. View the existing results.";
  }

  async function handleEvaluateCandidates() {
    if (isEvaluating) return;

    // If there are no remaining candidates to evaluate,
    // open the existing matching results.
    if (!hasUnevaluatedCandidates && canViewResults) {
      router.push(`/jobs/${job.id}/matches`);
      return;
    }

    // If evaluation cannot currently run but results exist,
    // allow the recruiter to view those results.
    if (!canEvaluate && canViewResults) {
      router.push(`/jobs/${job.id}/matches`);
      return;
    }

    if (!canEvaluate) return;

    setIsEvaluating(true);

    try {
      const response = await fetch("/api/job/evaluate", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          jobId: job.id,
        }),
      });

      if (!response.ok) {
        toast.error("Failed to start evaluation.");
        return;
      }

      toast.success("Evaluation queued. Results will update after processing.");

      router.push(`/jobs/${job.id}/matches`);
    } catch {
      toast.error("Something went wrong. Please try again.");
    } finally {
      setIsEvaluating(false);
    }
  }

  const evaluationButtonLabel = isEvaluating
    ? "Starting evaluation..."
    : evaluatedCount > 0 && !hasUnevaluatedCandidates
      ? "View matching results"
      : evaluatedCount > 0
        ? "Evaluate remaining candidates"
        : "Evaluate candidates";

  async function handleActivateJob() {
    if (isActivating) return;

    setIsActivating(true);

    try {
      await activateJob(job);
    } finally {
      setIsActivating(false);
    }
  }

  return (
    <div className="space-y-6">
      <Button
        variant="ghost"
        size="sm"
        className="-ml-2 text-muted-foreground"
        asChild
      >
        <Link href="/jobs">
          <ArrowLeft />
          Jobs
        </Link>
      </Button>

      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div className="min-w-0">
          <div className="mb-2 flex flex-wrap items-center gap-2">
            <JobStatusPill status={job.status} />
            <ExtractionStatusPill status={job.extractionStatus} />
          </div>

          <h1 className="wrap-break-word text-2xl font-semibold tracking-tight">
            {job.title}
          </h1>

          <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted-foreground">
            <span className="flex items-center gap-1.5">
              <MapPin className="size-3.5" />
              {job.location ?? "No location"}
            </span>

            <span className="flex items-center gap-1.5">
              <Briefcase className="size-3.5" />
              {formatExperienceRange(job.minExperience, job.maxExperience)}
            </span>

            <span className="flex items-center gap-1.5">
              <CalendarDays className="size-3.5" />
              Created {formatDate(job.createdAt)}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {job.status === "ACTIVE" ? (
            <Button variant="outline" onClick={() => setConfirm("close")}>
              <Archive />
              Close
            </Button>
          ) : (
            <Button
              variant="outline"
              disabled={isActivating}
              onClick={handleActivateJob}
            >
              {isActivating ? (
                <>
                  <Loader2 className="animate-spin" />
                  Activating...
                </>
              ) : (
                <>
                  <Play />
                  Activate
                </>
              )}
            </Button>
          )}

          <Button
            variant="ghost"
            size="icon"
            onClick={() => setConfirm("delete")}
            aria-label="Delete job"
            className="text-muted-foreground hover:text-destructive"
          >
            <Trash2 />
          </Button>

          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <span tabIndex={isEvaluationButtonDisabled ? 0 : undefined}>
                  <Button
                    disabled={isEvaluationButtonDisabled}
                    onClick={handleEvaluateCandidates}
                  >
                    <Sparkles />
                    {evaluationButtonLabel}
                  </Button>
                </span>
              </TooltipTrigger>

              {evaluationTooltipMessage && (
                <TooltipContent>{evaluationTooltipMessage}</TooltipContent>
              )}
            </Tooltip>
          </TooltipProvider>
        </div>
      </div>

      {job.extractionStatus === "FAILED" && (
        <div className="flex items-start gap-3 rounded-xl border border-destructive/30 bg-destructive-soft p-4">
          <AlertCircle className="mt-0.5 size-4 shrink-0 text-destructive" />

          <div className="flex-1 text-sm">
            <p className="font-medium">Requirement extraction failed</p>

            <p className="text-muted-foreground">{job.extractionError}</p>
          </div>
        </div>
      )}

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard
          label="Candidate pool"
          value={candidatePoolSize}
          icon={Users}
          hint="Available to evaluate"
        />

        <StatCard
          label="Evaluated"
          value={evaluatedCount}
          hint={
            latestMatchCreatedAt
              ? `Latest match ${formatRelative(latestMatchCreatedAt)}`
              : "Not evaluated yet"
          }
        />

        <StatCard
          label="Strong matches"
          value={strongMatchesCount}
          hint="Score 75+"
        />

        <StatCard
          label="Other matches"
          value={otherMatchesCount}
          hint="Score below 75"
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_22rem]">
        <div className="min-w-0 space-y-6">
          <SectionCard
            title="Candidate matches"
            action={
              <Button
                variant="outline"
                size="sm"
                asChild
                disabled={!canViewResults}
              >
                <Link href={`/jobs/${job.id}/matches`}>
                  <Sparkles />
                  View matching results
                </Link>
              </Button>
            }
          >
            {topMatches.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                No candidate matches yet.
              </p>
            ) : (
              <ul className="divide-y">
                {topMatches.map((result) => (
                  <li key={result.id}>
                    <Link
                      href={`/jobs/${job.id}/matches/${result.candidateId}`}
                      className="flex items-center gap-3 py-3 hover:bg-accent"
                    >
                      <ScoreRing
                        value={result.overallScore || 0}
                        size={38}
                        stroke={3.5}
                      />

                      <div className="min-w-0 flex-1">
                        <p className="wrap-break-word text-sm font-medium">
                          {result.candidate.name ?? "Unnamed candidate"}
                        </p>

                        <p className="mt-1 text-xs text-muted-foreground">
                          Skills {result.skillScore?.toFixed() ?? "—"} ·
                          Responsibilities{" "}
                          {result.responsibilityScore?.toFixed() ?? "—"} ·
                          Education {result.educationScore?.toFixed() ?? "—"} ·
                          Experience {result.experienceScore?.toFixed() ?? "—"}
                        </p>
                      </div>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </SectionCard>

          <SectionCard title="Description">
            <div className="text-sm text-foreground/80">
              <ReactMarkdown
                components={{
                  h1: ({ children }) => (
                    <h1 className="mb-4 text-2xl font-bold text-foreground">
                      {children}
                    </h1>
                  ),
                  h2: ({ children }) => (
                    <h2 className="mb-3 mt-6 text-xl font-semibold text-foreground">
                      {children}
                    </h2>
                  ),
                  p: ({ children }) => (
                    <p className="mb-4 leading-7">{children}</p>
                  ),
                  ul: ({ children }) => (
                    <ul className="mb-4 ml-6 list-disc space-y-2">
                      {children}
                    </ul>
                  ),
                  li: ({ children }) => (
                    <li className="leading-7">{children}</li>
                  ),
                  strong: ({ children }) => (
                    <strong className="font-semibold text-foreground">
                      {children}
                    </strong>
                  ),
                }}
              >
                {job.description}
              </ReactMarkdown>
            </div>
          </SectionCard>

          <SectionCard title="Responsibilities">
            {job.JobResponsibilities.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                No responsibilities listed.
              </p>
            ) : (
              <ul className="space-y-2">
                {job.JobResponsibilities.map((responsibility) => (
                  <li key={responsibility.id} className="flex gap-2.5 text-sm">
                    <Check className="mt-0.5 size-4 shrink-0 text-primary" />

                    <div className="min-w-0 flex-1">
                      <p>{responsibility.responsibility}</p>

                      <p className="mt-1 text-xs text-muted-foreground">
                        Weight {responsibility.weight}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </SectionCard>

          <SkillGroupsDisplay job={job} />
        </div>

        <aside className="space-y-6">
          <EducationRequirementDisplay job={job} />
        </aside>
      </div>

      <JobConfirmDialogs
        job={job}
        confirm={confirm}
        onChange={setConfirm}
        afterDelete={() => router.push("/jobs")}
      />
    </div>
  );
}

function SkillGroupsDisplay({ job }: { job: JobDetailsJob }) {
  return (
    <SectionCard
      title="Skill requirements"
      description="ALL = every skill required · ANY = at least one · PREFERRED = nice to have"
    >
      {job.skillGroups.length === 0 ? (
        <p className="text-sm text-muted-foreground">No skill groups yet.</p>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          {job.skillGroups.map((group) => (
            <div
              key={group.id}
              className={
                group.requirementType === "PREFERRED"
                  ? "rounded-lg border border-dashed p-4"
                  : "rounded-lg border p-4"
              }
            >
              <div className="flex items-center justify-between gap-2">
                <p className="truncate text-sm font-medium">{group.category}</p>

                <RequirementTypeBadge type={group.requirementType} />
              </div>

              <p className="mt-0.5 text-xs text-muted-foreground">
                {SKILL_GROUP_TYPE_INFO[group.requirementType].description}
              </p>

              <div className="mt-3 flex flex-wrap gap-1.5">
                {group.skills.map((skill) => (
                  <span
                    key={skill.id}
                    className="rounded-md bg-muted px-2 py-0.5 text-xs"
                  >
                    {skill.name}
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </SectionCard>
  );
}

function EducationRequirementDisplay({ job }: { job: JobDetailsJob }) {
  const educationRequirement = job.educationRequirement;

  return (
    <SectionCard title="Education requirement">
      {!educationRequirement ? (
        <p className="text-sm text-muted-foreground">
          No education requirement.
        </p>
      ) : (
        <div className="space-y-4 text-sm">
          <dl className="grid grid-cols-2 gap-3">
            <div>
              <dt className="text-xs text-muted-foreground">Minimum level</dt>

              <dd className="font-medium">
                {educationRequirement.minEducationLevel
                  ? EDUCATION_LEVEL_LABEL[
                      educationRequirement.minEducationLevel
                    ]
                  : "Any"}
              </dd>
            </div>

            <div>
              <dt className="text-xs text-muted-foreground">Mandatory</dt>

              <dd className="font-medium">
                {educationRequirement.isMandatory ? "Yes" : "No"}
              </dd>
            </div>

            <div className="col-span-2">
              <dt className="text-xs text-muted-foreground">Related degrees</dt>

              <dd className="font-medium">
                {educationRequirement.relatedDegreesAllowed
                  ? `Allowed${
                      educationRequirement.relatedDegreeFieldsOfStudy.length
                        ? ` · ${educationRequirement.relatedDegreeFieldsOfStudy.join(", ")}`
                        : ""
                    }`
                  : "Not allowed"}
              </dd>
            </div>
          </dl>

          <div className="space-y-2">
            <p className="text-xs text-muted-foreground">Accepted degrees</p>

            {educationRequirement.acceptedDegrees.length === 0 && (
              <p className="text-muted-foreground">Any degree</p>
            )}

            {educationRequirement.acceptedDegrees.map((degree) => (
              <div key={degree.id} className="rounded-lg border p-3">
                <p className="flex items-center gap-2 font-medium">
                  <GraduationCap className="size-4 text-muted-foreground" />
                  {degree.degreeName}
                </p>

                <p className="mt-1 text-xs text-muted-foreground">
                  {degree.acceptedFieldOfStudy.length
                    ? degree.acceptedFieldOfStudy.join(", ")
                    : "Any field"}
                  {" · "}
                  {degree.isFieldOfStudyMandatory
                    ? "field required"
                    : "field flexible"}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}
    </SectionCard>
  );
}
