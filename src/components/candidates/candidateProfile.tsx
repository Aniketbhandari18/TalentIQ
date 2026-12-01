"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Briefcase,
  Download,
  ExternalLink,
  Eye,
  FileText,
  FolderGit2,
  GraduationCap,
  Mail,
  MapPin,
  Phone,
} from "lucide-react";
import { FaLinkedin } from "react-icons/fa";
import type { ComponentType, SVGProps } from "react";
import type { Prisma } from "@prisma/client";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { InitialsAvatar, SectionCard } from "@/components/shared/primitives";
import { ResumeStatusPill, ScoreRing } from "@/components/shared/status";
import {
  EDUCATION_LEVEL_LABEL,
  experienceMonths,
  formatDate,
  formatExperience,
  formatFileSize,
  formatGrade,
  formatMonthYear,
  totalExperienceMonths,
} from "@/lib/talentUtils";
import { SkillEvidence } from "./skillEvidence";
import { capitalizeName } from "@/lib/capitalize";
import { useBreadcrumbContext } from "../app/BreadcrumbContext";

type IconComponent = ComponentType<SVGProps<SVGSVGElement>>;

type CandidateData = Prisma.CandidateGetPayload<{
  include: {
    resume: true;
    skillEvidence: true;
    experience: true;
    projects: true;
    education: true;
    candidateMatches: {
      include: {
        job: true;
      };
    };
  };
}>;

type CandidateProfileProps = {
  candidate: CandidateData;
  resumeSignedUrl: string | null;
  resumeDownloadUrl: string | null;
};

