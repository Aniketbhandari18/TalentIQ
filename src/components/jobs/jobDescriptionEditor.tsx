"use client";

import { useEffect } from "react";
import { EditorContent, useEditor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { Markdown } from "@tiptap/markdown";

type Props = {
  value: string;
  onChange: (value: string) => void;
  onBlur?: () => void;
};

export function JobDescriptionEditor({ value, onChange, onBlur }: Props) {
  const editor = useEditor({
    extensions: [StarterKit, Markdown],
    content: value || "",
    contentType: "markdown",
    immediatelyRender: false,

    onUpdate({ editor }) {
      onChange(editor.getMarkdown());
    },

    onBlur() {
      onBlur?.();
    },

    editorProps: {
      attributes: {
        class: "min-h-80 px-3 py-3 text-sm leading-relaxed outline-none",
      },
    },
  });

  // Update the editor when React Hook Form resets
  // or loads an existing job description.
  useEffect(() => {
    if (!editor) return;

    const currentMarkdown = editor.getMarkdown();
    const newMarkdown = value || "";

    if (currentMarkdown !== newMarkdown) {
      editor.commands.setContent(newMarkdown, {
        contentType: "markdown",
        emitUpdate: false,
      });
    }
  }, [editor, value]);

  if (!editor) {
    return (
      <div className="min-h-80 rounded-md border p-3 text-sm text-muted-foreground">
        Loading editor...
      </div>
    );
  }

  return (
    <div className="job-description-editor rounded-md border bg-background">
      <EditorContent editor={editor} />
    </div>
  );
}
