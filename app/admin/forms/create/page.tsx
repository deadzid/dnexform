"use client";

import React, { useState, useEffect, useCallback, useRef } from "react";
import Link from "next/link";
import { 
  ChevronRight, 
  ChevronLeft, 
  Check, 
  User, 
  CreditCard, 
  FileText, 
  Upload, 
  UserCheck,
  ArrowLeft,
  Save,
  Code,
  GripVertical,
  Trash2,
  Edit2,
  Plus,
  Layers
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import SectionedFormBuilder from "@/components/form-builder/SectionedFormBuilder";
import FinancialTableBuilder from '@/components/form-builder/FinancialTableBuilder';
import { supabase } from "@/lib/supabaseClient";
import DocumentRequirementsBuilder from '@/components/form-builder/DocumentRequirementsBuilder';
import SimpleApprovalFlowBuilder from '@/components/form-builder/SimpleApprovalFlowBuilder';
import fieldSettings from '@/app/admin/fieldsetting/fieldSettings.json';
import { useParams, useRouter } from "next/navigation";

const steps = [
  "General Info",
  "Non-Financial",
  "Financial",
  "Documents",
  "Approval Steps"
];

interface Section {
  id: string;
  title: string;
  description: string;
  order: number;
  fields: any[];
}

// Utility to generate user info schema from users_profiles columns
const getDefaultUserInfoSchema = () => {
  const fields = [
    { name: 'first_name', label: 'First Name', type: 'text', required: true },
    { name: 'last_name', label: 'Last Name', type: 'text', required: true },
    { name: 'company', label: 'Company', type: 'text' },
    { name: 'department', label: 'Department', type: 'text' },
    { name: 'unit', label: 'Unit', type: 'text' },
    { name: 'designation', label: 'Designation', type: 'text' },
    { name: 'phone', label: 'Phone', type: 'text' },
    { name: 'email_alt', label: 'Alternative Email', type: 'email' },
    { name: 'address', label: 'Address', type: 'text' },
    { name: 'photo_image', label: 'Photo', type: 'image' }
  ].map((f, idx) => ({
    ...f,
    id: `user_field_${f.name}`,
    placeholder: '',
    default: '',
    helpText: '',
    validation: {},
    options: [],
    order: idx + 1
  }));

  return {
    sections: [
      {
        id: 'user_info',
        title: 'User Information',
        description: '',
        order: 1,
        fields
      }
    ]
  };
};

export default function MultistepFormPage() {
  const params = useParams();
  const router = useRouter();
  const editId = params?.id as string | undefined;
  const [isEditMode, setIsEditMode] = useState(false);
  const totalSteps = steps.length;
  const [currentStep, setCurrentStep] = useState(0);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("admin");
  const [status, setStatus] = useState("Draft");
  const [createdBy, setCreatedBy] = useState("");
  const [schemaNonFinancial, setSchemaNonFinancial] = useState(() => JSON.stringify({ sections: [] }, null, 2));
  const [schemaFinancial, setSchemaFinancial] = useState("{}");
  const [schemaDocument, setSchemaDocument] = useState("{}");
  const [schemaApprover, setSchemaApprover] = useState("{}");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [debugError, setDebugError] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [formId, setFormId] = useState<string>("");
  const [isCompleted, setIsCompleted] = useState(false);
  const [stepValidations, setStepValidations] = useState<Record<number, boolean>>({
    1: false, 2: true, 3: true, 4: true, 5: true, 6: true,
  });
  const [profileTab, setProfileTab] = useState<'profile' | 'json'>('profile');
  const [userTab, setUserTab] = useState<'profile' | 'json'>('profile');
  const [nonFinancialTab, setNonFinancialTab] = useState<'profile' | 'json'>('profile');
  const [financialTab, setFinancialTab] = useState<'profile' | 'json'>('profile');
  const [documentTab, setDocumentTab] = useState<'profile' | 'json'>('profile');
  const [approverTab, setApproverTab] = useState<'profile' | 'json'>('profile');
  const [formMeta, setFormMeta] = useState<{ title: string; created_at: string; updated_at: string } | null>(null);
  const [debugPayload, setDebugPayload] = useState<any>(null);
  const [showDebug, setShowDebug] = useState(false);
  const [version, setVersion] = useState<number>(1.0);

  useEffect(() => {
    if (editId) {
      setIsEditMode(true);
      // Fetch form data for edit
      (async () => {
        try {
          const res = await fetch("/api/forms", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              table: "forms",
              operation: "read",
              data: { id: editId },
            }),
          });
          const result = await res.json();
          const form = Array.isArray(result.data) ? result.data[0] : result.data;
          if (form) {
            setFormId(form.id);
            setTitle(form.title || "");
            setDescription(form.description || "");
            setCategory(form.category || "admin");
            setStatus(form.status || "Draft");
            setCreatedBy(form.created_by || "");
            setVersion(typeof form.version === 'number' ? form.version : parseFloat(form.version) || 1.0);
            // Ensure all first page fields are set from form data
            setSchemaNonFinancial(JSON.stringify(form.schema_non_financial || { sections: [] }, null, 2));
            setSchemaFinancial(JSON.stringify(form.schema_financial || {}, null, 2));
            setSchemaDocument(JSON.stringify(form.schema_document || {}, null, 2));
            setSchemaApprover(JSON.stringify(form.schema_approver || {}, null, 2));
            // Add any other fields as needed
          }
        } catch (err) {
          setError("Failed to load form for editing");
        }
      })();
    }
  }, [editId]);

  useEffect(() => {
    async function fetchUser() {
      try {
        const res = await fetch("/api/auth/session-info");
        const data = await res.json();
        if (data.success && data.user && data.user.id) {
          setCreatedBy(data.user.id);
        } else {
          setCreatedBy("system-fallback-user");
        }
      } catch (err) {
        setError("Could not retrieve user information");
      }
    }
    fetchUser();
  }, []);

  useEffect(() => {
    validateCurrentStep();
  }, [title, description, category, schemaNonFinancial, schemaFinancial, schemaDocument, schemaApprover, currentStep]);

  useEffect(() => {
    if (currentStep === 1) {
      setSchemaNonFinancial(JSON.stringify({ sections: [] }, null, 2));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentStep]);

  const validateCurrentStep = () => {
    let isValid = false;
    switch (currentStep) {
      case 0:
        isValid = title.trim() !== "" && category.trim() !== "";
        break;
      default:
        isValid = true;
    }
    setStepValidations(prev => ({ ...prev, [currentStep]: isValid }));
    return isValid;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setMessage("");
    setIsLoading(true);
    try {
      let nonFinancialSchema = {}, financialSchema = {}, documentSchema = {}, approverSchema = {};
      try {
        nonFinancialSchema = JSON.parse(schemaNonFinancial);
        financialSchema = JSON.parse(schemaFinancial);
        documentSchema = JSON.parse(schemaDocument);
        approverSchema = JSON.parse(schemaApprover);
      } catch (jsonErr: any) {
        setError("Invalid JSON in one of the schema fields");
        setIsLoading(false);
        return;
      }
      if (!formId && isEditMode) {
        setError("Form ID missing. Please complete previous steps first.");
        setIsLoading(false);
        return;
      }
      const isFinalStep = currentStep === totalSteps - 1;
      let newStatus = status;
      let newVersion = version;
      console.log('Version increment check:', { 
        isEditMode, 
        currentStep, 
        totalSteps, 
        isFinalStep, 
        status, 
        version,
        willIncrement: isEditMode && isFinalStep && status === 'Published'
      });
      if (isEditMode && isFinalStep && status === 'Published') {
        newStatus = 'Published';
        newVersion = Math.round((version + 0.1) * 10) / 10;
        console.log('Version incremented from', version, 'to', newVersion);
      }
      const response = await fetch("/api/forms", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          table: "forms",
          operation: (currentStep === totalSteps - 1) ? "update" : (isEditMode ? "update" : "create"),
          data: {
            id: formId,
            title,
            description,
            category,
            schema_user: {},
            schema_non_financial: nonFinancialSchema,
            schema_financial: financialSchema,
            schema_document: documentSchema,
            schema_approver: approverSchema,
            status: newStatus,
            version: newVersion,
            created_by: createdBy
          },
        }),
      });
      const result = await response.json();
      if (!result.success) {
        setError(result.error || "Failed to save form");
        setIsLoading(false);
        return;
      }
      setFormId(result.data?.id || formId);
      setIsCompleted(true);
      setMessage(isEditMode ? "Form updated successfully!" : "Form created successfully!");
    } catch (err: any) {
      setError(err.message || "Failed to save form");
    } finally {
      setIsLoading(false);
    }
  };

  const nextStep = async () => {
    if (currentStep === 0) {
      // Step 1: Save or update form using API route
      if (!title.trim() || !category.trim()) {
        setError("Title and category are required.");
        return;
      }
      setIsLoading(true);
      setError("");
      try {
        if (!formId) {
          // Create new form via API
          const payload = {
            title,
            description,
            category,
            status: "Draft",
            created_by: createdBy,
            schema_user: {},
            schema_non_financial: {},
            schema_financial: {},
            schema_document: {},
            schema_approver: {},
          };
          setDebugPayload(payload); // Store payload for debug display
          const response = await fetch("/api/forms", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              table: "forms",
              operation: "create",
              data: payload
            })
          });
          const result = await response.json();
          setDebugError(result);
          if (!result.success) throw new Error(result.error || "Failed to create form");
          setFormId(result.data.id);
          setFormMeta({
            title: result.data.title,
            created_at: result.data.created_at,
            updated_at: result.data.updated_at,
          });
        } else {
          // Update existing form via API
          const payload = {
            id: formId,
            title,
            description,
            category,
            status: "Draft",
          };
          setDebugPayload(payload); // Store payload for debug display
          const response = await fetch("/api/forms", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              table: "forms",
              operation: "update",
              data: payload
            })
          });
          const result = await response.json();
          setDebugError(result);
          if (!result.success) throw new Error(result.error || "Failed to update form");
          setFormMeta({
            title: result.data.title,
            created_at: result.data.created_at,
            updated_at: result.data.updated_at,
          });
        }
        setCurrentStep(currentStep + 1);
      } catch (err: any) {
        setError(err.message || "Failed to save form");
      } finally {
        setIsLoading(false);
      }
    } else if (currentStep === 1) {
      // Step 2: Update schema_non_financial for the existing form
      if (!formId) {
        setError("Form ID missing. Please complete previous steps first.");
        return;
      }
      setIsLoading(true);
      setError("");
      try {
        const payload = {
          id: formId,
          schema_non_financial: JSON.parse(schemaNonFinancial)
        };
        setDebugPayload(payload);
        const response = await fetch("/api/forms", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            table: "forms",
            operation: "update",
            data: payload
          })
        });
        const result = await response.json();
        setDebugError(result);
        if (!result.success) throw new Error(result.error || "Failed to update non-financial schema");
        setFormMeta({
          title: result.data.title,
          created_at: result.data.created_at,
          updated_at: result.data.updated_at,
        });
        setCurrentStep(currentStep + 1);
      } catch (err: any) {
        setError(err.message || "Failed to update non-financial schema");
      } finally {
        setIsLoading(false);
      }
    } else if (currentStep === 2) {
      // Step 3: Update schema_financial for the existing form
      if (!formId) {
        setError("Form ID missing. Please complete previous steps first.");
        return;
      }
      setIsLoading(true);
      setError("");
      try {
        const payload = {
          id: formId,
          schema_financial: JSON.parse(schemaFinancial)
        };
        setDebugPayload(payload);
        const response = await fetch("/api/forms", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            table: "forms",
            operation: "update",
            data: payload
          })
        });
        const result = await response.json();
        setDebugError(result);
        if (!result.success) throw new Error(result.error || "Failed to update financial schema");
        setFormMeta({
          title: result.data.title,
          created_at: result.data.created_at,
          updated_at: result.data.updated_at,
        });
        setCurrentStep(currentStep + 1);
      } catch (err: any) {
        setError(err.message || "Failed to update financial schema");
      } finally {
        setIsLoading(false);
      }
    } else if (currentStep === 3) {
      // Step 4: Update schema_document for the existing form
      if (!formId) {
        setError("Form ID missing. Please complete previous steps first.");
        return;
      }
      setIsLoading(true);
      setError("");
      try {
        const payload = {
          id: formId,
          schema_document: JSON.parse(schemaDocument)
        };
        setDebugPayload(payload);
        const response = await fetch("/api/forms", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            table: "forms",
            operation: "update",
            data: payload
          })
        });
        const result = await response.json();
        setDebugError(result);
        if (!result.success) throw new Error(result.error || "Failed to update document schema");
        setFormMeta({
          title: result.data.title,
          created_at: result.data.created_at,
          updated_at: result.data.updated_at,
        });
        setCurrentStep(currentStep + 1);
      } catch (err: any) {
        setError(err.message || "Failed to update document schema");
      } finally {
        setIsLoading(false);
      }
    } else {
      setCurrentStep(currentStep + 1);
    }
  };
  const prevStep = () => {
    if (currentStep > 0) setCurrentStep(currentStep - 1);
  };
  const goToStep = (step: number) => {
    if (step >= 0 && step < totalSteps) setCurrentStep(step);
  };
  const resetForm = () => {
    setTitle(""); setDescription(""); setCategory("admin"); setStatus("Draft");
    setSchemaNonFinancial("{}"); setSchemaFinancial("{}"); setSchemaDocument("{}"); setSchemaApprover("{}");
    setCurrentStep(0); setIsCompleted(false); setFormId(""); setMessage(""); setError("");
    if (typeof window !== 'undefined') {
      window.localStorage.removeItem('form_builder_draft');
    }
  };

  // Track which field is being edited
  const [editingFieldIdx, setEditingFieldIdx] = useState<number | null>(null);

  // Generate unique ID
  const generateId = () => Math.random().toString(36).substr(2, 9);

  // Add new section
  const addSection = () => {
    const newSection: Section = {
      id: generateId(),
      title: `Section ${steps[currentStep]}`,
      description: '',
      order: steps.indexOf(steps[currentStep]) + 1,
      fields: []
    };
    setSchemaNonFinancial(prev => {
      const obj = JSON.parse(prev);
      return JSON.stringify({ ...obj, sections: [...obj.sections, newSection] });
    });
  };

  // Update section
  const updateSection = (id: string, updates: Partial<Section>) => {
    setSchemaNonFinancial(prev => {
      const obj = JSON.parse(prev);
      return JSON.stringify({
        ...obj,
        sections: obj.sections.map((section: any) =>
          section.id === id ? { ...section, ...updates } : section
        )
      });
    });
  };

  // Remove section
  const removeSection = (id: string) => {
    setSchemaNonFinancial(prev => {
      const obj = JSON.parse(prev);
      return JSON.stringify({
        ...obj,
        sections: obj.sections.filter((section: any) => section.id !== id)
          .map((section: any, idx: number) => ({ ...section, order: idx + 1 }))
      });
    });
  };

  // Add independent section/field management for Step 3 (Non-Financial)
  const addNonFinancialSection = () => {
    const obj = (() => { try { return JSON.parse(schemaNonFinancial); } catch { return { sections: [] }; } })();
    const newSection = {
      id: generateId(),
      title: `Section ${obj.sections.length + 1}`,
      description: '',
      order: obj.sections.length + 1,
      fields: []
    };
    const updated = { ...obj, sections: [...obj.sections, newSection] };
    setSchemaNonFinancial(JSON.stringify(updated, null, 2));
  };
  const updateNonFinancialSection = (id: string, updates: Partial<Section>) => {
    const obj = (() => { try { return JSON.parse(schemaNonFinancial); } catch { return { sections: [] }; } })();
    const updated = {
      ...obj,
      sections: obj.sections.map((section: any) => section.id === id ? { ...section, ...updates } : section)
    };
    setSchemaNonFinancial(JSON.stringify(updated, null, 2));
  };
  const removeNonFinancialSection = (id: string) => {
    const obj = (() => { try { return JSON.parse(schemaNonFinancial); } catch { return { sections: [] }; } })();
    const updated = {
      ...obj,
      sections: obj.sections.filter((section: any) => section.id !== id).map((section: any, idx: number) => ({ ...section, order: idx + 1 }))
    };
    setSchemaNonFinancial(JSON.stringify(updated, null, 2));
  };

  const renderStepContent = () => {
    switch (currentStep) {
      case 0:
  return (
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-4">
              <div>
                <Label htmlFor="title" className="block text-sm font-medium mb-1">Form Title</Label>
                <Input id="title" type="text" value={title} onChange={e => setTitle(e.target.value)} className="w-full" required />
              </div>
          <div>
                <Label htmlFor="category" className="block text-sm font-medium mb-1">Category</Label>
                <Select value={category} onValueChange={setCategory}>
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="Select category" />
                  </SelectTrigger>
                  <SelectContent>
                    {fieldSettings.formCategories.map(option => (
                      <SelectItem key={option.value} value={option.value}>{option.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
          </div>
              <div>
                <Label htmlFor="status" className="block text-sm font-medium mb-1">Status</Label>
                <Input id="status" type="text" value={status} readOnly disabled className="w-full bg-muted cursor-not-allowed" />
                <p className="text-xs text-muted-foreground mt-1">All new forms are saved as draft.</p>
        </div>
              <div>
                <Label htmlFor="created_by" className="block text-sm font-medium mb-1">Created By</Label>
                <Input id="created_by" type="text" value={createdBy} readOnly disabled className="w-full bg-muted cursor-not-allowed" />
                <p className="text-xs text-muted-foreground mt-1">Form will be created with your user ID</p>
      </div>
            </div>
            <div className="mb-4">
              <Label htmlFor="description" className="block text-sm font-medium mb-1">Description</Label>
              <Textarea id="description" value={description} onChange={e => setDescription(e.target.value)} className="w-full" rows={3} />
            </div>
          </div>
        );
      case 1:
        return (
          <div className="w-full flex flex-col items-center">
            <div className="w-full flex flex-col items-start mb-4">
              <h3 className="text-lg font-semibold">Non-Financial Form Builder</h3>
              <p className="text-muted-foreground mb-2">Define the sections and fields for the non-financial part of the form. Start from scratch or add your own sections and fields.</p>
            </div>
            <div className="w-full flex flex-row gap-0 justify-center">
              <div className="flex flex-col gap-2 pr-0 sm:pr-6 min-w-[140px] items-stretch">
                <button
                  className={`flex items-center gap-2 px-4 py-2 rounded-l-md border-l-4 transition-colors duration-150 text-left ${nonFinancialTab === 'profile' ? 'border-primary text-primary bg-background font-semibold' : 'border-transparent text-muted-foreground bg-muted'}`}
                  onClick={() => setNonFinancialTab('profile')}
                  type="button"
                >
                  <User className="h-4 w-4" /> Form Builder
                </button>
                <button
                  className={`flex items-center gap-2 px-4 py-2 rounded-l-md border-l-4 transition-colors duration-150 text-left ${nonFinancialTab === 'json' ? 'border-primary text-primary bg-background font-semibold' : 'border-transparent text-muted-foreground bg-muted'}`}
                  onClick={() => setNonFinancialTab('json')}
                  type="button"
                >
                  <Code className="h-4 w-4" /> Code (JSON)
                </button>
              </div>
              <div className="flex-1 w-full bg-background rounded-r-lg shadow p-8 flex flex-col items-center border-t-0 border-l-0 border">
                {nonFinancialTab === 'profile' ? (
                  <SectionedFormBuilder
                    key="non-financial"
                    value={(() => { try { return JSON.parse(schemaNonFinancial); } catch { return { sections: [] }; } })()}
                    onChange={val => setSchemaNonFinancial(JSON.stringify(val, null, 2))}
                    title={undefined}
                    description={undefined}
                  />
                ) : (
                  <div className="w-full">
                    <Label className="mb-2 block">Non-Financial Schema JSON</Label>
                    <Textarea
                value={schemaNonFinancial}
                      readOnly
                      className="w-full font-mono text-sm bg-muted"
                      rows={16}
                    />
                    <p className="text-xs text-muted-foreground mt-2">This is the JSON schema for the non-financial form as built above.</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        );
      case 2:
        return (
          <div className="w-full flex flex-col items-center">
            <div className="w-full flex flex-col items-start mb-4">
              <h3 className="text-lg font-semibold">Financial Form Builder</h3>
              <p className="text-muted-foreground mb-2">Define the sections and fields for the financial part of the form.</p>
            </div>
            <div className="w-full flex flex-row gap-0 justify-center">
              <div className="flex flex-col gap-2 pr-0 sm:pr-6 min-w-[140px] items-stretch">
                <button
                  className={`flex items-center gap-2 px-4 py-2 rounded-l-md border-l-4 transition-colors duration-150 text-left ${financialTab === 'profile' ? 'border-primary text-primary bg-white font-semibold' : 'border-transparent text-gray-500 bg-gray-50'}`}
                  onClick={() => setFinancialTab('profile')}
                  type="button"
                >
                  <User className="h-4 w-4" /> Form Builder
                </button>
                <button
                  className={`flex items-center gap-2 px-4 py-2 rounded-l-md border-l-4 transition-colors duration-150 text-left ${financialTab === 'json' ? 'border-primary text-primary bg-white font-semibold' : 'border-transparent text-gray-500 bg-gray-50'}`}
                  onClick={() => setFinancialTab('json')}
                  type="button"
                >
                  <Code className="h-4 w-4" /> Code (JSON)
                </button>
              </div>
              <div className="flex-1 w-full bg-white rounded-r-lg shadow p-8 flex flex-col items-center border-t-0 border-l-0">
                {financialTab === 'profile' ? (
                  <FinancialTableBuilder
                    value={(() => { try { return JSON.parse(schemaFinancial); } catch { return undefined; } })()}
                    onChange={state => setSchemaFinancial(JSON.stringify(state, null, 2))}
                  />
                ) : (
                  <div className="w-full">
                    <Label className="mb-2 block">Financial Schema JSON</Label>
                    <Textarea
                      value={schemaFinancial}
                      readOnly
                      className="w-full font-mono text-sm bg-gray-100"
                      rows={16}
                    />
                    <p className="text-xs text-muted-foreground mt-2">This is the JSON schema for the financial form as built above.</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        );
      case 3:
        return (
          <div className="w-full flex flex-col items-center">
            <div className="w-full flex flex-col items-start mb-4">
              <h3 className="text-lg font-semibold">Document Requirements Builder</h3>
              <p className="text-muted-foreground mb-2">List all required documents to be uploaded by the user. Specify document name and accepted file types.</p>
            </div>
            <div className="w-full flex flex-row gap-0 justify-center">
              <div className="flex flex-col gap-2 pr-0 sm:pr-6 min-w-[140px] items-stretch">
                <button
                  className={`flex items-center gap-2 px-4 py-2 rounded-l-md border-l-4 transition-colors duration-150 text-left ${documentTab === 'profile' ? 'border-primary text-primary bg-white font-semibold' : 'border-transparent text-gray-500 bg-gray-50'}`}
                  onClick={() => setDocumentTab('profile')}
                  type="button"
                >
                  <User className="h-4 w-4" /> Form Builder
                </button>
          <button
                  className={`flex items-center gap-2 px-4 py-2 rounded-l-md border-l-4 transition-colors duration-150 text-left ${documentTab === 'json' ? 'border-primary text-primary bg-white font-semibold' : 'border-transparent text-gray-500 bg-gray-50'}`}
                  onClick={() => setDocumentTab('json')}
                  type="button"
                >
                  <Code className="h-4 w-4" /> Code (JSON)
          </button>
              </div>
              <div className="flex-1 w-full bg-white rounded-r-lg shadow p-8 flex flex-col items-center border-t-0 border-l-0">
                {documentTab === 'profile' ? (
                  <DocumentRequirementsBuilder
                    value={(() => {
                      try {
                        const parsed = JSON.parse(schemaDocument);
                        return Array.isArray(parsed) ? parsed : [];
                      } catch {
                        return [];
                      }
                    })()}
                    onChange={docs => setSchemaDocument(JSON.stringify(docs, null, 2))}
                    adminMode={true}
                  />
                ) : (
                  <div className="w-full">
                    <Label className="mb-2 block">Document Requirements JSON</Label>
                    <Textarea
                      value={schemaDocument}
                      readOnly
                      className="w-full font-mono text-sm bg-gray-100"
                      rows={16}
                    />
                    <p className="text-xs text-muted-foreground mt-2">This is the JSON schema for the document requirements as built above.</p>
          </div>
        )}
              </div>
            </div>
          </div>
        );
      case 4:
        return (
          <div className="w-full flex flex-col items-center">
            <div className="w-full flex flex-col items-start mb-4">
              <h3 className="text-lg font-semibold">Approval Steps Builder</h3>
              <p className="text-muted-foreground mb-2">Build the approval steps for this form. Add approvers, set their roles, and define sequential or concurrent steps.</p>
            </div>
            <div className="w-full flex flex-row gap-0 justify-center">
              <div className="flex-1">
                <SimpleApprovalFlowBuilder
                  value={(() => { try { return JSON.parse(schemaApprover); } catch { return undefined; } })()}
                  onChange={steps => setSchemaApprover(JSON.stringify(steps, null, 2))}
                />
              </div>
            </div>
          </div>
        );
      default:
        return null;
    }
  };

  const renderCompletion = () => (
    <div className="space-y-6 text-center">
      <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto">
        <Check className="h-10 w-10 text-green-600" />
      </div>
      <h2 className="text-2xl font-bold text-green-700">Form Created Successfully!</h2>
      <div className="p-4 bg-green-50 border border-green-200 rounded-md">
        <p className="text-green-700">{message}</p>
      </div>
      <div className="flex flex-col gap-4">
        <Link href="/admin/forms/draft" className="text-green-700 underline">View form list</Link>
        <Button onClick={resetForm} variant="outline">Create Another Form</Button>
      </div>
    </div>
  );

  return (
    <div className="container mx-auto p-4">
      {formMeta && (
        <div className="mb-4 p-4 border rounded bg-muted">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
            <div>
              <span className="font-semibold">Form:</span> {formMeta.title}
            </div>
            <div className="text-xs text-muted-foreground">
              Created: {new Date(formMeta.created_at).toLocaleString()}<br />
              Last Updated: {new Date(formMeta.updated_at).toLocaleString()}
            </div>
          </div>
        </div>
      )}
      <div className="mb-6">
        <h1 className="text-2xl font-bold mb-2">Create New Form (Multistep)</h1>
        <p className="text-gray-600">Follow the steps to create a new form</p>
        <div className="mt-2 p-2 border rounded flex items-center gap-2">
          <div className="w-3 h-3 rounded-full bg-primary"></div>
          <div>
            <span className="font-medium">Method: </span>
            <span className="text-primary">Server Action (Secure Database Access)</span>
          </div>
        </div>
      </div>
      <Card className="mb-8">
        <CardHeader>
          <CardTitle className="mb-4">{isCompleted ? "Form Created" : `Step ${currentStep + 1}: ${steps[currentStep]}`}</CardTitle>
        </CardHeader>
        <CardContent>
          {!isCompleted && (
            <div className="mb-8">
              <div className="flex justify-between items-center">
                {steps.map((step, idx) => (
                  <React.Fragment key={idx}>
                    <div className={`flex flex-col items-center ${idx <= currentStep ? "text-primary" : "text-muted-foreground"}`}>
                      <div className={`w-8 h-8 rounded-full flex items-center justify-center mb-1 ${idx < currentStep ? "bg-primary text-primary-foreground" : idx === currentStep ? "border-2 border-primary text-primary" : "border-2 border-border text-muted-foreground"}`}>{idx < currentStep ? <Check className="h-4 w-4" /> : idx + 1}</div>
                      <span className="text-xs">{step}</span>
                    </div>
                    {idx < steps.length - 1 && <div className={`flex-1 h-0.5 mx-2 ${idx < currentStep ? "bg-primary" : "bg-border"}`}></div>}
                  </React.Fragment>
                ))}
              </div>
            </div>
          )}
          {isCompleted ? renderCompletion() : renderStepContent()}
          {error && <div className="mt-4 p-3 bg-red-100 text-red-700 rounded">Error: {error}</div>}
        </CardContent>
        {!isCompleted && (
          <CardFooter className="flex justify-between">
            <div>
              {currentStep > 0 && (
                <Button onClick={prevStep} variant="outline" className="mr-2"><ChevronLeft className="h-4 w-4 mr-1" />Previous</Button>
              )}
            </div>
            <div>
              {currentStep < totalSteps - 1 ? (
                <Button onClick={nextStep} disabled={!stepValidations[currentStep] || isLoading} >{isLoading ? "Saving..." : <>Next<ChevronRight className="h-4 w-4 ml-1" /></>}</Button>
              ) : (
                <Button onClick={handleSubmit} disabled={isLoading || !title || !category}>{isLoading ? "Creating..." : (<><Save className="h-4 w-4 mr-1" />Create Form</>)}</Button>
              )}
            </div>
          </CardFooter>
        )}
      </Card>
      <div className="mt-4">
        <Link href="/admin/forms" className="text-primary"><ArrowLeft className="h-4 w-4 inline mr-1" />Back to forms</Link>
      </div>
      <div className="mt-4">
        <Button variant="outline" size="sm" onClick={() => setShowDebug(v => !v)}>
          {showDebug ? 'Hide Debug Info' : 'Show Debug Info'}
        </Button>
      </div>
      {showDebug && (
        <>
      {debugError && (
        <div className="mt-2 text-xs text-red-700 bg-gray-100 p-2 rounded">
          <strong>Debug Error:</strong>
          <pre>{JSON.stringify(debugError, null, 2)}</pre>
        </div>
      )}
      {debugPayload && (
        <div className="mt-2 text-xs text-blue-700 bg-gray-100 p-2 rounded">
          <strong>Debug Payload Sent:</strong>
          <pre>{JSON.stringify(debugPayload, null, 2)}</pre>
        </div>
          )}
        </>
      )}
    </div>
  );
}