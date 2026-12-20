
"use client";

import { useRef, useState } from "react";
import BackToDashboard from "../components/BackToDashboard";
import {
  FileSearch,
  Upload,
  Image as ImageIcon,
  FileText,
  File,
  ShieldCheck,
  AlertTriangle,
  MapPin,
  User,
  Smartphone,
  Calendar,
  HardDrive,
  X,
  RefreshCw,
  CheckCircle2,
  Info,
} from "lucide-react";
import exifr from "exifr";
import { PDFDocument } from "pdf-lib";
import JSZip from "jszip";

type MetadataItem = {
  label: string;
  value: string;
  sensitive?: boolean;
};

type ScanResult = {
  fileName: string;
  fileSize: string;
  fileType: string;
  category: string;
  metadata: MetadataItem[];
  warnings: string[];
};

const MAX_FILE_SIZE = 20 * 1024 * 1024;

const ACCEPTED_EXTENSIONS = [
  "jpg",
  "jpeg",
  "png",
  "webp",
  "tif",
  "tiff",
  "pdf",
  "docx",
];

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} bytes`;
  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(2)} KB`;
  }
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function formatValue(value: unknown): string {
  if (value === null || value === undefined || value === "") {
    return "Not available";
  }

  if (value instanceof Date) {
    return Number.isNaN(value.getTime())
      ? "Not available"
      : value.toLocaleString();
  }

  if (Array.isArray(value)) {
    return value.map((item) => String(item)).join(", ");
  }

  if (typeof value === "object") {
    return JSON.stringify(value);
  }

  return String(value);
}

function getExtension(fileName: string): string {
  return fileName.split(".").pop()?.toLowerCase() || "";
}

function getXmlValue(
  xml: Document,
  tagName: string
): string {
  const element = xml.getElementsByTagName(tagName)[0];
  return element?.textContent?.trim() || "";
}

function parseXml(xmlText: string): Document {
  const parser = new DOMParser();
  return parser.parseFromString(xmlText, "application/xml");
}

