import { useState } from "react";
import { Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Pill,
  SectionCard,
  type PillTone,
} from "@/components/shared/primitives";
import {
  CandidateSkillEvidence,
  SkillEvidenceSource,
  SkillEvidenceType,
} from "@prisma/client";

const TONE: Record<SkillEvidenceType, PillTone> = {
  EXPLICIT: "success",
  INFERRED: "info",
  LISTED: "neutral",
};

const EVIDENCE_TYPE_LABEL: Record<SkillEvidenceType, string> = {
  EXPLICIT: "Explicit",
  INFERRED: "Inferred",
  LISTED: "Listed",
};
const EVIDENCE_SOURCE_LABEL: Record<SkillEvidenceSource, string> = {
  WORK_EXPERIENCE: "Work experience",
  PROJECT: "Project",
  SKILLS_SECTION: "Skills section",
  NONE: "No source",
};

export function SkillEvidence({
  evidence,
}: {
  evidence: CandidateSkillEvidence[];
}) {
  const [query, setQuery] = useState("");
  const [type, setType] = useState<SkillEvidenceType | "ALL">("ALL");
  const [source, setSource] = useState<SkillEvidenceSource | "ALL">("ALL");
  const rows = evidence.filter(
    (e) =>
      (type === "ALL" || e.evidenceType === type) &&
      (source === "ALL" || e.source === source) &&
      [e.skill, e.normalizedSkill, e.sourceTitle, e.companyName, e.evidence]
        .filter(Boolean)
        .join(" ")
        .toLowerCase()
        .includes(query.trim().toLowerCase()),
  );

  return (
    <SectionCard
      title="Skill evidence"
      description={`${evidence.length} evidence records`}
    >
      {evidence.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          No skill evidence extracted.
        </p>
      ) : (
        <>
          <div className="mb-5 flex flex-wrap gap-2">
            <div className="relative min-w-0 basis-full sm:flex-1 sm:basis-auto">
              <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                aria-label="Search skill evidence"
                placeholder="Search skill evidence"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                className="pl-9"
              />
            </div>
            <Select
              value={type}
              onValueChange={(value) =>
                setType(value as SkillEvidenceType | "ALL")
              }
            >
              <SelectTrigger aria-label="Evidence type" className="w-35">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">All types</SelectItem>
                {Object.entries(EVIDENCE_TYPE_LABEL).map(([value, label]) => (
                  <SelectItem key={value} value={value}>
                    {label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select
              value={source}
              onValueChange={(value) =>
                setSource(value as SkillEvidenceSource | "ALL")
              }
            >
              <SelectTrigger aria-label="Evidence source" className="w-42.5">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">All sources</SelectItem>
                {Object.entries(EVIDENCE_SOURCE_LABEL).map(([value, label]) => (
                  <SelectItem key={value} value={value}>
                    {label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          {rows.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              No evidence matches these filters.
            </p>
          ) : (
            <ul className="divide-y">
              {rows.map((e) => (
                <li key={e.id} className="py-4 first:pt-0 last:pb-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="wrap-break-word text-sm font-medium">
                      {e.skill}
                    </p>
                    <Pill tone={TONE[e.evidenceType]}>
                      {EVIDENCE_TYPE_LABEL[e.evidenceType]}
                    </Pill>
                  </div>
                  <p className="mt-1.5 wrap-break-word text-xs text-muted-foreground">
                    {[
                      EVIDENCE_SOURCE_LABEL[e.source],
                      e.sourceTitle,
                      e.companyName,
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                  </p>
                  {e.evidence && (
                    <blockquote className="mt-3 border-l-2 border-border pl-3 text-sm leading-relaxed text-foreground/80">
                      {e.evidence}
                    </blockquote>
                  )}
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </SectionCard>
  );
}