export default function CandidateProfile({
  candidate,
  resumeSignedUrl,
  resumeDownloadUrl,
}: CandidateProfileProps) {
  const { setCandidateName } = useBreadcrumbContext();
  const [preview, setPreview] = useState(false);

  useEffect(() => {
    setCandidateName(capitalizeName(candidate.name ?? "Unnamed Candidate"));
  }, [candidate.name, setCandidateName]);

  const resume = candidate.resume;

  const total = totalExperienceMonths(
    candidate.experience as Parameters<typeof totalExperienceMonths>[0],
  );

  const sortedExp = [...candidate.experience].sort(
    (a, b) =>
      (Date.parse(String(b.startDate ?? "")) || 0) -
      (Date.parse(String(a.startDate ?? "")) || 0),
  );

  const sortedEdu = [...candidate.education].sort(
    (a, b) => (Number(b.endYear) || 0) - (Number(a.endYear) || 0),
  );

  const skills = [...new Set(candidate.normalizedSkills)];

  const candidateEvals = candidate.candidateMatches.filter(
    (match) => match.job,
  );

  return (
    <div className="space-y-6">
      <Button
        variant="ghost"
        size="sm"
        className="-ml-2 text-muted-foreground"
        asChild
      >
        <Link href="/candidates">
          <ArrowLeft /> Candidates
        </Link>
      </Button>

      {/* header */}
      <div className="rounded-xl border bg-card p-5 shadow-card sm:p-6">
        <div className="flex flex-col gap-5 md:flex-row md:items-start md:justify-between">
          <div className="flex min-w-0 items-start gap-4">
            <InitialsAvatar
              name={capitalizeName(candidate.name || "Candidate")}
              className="size-14 text-lg"
            />

            <div className="min-w-0">
              <h1 className="wrap-break-word text-2xl font-semibold tracking-tight">
                {capitalizeName(candidate.name || "Unnamed candidate")}
              </h1>

              <p className="mt-0.5 text-sm text-muted-foreground">
                {sortedExp[0]
                  ? `${sortedExp[0].position} · ${sortedExp[0].company}`
                  : "No current role listed"}
              </p>

              <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1.5 text-sm text-muted-foreground">
                <ContactItem
                  icon={Mail}
                  value={candidate.email}
                  href={
                    candidate.email ? `mailto:${candidate.email}` : undefined
                  }
                />

                <ContactItem icon={Phone} value={candidate.phone} />

                <ContactItem icon={MapPin} value={candidate.location} />

                <ContactItem
                  icon={FaLinkedin}
                  value={candidate.linkedIn}
                  href={
                    candidate.linkedIn
                      ? `https://${candidate.linkedIn.replace(
                          /^https?:\/\//,
                          "",
                        )}`
                      : undefined
                  }
                />
              </div>
            </div>
          </div>

          <div className="flex shrink-0 flex-wrap gap-2">
            {resume && (
              <>
                <Button
                  variant="outline"
                  onClick={() => setPreview(true)}
                  disabled={!resumeSignedUrl}
                >
                  <Eye /> Preview resume
                </Button>

                <Button asChild disabled={!resumeDownloadUrl}>
                  <a
                    href={resumeDownloadUrl ?? undefined}
                    download={resume.fileName}
                  >
                    <Download /> Download
                  </a>
                </Button>
              </>
            )}
          </div>
        </div>

        <div className="mt-6 grid grid-cols-2 gap-4 border-t pt-5 sm:grid-cols-4">
          <Meta
            label="Total experience"
            value={formatExperience(total)}
            hint="Derived from roles"
          />

          <Meta label="Roles" value={String(candidate.experience.length)} />

          <Meta label="Projects" value={String(candidate.projects.length)} />

          <Meta label="Added" value={formatDate(candidate.createdAt)} />
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_20rem]">
        <div className="min-w-0 space-y-6">
          <SkillEvidence evidence={candidate.skillEvidence} />

          <SectionCard
            title="Work experience"
            description={`${formatExperience(total)} total, overlapping roles merged`}
          >
            {sortedExp.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                No work experience found in resume.
              </p>
            ) : (
              <ol className="relative space-y-6 border-l pl-6">
                {sortedExp.map((e) => (
                  <li key={e.id} className="relative">
                    <span className="absolute -left-7.25 top-1 grid size-3 place-items-center rounded-full border-2 border-card bg-primary" />

                    <div className="flex flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between">
                      <div className="min-w-0">
                        <p className="font-medium">{e.position}</p>

                        <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
                          <Briefcase className="size-3.5" />
                          {e.company}
                        </p>
                      </div>

                      <p className="shrink-0 text-xs text-muted-foreground tabular-nums">
                        {e.startDate
                          ? formatMonthYear(String(e.startDate))
                          : "Start date not listed"}{" "}
                        – {formatMonthYear(String(e.endDate ?? ""))}
                        {e.startDate
                          ? ` · ${formatExperience(
                              experienceMonths(
                                e as Parameters<typeof experienceMonths>[0],
                              ),
                            )}`
                          : ""}
                      </p>
                    </div>

                    {e.points.length > 0 ? (
                      <ul className="mt-3 list-disc space-y-2 pl-4 text-sm leading-relaxed text-foreground/80">
                        {e.points.map((point, i) => (
                          <li key={i}>{point}</li>
                        ))}
                      </ul>
                    ) : (
                      e.description && (
                        <p className="mt-2 text-sm leading-relaxed text-foreground/80">
                          {e.description}
                        </p>
                      )
                    )}
                  </li>
                ))}
              </ol>
            )}
          </SectionCard>

          <SectionCard title="Projects">
            {candidate.projects.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                No projects found in resume.
              </p>
            ) : (
              <div className="grid gap-3 sm:grid-cols-2">
                {candidate.projects.map((p) => (
                  <div key={p.id} className="rounded-lg border p-4">
                    <div className="flex items-start justify-between gap-2">
                      <p className="flex min-w-0 items-center gap-2 font-medium">
                        <FolderGit2 className="size-4 shrink-0 text-muted-foreground" />
                        <span className="truncate">{p.title}</span>
                      </p>

                      {p.projectUrl && (
                        <a
                          href={`https://${p.projectUrl.replace(
                            /^https?:\/\//,
                            "",
                          )}`}
                          target="_blank"
                          rel="noreferrer"
                          className="text-muted-foreground hover:text-foreground"
                          aria-label="Open project"
                        >
                          <ExternalLink className="size-4" />
                        </a>
                      )}
                    </div>

                    {p.points.length > 0 ? (
                      <ul className="mt-3 list-disc space-y-2 pl-4 text-sm text-muted-foreground">
                        {p.points.map((point, i) => (
                          <li key={i}>{point}</li>
                        ))}
                      </ul>
                    ) : (
                      p.description && (
                        <p className="mt-2 text-sm text-muted-foreground">
                          {p.description}
                        </p>
                      )
                    )}

                    <div className="mt-3 flex flex-wrap gap-1">
                      {p.technologies.map((technology) => (
                        <span
                          key={technology}
                          className="rounded-md bg-muted px-1.5 py-0.5 text-xs"
                        >
                          {technology}
                        </span>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </SectionCard>

          <SectionCard title="Education">
            {sortedEdu.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                No education details found in resume.
              </p>
            ) : (
              <ul className="space-y-4">
                {sortedEdu.map((ed) => (
                  <li key={ed.id} className="flex gap-3">
                    <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-muted">
                      <GraduationCap className="size-4 text-muted-foreground" />
                    </span>

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-col gap-0.5 sm:flex-row sm:items-baseline sm:justify-between">
                        <p className="font-medium">
                          {[ed.degree, ed.fieldOfStudy]
                            .filter(Boolean)
                            .join(" · ") ||
                            EDUCATION_LEVEL_LABEL[ed.educationLevel]}
                        </p>

                        <p className="text-xs text-muted-foreground tabular-nums">
                          {ed.startYear ?? "—"} – {ed.endYear ?? "—"}
                        </p>
                      </div>

                      <p className="text-sm text-muted-foreground">
                        {ed.institution ?? "Institution not listed"}
                      </p>

                      <div className="mt-1.5 flex flex-wrap gap-2 text-xs">
                        <span className="rounded-md border px-1.5 py-0.5">
                          {EDUCATION_LEVEL_LABEL[ed.educationLevel]}
                        </span>

                        {formatGrade(ed.gradeType, ed.grade) && (
                          <span className="rounded-md bg-muted px-1.5 py-0.5">
                            {formatGrade(ed.gradeType, ed.grade)}
                          </span>
                        )}
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </SectionCard>
        </div>

        <aside className="space-y-6">
          <SectionCard
            title="Skills"
            description={`${skills.length} extracted`}
          >
            <div className="flex flex-wrap gap-1.5">
              {skills.length === 0 && (
                <p className="text-sm text-muted-foreground">
                  No skills extracted.
                </p>
              )}

              {skills.map((skill) => (
                <span
                  key={skill}
                  className="rounded-md border bg-card px-2 py-1 text-xs"
                >
                  {skill}
                </span>
              ))}
            </div>
          </SectionCard>

          {resume && (
            <ResumeCard
              resume={resume}
              resumeSignedUrl={resumeSignedUrl}
              resumeDownloadUrl={resumeDownloadUrl}
              onPreview={() => setPreview(true)}
            />
          )}

          <SectionCard
            title="Evaluations"
            description="Scores belong to each job evaluation"
          >
            {candidateEvals.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                Not evaluated against any job yet.
              </p>
            ) : (
              <ul className="space-y-3">
                {candidateEvals.map((match) => (
                  <li key={match.id}>
                    <Link
                      href={`/jobs/${match.job.id}/matches/${candidate.id}`}
                      className="-m-1 flex items-center gap-3 rounded-lg p-1 hover:bg-accent"
                    >
                      <ScoreRing
                        value={match.overallScore ?? 0}
                        size={38}
                        stroke={3.5}
                      />

                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium">
                          {match.job.title}
                        </p>
                      </div>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </SectionCard>
        </aside>
      </div>

      {resume && (
        <ResumePreviewDialog
          open={preview}
          onOpenChange={setPreview}
          resumeName={resume.fileName}
          resumeSignedUrl={resumeSignedUrl}
        />
      )}
    </div>
  );
}

function ContactItem({
  icon: Icon,
  value,
  href,
}: {
  icon: IconComponent;
  value: string | null;
  href?: string;
}) {
  if (!value) return null;

  const content = (
    <span className="inline-flex min-w-0 items-center gap-1.5">
      <Icon className="size-3.5 shrink-0" />
      <span className="truncate">{value}</span>
    </span>
  );

  return href ? (
    <a
      href={href}
      target={href.startsWith("mailto:") ? undefined : "_blank"}
      rel="noreferrer"
      className="min-w-0 hover:text-foreground"
    >
      {content}
    </a>
  ) : (
    content
  );
}

function Meta({
  label,
  value,
  hint,
}: {
  label: string;
  value: string;
  hint?: string;
}) {
  return (
    <div>
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="mt-0.5 font-medium">{value}</p>
      {hint && <p className="text-[11px] text-muted-foreground">{hint}</p>}
    </div>
  );
}

function ResumeCard({
  resume,
  resumeSignedUrl,
  resumeDownloadUrl,
  onPreview,
}: {
  resume: NonNullable<CandidateData["resume"]>;
  resumeSignedUrl: string | null;
  resumeDownloadUrl: string | null;
  onPreview: () => void;
}) {
  return (
    <SectionCard title="Original resume">
      <div className="flex items-center gap-3">
        <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-destructive-soft">
          <FileText className="size-5 text-destructive" />
        </span>

        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium" title={resume.fileName}>
            {resume.fileName}
          </p>

          <p className="text-xs text-muted-foreground">
            {formatFileSize(resume.fileSize)} · {formatDate(resume.createdAt)}
          </p>
        </div>
      </div>

      <div className="mt-3 flex items-center justify-between">
        <ResumeStatusPill status={resume.status} />

        <div className="flex gap-1">
          <Button
            variant="ghost"
            size="sm"
            onClick={onPreview}
            disabled={!resumeSignedUrl}
          >
            <Eye /> Preview
          </Button>

          <Button
            variant="ghost"
            size="sm"
            asChild
            disabled={!resumeDownloadUrl}
          >
            <a
              href={resumeDownloadUrl ?? undefined}
              download={resume.fileName}
              aria-label="Download resume"
            >
              <Download />
            </a>
          </Button>
        </div>
      </div>
    </SectionCard>
  );
}

function ResumePreviewDialog({
  open,
  onOpenChange,
  resumeName,
  resumeSignedUrl,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  resumeName: string;
  resumeSignedUrl: string | null;
}) {
  const pdfUrl = `${resumeSignedUrl}#toolbar=0&navpanes=0&view=FitH`;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex max-h-[90vh] flex-col overflow-hidden p-0 sm:max-w-3xl">
        <DialogHeader className="border-b px-6 py-4 text-left">
          <DialogTitle className="truncate">{resumeName}</DialogTitle>
          <DialogDescription>Original resume PDF</DialogDescription>
        </DialogHeader>

        <div className="min-h-0 flex-1 bg-surface">
          {resumeSignedUrl ? (
            <iframe
              src={pdfUrl}
              title={`Resume preview: ${resumeName}`}
              className="h-[75vh] w-full"
            />
          ) : (
            <div className="grid h-64 place-items-center p-6 text-sm text-muted-foreground">
              Resume preview is unavailable.
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
