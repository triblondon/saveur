/** Recipe import form with URL, camera and pasted text input. */

"use client";

import dynamic from "next/dynamic";
import { mdiQrcodeScan } from "@mdi/js";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import type { Result as QrResult } from "@zxing/library";
import { BarcodeStringFormat } from "react-qr-barcode-scanner";
import type { CollectionSummary } from "@/lib/types";
import styles from "@/components/styles/import-recipe-form.module.css";

const BarcodeScanner = dynamic(() => import("react-qr-barcode-scanner"), { ssr: false });

interface ImportResponse {
  recipeId: string;
  importRunId: string;
  status: "SUCCESS" | "PARTIAL" | "FAILED";
  usable: boolean;
  warnings: string[];
  adapter: string;
}

interface ImportRecipeFormProps {
  collections: CollectionSummary[];
  initialCollectionId: string;
}

export function ImportRecipeForm({ collections, initialCollectionId }: ImportRecipeFormProps) {
  const router = useRouter();
  const [source, setSource] = useState<"url" | "text">("url");
  const [text, setText] = useState("");
  const [url, setUrl] = useState("");
  const [prompt, setPrompt] = useState("");
  const [collectionId, setCollectionId] = useState(initialCollectionId);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<ImportResponse | null>(null);
  const [hasCamera, setHasCamera] = useState(false);
  const [scannerOpen, setScannerOpen] = useState(false);
  const [scannerError, setScannerError] = useState<string | null>(null);
  const [stopScannerStream, setStopScannerStream] = useState(false);
  const scanResolvedRef = useRef(false);

  useEffect(() => {
    let active = true;

    async function detectCamera() {
      const mediaDevices = navigator.mediaDevices;
      if (!mediaDevices || !mediaDevices.getUserMedia) {
        if (active) {
          setHasCamera(false);
        }
        return;
      }

      if (!mediaDevices.enumerateDevices) {
        if (active) {
          setHasCamera(true);
        }
        return;
      }

      try {
        const devices = await mediaDevices.enumerateDevices();
        if (!active) {
          return;
        }

        const hasVideoInput = devices.some((device) => device.kind === "videoinput");
        setHasCamera(hasVideoInput || Boolean(mediaDevices.getUserMedia));
      } catch {
        if (active) {
          setHasCamera(true);
        }
      }
    }

    void detectCamera();
    return () => {
      active = false;
    };
  }, []);

  function closeScanner() {
    setStopScannerStream(true);
    window.setTimeout(() => {
      setScannerOpen(false);
      setStopScannerStream(false);
    }, 0);
  }

  function openScanner() {
    scanResolvedRef.current = false;
    setScannerError(null);
    setStopScannerStream(false);
    setScannerOpen(true);
  }

  function onScanUpdate(_: unknown, code?: QrResult) {
    if (!code || scanResolvedRef.current) {
      return;
    }

    const scanned = code.getText().trim();
    if (!scanned) {
      return;
    }

    scanResolvedRef.current = true;
    setUrl(scanned);
    setScannerError(null);
    closeScanner();
  }

  function onScanError(scanError: string | DOMException) {
    const message =
      scanError instanceof DOMException && scanError.name === "NotAllowedError"
        ? "Camera access was denied. Allow camera access to scan QR codes."
        : "Unable to access camera for QR scanning.";

    setScannerError(message);
    closeScanner();
  }

  /** Submit only the selected source so switching modes keeps both drafts. */
  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (source === "text" && text.length > 32000) {
      setError("Recipe text must be 32,000 characters or fewer.");
      return;
    }
    if (source === "text" && !text.trim()) {
      setError("Paste a recipe to import.");
      return;
    }
    if (!collectionId) {
      setError("Select a destination collection");
      return;
    }
    setLoading(true);
    setError(null);
    setResult(null);

    try {
      const response = await fetch("/api/import", {
        method: "POST",
        headers: {
          "content-type": "application/json"
        },
        body: JSON.stringify({
          [source]: source === "text" ? text : url,
          prompt: prompt.trim() || null,
          collectionId
        })
      });

      const payload = (await response.json()) as ImportResponse | { error?: string };
      if (!response.ok) {
        setError((payload as { error?: string }).error ?? "Import failed");
        return;
      }

      const importResult = payload as ImportResponse;
      setResult(importResult);

      if (importResult.recipeId) {
        router.push(`/recipes/${importResult.recipeId}`);
        router.refresh();
      }
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Import failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form className={`card ${styles.form}`} onSubmit={onSubmit}>
      <div className={styles.sources} role="group" aria-label="Recipe source">
        {(["url", "text"] as const).map((mode) => (
          <button
            key={mode}
            type="button"
            disabled={loading}
            aria-pressed={source === mode}
            className={source === mode ? undefined : "secondary"}
            onClick={() => {
              if (scannerOpen) closeScanner();
              setScannerError(null);
              setError(null);
              setSource(mode);
            }}
          >
            {mode === "url" ? "Use URL" : "Paste recipe"}
          </button>
        ))}
      </div>
      {source === "text" ? (
        <>
          <label className={styles.fieldLabel} htmlFor="recipeText">Recipe text</label>
          <textarea
            className={styles.promptField}
            id="recipeText"
            rows={12}
            value={text}
            required
            placeholder="Paste the title, ingredients and instructions here"
            onChange={(event) => setText(event.target.value)}
          />
        </>
      ) : (
        <>
          <label className={styles.fieldLabel} htmlFor="sourceUrl">
            Recipe URL
          </label>
          <div className={styles.urlInputWrap}>
            <input
              className={styles.urlInput}
              id="sourceUrl"
              type="url"
              value={url}
              required
              placeholder="https://www.example.com/cookbook/..."
              onChange={(event) => setUrl(event.target.value)}
            />
            {hasCamera ? (
              <button
                type="button"
                className={styles.scanButton}
                onClick={openScanner}
                aria-label="Scan QR code"
                title="Scan QR code"
              >
                <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
                  <path fill="currentColor" d={mdiQrcodeScan} />
                </svg>
              </button>
            ) : null}
          </div>
          {scannerOpen ? (
            <div className={styles.scannerPanel}>
              <div className={styles.scannerHeader}>
                <p className={styles.scannerTitle}>Scan recipe URL QR code</p>
                <button type="button" className={`secondary ${styles.closeScannerButton}`} onClick={closeScanner}>
                  Close
                </button>
              </div>
              <div className={styles.scannerViewport}>
                <BarcodeScanner
                  width="100%"
                  height={260}
                  facingMode="environment"
                  stopStream={stopScannerStream}
                  delay={250}
                  formats={[BarcodeStringFormat.QR_CODE]}
                  onUpdate={onScanUpdate}
                  onError={onScanError}
                />
              </div>
              <p className={`muted ${styles.scannerHint}`}>Point the camera at a QR code containing a URL.</p>
            </div>
          ) : null}
          {scannerError ? <p className={styles.error}>{scannerError}</p> : null}
        </>
      )}
      <label className={styles.fieldLabel} htmlFor="importPrompt">
        Import prompt (optional)
      </label>
      <textarea
        className={styles.promptField}
        id="importPrompt"
        rows={4}
        value={prompt}
        placeholder="e.g. Prefer shorter cook steps and include explicit prep for sauces."
        onChange={(event) => setPrompt(event.target.value)}
      />
      <label className={styles.fieldLabel} htmlFor="collectionId">
        Destination collection
      </label>
      <select
        id="collectionId"
        value={collectionId}
        onChange={(event) => setCollectionId(event.target.value)}
      >
        {collections.map((collection) => (
          <option key={collection.id} value={collection.id}>
            {collection.name}
          </option>
        ))}
      </select>
      <button type="submit" disabled={loading}>
        {loading ? "Importing..." : "Import recipe"}
      </button>

      {error ? <p className={styles.error}>{error}</p> : null}
      {result ? (
        <div className={styles.result}>
          <p className={styles.resultLine}>
            Import status: {result.status} ({result.adapter})
          </p>
          {result.warnings.length ? (
            <p className={styles.resultLine}>Warnings: {result.warnings.join("; ")}</p>
          ) : null}
        </div>
      ) : null}
    </form>
  );
}
