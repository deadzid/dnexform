import React, { useState, useEffect, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { supabase } from '@/lib/supabaseClient';

export interface DocumentRequirement {
  name: string;
  types: string[];
}

export interface UploadedDocument extends DocumentRequirement {
  file?: File | null;
  isSupporting?: boolean;
  // Metadata fields
  originalFilename?: string;
  storagePath?: string;
  publicUrl?: string;
  size?: number;
  type?: string;
  uploadedAt?: string;
}

interface DocumentRenderProps {
  schema: DocumentRequirement[];
  value?: UploadedDocument[];
  onChange?: (docs: UploadedDocument[]) => void;
}

const FILE_TYPE_OPTIONS = [
  { value: 'pdf', label: 'PDF' },
  { value: 'jpg', label: 'JPG' },
  { value: 'png', label: 'PNG' },
  { value: 'docx', label: 'DOCX' },
  { value: 'xlsx', label: 'XLSX' },
  { value: 'jpeg', label: 'JPEG' },
  { value: 'csv', label: 'CSV' },
  { value: 'zip', label: 'ZIP' },
];

export default function DocumentRender({ schema, value = [], onChange }: DocumentRenderProps) {
  // Defensive: ensure value is always an array
  const safeValue = Array.isArray(value) ? value : [];
  // Merge schema and value
  const [docs, setDocs] = useState<UploadedDocument[]>([]);
  const lastHydrated = useRef<UploadedDocument[] | null>(null);
  const fileInputRefs = useRef<(HTMLInputElement | null)[]>([]);

  useEffect(() => {
    // Only hydrate if the incoming value is different from what we have
    if (
      !lastHydrated.current ||
      JSON.stringify(lastHydrated.current) !== JSON.stringify(safeValue)
    ) {
      const merged = schema.map((s) => {
        const match = safeValue.find((v) => v.name === s.name);
        return match ? { ...s, ...match } : { ...s };
      });
      setDocs(merged);
      lastHydrated.current = safeValue;
    }
    // DO NOT call onChange here!
  }, [schema, safeValue]);

  // Helper: Upload file to Supabase and return metadata
  const uploadFileAndGetMetadata = async (file: File, docName: string) => {
    const timestamp = Date.now();
    const ext = file.name.split('.').pop();
    const storagePath = `required/${timestamp}_${Math.random().toString(36).slice(2)}.${ext}`;
    const { data, error } = await supabase.storage.from('documents').upload(storagePath, file);
    if (error) throw error;
    const { data: urlData } = supabase.storage.from('documents').getPublicUrl(storagePath);
    return {
      name: docName,
      originalFilename: file.name,
      storagePath,
      publicUrl: urlData.publicUrl,
      size: file.size,
      type: file.type,
      uploadedAt: new Date().toISOString(),
    };
  };

  // File accept string
  const acceptString = (types: string[]) => types.map(t => `.${t}`).join(',');

  // Handle file upload
  const handleFileChange = async (idx: number, file: File) => {
    try {
      const doc = docs[idx];
      const meta = await uploadFileAndGetMetadata(file, doc.name);
      const updated = docs.map((d, i) => i === idx ? { ...d, ...meta } : d);
      setDocs(updated);
      if (onChange) onChange(updated);
    } catch (err) {
      alert('File upload failed: ' + (err instanceof Error ? err.message : String(err)));
    }
  };

  // Helper: check if a document has a valid uploaded file
  function hasFile(doc: UploadedDocument) {
    return doc.publicUrl || doc.originalFilename;
  }
  // Helper: get the display name of the uploaded file
  function getFileName(doc: UploadedDocument) {
    return doc.originalFilename || doc.name;
  }

  return (
    <div className="w-full space-y-8">
      <div className="rounded-lg overflow-hidden shadow border border-border bg-card dark:bg-card">
        <table className="w-full">
          <caption className="text-left font-semibold mb-2 pl-2 pb-2">Required Documents</caption>
          <thead className="bg-muted dark:bg-muted text-card-foreground">
            <tr>
              <th className="p-2 font-semibold">Document Name</th>
              <th className="p-2 font-semibold">Accepted File Types</th>
              <th className="p-2 font-semibold">Upload</th>
            </tr>
          </thead>
          <tbody>
            {docs.map((doc, idx) => (
              <tr key={idx} className="bg-card dark:bg-card">
                <td className="p-2 font-medium text-card-foreground">{doc.name}</td>
                <td className="p-2 text-card-foreground">
                  <div className="flex flex-wrap gap-2">
                    {doc.types.map(type => (
                      <span key={type} className="text-xs bg-muted dark:bg-muted text-card-foreground rounded px-2 py-0.5 border border-border">{type.toUpperCase()}</span>
                    ))}
                  </div>
                </td>
                <td className="p-2 text-card-foreground">
                  <input
                    ref={el => { fileInputRefs.current[idx] = el; }}
                    type="file"
                    accept={acceptString(doc.types)}
                    style={{ display: 'none' }}
                    onChange={async e => {
                      const file = e.target.files?.[0];
                      if (file) await handleFileChange(idx, file);
                    }}
                  />
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => fileInputRefs.current[idx]?.click()}
                  >
                    {hasFile(doc) ? 'Replace File' : 'Upload File'}
                  </Button>
                  {hasFile(doc) && (
                    <span className="ml-2 text-xs text-green-600">{getFileName(doc)}</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
} 