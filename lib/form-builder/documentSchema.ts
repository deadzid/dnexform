/**
 * Default schema for the document uploads section
 * This represents the fields shown in the Documents tab
 */
export function createDocumentSchema() {
  return {
    version: 1,
    settings: {
      submitButtonText: 'Submit',
      showResetButton: true,
      showStepIndicator: true,
    },
    fields: [
      {
        id: 'document_upload',
        key: 'documents',
        label: 'Document Uploads',
        type: 'list',
        required: false,
        description: 'Upload supporting documents',
        fields: [
          {
            id: 'document_file',
            key: 'file',
            label: 'File',
            type: 'text',
            required: true,
            description: 'File upload (placeholder for actual file upload field)',
          },
          {
            id: 'document_name',
            key: 'name',
            label: 'Document Name',
            type: 'text',
            required: true,
            description: 'Name for the uploaded document',
          },
          {
            id: 'document_type',
            key: 'type',
            label: 'Document Type',
            type: 'radio',
            required: true,
            description: 'Type of document',
            options: [
              { label: 'Invoice', value: 'invoice' },
              { label: 'Receipt', value: 'receipt' },
              { label: 'Contract', value: 'contract' },
              { label: 'Other', value: 'other' },
            ],
          },
          {
            id: 'document_description',
            key: 'description',
            label: 'Description',
            type: 'text',
            required: false,
            description: 'Additional description for the document',
          }
        ]
      }
    ]
  };
} 