"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  ArrowUpDown,
  CheckCircle2,
  FileText,
  Loader2,
  Search,
  Upload,
  Users,
  X,
} from "lucide-react";
import { toast } from "sonner";
import type { Prisma, ResumeStatus } from "@prisma/client";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

import {
  EmptyState,
  InitialsAvatar,
  PageHeader,
  SkillChips,
  StatCard,
} from "@/components/shared/primitives";
import { ResumeStatusPill } from "@/components/shared/status";
import { PaginationBar } from "@/components/shared/paginationBar";
import { useUploadDialog } from "@/components/app/uploadContext";

import {
  formatDate,
  formatExperience,
  totalExperienceMonths,
} from "@/lib/talentUtils";
import { normalizeSkill } from "@/lib/skillNormalizer";
import { capitalizeName } from "@/lib/capitalize";

type ResumeData = Prisma.ResumeGetPayload<{
  include: {
    candidate: {
      include: {
        experience: true;
        skillEvidence: true;
      };
    };
  };
}>;

type CandidateData = NonNullable<ResumeData["candidate"]>;

export interface CandidateRow {
  resume: ResumeData;
  candidate: CandidateData | null;
  experienceMonths: number | null;
}

const EXPERIENCE_BUCKETS = {
  any: { label: "Any experience", test: () => true },
  "0-2": { label: "0-2 years", test: (m: number) => m < 24 },
  "2-5": { label: "2-5 years", test: (m: number) => m >= 24 && m < 60 },
  "5-8": { label: "5-8 years", test: (m: number) => m >= 60 && m < 96 },
  "8+": { label: "8+ years", test: (m: number) => m >= 96 },
} as const;

type ExpBucket = keyof typeof EXPERIENCE_BUCKETS;
type SortKey = "recent" | "name" | "experience";

const PAGE_SIZE = 8;

function candidateSkills(candidate: CandidateData): string[] {
  const skills = [
    ...candidate.skills,
    ...candidate.normalizedSkills,
    ...candidate.skillEvidence.map((evidence) => evidence.skill),
  ];

  const seen = new Set<string>();

  return skills.filter((skill) => {
    const normalized = normalizeSkill(skill);

    if (!normalized || seen.has(normalized)) {
      return false;
    }

    seen.add(normalized);
    return true;
  });
}

