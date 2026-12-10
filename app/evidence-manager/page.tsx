"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase";
import { FeatureFrame, Panel, fieldClass, buttonClass } from "@/components/feature-frame";

type EvidenceRecord = { name: string; size: number; type: string; sha256: string; createdAt: string; storagePath?: string };

export default function EvidenceManagerPage() {
  const [caseRef, setCaseRef] = useState("");
  const [records, setRecords] = useState<EvidenceRecord[]>([]);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  async function processFiles(files: FileList | null) {
    if (!files?.length) return;
    setBusy(true); setMessage("");
    try {
      const next: EvidenceRecord[] = [];
      for (const file of Array.from(files)) {
        if (file.size > 25 * 1024 * 1024) throw new Error(file.name + " exceeds the 25 MB limit.");
        const digest = await crypto.subtle.digest("SHA-256", await file.arrayBuffer());
        const hash = Array.from(new Uint8Array(digest)).map((b) => b.toString(16).padStart(2, "0")).join("");
        next.push({ name: file.name, size: file.size, type: file.type || "unknown", sha256: hash, createdAt: new Date().toISOString() });
      }
      setRecords((previous) => [...next, ...previous]);
      setMessage("SHA-256 fingerprints created. Files have not been uploaded or submitted as official evidence.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Unable to process selected files.");
    } finally { setBusy(false); }
  }

  async function uploadToPrivateBucket(file: File) {
    if (!caseRef.trim()) { setMessage("Enter the case reference before uploading."); return; }
    setBusy(true); setMessage("");
    try {
      const supabase = createClient();
      const { data: { user }, error: authError } = await supabase.auth.getUser();
      if (authError || !user) throw new Error("Please sign in before uploading evidence.");
      const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
      const path = user.id + "/" + caseRef.trim().replace(/[^a-zA-Z0-9_-]/g, "_") + "/" + Date.now() + "-" + safeName;
      const { error } = await supabase.storage.from("evidence").upload(path, file, { upsert: false });
      if (error) throw error;
      setMessage("File uploaded to the private evidence bucket. Keep the case reference and original file safely.");
      setRecords((previous) => previous.map((record) => record.name === file.name ? { ...record, storagePath: path } : record));
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Upload failed. Check the evidence bucket and its storage policies.");
    } finally { setBusy(false); }
  }

  function downloadManifest() {
    const blob = new Blob([JSON.stringify({ caseReference: caseRef || null, generatedAt: new Date().toISOString(), records }, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob); const a = document.createElement("a");
    a.href = url; a.download = "hexguard-evidence-manifest.json"; a.click(); URL.revokeObjectURL(url);
  }

  return <FeatureFrame title="Digital Evidence Manager" subtitle="Create SHA-256 fingerprints, organize an evidence manifest and, when storage permissions allow, upload files to the private Supabase evidence bucket. A hash helps verify file integrity; it does not prove authenticity or chain of custody.">
    <div className="grid gap-6 lg:grid-cols-[1fr_1.2fr]">
      <Panel>
        <h2 className="mb-4 text-xl font-bold">Add evidence</h2>
        <label className="mb-2 block text-sm text-white/60">Case reference (optional for local hashing)</label>
        <input className={fieldClass} value={caseRef} onChange={(e) => setCaseRef(e.target.value)} placeholder="e.g. case reference"/>
        <label className="mt-5 block cursor-pointer rounded-xl border border-dashed border-[#64E9F5]/40 bg-[#64E9F5]/5 p-7 text-center">
          <span className="block font-semibold text-[#64E9F5]">Choose evidence files</span>
          <span className="mt-2 block text-xs text-white/45">PDF, images, documents or other files · maximum 25 MB each</span>
          <input type="file" multiple className="sr-only" onChange={(e) => void processFiles(e.target.files)}/>
        </label>
        <p className="mt-4 text-xs leading-6 text-white/45">Local hashing runs in your browser. Upload is a separate action and is subject to Supabase Storage access policies.</p>
        {message && <p role="status" className="mt-4 rounded-lg border border-[#64E9F5]/20 bg-[#64E9F5]/5 p-3 text-sm text-[#b9f7ff]">{message}</p>}
      </Panel>
      <Panel>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-xl font-bold">Evidence register</h2>
          <button className={buttonClass} disabled={!records.length} onClick={downloadManifest}>Export manifest</button>
        </div>
        {!records.length ? <p className="text-sm text-white/45">No evidence has been processed yet.</p> : <div className="space-y-3">
          {records.map((record, index) => <article key={record.sha256 + index} className="rounded-xl border border-white/10 bg-black/20 p-4">
            <div className="flex flex-wrap justify-between gap-2"><strong className="break-all text-sm">{record.name}</strong><span className="text-xs text-white/40">{(record.size / 1024 / 1024).toFixed(2)} MB</span></div>
            <p className="mt-2 break-all font-mono text-xs text-[#64E9F5]">SHA-256: {record.sha256}</p>
            <p className="mt-2 text-xs text-white/40">{new Date(record.createdAt).toLocaleString()} · {record.storagePath ? "Uploaded to private bucket" : "Local record only"}</p>
          </article>)}
        </div>}
      </Panel>
    </div>
    <Panel><h2 className="mb-2 font-bold">Upload a selected file to the private bucket</h2><p className="mb-4 text-xs text-white/45">Select a file again to upload it. This action requires an authenticated account and correct storage policies.</p><input id="evidence-upload" type="file" className="block w-full text-sm text-white/70" onChange={(e) => { const file=e.target.files?.[0]; if(file) void uploadToPrivateBucket(file); }}/>{busy && <p className="mt-3 text-sm text-[#64E9F5]">Processing…</p>}</Panel>
  </FeatureFrame>;
}
