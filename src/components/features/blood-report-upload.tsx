"use client";

import { FileUp } from "lucide-react";
import { useState } from "react";
import { buttonVariants } from "@/components/ui/button";

const DEFAULT_HINT = "PDF only · up to 20 MB";

export function BloodReportUpload() {
  const [message, setMessage] = useState(DEFAULT_HINT);
  return (
    <label className="relative grid min-h-[250px] cursor-pointer place-items-center rounded-xl border-[1.5px] border-dashed border-line-strong bg-paper p-[34px] text-center">
      <input
        accept="application/pdf,.pdf"
        type="file"
        className="absolute size-px overflow-hidden [clip-path:inset(50%)]"
        onChange={(event) => {
          const file = event.target.files?.[0];
          setMessage(file ? `${file.name} ready for encrypted upload` : DEFAULT_HINT);
        }}
      />
      <span>
        <FileUp aria-hidden="true" className="mx-auto size-[34px] text-leaf" />
        <h2 className="mb-1.5 mt-[18px] text-xl">Add a blood report</h2>
        <p className="mx-auto max-w-[48ch] text-[13px] text-ink-soft">{message}</p>
        <span className={buttonVariants({ className: "mt-5" })}>Choose PDF</span>
      </span>
    </label>
  );
}
