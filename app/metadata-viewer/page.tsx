
"use client";

import { useState } from "react";
import {
  ShieldCheck,
  Upload,
  FileSearch,
  Image as ImageIcon,
  FileText,
  AlertTriangle,
  CheckCircle2,
  RefreshCw,
  ArrowLeft,
  Lock,
  Info,
  MapPin,
  HardDrive,
} from "lucide-react";
import Link from "next/link";
import * as exifr from "exifr";
import { PDFDocument } from "pdf-lib";
import JSZip from "jszip";

type MetadataItem = {
  name: string;
  value: string;
  sensitive?: boolean;
};

type ScanResult = {
  fileName: string;
  fileType: string;
  fileSize: string;
  metadata: MetadataItem[];
  warnings: string[];
};

const SUPPORTED_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/tiff",
  "application/pdf",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
];

const MAX_FILE_SIZE = 20 * 1024 * 1024;

function formatSize(bytes: number) {
  if (bytes < 1024) return `${bytes} bytes`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(2)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function formatValue(value: unknown): string {
  if (value instanceof Date) return value.toLocaleString();

  if (Array.isArray(value)) {
    return value.map(formatValue).join(", ");
  }

  if (typeof value === "object" && value !== null) {
    return JSON.stringify(value);
  }

  if (value === undefined || value === null) return "Not available";

  return String(value);
}

function isSensitiveMetadata(name: string) {
  return /gps|latitude|longitude|location|serial|owner|artist|author|creator|device|camera|make|model|copyright|email/i.test(
    name
  );
}

function getWarnings(metadata: MetadataItem[]) {
  const warnings: string[] = [];

  if (
    metadata.some((item) =>
      /gps|latitude|longitude|location/i.test(item.name)
    )
  ) {
    warnings.push(
      "Location information may reveal where the image was captured."
    );
  }

  if (
    metadata.some((item) =>
      /author|creator|owner|artist|email/i.test(item.name)
    )
  ) {
    warnings.push(
      "Personal identity information may be embedded in this file."
    );
  }

  if (
    metadata.some((item) =>
      /camera|device|make|model|serial/i.test(item.name)
    )
  ) {
    warnings.push(
      "Device information may reveal which camera or device created the file."
    );
  }

  if (metadata.length === 0) {
    warnings.push(
      "No readable metadata was found. This does not guarantee that the file contains no hidden information."
    );
  }

  return warnings;
}

function getXmlValues(xml: string): MetadataItem[] {
  const parser = new DOMParser();
  const document = parser.parseFromString(xml, "application/xml");

  if (document.querySelector("parsererror")) {
    return [];
  }

  const fields = [
    "title",
    "subject",
    "creator",
    "description",
    "keywords",
    "created",
    "modified",
    "lastModifiedBy",
    "revision",
    "category",
    "company",
    "manager",
    "application",
  ];

  const results: MetadataItem[] = [];

  for (const field of fields) {
    const element = Array.from(document.getElementsByTagName("*")).find(
      (node) => node.localName === field
    );

    const value = element?.textContent?.trim();

    if (value) {
      results.push({
        name: field,
        value,
        sensitive: isSensitiveMetadata(field),
      });
    }
  }

  return results;
}

export default function MetadataViewerPage() {
  const [result, setResult] = useState<ScanResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [dragging, setDragging] = useState(false);

  async function inspectImage(file: File): Promise<MetadataItem[]> {
    const metadata: MetadataItem[] = [];

    try {
      const image = await createImageBitmap(file);

      metadata.push(
        { name: "Image width", value: `${image.width} pixels` },
        { name: "Image height", value: `${image.height} pixels` },
        {
          name: "Aspect ratio",
          value: `${(image.width / image.height).toFixed(2)}:1`,
        }
      );

      image.close();
    } catch {
      metadata.push({
        name: "Image dimensions",
        value: "Could not read dimensions",
      });
    }

    try {
      const exifData = await exifr.parse(file, {
        gps: true,
        exif: true,
        xmp: true,
        icc: false,
        iptc: true,
      });

      if (exifData && typeof exifData === "object") {
        for (const [key, value] of Object.entries(exifData)) {
          if (
            value === undefined ||
            value === null ||
            typeof value === "function"
          ) {
            continue;
          }

          metadata.push({
            name: key,
            value: formatValue(value),
            sensitive: isSensitiveMetadata(key),
          });
        }
      }
    } catch {
      metadata.push({
        name: "EXIF information",
        value: "No readable EXIF information found",
      });
    }

    return metadata;
  }

  async function inspectPdf(file: File): Promise<MetadataItem[]> {
    const bytes = new Uint8Array(await file.arrayBuffer());

    const pdf = await PDFDocument.load(bytes, {
      ignoreEncryption: false,
    });

    const metadata: MetadataItem[] = [
      { name: "PDF version", value: pdf.getPDFVersion() },
      {
        name: "Page count",
        value: String(pdf.getPageCount()),
      },
    ];

    const fields = [
      ["Title", pdf.getTitle()],
      ["Author", pdf.getAuthor()],
      ["Subject", pdf.getSubject()],
      ["Creator", pdf.getCreator()],
      ["Producer", pdf.getProducer()],
      ["Keywords", pdf.getKeywords()],
      [
        "Creation date",
        pdf.getCreationDate()?.toLocaleString() || "",
      ],
      [
        "Modification date",
        pdf.getModificationDate()?.toLocaleString() || "",
      ],
    ];

    for (const [name, value] of fields) {
      if (value) {
        metadata.push({
          name,
          value,
          sensitive: isSensitiveMetadata(name),
        });
      }
    }

    return metadata;
  }

  async function inspectDocx(file: File): Promise<MetadataItem[]> {
    const zip = await JSZip.loadAsync(file);

    const metadata: MetadataItem[] = [];

    const coreFile = zip.file("docProps/core.xml");
    const appFile = zip.file("docProps/app.xml");

    if (coreFile) {
      const xml = await coreFile.async("text");
      metadata.push(...getXmlValues(xml));
    }

    if (appFile) {
      const xml = await appFile.async("text");
      metadata.push(...getXmlValues(xml));
    }

    if (metadata.length === 0) {
      metadata.push({
        name: "Document metadata",
        value: "No readable document properties found.",
      });
    }

    return metadata;
  }

  async function processFile(file: File) {
    setError("");
    setResult(null);

    if (!file) return;

    const extension = file.name.split(".").pop()?.toLowerCase();

    const allowedExtensions = [
      "jpg",
      "jpeg",
      "png",
      "webp",
      "tif",
      "tiff",
      "pdf",
      "docx",
    ];

    if (
      !SUPPORTED_TYPES.includes(file.type) &&
      !allowedExtensions.includes(extension || "")
    ) {
      setError(
        "Unsupported file. Please select a JPEG, PNG, WebP, TIFF, PDF or DOCX file."
      );
      return;
    }

    if (file.size > MAX_FILE_SIZE) {
      setError("File size must not exceed 20 MB.");
      return;
    }

    if (file.size === 0) {
      setError("The selected file is empty.");
      return;
    }

    setLoading(true);

    try {
      let metadata: MetadataItem[] = [];

      if (file.type.startsWith("image/") || [
        "jpg",
        "jpeg",
        "png",
        "webp",
        "tif",
        "tiff",
      ].includes(extension || "")) {
        metadata = await inspectImage(file);
      } else if (
        file.type === "application/pdf" ||
        extension === "pdf"
      ) {
        metadata = await inspectPdf(file);
      } else if (
        file.type ===
          "application/vnd.openxmlformats-officedocument.wordprocessingml.document" ||
        extension === "docx"
      ) {
        metadata = await inspectDocx(file);
      }

      setResult({
        fileName: file.name,
        fileType: file.type || extension || "Unknown",
        fileSize: formatSize(file.size),
        metadata,
        warnings: getWarnings(metadata),
      });
    } catch (err) {
      const errorMessage =
        err instanceof Error ? err.message : "Unknown error";

      setError(
        `Unable to inspect this file. It may be encrypted, damaged or unsupported. ${errorMessage}`
      );
    } finally {
      setLoading(false);
    }
  }

  function resetViewer() {
    setResult(null);
    setError("");
    setLoading(false);
  }

  const sensitiveCount =
    result?.metadata.filter((item) => item.sensitive).length || 0;

  return (
    <main className="min-h-screen bg-[#040206] text-white px-5 py-8 md:px-10">
      <div className="max-w-6xl mx-auto">

        <Link
          href="/dashboard"
          className="inline-flex items-center gap-2 text-[#64E9F5] hover:text-white transition mb-8"
        >
          <ArrowLeft size={18} />
          Back to Dashboard
        </Link>

        <header className="mb-10">
          <div className="flex items-center gap-3 mb-4">
            <div className="p-3 rounded-xl bg-[#3B0F6A]/50 border border-[#64E9F5]/30">
              <FileSearch className="text-[#64E9F5]" size={30} />
            </div>

            <div>
              <p className="text-[#64E9F5] text-xs tracking-[0.3em]">
                HEX-GUARD SECURITY TOOLS
              </p>
              <h1 className="text-3xl md:text-4xl font-bold">
                Metadata Viewer
              </h1>
            </div>
          </div>

          <p className="text-gray-400 max-w-2xl leading-7">
            Inspect images and documents for embedded metadata.
            Discover potentially sensitive information that could
            expose your privacy.
          </p>
        </header>

        {/* Privacy notice */}
        <div className="rounded-2xl border border-[#64E9F5]/20 bg-[#3B0F6A]/20 p-5 mb-8 flex gap-4">
          <Lock className="text-[#64E9F5] shrink-0" size={25} />

          <div>
            <h2 className="font-semibold mb-1">
              Private Local Processing
            </h2>

            <p className="text-sm text-gray-400 leading-6">
              Your selected file is processed in your browser.
              HEX-GUARD does not upload it to Supabase or store it
              on its servers through this tool.
            </p>
          </div>
        </div>

        {/* Upload area */}
        <div
          onDragOver={(event) => {
            event.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(event) => {
            event.preventDefault();
            setDragging(false);

            const file = event.dataTransfer.files?.[0];
            if (file) processFile(file);
          }}
          className={`rounded-2xl border-2 border-dashed p-8 md:p-12 text-center transition mb-8 ${
            dragging
              ? "border-[#64E9F5] bg-[#3B0F6A]/40"
              : "border-white/20 bg-white/[0.03] hover:border-[#64E9F5]/50"
          }`}
        >
          <div className="flex justify-center gap-4 mb-5">
            <ImageIcon className="text-[#64E9F5]" size={32} />
            <FileText className="text-purple-300" size={32} />
          </div>

          <h2 className="text-xl font-semibold mb-2">
            Upload a File to Inspect
          </h2>

          <p className="text-sm text-gray-400 mb-6">
            Drag and drop your file here or select it from your device.
          </p>

          <label className="inline-flex items-center gap-2 rounded-xl bg-[#3B0F6A] border border-[#64E9F5]/40 px-6 py-3 font-semibold cursor-pointer hover:bg-[#52158f] transition">
            <Upload size={18} />
            Choose File

            <input
              type="file"
              accept=".jpg,.jpeg,.png,.webp,.tif,.tiff,.pdf,.docx"
              className="hidden"
              onChange={(event) => {
                const file = event.target.files?.[0];
                if (file) processFile(file);
                event.currentTarget.value = "";
              }}
            />
          </label>

          <p className="text-xs text-gray-500 mt-5">
            Supported: JPG, JPEG, PNG, WebP, TIFF, PDF and DOCX
            <br />
            Maximum file size: 20 MB
          </p>
        </div>

        {/* Loading */}
        {loading && (
          <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-10 text-center mb-8">
            <RefreshCw
              className="animate-spin mx-auto text-[#64E9F5] mb-4"
              size={35}
            />
            <h3 className="font-semibold">Inspecting Metadata...</h3>
            <p className="text-gray-400 text-sm mt-2">
              Reading available file properties.
            </p>
          </div>
        )}

        {/* Error */}
        {error && (
          <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-5 mb-8 flex gap-3 text-red-300">
            <AlertTriangle size={21} className="shrink-0" />
            <p className="text-sm leading-6">{error}</p>
          </div>
        )}

        {/* Results */}
        {result && !loading && (
          <section className="space-y-6">

            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div>
                <p className="text-[#64E9F5] text-xs tracking-widest mb-2">
                  INSPECTION RESULTS
                </p>
                <h2 className="text-2xl font-bold">
                  Metadata Report
                </h2>
              </div>

              <button
                onClick={resetViewer}
                className="inline-flex items-center gap-2 rounded-xl border border-[#64E9F5]/30 px-5 py-3 text-[#64E9F5] hover:bg-[#3B0F6A]/40 transition"
              >
                <RefreshCw size={17} />
                Inspect Another File
              </button>
            </div>

            {/* File details */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-5">
                <FileText className="text-[#64E9F5] mb-3" />
                <p className="text-xs text-gray-500">File Name</p>
                <p className="font-semibold break-all mt-1">
                  {result.fileName}
                </p>
              </div>

              <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-5">
                <HardDrive className="text-[#64E9F5] mb-3" />
                <p className="text-xs text-gray-500">File Size</p>
                <p className="font-semibold mt-1">
                  {result.fileSize}
                </p>
              </div>

              <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-5">
                <FileSearch className="text-[#64E9F5] mb-3" />
                <p className="text-xs text-gray-500">Metadata Entries</p>
                <p className="font-semibold mt-1">
                  {result.metadata.length}
                </p>
              </div>
            </div>

            {/* Privacy warnings */}
            <div className="rounded-2xl border border-yellow-400/20 bg-yellow-400/[0.05] p-6">
              <div className="flex items-center gap-3 mb-4">
                <AlertTriangle className="text-yellow-300" size={23} />
                <h3 className="text-lg font-semibold">
                  Privacy Assessment
                </h3>
              </div>

              {result.warnings.length > 0 ? (
                <div className="space-y-3">
                  {result.warnings.map((warning, index) => (
                    <div
                      key={index}
                      className="flex gap-3 text-sm text-gray-300"
                    >
                      <MapPin
                        size={17}
                        className="text-yellow-300 shrink-0"
                      />
                      {warning}
                    </div>
                  ))}
                </div>
              ) : (
                <div className="flex gap-2 items-center text-green-300 text-sm">
                  <CheckCircle2 size={18} />
                  No obvious privacy-sensitive metadata was detected.
                </div>
              )}

              {sensitiveCount > 0 && (
                <p className="text-sm text-yellow-300 mt-4">
                  {sensitiveCount} potentially sensitive metadata
                  field(s) detected.
                </p>
              )}
            </div>

            {/* Metadata table */}
            <div className="rounded-2xl border border-white/10 bg-white/[0.04] overflow-hidden">
              <div className="p-5 border-b border-white/10">
                <h3 className="text-lg font-semibold">
                  Extracted Metadata
                </h3>
                <p className="text-sm text-gray-400 mt-1">
                  Available information found inside the selected file.
                </p>
              </div>

              {result.metadata.length === 0 ? (
                <p className="p-6 text-gray-400 text-sm">
                  No metadata was found.
                </p>
              ) : (
                <div className="divide-y divide-white/10">
                  {result.metadata.map((item, index) => (
                    <div
                      key={`${item.name}-${index}`}
                      className="grid grid-cols-1 md:grid-cols-[220px_1fr] gap-2 p-5"
                    >
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-semibold text-gray-300 break-all">
                          {item.name}
                        </span>

                        {item.sensitive && (
                          <span className="text-[10px] rounded-full bg-red-500/15 text-red-300 px-2 py-1">
                            SENSITIVE
                          </span>
                        )}
                      </div>

                      <p className="text-sm text-gray-400 break-all leading-6">
                        {item.value}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="rounded-xl border border-white/10 bg-white/[0.03] p-5 flex gap-3">
              <Info className="text-[#64E9F5] shrink-0" size={20} />
              <p className="text-xs text-gray-400 leading-6">
                This tool inspects selected metadata fields only.
                It does not scan every possible hidden data stream,
                embedded attachment or document structure. A clean
                result is not a guarantee of complete privacy.
                This tool does not remove metadata from files.
              </p>
            </div>
          </section>
        )}

        {/* Supported formats */}
        {!result && !loading && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="rounded-xl border border-white/10 bg-white/[0.03] p-5">
              <ImageIcon className="text-[#64E9F5] mb-3" size={25} />
              <h3 className="font-semibold mb-2">Image Files</h3>
              <p className="text-xs text-gray-400">
                Inspect image dimensions and available EXIF information.
              </p>
            </div>

            <div className="rounded-xl border border-white/10 bg-white/[0.03] p-5">
              <FileText className="text-[#64E9F5] mb-3" size={25} />
              <h3 className="font-semibold mb-2">PDF Documents</h3>
              <p className="text-xs text-gray-400">
                Inspect document properties, author and dates.
              </p>
            </div>

            <div className="rounded-xl border border-white/10 bg-white/[0.03] p-5">
              <ShieldCheck className="text-[#64E9F5] mb-3" size={25} />
              <h3 className="font-semibold mb-2">DOCX Documents</h3>
              <p className="text-xs text-gray-400">
                Inspect available Office document properties.
              </p>
            </div>
          </div>
        )}

        <footer className="text-center text-xs text-gray-600 mt-12">
          HEX-GUARD Metadata Viewer · Protecting Your Digital Privacy
        </footer>
      </div>
    </main>
  );
}
