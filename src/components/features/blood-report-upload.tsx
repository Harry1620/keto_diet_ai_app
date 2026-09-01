"use client";

import { FileUp } from "lucide-react";
import { useState } from "react";

export function BloodReportUpload() {
  const [message, setMessage] = useState("PDF only · up to 20 MB");
  return (
    <label className="upload-zone">
      <input
        accept="application/pdf,.pdf"
        type="file"
        onChange={(event) => {
          const file = event.target.files?.[0];
          setMessage(file ? `${file.name} ready for encrypted upload` : "PDF only · up to 20 MB");
        }}
      />
      <span>
        <FileUp aria-hidden="true" />
        <h2>Add a blood report</h2>
        <p>{message}</p>
        <span className="button button-primary">Choose PDF</span>
      </span>
    </label>
  );
}