export default function MetadataViewerPage() {
  const inputRef = useRef<HTMLInputElement>(null);

  const [result, setResult] = useState<ScanResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [dragActive, setDragActive] = useState(false);

  async function getImageDimensions(
    file: File
  ): Promise<string> {
    return new Promise((resolve) => {
      const objectUrl = URL.createObjectURL(file);
      const image = new window.Image();

      image.onload = () => {
        resolve(`${image.width} × ${image.height} pixels`);
        URL.revokeObjectURL(objectUrl);
      };

      image.onerror = () => {
        resolve("Could not determine dimensions");
        URL.revokeObjectURL(objectUrl);
      };

      image.src = objectUrl;
    });
  }

  async function scanImage(file: File): Promise<{
    metadata: MetadataItem[];
    warnings: string[];
  }> {
    const metadata: MetadataItem[] = [];
    const warnings: string[] = [];

    const dimensions = await getImageDimensions(file);

    metadata.push({
      label: "Image Dimensions",
      value: dimensions,
    });

    metadata.push({
      label: "File Format",
      value: getExtension(file.name).toUpperCase(),
    });

    try {
      const parsed = await exifr.parse(file);
      const exif = parsed as Record<string, unknown> | undefined;

      if (!exif) {
        metadata.push({
          label: "EXIF Information",
          value: "No EXIF metadata found",
        });

        return { metadata, warnings };
      }

      const fields: Array<{
        key: string;
        label: string;
        sensitive?: boolean;
      }> = [
        { key: "Make", label: "Camera Manufacturer", sensitive: true },
        { key: "Model", label: "Camera Model", sensitive: true },
        { key: "Software", label: "Editing Software", sensitive: true },
        { key: "DateTimeOriginal", label: "Original Date", sensitive: true },
        { key: "CreateDate", label: "Creation Date" },
        { key: "ModifyDate", label: "Modification Date" },
        { key: "Artist", label: "Photographer / Artist", sensitive: true },
        { key: "Copyright", label: "Copyright Information" },
        { key: "ImageDescription", label: "Image Description" },
        { key: "Orientation", label: "Orientation" },
        { key: "ExposureTime", label: "Exposure Time" },
        { key: "FNumber", label: "Aperture" },
        { key: "ISO", label: "ISO" },
        { key: "FocalLength", label: "Focal Length" },
      ];

      for (const field of fields) {
        const value = exif[field.key];

        if (value !== undefined && value !== null && value !== "") {
          metadata.push({
            label: field.label,
            value: formatValue(value),
            sensitive: field.sensitive,
          });
        }
      }

      const latitude = exif.latitude;
      const longitude = exif.longitude;

      if (
        latitude !== undefined &&
        longitude !== undefined
      ) {
        metadata.push({
          label: "GPS Coordinates",
          value: `${formatValue(latitude)}, ${formatValue(longitude)}`,
          sensitive: true,
        });

        warnings.push(
          "This image contains GPS coordinates that may reveal where it was taken."
        );
      }

      if (exif.Make || exif.Model) {
        warnings.push(
          "Camera information may reveal details about the device used to capture this image."
        );
      }

      if (exif.Artist) {
        warnings.push(
          "The image contains photographer or artist information."
        );
      }

      if (metadata.length <= 2) {
        metadata.push({
          label: "EXIF Information",
          value: "No additional EXIF fields were found",
        });
      }
    } catch {
      metadata.push({
        label: "EXIF Information",
        value: "EXIF data could not be extracted from this image",
      });
    }

    return { metadata, warnings };
  }

  async function scanPdf(file: File): Promise<{
    metadata: MetadataItem[];
    warnings: string[];
  }> {
    const metadata: MetadataItem[] = [];
    const warnings: string[] = [];

    const buffer = await file.arrayBuffer();

    const pdf = await PDFDocument.load(new Uint8Array(buffer), {
      ignoreEncryption: false,
    });

    metadata.push({
      label: "Page Count",
      value: String(pdf.getPageCount()),
    });

    metadata.push({
      label: "Title",
      value: formatValue(pdf.getTitle()),
    });

    metadata.push({
      label: "Author",
      value: formatValue(pdf.getAuthor()),
      sensitive: Boolean(pdf.getAuthor()),
    });

    metadata.push({
      label: "Subject",
      value: formatValue(pdf.getSubject()),
    });

    metadata.push({
      label: "Creator",
      value: formatValue(pdf.getCreator()),
      sensitive: Boolean(pdf.getCreator()),
    });

    metadata.push({
      label: "Producer",
      value: formatValue(pdf.getProducer()),
    });

    metadata.push({
      label: "Keywords",
      value: formatValue(pdf.getKeywords()),
    });

    metadata.push({
      label: "Creation Date",
      value: formatValue(pdf.getCreationDate()),
    });

    metadata.push({
      label: "Modification Date",
      value: formatValue(pdf.getModificationDate()),
    });

    if (pdf.getAuthor()) {
      warnings.push(
        "The PDF contains author information that may identify its creator."
      );
    }

    if (pdf.getCreator()) {
      warnings.push(
        "The PDF contains creator software information."
      );
    }

    return { metadata, warnings };
  }

  async function scanDocx(file: File): Promise<{
    metadata: MetadataItem[];
    warnings: string[];
  }> {
    const metadata: MetadataItem[] = [];
    const warnings: string[] = [];

    const buffer = await file.arrayBuffer();
    const zip = await JSZip.loadAsync(buffer);

    const coreFile = zip.file("docProps/core.xml");
    const appFile = zip.file("docProps/app.xml");

    if (coreFile) {
      const xmlText = await coreFile.async("text");
      const xml = parseXml(xmlText);

      const fields = [
        { tag: "dc:title", label: "Document Title" },
        { tag: "dc:creator", label: "Author", sensitive: true },
        { tag: "dc:subject", label: "Subject" },
        { tag: "dc:description", label: "Description" },
        { tag: "dc:keywords", label: "Keywords" },
        { tag: "cp:lastModifiedBy", label: "Last Modified By", sensitive: true },
        { tag: "dcterms:created", label: "Creation Date" },
        { tag: "dcterms:modified", label: "Last Modified Date" },
        { tag: "cp:revision", label: "Revision" },
      ];

      for (const field of fields) {
        const value = getXmlValue(xml, field.tag);

        if (value) {
          metadata.push({
            label: field.label,
            value,
            sensitive: Boolean(field.sensitive),
          });
        }
      }

      const author = getXmlValue(xml, "dc:creator");
      const lastModifiedBy = getXmlValue(
        xml,
        "cp:lastModifiedBy"
      );

      if (author || lastModifiedBy) {
        warnings.push(
          "This document contains author or editor information that may identify people who worked on it."
        );
      }
    }

    if (appFile) {
      const xmlText = await appFile.async("text");
      const xml = parseXml(xmlText);

      const fields = [
        { tag: "Application", label: "Application" },
        { tag: "Company", label: "Company" },
        { tag: "Manager", label: "Manager" },
        { tag: "Template", label: "Template" },
        { tag: "Pages", label: "Pages" },
        { tag: "Words", label: "Word Count" },
        { tag: "Characters", label: "Character Count" },
      ];

      for (const field of fields) {
        const value = getXmlValue(xml, field.tag);

        if (value) {
          metadata.push({
            label: field.label,
            value,
            sensitive: field.tag === "Company" || field.tag === "Manager",
          });
        }
      }
    }

    if (metadata.length === 0) {
      metadata.push({
        label: "Document Properties",
        value: "No readable document properties were found",
      });
    }

    return { metadata, warnings };
  }

  async function handleFile(file?: File) {
    if (!file) return;

    setError("");
    setResult(null);

    const extension = getExtension(file.name);

    if (!ACCEPTED_EXTENSIONS.includes(extension)) {
      setError(
        "Unsupported file format. Please select an image, PDF or DOCX file."
      );
      return;
    }

    if (file.size > MAX_FILE_SIZE) {
      setError("File size exceeds the 20 MB limit.");
      return;
    }

    if (file.size === 0) {
      setError("The selected file is empty.");
      return;
    }

    setLoading(true);

    try {
      let scanned: {
        metadata: MetadataItem[];
        warnings: string[];
      };

      let category = "Document";

      if (
        ["jpg", "jpeg", "png", "webp", "tif", "tiff"].includes(
          extension
        )
      ) {
        category = "Image";
        scanned = await scanImage(file);
      } else if (extension === "pdf") {
        scanned = await scanPdf(file);
      } else {
        scanned = await scanDocx(file);
      }

      setResult({
        fileName: file.name,
        fileSize: formatFileSize(file.size),
        fileType: file.type || extension.toUpperCase(),
        category,
        metadata: scanned.metadata,
        warnings: scanned.warnings,
      });
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Unknown error";

      setError(
        `Unable to inspect this file. It may be damaged, encrypted or unsupported. Details: ${message}`
      );
    } finally {
      setLoading(false);
    }
  }

  function resetScanner() {
    setResult(null);
    setError("");

    if (inputRef.current) {
      inputRef.current.value = "";
    }
  }

  function handleDrop(
    event: React.DragEvent<HTMLDivElement>
  ) {
    event.preventDefault();
    setDragActive(false);

    const file = event.dataTransfer.files?.[0];

    if (file) {
      void handleFile(file);
    }
  }

  const sensitiveCount =
    result?.metadata.filter((item) => item.sensitive).length || 0;

  return (
    <main className="relative min-h-screen overflow-hidden bg-[#04100C] text-white">
      {/* Deep Pine & Seafoam Phosphor Background effects */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="hg-dot-grid absolute inset-0 opacity-30" />
        <div className="hg-float absolute -left-40 top-20 h-[28rem] w-[28rem] rounded-full bg-[#10B981]/18 blur-[150px]" />
        <div className="hg-float-slow absolute -right-40 top-40 h-[26rem] w-[26rem] rounded-full bg-[#5EEAD4]/16 blur-[150px]" />
      </div>
      <div className="hg-scanline" />

      <div className="relative z-10 mx-auto max-w-6xl px-5 py-10">
        {/* Header */}
        <header className="hg-fade-up mb-10">
          <div className="mb-8">
            <BackToDashboard
              href="/dashboard"
              label="Back to Dashboard"
              borderColor="rgba(94, 234, 212, 0.35)"
              bgColor="rgba(94, 234, 212, 0.1)"
              textColor="#99F6E4"
            />
          </div>

          <div className="flex items-center gap-4">
            <div className="hg-icon-bob rounded-2xl border border-[#5EEAD4]/35 bg-[#5EEAD4]/12 p-4 shadow-lg shadow-[#5EEAD4]/15">
              <FileSearch size={32} className="text-[#5EEAD4]" />
            </div>

            <div>
              <p className="text-xs font-bold tracking-[0.25em] text-[#98FBCB]">
                HEXGUARD PRIVACY TOOL
              </p>

              <h1 className="hg-gradient-text mt-1 bg-gradient-to-r from-[#CCFBF1] via-[#5EEAD4] to-[#98FBCB] bg-clip-text text-3xl font-black text-transparent sm:text-4xl">
                Metadata Viewer
              </h1>
            </div>
          </div>

          <p className="mt-5 max-w-2xl text-sm leading-7 text-white/65">
            Inspect hidden information inside images and documents.
            Discover metadata such as author details, camera information,
            document properties and possible location data.
          </p>
        </header>

        {/* Privacy notice */}
        <div className="hg-fade-up hg-delay-1 hg-card mb-8 flex gap-3 rounded-2xl border border-[#5EEAD4]/25 bg-[#0B221A]/75 p-5 backdrop-blur-xl">
          <ShieldCheck
            size={24}
            className="mt-0.5 shrink-0 text-[#98FBCB]"
          />

          <div>
            <h2 className="font-bold text-[#98FBCB]">
              Private Local Processing
            </h2>

            <p className="mt-1 text-sm leading-6 text-white/55">
              Your selected file is processed in your browser. This
              tool does not upload it to HEXGUARD or Supabase.
              Processing depends on your browser and the file format.
            </p>
          </div>
        </div>

        {/* Upload area */}
        {!result && (
          <section
            onDragOver={(event) => {
              event.preventDefault();
              setDragActive(true);
            }}
            onDragLeave={() => setDragActive(false)}
            onDrop={handleDrop}
            className={`rounded-3xl border-2 border-dashed p-8 text-center backdrop-blur-xl transition sm:p-14 ${
              dragActive
                ? "border-[#98FBCB] bg-[#98FBCB]/10"
                : "border-[#558B71]/50 bg-white/[0.035] hover:border-[#98FBCB]/70"
            }`}
          >
            <div className="mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-2xl border border-[#98FBCB]/30 bg-[#98FBCB]/10">
              <Upload size={35} className="text-[#98FBCB]" />
            </div>

            <h2 className="text-2xl font-bold">
              Upload Your File
            </h2>

            <p className="mx-auto mt-3 max-w-lg text-sm leading-6 text-white/45">
              Drag and drop a file here, or browse your computer to
              inspect its metadata.
            </p>

            <input
              ref={inputRef}
              type="file"
              accept=".jpg,.jpeg,.png,.webp,.tif,.tiff,.pdf,.docx"
              className="hidden"
              onChange={(event) => {
                void handleFile(event.target.files?.[0]);
              }}
            />

            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              disabled={loading}
              className="mt-7 inline-flex items-center gap-2 rounded-xl bg-[#98FBCB] px-7 py-3.5 font-bold text-[#04100C] transition hover:bg-[#BFFFED] disabled:opacity-50"
            >
              <Upload size={18} />
              Choose File
            </button>

            <div className="mt-8 flex flex-wrap justify-center gap-3">
              {["JPG", "PNG", "WEBP", "TIFF", "PDF", "DOCX"].map(
                (format) => (
                  <span
                    key={format}
                    className="rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-xs text-white/50"
                  >
                    {format}
                  </span>
                )
              )}
            </div>

            <p className="mt-5 text-xs text-white/30">
              Maximum file size: 20 MB
            </p>
          </section>
        )}

        {/* Loading */}
        {loading && (
          <div className="mt-8 rounded-2xl border border-[#98FBCB]/20 bg-white/[0.035] p-8 text-center">
            <RefreshCw
              size={32}
              className="mx-auto animate-spin text-[#98FBCB]"
            />

            <p className="mt-4 font-semibold">
              Analyzing file metadata...
            </p>

            <p className="mt-2 text-sm text-white/40">
              Please wait while your browser inspects the file.
            </p>
          </div>
        )}

        {/* Error */}
        {error && (
          <div className="mt-6 flex gap-3 rounded-xl border border-red-400/20 bg-red-400/5 p-5 text-sm text-red-200">
            <AlertTriangle size={21} className="shrink-0" />
            <p>{error}</p>
          </div>
        )}

        {/* Results */}
        {result && (
          <section className="space-y-7">
            {/* File overview */}
            <div className="rounded-2xl border border-white/10 bg-white/[0.035] p-6 backdrop-blur-xl">
              <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
                <div className="flex items-center gap-4">
                  <div className="rounded-xl bg-[#98FBCB]/10 p-4 text-[#98FBCB]">
                    {result.category === "Image" ? (
                      <ImageIcon size={28} />
                    ) : result.fileName.toLowerCase().endsWith(".pdf") ? (
                      <FileText size={28} />
                    ) : (
                      <File size={28} />
                    )}
                  </div>

                  <div className="min-w-0">
                    <h2 className="break-all text-lg font-bold">
                      {result.fileName}
                    </h2>

                    <p className="mt-1 text-sm text-white/40">
                      {result.category} · {result.fileSize} ·{" "}
                      {result.fileType}
                    </p>
                  </div>
                </div>

                <button
                  onClick={resetScanner}
                  className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/10 px-4 py-3 text-sm text-white/70 transition hover:border-[#98FBCB]/40 hover:text-[#98FBCB]"
                >
                  <RefreshCw size={16} />
                  Scan Another File
                </button>
              </div>
            </div>

            {/* Summary */}
            <div className="grid gap-4 sm:grid-cols-3">
              <SummaryCard
                icon={<CheckCircle2 size={22} />}
                label="Scan Status"
                value="Completed"
              />

              <SummaryCard
                icon={<FileSearch size={22} />}
                label="Metadata Fields"
                value={String(result.metadata.length)}
              />

              <SummaryCard
                icon={<AlertTriangle size={22} />}
                label="Sensitive Fields"
                value={String(sensitiveCount)}
              />
            </div>

            {/* Warnings */}
            {result.warnings.length > 0 && (
              <div className="rounded-2xl border border-yellow-400/20 bg-yellow-400/5 p-6">
                <div className="mb-4 flex items-center gap-3">
                  <AlertTriangle
                    size={23}
                    className="text-yellow-300"
                  />

                  <h3 className="font-bold text-yellow-200">
                    Privacy Warnings
                  </h3>
                </div>

                <div className="space-y-3">
                  {result.warnings.map((warning, index) => (
                    <p
                      key={index}
                      className="text-sm leading-6 text-yellow-100/70"
                    >
                      • {warning}
                    </p>
                  ))}
                </div>
              </div>
            )}

            {/* Metadata table */}
            <div className="overflow-hidden rounded-2xl border border-white/10 bg-white/[0.035] backdrop-blur-xl">
              <div className="border-b border-white/10 p-6">
                <h3 className="text-xl font-bold">
                  Extracted Metadata
                </h3>

                <p className="mt-1 text-sm text-white/40">
                  Information found inside your selected file
                </p>
              </div>

              <div className="divide-y divide-white/10">
                {result.metadata.map((item, index) => (
                  <div
                    key={`${item.label}-${index}`}
                    className="grid gap-2 p-5 sm:grid-cols-[220px_1fr] sm:items-center"
                  >
                    <div className="flex items-center gap-2 text-sm text-white/50">
                      {item.label.toLowerCase().includes("gps") ||
                      item.label.toLowerCase().includes("location") ? (
                        <MapPin size={16} className="text-[#7FCFA8]" />
                      ) : item.label.toLowerCase().includes("author") ||
                        item.label.toLowerCase().includes("creator") ? (
                        <User size={16} className="text-[#7FCFA8]" />
                      ) : item.label.toLowerCase().includes("date") ? (
                        <Calendar size={16} className="text-[#7FCFA8]" />
                      ) : (
                        <HardDrive size={16} className="text-[#7FCFA8]" />
                      )}

                      {item.label}
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <span className="break-all text-sm text-white/85">
                        {item.value}
                      </span>

                      {item.sensitive && (
                        <span className="rounded-full border border-yellow-400/20 bg-yellow-400/10 px-2 py-1 text-[10px] font-bold text-yellow-200">
                          PRIVACY SENSITIVE
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Important note */}
            <div className="flex gap-3 rounded-xl border border-[#98FBCB]/20 bg-[#98FBCB]/5 p-5">
              <Info
                size={21}
                className="mt-0.5 shrink-0 text-[#98FBCB]"
              />

              <p className="text-sm leading-6 text-white/55">
                This report displays metadata that could be extracted
                from the selected file. Some formats do not contain
                metadata, and this tool may not detect every possible
                property. A missing field does not prove that a file
                contains no hidden information.
              </p>
            </div>

            <button
              onClick={resetScanner}
              className="inline-flex items-center gap-2 rounded-xl bg-[#98FBCB] px-6 py-3 font-bold text-[#04100C] transition hover:bg-[#BFFFED]"
            >
              <RefreshCw size={17} />
              Scan Another File
            </button>
          </section>
        )}

        {/* Supported formats */}
        {!result && (
          <section className="mt-10 grid gap-5 sm:grid-cols-3">
            <FormatCard
              icon={<ImageIcon size={25} />}
              title="Image Metadata"
              description="Inspect EXIF information, camera details, image dimensions and GPS coordinates when available."
            />

            <FormatCard
              icon={<FileText size={25} />}
              title="PDF Metadata"
              description="Inspect document title, author, creator, producer, page count and available dates."
            />

            <FormatCard
              icon={<File size={25} />}
              title="DOCX Metadata"
              description="Inspect author, last editor, document properties and application information."
            />
          </section>
        )}

        {/* Footer */}
        <footer className="mt-14 border-t border-white/10 pt-7 text-center">
          <p className="text-xs text-white/30">
            HEXGUARD Metadata Viewer · Privacy Awareness Tool
          </p>

          <p className="mt-2 text-xs text-white/20">
            Inspect metadata before sharing files online.
          </p>
        </footer>
      </div>
    </main>
  );
}

function SummaryCard({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
}) {
  return (
    <div className="rounded-2xl border border-white/10 bg-white/[0.035] p-5">
      <div className="mb-4 text-[#98FBCB]">{icon}</div>

      <p className="text-sm text-white/40">{label}</p>

      <p className="mt-2 text-2xl font-black">{value}</p>
    </div>
  );
}

function FormatCard({
  icon,
  title,
  description,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
}) {
  return (
    <div className="rounded-2xl border border-[#558B71]/30 bg-white/[0.035] p-6 backdrop-blur-xl">
      <div className="mb-4 text-[#98FBCB]">{icon}</div>

      <h3 className="font-bold">{title}</h3>

      <p className="mt-2 text-sm leading-6 text-white/45">
        {description}
      </p>
    </div>
  );
}
