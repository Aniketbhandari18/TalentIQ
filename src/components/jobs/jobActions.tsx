"use client";

import { useState } from "react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { buttonVariants } from "@/components/ui/button";
import type { Job } from "@prisma/client";
import {
  activateJobAction,
  closeJobAction,
  deleteJobAction,
} from "@/actions/jobActions";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";

type Confirm = null | "delete" | "close";

export async function activateJob(job: Job) {
  try {
    await activateJobAction(job.id);

    toast.success("Job activated", {
      description: job.title,
    });

    return true;
  } catch (error) {
    toast.error(
      error instanceof Error ? error.message : "Failed to activate job",
    );

    return false;
  }
}

export function JobConfirmDialogs({
  job,
  confirm,
  onChange,
  afterDelete,
}: {
  job: Job;
  confirm: Confirm;
  onChange: (c: Confirm) => void;
  afterDelete?: (() => void) | undefined;
}) {
  const [isClosing, setIsClosing] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  const isPending = isClosing || isDeleting;

  async function handleClose() {
    if (isPending) return;

    setIsClosing(true);

    try {
      await closeJobAction(job.id);

      toast.success("Job closed", {
        description: job.title,
      });

      onChange(null);
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Failed to close job",
      );
    } finally {
      setIsClosing(false);
    }
  }

  async function handleDelete() {
    if (isPending) return;

    setIsDeleting(true);

    try {
      await deleteJobAction(job.id);

      toast.success("Job deleted", {
        description: job.title,
      });

      onChange(null);
      afterDelete?.();
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Failed to delete job",
      );
    } finally {
      setIsDeleting(false);
    }
  }

  return (
    <>
      <AlertDialog
        open={confirm === "close"}
        onOpenChange={(open) => {
          if (!open && !isPending) onChange(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Close “{job.title}”?</AlertDialogTitle>
            <AlertDialogDescription>
              The job stops accepting new evaluations. Existing evaluation
              results stay available, and you can reactivate it later.
            </AlertDialogDescription>
          </AlertDialogHeader>

          <AlertDialogFooter>
            <AlertDialogCancel disabled={isPending}>Cancel</AlertDialogCancel>

            <AlertDialogAction
              disabled={isPending}
              onClick={(event) => {
                event.preventDefault();
                void handleClose();
              }}
            >
              {isClosing ? (
                <>
                  <Loader2 className="animate-spin" />
                  Closing...
                </>
              ) : (
                "Close job"
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog
        open={confirm === "delete"}
        onOpenChange={(open) => {
          if (!open && !isPending) onChange(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete “{job.title}”?</AlertDialogTitle>
            <AlertDialogDescription>
              This permanently removes the job, its requirements, and its
              evaluation results. Candidates in your pool are not affected. This
              can't be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>

          <AlertDialogFooter>
            <AlertDialogCancel disabled={isPending}>Cancel</AlertDialogCancel>

            <AlertDialogAction
              className={buttonVariants({ variant: "destructive" })}
              disabled={isPending}
              onClick={(event) => {
                event.preventDefault();
                void handleDelete();
              }}
            >
              {isDeleting ? (
                <>
                  <Loader2 className="animate-spin" />
                  Deleting...
                </>
              ) : (
                "Delete job"
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
