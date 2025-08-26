'use client';

import { useState } from 'react';
import { Database, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { DatabaseStatus } from '@/components/DatabaseStatus';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import Link from 'next/link';

interface DatabaseStatusButtonProps {
  variant?: 'default' | 'outline' | 'ghost';
  size?: 'default' | 'sm' | 'lg';
  label?: string;
}

/**
 * Button that opens a dialog with database connection status information
 */
export function DatabaseStatusButton({
  variant = 'outline',
  size = 'sm',
  label = 'Check Database',
}: DatabaseStatusButtonProps) {
  const [open, setOpen] = useState(false);
  
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant={variant} size={size} className="gap-1">
          <Database className="h-4 w-4" />
          {label}
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[600px]">
        <DialogHeader>
          <DialogTitle>Database Connection Status</DialogTitle>
          <DialogDescription>
            Check the status of the database connection and tables
          </DialogDescription>
        </DialogHeader>
        <div className="mt-4">
          <DatabaseStatus showFull={true} />
        </div>
        <div className="mt-6 flex flex-col items-center space-y-2">
          <Link href="/admin/debug">
            <Button variant="link">
              View Full System Diagnostics
            </Button>
          </Link>
          <Link href="/admin/debug?action=run-tests">
            <Button variant="outline" size="sm" className="gap-1">
              <Database className="h-4 w-4" />
              Run Table Tests
            </Button>
          </Link>
        </div>
      </DialogContent>
    </Dialog>
  );
} 