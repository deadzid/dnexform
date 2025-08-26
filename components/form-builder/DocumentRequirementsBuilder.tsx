import React, { useState, useEffect, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { X, Plus } from 'lucide-react';
import { supabase } from '@/lib/supabaseClient';

export interface DocumentRequirement {
  name: string;
  types: string[];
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

interface UploadedDocument {
  name: string;
  types: string[];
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

interface DocumentRequirementsBuilderProps {
  value?: DocumentRequirement[];
  onChange?: (docs: any[]) => void;
  adminMode?: boolean;
}

export default function DocumentRequirementsBuilder({ value, onChange, adminMode }: DocumentRequirementsBuilderProps) {
  // Admin mode: manage required docs only
  const [docs, setDocs] = useState<DocumentRequirement[]>(Array.isArray(value) ? value : []);
  // User mode: always use value prop as source of truth
  const [requiredUploads, setRequiredUploads] = useState<any[]>([]);
  const [supportingDocs, setSupportingDocs] = useState<any[]>([]);
  const [newDocName, setNewDocName] = useState('');
  const [newDocTypes, setNewDocTypes] = useState<string[]>([]);
  const fileInputRefs = useRef<(HTMLInputElement | null)[]>([]);
  const supportingFileInputRefs = useRef<(HTMLInputElement | null)[]>([]);

  // Keep docs in sync with value prop
  useEffect(() => {
    if (Array.isArray(value)) setDocs(value);
  }, [value]);

  // Rehydrate uploads and supporting docs from value prop
  useEffect(() => {
    if (!adminMode && Array.isArray(value)) {
      // Required docs: those with isSupporting === false or undefined
      const required = value.filter(doc => !(doc as any).isSupporting);
      setRequiredUploads(required);
      // Supporting docs: those with isSupporting === true
      const supporting = value.filter(doc => (doc as any).isSupporting);
      setSupportingDocs(supporting);
    }
  }, [value, adminMode]);

  // Call onChange when docs change (admin mode)
  useEffect(() => {
    if (adminMode && onChange) onChange(docs);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [docs]);

  // Admin mode handlers
  const handleAddDoc = () => {
    if (!newDocName.trim() || newDocTypes.length === 0) return;
    setDocs([...docs, { name: newDocName.trim(), types: newDocTypes }]);
    setNewDocName('');
    setNewDocTypes([]);
  };
  const handleRemoveDoc = (idx: number) => {
    setDocs(docs.filter((_, i) => i !== idx));
  };
  const handleEditDocName = (idx: number, name: string) => {
    setDocs(docs.map((doc, i) => i === idx ? { ...doc, name } : doc));
  };
  const handleEditDocTypes = (idx: number, types: string[]) => {
    setDocs(docs.map((doc, i) => i === idx ? { ...doc, types } : doc));
  };
  // File accept string
  const acceptString = (types: string[]) => types.map(t => `.${t}`).join(',');

  // Helper: Upload file to Supabase and return metadata
  const uploadFileAndGetMetadata = async (file: File, docName: string, isSupporting: boolean) => {
    const timestamp = Date.now();
    const ext = file.name.split('.').pop();
    const storagePath = `${isSupporting ? 'supporting' : 'required'}/${timestamp}_${Math.random().toString(36).slice(2)}.${ext}`;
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
      isSupporting,
    };
  };

  // Remove file property from all document objects in state after upload
  const cleanDocs = (docsArr: any[]) => docsArr.map(doc => {
    if (!doc) return doc;
    const { file, ...rest } = doc;
    return rest;
  });

  // Remove file property from a single document object
  const cleanDoc = (doc: any) => {
    if (!doc) return doc;
    const { file, ...rest } = doc;
    return rest;
  };

  // Required document upload handler
  const handleRequiredFileChange = async (idx: number, file: File) => {
    try {
      const doc = docs[idx];
      const meta = await uploadFileAndGetMetadata(file, doc.name, false);
      const updatedUploads = requiredUploads.map((f, i) => i === idx ? { ...doc, ...meta, types: doc.types } : f);
      setRequiredUploads(cleanDocs(updatedUploads));
      // Call onChange with enriched docs
      if (onChange) {
        const allDocs = [
          ...docs.map((d, i) => cleanDoc({ ...d, ...((updatedUploads[i] || {}) as any), isSupporting: false })),
          ...supportingDocs.map(d => cleanDoc(d)),
        ];
        onChange(allDocs.filter(Boolean));
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      alert('File upload failed: ' + msg);
    }
  };

  // Supporting document upload handler
  const handleSupportingFileChange = async (idx: number, file: File) => {
    try {
      const doc = supportingDocs[idx];
      const meta = await uploadFileAndGetMetadata(file, doc.name, true);
      const updatedSupporting = supportingDocs.map((d, i) => i === idx ? { ...d, ...meta } : d);
      setSupportingDocs(cleanDocs(updatedSupporting));
      // Call onChange with enriched docs
      if (onChange) {
        const allDocs = [
          ...docs.map((d, i) => cleanDoc({ ...d, ...((requiredUploads[i] || {}) as any), isSupporting: false })),
          ...updatedSupporting.map(d => cleanDoc(d)),
        ];
        onChange(allDocs.filter(Boolean));
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      alert('File upload failed: ' + msg);
    }
  };

  // Helper: check if a document has a valid uploaded file
  function hasFile(doc: any) {
    return (
      (doc.file && (doc.file.publicUrl || doc.file.originalFilename)) ||
      doc.publicUrl || doc.originalFilename
    );
  }
  // Helper: get the display name of the uploaded file
  function getFileName(doc: any) {
    return (
      (doc.file && (doc.file.originalFilename || doc.file.name)) ||
      doc.originalFilename || doc.name
    );
  }

  if (adminMode) {
    // Admin: required docs builder only
    return (
      <div className="w-full space-y-8">
        <table className="w-full border mb-2">
          <caption className="text-left font-semibold mb-2 pl-2 pb-2">Required Documents</caption>
          <thead className="bg-muted dark:bg-muted text-card-foreground dark:text-card-foreground">
            <tr>
              <th className="p-2 font-semibold">Document Name</th>
              <th className="p-2 font-semibold">Accepted File Types</th>
              <th className="p-2 font-semibold">Actions</th>
            </tr>
          </thead>
          <tbody>
            {docs.map((doc, idx) => (
              <tr key={idx}>
                <td className="p-2">
                  <Input
                    value={doc.name}
                    onChange={e => handleEditDocName(idx, e.target.value)}
                    className="w-48"
                  />
                </td>
                <td className="p-2">
                  <div className="flex flex-wrap gap-2">
                    {FILE_TYPE_OPTIONS.map(opt => (
                      <label key={opt.value} className="flex items-center gap-1 mr-2">
                        <input
                          type="checkbox"
                          checked={doc.types.includes(opt.value)}
                          onChange={e => {
                            const newTypes = e.target.checked
                              ? [...doc.types, opt.value]
                              : doc.types.filter(t => t !== opt.value);
                            handleEditDocTypes(idx, newTypes);
                          }}
                        />
                        <span className="text-xs bg-muted dark:bg-muted text-card-foreground dark:text-card-foreground rounded px-2 py-0.5 border border-border">{opt.label}</span>
                      </label>
                    ))}
                  </div>
                </td>
                <td className="p-2">
                  <Button size="icon" variant="destructive" onClick={() => handleRemoveDoc(idx)}><X className="h-4 w-4" /></Button>
                </td>
              </tr>
            ))}
            {/* Add new doc row */}
            <tr>
              <td className="p-2">
                <Input
                  placeholder="Document name"
                  value={newDocName}
                  onChange={e => setNewDocName(e.target.value)}
                  className="w-48"
                />
              </td>
              <td className="p-2">
                <div className="flex flex-wrap gap-2">
                  {FILE_TYPE_OPTIONS.map(opt => (
                    <label key={opt.value} className="flex items-center gap-1 mr-2">
                      <input
                        type="checkbox"
                        checked={newDocTypes.includes(opt.value)}
                        onChange={e => {
                          const checked = e.target.checked;
                          setNewDocTypes(prev => checked ? [...prev, opt.value] : prev.filter(t => t !== opt.value));
                        }}
                      />
                      <span className="text-xs bg-muted dark:bg-muted text-card-foreground dark:text-card-foreground rounded px-2 py-0.5 border border-border">{opt.label}</span>
                    </label>
                  ))}
                </div>
              </td>
              <td className="p-2">
                <Button size="sm" onClick={handleAddDoc} disabled={!newDocName.trim() || newDocTypes.length === 0}><Plus className="h-4 w-4 mr-1" />Add</Button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    );
  }

  return (
    <div className="w-full space-y-8">
      {/* Required Documents */}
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
                      if (file) {
                        await handleRequiredFileChange(idx, file);
                      }
                    }}
                  />
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => fileInputRefs.current[idx]?.click()}
                  >
                    {hasFile(requiredUploads[idx]) ? 'Replace File' : 'Upload File'}
                  </Button>
                  {hasFile(requiredUploads[idx]) && (
                    <span className="ml-2 text-xs text-green-600">{getFileName(requiredUploads[idx])}</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {/* Supporting Documents */}
      <div>
        <table className="w-full border mb-2">
          <caption className="text-left font-semibold mb-2 pl-2 pb-2">Supporting Documents</caption>
          <thead className="bg-muted dark:bg-muted text-card-foreground dark:text-card-foreground">
            <tr>
              <th className="p-2 font-semibold">Document Name</th>
              <th className="p-2 font-semibold">Accepted File Types</th>
              <th className="p-2 font-semibold">Upload</th>
              <th className="p-2 font-semibold">Actions</th>
            </tr>
          </thead>
          <tbody>
            {supportingDocs.map((doc, idx) => (
              <tr key={idx}>
                <td className="p-2 text-gray-900 dark:text-card-foreground">
                  <Input
                    value={doc.name}
                    onChange={e => setSupportingDocs(supportingDocs.map((d, i) => i === idx ? { ...d, name: e.target.value } : d))}
                    className="w-48"
                  />
                </td>
                <td className="p-2 text-gray-900 dark:text-card-foreground">
                  <span className="text-xs bg-muted dark:bg-muted text-card-foreground dark:text-card-foreground rounded px-2 py-0.5 border border-border">PDF</span>
                </td>
                <td className="p-2 text-gray-900 dark:text-card-foreground">
                  <input
                    ref={el => { supportingFileInputRefs.current[idx] = el; }}
                    type="file"
                    accept=".pdf"
                    style={{ display: 'none' }}
                    onChange={async e => {
                      const file = e.target.files?.[0];
                      if (file) await handleSupportingFileChange(idx, file);
                    }}
                  />
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => supportingFileInputRefs.current[idx]?.click()}
                  >
                    {hasFile(supportingDocs[idx]) ? 'Replace File' : 'Upload File'}
                  </Button>
                  {hasFile(supportingDocs[idx]) && (
                    <span className="ml-2 text-xs text-green-600">{getFileName(supportingDocs[idx])}</span>
                  )}
                </td>
                <td className="p-2 text-gray-900 dark:text-card-foreground">
                  <Button size="sm" variant="destructive" onClick={() => {
                    const updated = supportingDocs.filter((_, i) => i !== idx);
                    setSupportingDocs(updated);
                    if (onChange) {
                      const allDocs = [
                        ...requiredUploads,
                        ...updated,
                      ];
                      onChange(allDocs.filter(Boolean));
                    }
                  }}>Remove</Button>
                </td>
              </tr>
            ))}
            {/* Add new supporting doc row, only if less than 5 */}
            {supportingDocs.length < 5 && (
              <tr>
                <td className="p-2 text-gray-900 dark:text-card-foreground">
                  <Input
                    placeholder="Document name"
                    value={newDocName}
                    onChange={e => setNewDocName(e.target.value)}
                    className="w-48"
                  />
                </td>
                <td className="p-2 text-gray-900 dark:text-card-foreground">
                  <span className="text-xs bg-muted dark:bg-muted text-card-foreground dark:text-card-foreground rounded px-2 py-0.5 border border-border">PDF</span>
                </td>
                <td className="p-2 text-gray-900 dark:text-card-foreground"></td>
                <td className="p-2 text-gray-900 dark:text-card-foreground">
                  <Button size="sm" onClick={() => {
                    const updated = [...supportingDocs, { name: newDocName.trim(), types: ['pdf'], file: null, isSupporting: true }];
                    setSupportingDocs(updated);
                    if (onChange) {
                      const allDocs = [
                        ...requiredUploads,
                        ...updated,
                      ];
                      onChange(allDocs.filter(Boolean));
                    }
                  }} disabled={!newDocName.trim() || supportingDocs.length >= 5}>Add</Button>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
} 