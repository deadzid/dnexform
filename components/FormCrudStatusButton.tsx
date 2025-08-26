'use client';

import { useState } from 'react';
import { FileText, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { FormCrudStatus } from '@/components/FormCrudStatus';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import Link from 'next/link';

interface FormCrudStatusButtonProps {
  variant?: 'default' | 'outline' | 'ghost';
  size?: 'default' | 'sm' | 'lg';
  label?: string;
}

/**
 * Button that opens a dialog with form CRUD operation status information
 */
export function FormCrudStatusButton({
  variant = 'outline',
  size = 'sm',
  label = 'Check Form CRUD',
}: FormCrudStatusButtonProps) {
  const [open, setOpen] = useState(false);
  
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant={variant} size={size} className="gap-1">
          <FileText className="h-4 w-4" />
          {label}
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[600px]">
        <DialogHeader>
          <DialogTitle>Form CRUD Status</DialogTitle>
          <DialogDescription>
            Check the status of form Create, Read, Update, and Delete operations
          </DialogDescription>
        </DialogHeader>
        <div className="mt-4">
          <FormCrudStatus showFull={true} />
        </div>
        <div className="mt-6 flex flex-col items-center space-y-2">
          <Link href="/admin/forms">
            <Button variant="link">
              View All Forms
            </Button>
          </Link>
          <Link href="/admin/debug/database-crud">
            <Button variant="outline" size="sm" className="gap-1">
              <FileText className="h-4 w-4" />
              Advanced CRUD Tests
            </Button>
          </Link>
        </div>
      </DialogContent>
    </Dialog>
  );
} 