"use client";
import React, { useState, useEffect } from "react";

export default function FieldSettingPage() {
  const [fieldSettings, setFieldSettings] = useState<{
    formCategories: { value: string; label: string }[];
    approverRoles: { value: string; label: string }[];
    submissionStatuses?: { value: string; label: string; color: string; fontColor?: string }[];
    tooltips?: Record<string, { message: string; usedIn?: string[] }>;
  }>({ formCategories: [], approverRoles: [], submissionStatuses: [], tooltips: {} });
  const [newCategory, setNewCategory] = useState({ value: '', label: '', color: '#2563eb', fontColor: '#fff' });
  const [editIdx, setEditIdx] = useState<number | null>(null);
  const [editCategory, setEditCategory] = useState({ value: '', label: '', color: '#2563eb', fontColor: '#fff' });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [saveMsg, setSaveMsg] = useState<string | null>(null);
  const [newRole, setNewRole] = useState({ value: "", label: "" });
  const [editRoleIdx, setEditRoleIdx] = useState<number | null>(null);
  const [editRole, setEditRole] = useState({ value: "", label: "" });
  const [newStatus, setNewStatus] = useState({ value: '', label: '', color: '#cccccc', fontColor: '#222' });
  const [editStatusIdx, setEditStatusIdx] = useState<number | null>(null);
  const [editStatus, setEditStatus] = useState({ value: '', label: '', color: '#cccccc', fontColor: '#222' });
  const [editTooltipKey, setEditTooltipKey] = useState<string | null>(null);
  const [editTooltipMsg, setEditTooltipMsg] = useState<string>('');

  // Load settings from API
  useEffect(() => {
    setLoading(true);
    fetch("/api/admin/fieldsetting")
      .then((res) => res.json())
      .then((data) => {
        setFieldSettings(data);
        setLoading(false);
      })
      .catch((err) => {
        setError("Failed to load settings");
        setLoading(false);
      });
  }, []);

  // Save settings to API
  const saveSettings = async (settings: typeof fieldSettings) => {
    setSaving(true);
    setSaveMsg(null);
    setError(null);
    try {
      const res = await fetch("/api/admin/fieldsetting", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(settings),
      });
      if (!res.ok) throw new Error("Save failed");
      setSaveMsg("Saved!");
    } catch (err) {
      setError("Failed to save settings");
    } finally {
      setSaving(false);
      setTimeout(() => setSaveMsg(null), 1200);
    }
  };

  // Add new category
  const handleAddCategory = () => {
    if (!newCategory.value.trim() || !newCategory.label.trim()) return;
    const updated = {
      ...fieldSettings,
      formCategories: [...fieldSettings.formCategories, { ...newCategory, color: newCategory.color || '#2563eb', fontColor: newCategory.fontColor || '#fff' }],
    };
    setFieldSettings(updated);
    setNewCategory({ value: '', label: '', color: '#2563eb', fontColor: '#fff' });
    saveSettings(updated);
  };

  // Edit category
  const handleEditCategory = (idx: number) => {
    setEditIdx(idx);
    const c = fieldSettings.formCategories[idx];
    setEditCategory({ ...c, color: (c as any).color || '#2563eb', fontColor: (c as any).fontColor || '#fff' });
  };
  const handleSaveEdit = () => {
    if (editIdx === null) return;
    const updated = {
      ...fieldSettings,
      formCategories: fieldSettings.formCategories.map((cat, idx) => idx === editIdx ? { ...editCategory } : cat),
    };
    setFieldSettings(updated);
    setEditIdx(null);
    setEditCategory({ value: '', label: '', color: '#2563eb', fontColor: '#fff' });
    saveSettings(updated);
  };
  // Delete category
  const handleDeleteCategory = (idx: number) => {
    const updated = {
      ...fieldSettings,
      formCategories: fieldSettings.formCategories.filter((_, i) => i !== idx),
    };
    setFieldSettings(updated);
    saveSettings(updated);
  };

  // Add new role
  const handleAddRole = () => {
    if (!newRole.value.trim() || !newRole.label.trim()) return;
    const updated = {
      ...fieldSettings,
      approverRoles: [...(fieldSettings.approverRoles || []), { ...newRole }],
    };
    setFieldSettings(updated);
    setNewRole({ value: "", label: "" });
    saveSettings(updated);
  };
  // Edit role
  const handleEditRole = (idx: number) => {
    setEditRoleIdx(idx);
    setEditRole(fieldSettings.approverRoles[idx]);
  };
  const handleSaveEditRole = () => {
    if (editRoleIdx === null) return;
    const updated = {
      ...fieldSettings,
      approverRoles: fieldSettings.approverRoles.map((role, idx) => idx === editRoleIdx ? { ...editRole } : role),
    };
    setFieldSettings(updated);
    setEditRoleIdx(null);
    setEditRole({ value: "", label: "" });
    saveSettings(updated);
  };
  // Delete role
  const handleDeleteRole = (idx: number) => {
    const updated = {
      ...fieldSettings,
      approverRoles: fieldSettings.approverRoles.filter((_, i) => i !== idx),
    };
    setFieldSettings(updated);
    saveSettings(updated);
  };

  // Add new status
  const handleAddStatus = () => {
    if (!newStatus.value.trim() || !newStatus.label.trim()) return;
    const updated = {
      ...fieldSettings,
      submissionStatuses: [...(fieldSettings.submissionStatuses || []), { ...newStatus }],
    };
    setFieldSettings(updated);
    setNewStatus({ value: '', label: '', color: '#cccccc', fontColor: '#222' });
    saveSettings(updated);
  };
  // Edit status
  const handleEditStatus = (idx: number) => {
    setEditStatusIdx(idx);
    const s = fieldSettings.submissionStatuses?.[idx];
    if (s && typeof s.fontColor === 'string') {
      setEditStatus({ ...s, fontColor: s.fontColor } as { value: string; label: string; color: string; fontColor: string });
    } else if (s) {
      setEditStatus({ ...(s as { value: string; label: string; color: string; fontColor: string }), fontColor: '#222' });
    } else {
      setEditStatus({ value: '', label: '', color: '#cccccc', fontColor: '#222' });
    }
  };
  const handleSaveEditStatus = () => {
    if (editStatusIdx === null) return;
    const updated = {
      ...fieldSettings,
      submissionStatuses: (fieldSettings.submissionStatuses || []).map((status, idx) => idx === editStatusIdx ? { ...editStatus } : status),
    };
    setFieldSettings(updated);
    setEditStatusIdx(null);
    setEditStatus({ value: '', label: '', color: '#cccccc', fontColor: '#222' });
    saveSettings(updated);
  };
  // Delete status
  const handleDeleteStatus = (idx: number) => {
    const updated = {
      ...fieldSettings,
      submissionStatuses: (fieldSettings.submissionStatuses || []).filter((_, i) => i !== idx),
    };
    setFieldSettings(updated);
    saveSettings(updated);
  };

  // Save tooltip edit
  const handleSaveTooltip = () => {
    if (!editTooltipKey) return;
    const updated = {
      ...fieldSettings,
      tooltips: {
        ...fieldSettings.tooltips,
        [editTooltipKey]: {
          ...fieldSettings.tooltips[editTooltipKey],
          message: editTooltipMsg
        }
      }
    };
    setFieldSettings(updated);
    setEditTooltipKey(null);
    setEditTooltipMsg('');
    saveSettings(updated);
  };

  if (loading) return <div className="p-8">Loading...</div>;
  if (error) return <div className="p-8 text-red-600">{error}</div>;

  return (
    <div className="w-full p-8 bg-card rounded-lg shadow border border-border">
      <h1 className="text-3xl font-bold mb-6">Field Settings</h1>
      <div className="mb-4 p-4 bg-yellow-50 border border-yellow-200 rounded text-yellow-800">
        <strong>Note:</strong> Changes here are <b>saved to the config file</b> and will be reflected in all forms.
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8 w-full">
        {/* Form Categories Section */}
        <div className="bg-card dark:bg-card text-card-foreground rounded-lg shadow p-6 border w-full">
          <div className="bg-muted dark:bg-muted px-4 py-2 rounded-t-md mb-4">
            <span className="font-medium">Form Categories</span>
          </div>
          <table className="w-full mb-4">
            <thead className="bg-muted dark:bg-muted text-card-foreground">
              <tr className="text-left text-xs text-gray-500">
                <th className="py-1">Value</th>
                <th className="py-1">Label</th>
                <th className="py-1">Color</th>
                <th className="py-1">Font</th>
                <th className="py-1">Actions</th>
              </tr>
            </thead>
            <tbody className="bg-card dark:bg-card text-card-foreground">
              {(fieldSettings.formCategories || []).map((catRaw, idx) => {
                const cat = { ...catRaw, color: (catRaw as any).color || '#2563eb', fontColor: (catRaw as any).fontColor || '#fff' } as { value: string; label: string; color: string; fontColor: string };
                return (
                  <tr key={cat.value} className="border-b last:border-b-0">
                    <td className="py-1">
                      {editIdx === idx ? (
                        <input
                          className="border rounded px-2 py-1 text-sm"
                          value={editCategory.value}
                          onChange={e => setEditCategory(ec => ({ ...ec, value: e.target.value }))}
                        />
                      ) : (
                        <span>{cat.value}</span>
                      )}
                    </td>
                    <td className="py-1">
                      {editIdx === idx ? (
                        <input
                          className="border rounded px-2 py-1 text-sm"
                          value={editCategory.label}
                          onChange={e => setEditCategory(ec => ({ ...ec, label: e.target.value }))}
                        />
                      ) : (
                        <span className="inline-block rounded px-2 py-1 text-xs font-semibold" style={{ background: cat.color, color: (cat as any).fontColor || '#fff' }}>{cat.label}</span>
                      )}
                    </td>
                    <td className="py-1">
                      {editIdx === idx ? (
                        <input
                          type="color"
                          className="border rounded px-2 py-1 text-sm w-10 h-6"
                          value={editCategory.color || '#2563eb'}
                          onChange={e => setEditCategory(ec => ({ ...ec, color: e.target.value }))}
                        />
                      ) : (
                        <span className="inline-block w-6 h-4 rounded" style={{ background: cat.color }} title={cat.color}></span>
                      )}
                    </td>
                    <td className="py-1">
                      {editIdx === idx ? (
                        <input
                          type="color"
                          className="border rounded px-2 py-1 text-sm w-10 h-6"
                          value={editCategory.fontColor || '#fff'}
                          onChange={e => setEditCategory(ec => ({ ...ec, fontColor: e.target.value }))}
                        />
                      ) : (
                        <span className="inline-block w-6 h-4 rounded" style={{ background: (cat as any).fontColor || '#fff' }} title={(cat as any).fontColor || '#fff'}></span>
                      )}
                    </td>
                    <td className="py-1">
                      {editIdx === idx ? (
                        <>
                          <button className="text-green-600 mr-2" onClick={handleSaveEdit} disabled={saving}>Save</button>
                          <button className="text-gray-500" onClick={() => setEditIdx(null)} disabled={saving}>Cancel</button>
                        </>
                      ) : (
                        <>
                          <button className="text-blue-600 mr-2" onClick={() => handleEditCategory(idx)} disabled={saving}>Edit</button>
                          <button className="text-red-600" onClick={() => handleDeleteCategory(idx)} disabled={saving}>Delete</button>
                        </>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          <div className="flex gap-2 items-center mt-2">
            <input
              className="border rounded px-2 py-1 text-sm"
              placeholder="Value (e.g. hr)"
              value={newCategory.value}
              onChange={e => setNewCategory(nc => ({ ...nc, value: e.target.value }))}
            />
            <input
              className="border rounded px-2 py-1 text-sm"
              placeholder="Label (e.g. HR)"
              value={newCategory.label}
              onChange={e => setNewCategory(nc => ({ ...nc, label: e.target.value }))}
            />
            <input
              type="color"
              className="border rounded px-2 py-1 text-sm w-10 h-6"
              value={newCategory.color || '#2563eb'}
              onChange={e => setNewCategory(nc => ({ ...nc, color: e.target.value }))}
            />
            <input
              type="color"
              className="border rounded px-2 py-1 text-sm w-10 h-6"
              value={newCategory.fontColor || '#fff'}
              onChange={e => setNewCategory(nc => ({ ...nc, fontColor: e.target.value }))}
            />
            <button className="bg-primary text-white px-3 py-1 rounded" onClick={handleAddCategory} disabled={saving}>Add</button>
          </div>
        </div>
        {/* Approver Roles Section */}
        <div className="bg-card dark:bg-card text-card-foreground rounded-lg shadow p-6 border w-full">
          <div className="bg-muted dark:bg-muted px-4 py-2 rounded-t-md mb-4">
            <span className="font-medium">Approver Roles</span>
          </div>
          <table className="w-full mb-4">
            <thead className="bg-muted dark:bg-muted text-card-foreground">
              <tr className="text-left text-xs text-gray-500">
                <th className="py-1">Value</th>
                <th className="py-1">Label</th>
                <th className="py-1">Actions</th>
              </tr>
            </thead>
            <tbody className="bg-card dark:bg-card text-card-foreground">
              {(fieldSettings.approverRoles || []).map((role: { value: string; label: string }, idx: number) => (
                <tr key={role.value} className="border-b last:border-b-0">
                  <td className="py-1">
                    {editRoleIdx === idx ? (
                      <input
                        className="border rounded px-2 py-1 text-sm"
                        value={editRole.value}
                        onChange={e => setEditRole(er => ({ ...er, value: e.target.value }))}
                      />
                    ) : (
                      <span>{role.value}</span>
                    )}
                  </td>
                  <td className="py-1">
                    {editRoleIdx === idx ? (
                      <input
                        className="border rounded px-2 py-1 text-sm"
                        value={editRole.label}
                        onChange={e => setEditRole(er => ({ ...er, label: e.target.value }))}
                      />
                    ) : (
                      <span>{role.label}</span>
                    )}
                  </td>
                  <td className="py-1">
                    {editRoleIdx === idx ? (
                      <>
                        <button className="text-green-600 mr-2" onClick={handleSaveEditRole} disabled={saving}>Save</button>
                        <button className="text-gray-500" onClick={() => setEditRoleIdx(null)} disabled={saving}>Cancel</button>
                      </>
                    ) : (
                      <>
                        <button className="text-blue-600 mr-2" onClick={() => handleEditRole(idx)} disabled={saving}>Edit</button>
                        <button className="text-red-600" onClick={() => handleDeleteRole(idx)} disabled={saving}>Delete</button>
                      </>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="flex gap-2 items-center mt-2">
            <input
              className="border rounded px-2 py-1 text-sm"
              placeholder="Value (e.g. concured)"
              value={newRole.value}
              onChange={e => setNewRole(nr => ({ ...nr, value: e.target.value }))}
              disabled={saving}
            />
            <input
              className="border rounded px-2 py-1 text-sm"
              placeholder="Label (e.g. Concured by)"
              value={newRole.label}
              onChange={e => setNewRole(nr => ({ ...nr, label: e.target.value }))}
              disabled={saving}
            />
            <button className="bg-primary text-white px-3 py-1 rounded" onClick={handleAddRole} disabled={saving}>Add</button>
            {saving && <span className="ml-2 text-xs text-gray-500">Saving...</span>}
            {saveMsg && <span className="ml-2 text-xs text-green-600">{saveMsg}</span>}
          </div>
        </div>
        {/* Submission Statuses Section */}
        <div className="bg-card dark:bg-card text-card-foreground rounded-lg shadow p-6 border w-full">
          <div className="bg-muted dark:bg-muted px-4 py-2 rounded-t-md mb-4">
            <span className="font-medium">Submission Statuses</span>
          </div>
          <table className="w-full mb-4">
            <thead className="bg-muted dark:bg-muted text-card-foreground">
              <tr className="text-left text-xs text-gray-500">
                <th className="py-1">Value</th>
                <th className="py-1">Label</th>
                <th className="py-1">Color</th>
                <th className="py-1">Font</th>
                <th className="py-1">Actions</th>
              </tr>
            </thead>
            <tbody className="bg-card dark:bg-card text-card-foreground">
              {(fieldSettings.submissionStatuses || []).map((statusRaw, idx) => {
                const status = { ...statusRaw, color: (statusRaw as any).color || '#fbbf24', fontColor: (statusRaw as any).fontColor || '#222' } as { value: string; label: string; color: string; fontColor: string };
                return (
                  <tr key={status.value} className="border-b last:border-b-0">
                    <td className="py-1">
                      {editStatusIdx === idx ? (
                        <input
                          className="border rounded px-2 py-1 text-sm"
                          value={editStatus.value}
                          onChange={e => setEditStatus(es => ({ ...es, value: e.target.value }))}
                        />
                      ) : (
                        <span>{status.value}</span>
                      )}
                    </td>
                    <td className="py-1">
                      {editStatusIdx === idx ? (
                        <input
                          className="border rounded px-2 py-1 text-sm"
                          value={editStatus.label}
                          onChange={e => setEditStatus(es => ({ ...es, label: e.target.value }))}
                        />
                      ) : (
                        <span className="inline-block rounded px-2 py-1 text-xs font-semibold" style={{ background: status.color, color: status.fontColor }}>{status.label}</span>
                      )}
                    </td>
                    <td className="py-1">
                      {editStatusIdx === idx ? (
                        <input
                          type="color"
                          className="border rounded px-2 py-1 text-sm w-10 h-6"
                          value={editStatus.color}
                          onChange={e => setEditStatus(es => ({ ...es, color: e.target.value }))}
                        />
                      ) : (
                        <span className="inline-block w-6 h-4 rounded" style={{ background: status.color }} title={status.color}></span>
                      )}
                    </td>
                    <td className="py-1">
                      {editStatusIdx === idx ? (
                        <input
                          type="color"
                          className="border rounded px-2 py-1 text-sm w-10 h-6"
                          value={editStatus.fontColor}
                          onChange={e => setEditStatus(es => ({ ...es, fontColor: e.target.value }))}
                        />
                      ) : (
                        <span className="inline-block w-6 h-4 rounded" style={{ background: status.fontColor }} title={status.fontColor}></span>
                      )}
                    </td>
                    <td className="py-1">
                      {editStatusIdx === idx ? (
                        <>
                          <button className="text-green-600 mr-2" onClick={handleSaveEditStatus} disabled={saving}>Save</button>
                          <button className="text-gray-500" onClick={() => setEditStatusIdx(null)} disabled={saving}>Cancel</button>
                        </>
                      ) : (
                        <>
                          <button className="text-blue-600 mr-2" onClick={() => handleEditStatus(idx)} disabled={saving}>Edit</button>
                          <button className="text-red-600" onClick={() => handleDeleteStatus(idx)} disabled={saving}>Delete</button>
                        </>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          <div className="flex gap-2 items-center mt-2">
            <input
              className="border rounded px-2 py-1 text-sm"
              placeholder="Value (e.g. approved)"
              value={newStatus.value}
              onChange={e => setNewStatus(ns => ({ ...ns, value: e.target.value }))}
            />
            <input
              className="border rounded px-2 py-1 text-sm"
              placeholder="Label (e.g. Approved)"
              value={newStatus.label}
              onChange={e => setNewStatus(ns => ({ ...ns, label: e.target.value }))}
            />
            <input
              type="color"
              className="border rounded px-2 py-1 text-sm w-10 h-6"
              value={newStatus.color}
              onChange={e => setNewStatus(ns => ({ ...ns, color: e.target.value }))}
            />
            <input
              type="color"
              className="border rounded px-2 py-1 text-sm w-10 h-6"
              value={newStatus.fontColor}
              onChange={e => setNewStatus(ns => ({ ...ns, fontColor: e.target.value }))}
            />
            <button className="bg-primary text-white px-3 py-1 rounded" onClick={handleAddStatus} disabled={saving}>Add</button>
          </div>
        </div>
        {/* Tooltips Section */}
        <div className="bg-card dark:bg-card text-card-foreground rounded-lg shadow p-6 border w-full mt-8">
          <div className="bg-muted dark:bg-muted px-4 py-2 rounded-t-md mb-4">
            <span className="font-medium">Tooltips</span>
          </div>
          <table className="w-full mb-4">
            <thead className="bg-muted dark:bg-muted text-card-foreground">
              <tr className="text-left text-xs text-gray-500">
                <th className="py-1">Key</th>
                <th className="py-1">Message</th>
                <th className="py-1">Used In</th>
                <th className="py-1">Actions</th>
              </tr>
            </thead>
            <tbody className="bg-card dark:bg-card text-card-foreground">
              {Object.entries(fieldSettings.tooltips || {}).map(([key, val]) => (
                <tr key={key} className="border-b">
                  <td className="py-1 text-xs font-mono">{key}</td>
                  <td className="py-1">
                    {editTooltipKey === key ? (
                      <input
                        className="border rounded px-2 py-1 text-sm w-full"
                        value={editTooltipMsg}
                        onChange={e => setEditTooltipMsg(e.target.value)}
                      />
                    ) : (
                      <span className="text-sm">{val.message}</span>
                    )}
                  </td>
                  <td className="py-1 text-xs text-gray-500">
                    {(val.usedIn || []).join(', ')}
                  </td>
                  <td className="py-1">
                    {editTooltipKey === key ? (
                      <button className="text-green-600 mr-2" onClick={handleSaveTooltip}>Save</button>
                    ) : (
                      <button className="text-blue-600 mr-2" onClick={() => { setEditTooltipKey(key); setEditTooltipMsg(val.message); }}>Edit</button>
                    )}
                    {editTooltipKey === key && (
                      <button className="text-gray-500" onClick={() => { setEditTooltipKey(null); setEditTooltipMsg(''); }}>Cancel</button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
} 