export default function CandidatesView({ resumes }: { resumes: ResumeData[] }) {
  const { openUpload } = useUploadDialog();
  const router = useRouter();

  const [query, setQuery] = useState("");
  const [status, setStatus] = useState<ResumeStatus | "ALL">("ALL");
  const [exp, setExp] = useState<ExpBucket>("any");
  const [sort, setSort] = useState<SortKey>("recent");
  const [page, setPage] = useState(1);
  // const [selected, setSelected] = useState<Set<string>>(new Set());

  const rows = useMemo<CandidateRow[]>(
    () =>
      resumes.map((resume) => {
        const candidate = resume.candidate;

        return {
          resume,
          candidate,
          experienceMonths: candidate
            ? totalExperienceMonths(candidate.experience)
            : null,
        };
      }),
    [resumes],
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();

    const list = rows.filter(({ resume, candidate, experienceMonths }) => {
      if (status !== "ALL" && resume.status !== status) {
        return false;
      }

      if (
        exp !== "any" &&
        !EXPERIENCE_BUCKETS[exp].test(experienceMonths ?? 0)
      ) {
        return false;
      }

      if (q) {
        const skills = candidate ? candidateSkills(candidate) : [];

        const haystack = [
          candidate?.name,
          candidate?.email,
          resume.fileName,
          ...skills,
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();

        if (!haystack.includes(q)) {
          return false;
        }
      }

      return true;
    });

    return list.sort((a, b) => {
      if (sort === "name") {
        return (a.candidate?.name ?? a.resume.fileName).localeCompare(
          b.candidate?.name ?? b.resume.fileName,
        );
      }

      if (sort === "experience") {
        return (b.experienceMonths ?? -1) - (a.experienceMonths ?? -1);
      }

      return (
        new Date(b.resume.createdAt).getTime() -
        new Date(a.resume.createdAt).getTime()
      );
    });
  }, [rows, query, status, exp, sort]);

  const pageRows = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const hasFilters = query || status !== "ALL" || exp !== "any";

  const resetFilters = () => {
    setQuery("");
    setStatus("ALL");
    setExp("any");
    setPage(1);
  };

  const stats = {
    total: resumes.length,
    completed: resumes.filter((resume) => resume.status === "COMPLETED").length,
    processing: resumes.filter(
      (resume) => resume.status === "PROCESSING" || resume.status === "PENDING",
    ).length,
    failed: resumes.filter((resume) => resume.status === "FAILED").length,
  };

  const openRow = (row: CandidateRow) => {
    if (row.candidate) {
      router.push(`/candidates/${row.candidate.id}`);
    } else if (row.resume.status === "FAILED") {
      toast.error(row.resume.errorMessage ?? "Processing failed");
    } else {
      toast.info("This resume is still being processed.");
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Candidates"
        description="Your reusable candidate pool, built from uploaded resumes."
        actions={
          <Button onClick={openUpload}>
            <Upload /> Upload resumes
          </Button>
        }
      />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="Total records" value={stats.total} icon={FileText} />
        <StatCard
          label="Completed"
          value={stats.completed}
          icon={CheckCircle2}
        />
        <StatCard label="Processing" value={stats.processing} icon={Loader2} />
        <StatCard label="Failed" value={stats.failed} icon={AlertTriangle} />
      </div>

      <div className="rounded-xl border bg-card shadow-card">
        {/* toolbar */}
        <div className="flex flex-col gap-3 border-b p-3 sm:p-4 lg:flex-row lg:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={query}
              onChange={(event) => {
                setQuery(event.target.value);
                setPage(1);
              }}
              placeholder="Search name, email, or skill"
              className="h-9 pl-9"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Select
              value={exp}
              onValueChange={(value) => {
                setExp(value as ExpBucket);
                setPage(1);
              }}
            >
              <SelectTrigger className="h-9 w-37.5">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {Object.entries(EXPERIENCE_BUCKETS).map(([key, bucket]) => (
                  <SelectItem key={key} value={key}>
                    {bucket.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select
              value={status}
              onValueChange={(value) => {
                setStatus(value as ResumeStatus | "ALL");
                setPage(1);
              }}
            >
              <SelectTrigger className="h-9 w-35">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">All statuses</SelectItem>
                <SelectItem value="COMPLETED">Completed</SelectItem>
                <SelectItem value="PROCESSING">Processing</SelectItem>
                <SelectItem value="PENDING">Pending</SelectItem>
                <SelectItem value="FAILED">Failed</SelectItem>
              </SelectContent>
            </Select>

            <Select
              value={sort}
              onValueChange={(value) => {
                setSort(value as SortKey);
                setPage(1);
              }}
            >
              <SelectTrigger className="h-9 w-40">
                <ArrowUpDown className="size-3.5 opacity-60" />
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="recent">Recently added</SelectItem>
                <SelectItem value="name">Name (A-Z)</SelectItem>
                <SelectItem value="experience">Most experience</SelectItem>
              </SelectContent>
            </Select>

            {hasFilters ? (
              <Button variant="ghost" size="sm" onClick={resetFilters}>
                <X /> Reset
              </Button>
            ) : null}
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="p-4">
            {rows.length === 0 ? (
              <EmptyState
                icon={Users}
                title="No candidates yet"
                description="Upload a batch of PDF resumes to start building your candidate pool."
                action={
                  <Button onClick={openUpload}>
                    <Upload /> Upload resumes
                  </Button>
                }
                className="border-0"
              />
            ) : (
              <EmptyState
                icon={Search}
                title="No candidates match these filters"
                description="Try a different search term or clear some filters."
                action={
                  <Button variant="outline" onClick={resetFilters}>
                    Clear filters
                  </Button>
                }
                className="border-0"
              />
            )}
          </div>
        ) : (
          <>
            {/* desktop table */}
            <div className="hidden md:block">
              <Table>
                <TableHeader>
                  <TableRow className="hover:bg-transparent">
                    <TableHead className="pl-4">Candidate</TableHead>
                    <TableHead className="hidden xl:table-cell">
                      Location
                    </TableHead>
                    <TableHead>Experience</TableHead>
                    <TableHead>Skills</TableHead>
                    <TableHead>Resume</TableHead>
                    <TableHead className="hidden lg:table-cell">
                      Added
                    </TableHead>
                  </TableRow>
                </TableHeader>

                <TableBody>
                  {pageRows.map((row) => (
                    <TableRow
                      key={row.resume.id}
                      className="cursor-pointer"
                      onClick={() => openRow(row)}
                    >
                      <TableCell className="max-w-[16rem] pl-4">
                        <CandidateCell row={row} />
                      </TableCell>

                      <TableCell className="hidden max-w-40 truncate text-sm text-muted-foreground xl:table-cell">
                        {row.candidate?.location ?? "—"}
                      </TableCell>

                      <TableCell className="text-sm whitespace-nowrap">
                        {row.candidate
                          ? formatExperience(row.experienceMonths)
                          : "—"}
                      </TableCell>

                      <TableCell className="max-w-60">
                        {row.candidate ? (
                          <SkillChips
                            skills={candidateSkills(row.candidate)}
                            max={2}
                          />
                        ) : (
                          <span className="text-xs text-muted-foreground">
                            —
                          </span>
                        )}
                      </TableCell>

                      <TableCell>
                        <ResumeStatusPill status={row.resume.status} />
                      </TableCell>

                      <TableCell className="hidden text-sm whitespace-nowrap text-muted-foreground lg:table-cell">
                        {formatDate(row.resume.createdAt)}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>

            {/* mobile cards */}
            <ul className="divide-y md:hidden">
              {pageRows.map((row) => (
                <li
                  key={row.resume.id}
                  className="flex items-start gap-3 p-4"
                  onClick={() => openRow(row)}
                >
                  <div className="min-w-0 flex-1 space-y-2">
                    <CandidateCell row={row} />

                    <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                      <ResumeStatusPill status={row.resume.status} />

                      {row.candidate && (
                        <span>{formatExperience(row.experienceMonths)}</span>
                      )}

                      {row.candidate?.location && (
                        <span className="truncate">
                          · {row.candidate.location}
                        </span>
                      )}
                    </div>

                    {row.candidate && (
                      <SkillChips
                        skills={candidateSkills(row.candidate)}
                        max={3}
                      />
                    )}
                  </div>
                </li>
              ))}
            </ul>

            <PaginationBar
              page={page}
              pageSize={PAGE_SIZE}
              total={filtered.length}
              onPageChange={setPage}
            />
          </>
        )}
      </div>
    </div>
  );
}

function CandidateCell({ row }: { row: CandidateRow }) {
  if (!row.candidate) {
    return (
      <div className="flex min-w-0 items-center gap-3">
        <span className="grid size-8 shrink-0 place-items-center rounded-full bg-muted">
          <FileText className="size-3.5 text-muted-foreground" />
        </span>

        <div className="min-w-0">
          <p
            className="truncate text-sm font-medium text-muted-foreground"
            title={row.resume.fileName}
          >
            {row.resume.fileName}
          </p>

          <p className="truncate text-xs text-muted-foreground">
            {row.resume.status === "FAILED"
              ? row.resume.errorMessage
              : "Awaiting extraction"}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-w-0 items-center gap-3">
      <InitialsAvatar name={capitalizeName(row.candidate.name ?? "Unknown")} />

      <div className="min-w-0">
        <p className="truncate text-sm font-medium">
          {capitalizeName(row.candidate.name ?? "Unnamed candidate")}
        </p>
        <p className="truncate text-xs text-muted-foreground">
          {row.candidate.email ?? "No email found"}
        </p>
      </div>
    </div>
  );
}
