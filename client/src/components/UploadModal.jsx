import { FileUp, X } from "lucide-react";
import React, { useState } from "react";

export default function UploadModal({ subject, onClose, onUpload }) {
  const [file, setFile] = useState(null);
  const [busy, setBusy] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    if (!file) return;
    setBusy(true);
    await onUpload(subject, file);
    setBusy(false);
    onClose();
  }

  return (
    <div className="modal-backdrop" role="presentation">
      <form className="modal" onSubmit={handleSubmit}>
        <div className="modal-header">
          <h2>Upload Notes</h2>
          <button className="icon-button" type="button" onClick={onClose} aria-label="Close">
            <X size={20} />
          </button>
        </div>
        <p className="muted-copy">{subject.name}</p>
        <label className="file-drop">
          <FileUp size={24} />
          <span>{file ? file.name : "Choose PDF or image notes"}</span>
          <input
            type="file"
            accept="application/pdf,image/png,image/jpeg,image/webp"
            onChange={(event) => setFile(event.target.files?.[0] || null)}
          />
        </label>
        <button className="primary-button" type="submit" disabled={!file || busy}>
          {busy ? "Analyzing..." : "Upload and Analyze"}
        </button>
      </form>
    </div>
  );
}
