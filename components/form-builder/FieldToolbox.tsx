'use client';

import React from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  TextIcon,
  CalendarIcon,
  CheckSquareIcon,
  CircleIcon,
  ListIcon,
  LayersIcon,
  HashIcon,
} from 'lucide-react';
import { useFormBuilder } from '@/lib/form-builder/FormBuilderContext';
import { FieldType } from '@/lib/form-builder/types';

interface FieldTypeButtonProps {
  label: string;
  icon: React.ReactNode;
  type: FieldType;
}

export function FieldToolbox() {
  const { addField } = useFormBuilder();

  const fieldTypes: FieldTypeButtonProps[] = [
    {
      label: 'Text',
      icon: <TextIcon className="h-4 w-4" />,
      type: 'text',
    },
    {
      label: 'Number',
      icon: <HashIcon className="h-4 w-4" />,
      type: 'number',
    },
    {
      label: 'Date',
      icon: <CalendarIcon className="h-4 w-4" />,
      type: 'date',
    },
    {
      label: 'Checkbox',
      icon: <CheckSquareIcon className="h-4 w-4" />,
      type: 'checkbox',
    },
    {
      label: 'Radio',
      icon: <CircleIcon className="h-4 w-4" />,
      type: 'radio',
    },
    {
      label: 'List',
      icon: <ListIcon className="h-4 w-4" />,
      type: 'list',
    },
    {
      label: 'Section',
      icon: <LayersIcon className="h-4 w-4" />,
      type: 'section',
    },
  ];

  return (
    <Card>
      <CardHeader>
        <CardTitle>Form Components</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-1 gap-2">
          {fieldTypes.map((fieldType) => (
            <FieldTypeButton
              key={fieldType.type}
              label={fieldType.label}
              icon={fieldType.icon}
              type={fieldType.type}
              onClick={() => addField(fieldType.type)}
            />
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

function FieldTypeButton({ label, icon, type, onClick }: FieldTypeButtonProps & { onClick: () => void }) {
  return (
    <Button 
      variant="outline" 
      className="justify-start h-auto py-2 px-3 hover:border-primary hover:bg-background hover:text-primary"
      onClick={onClick}
    >
      <div className="flex items-center">
        <div className="mr-2 text-muted-foreground">{icon}</div>
        <span>{label}</span>
      </div>
    </Button>
  );
} 