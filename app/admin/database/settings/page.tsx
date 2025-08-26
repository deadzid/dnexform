'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { toast } from '@/components/ui/use-toast';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { PlusCircle, Trash2, Save, ArrowLeft } from 'lucide-react';
import { useRouter } from 'next/navigation';

interface Setting {
  id: string;
  table_name: string;
  description: string | null;
  is_active: boolean;
}

export default function DatabaseSettingsPage() {
  const router = useRouter();
  const [settings, setSettings] = useState<Setting[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [addingTable, setAddingTable] = useState(false);
  const [formData, setFormData] = useState({ table_name: '', description: '' });

  // Fetch settings on mount
  useEffect(() => {
    fetchSettings();
  }, []);

  const fetchSettings = async () => {
    try {
      const response = await fetch('/api/admin/settings/database');
      const data = await response.json();
      if (!data.success) throw new Error(data.error);
      
      // Convert from admin_settings format to our UI format
      const tables = data.value?.tables || [];
      setSettings(tables.map((table: any) => ({
        id: table.table_name, // Using table_name as id since it's unique
        table_name: table.table_name,
        description: table.description,
        is_active: table.is_active
      })));
    } catch (error) {
      toast({
        title: 'Error',
        description: error instanceof Error ? error.message : 'Failed to fetch settings',
      });
    } finally {
      setLoading(false);
    }
  };

  const saveSettings = async () => {
    setSaving(true);
    try {
      // Convert to admin_settings format
      const tables = settings.map(setting => ({
        table_name: setting.table_name,
        description: setting.description,
        is_active: setting.is_active
      }));

      console.log('Saving settings:', tables);

      const response = await fetch('/api/admin/settings/database', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tables,
          enabled: true
        }),
      });

      const data = await response.json();
      console.log('Save response:', data);

      if (!data.success) throw new Error(data.error);

      toast({
        title: 'Success',
        description: 'Settings saved successfully',
      });
    } catch (error) {
      console.error('Error saving settings:', error);
      toast({
        title: 'Error',
        description: error instanceof Error ? error.message : 'Failed to save settings',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleAddSetting = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setAddingTable(true);

    try {
      const { table_name: tableName, description } = formData;

      console.log('Adding table:', { tableName, description });

      // Check if table is already in settings
      if (settings.some(s => s.table_name === tableName)) {
        throw new Error('This table is already in the settings');
      }

      // Check if table exists in database
      const response = await fetch('/api/database/check-table', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ tableName }),
      });

      const data = await response.json();
      console.log('Table check response:', data);

      if (!data.success) throw new Error(data.error);
      if (!data.exists) throw new Error('Table does not exist in the database');

      // Add to local state
      const newSettings = [...settings, {
        id: tableName,
        table_name: tableName,
        description,
        is_active: true
      }];
      setSettings(newSettings);
      console.log('Updated settings:', newSettings);

      // Save to backend
      await saveSettings();

      toast({
        title: 'Success',
        description: 'Table added successfully',
      });

      // Reset form and close dialog
      setFormData({ table_name: '', description: '' });
      setIsAddDialogOpen(false);
    } catch (error) {
      console.error('Error adding table:', error);
      toast({
        title: 'Error',
        description: error instanceof Error ? error.message : 'Failed to add table',
      });
    } finally {
      setAddingTable(false);
    }
  };

  const handleToggleActive = async (id: string, currentState: boolean) => {
    try {
      // Update local state
      setSettings(prev => prev.map(setting => 
        setting.id === id ? { ...setting, is_active: !currentState } : setting
      ));

      // Save to backend
      await saveSettings();
    } catch (error) {
      // Revert on error
      setSettings(prev => prev.map(setting => 
        setting.id === id ? { ...setting, is_active: currentState } : setting
      ));

      toast({
        title: 'Error',
        description: error instanceof Error ? error.message : 'Failed to update setting',
      });
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this setting?')) return;

    try {
      // Remove from local state
      setSettings(prev => prev.filter(setting => setting.id !== id));

      // Save to backend
      await saveSettings();

      toast({
        title: 'Success',
        description: 'Setting deleted successfully',
      });
    } catch (error) {
      // Fetch fresh data on error
      fetchSettings();

      toast({
        title: 'Error',
        description: error instanceof Error ? error.message : 'Failed to delete setting',
      });
    }
  };

  return (
    <div className="container mx-auto py-6">
      <div className="mb-6">
        <Button
          variant="outline"
          onClick={() => router.back()}
          className="flex items-center gap-2"
        >
          <ArrowLeft className="h-4 w-4" />
          Back
        </Button>
      </div>
      <Card>
        <CardHeader className="pb-4">
          <div className="flex justify-between items-center">
            <div>
              <CardTitle>Database Table Settings</CardTitle>
              <CardDescription>
                Manage which database tables can be queried and viewed in the admin interface.
              </CardDescription>
            </div>
            <Button 
              onClick={saveSettings} 
              disabled={saving}
              className="flex items-center gap-2"
            >
              {saving ? (
                <>Saving...</>
              ) : (
                <>
                  <Save className="h-4 w-4" />
                  Save Changes
                </>
              )}
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          <div className="mb-8">
            <Dialog 
              open={isAddDialogOpen} 
              onOpenChange={(open) => {
                if (!open) {
                  setFormData({ table_name: '', description: '' });
                }
                setIsAddDialogOpen(open);
              }}
            >
              <DialogTrigger asChild>
                <Button>
                  <PlusCircle className="mr-2 h-4 w-4" />
                  Add Table
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Add New Table</DialogTitle>
                </DialogHeader>
                <form onSubmit={handleAddSetting} className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="table_name">Table Name</Label>
                    <Input
                      id="table_name"
                      name="table_name"
                      placeholder="Enter table name"
                      required
                      value={formData.table_name}
                      onChange={(e) => setFormData(prev => ({ ...prev, table_name: e.target.value }))}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="description">Description</Label>
                    <Textarea
                      id="description"
                      name="description"
                      placeholder="Enter table description"
                      rows={3}
                      value={formData.description}
                      onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
                    />
                  </div>
                  <Button 
                    type="submit" 
                    className="w-full"
                    disabled={addingTable}
                  >
                    {addingTable ? 'Adding...' : 'Add Table'}
                  </Button>
                </form>
              </DialogContent>
            </Dialog>
          </div>

          <div className="rounded-md border">
            <table className="w-full">
              <thead>
                <tr className="border-b bg-muted/50">
                  <th className="p-4 text-left">Table Name</th>
                  <th className="p-4 text-left">Description</th>
                  <th className="p-4 text-left">Active</th>
                  <th className="p-4 text-left">Actions</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan={4} className="p-4 text-center">
                      Loading...
                    </td>
                  </tr>
                ) : settings.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="p-4 text-center">
                      No tables configured
                    </td>
                  </tr>
                ) : (
                  settings.map((setting) => (
                    <tr key={setting.id} className="border-b">
                      <td className="p-4">{setting.table_name}</td>
                      <td className="p-4">{setting.description}</td>
                      <td className="p-4">
                        <Switch
                          checked={setting.is_active}
                          onCheckedChange={() => handleToggleActive(setting.id, setting.is_active)}
                        />
                      </td>
                      <td className="p-4">
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => handleDelete(setting.id)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
} 