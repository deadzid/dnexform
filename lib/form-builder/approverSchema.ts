/**
 * Default schema for the approver section
 * This represents the fields that approvers will fill in
 */
export function createApproverSchema() {
  return {
    version: 1,
    settings: {
      submitButtonText: 'Submit',
      showResetButton: true,
      showStepIndicator: true,
    },
    fields: [
      {
        id: 'approval_status',
        key: 'status',
        label: 'Approval Status',
        type: 'radio',
        required: true,
        description: 'Final approval decision',
        options: [
          { label: 'Approved', value: 'approved' },
          { label: 'Rejected', value: 'rejected' },
          { label: 'Pending Additional Information', value: 'pending_info' }
        ]
      },
      {
        id: 'rejection_reason',
        key: 'rejection_reason',
        label: 'Rejection Reason',
        type: 'radio',
        required: false,
        description: 'Reason for rejection (if applicable)',
        options: [
          { label: 'Incomplete Information', value: 'incomplete' },
          { label: 'Budget Constraints', value: 'budget' },
          { label: 'Policy Violation', value: 'policy' },
          { label: 'Other (Specify in Comments)', value: 'other' }
        ]
      },
      {
        id: 'approver_comments',
        key: 'comments',
        label: 'Comments',
        type: 'text',
        required: false,
        description: 'Additional comments or feedback from the approver'
      },
      {
        id: 'approval_date',
        key: 'approval_date',
        label: 'Approval Date',
        type: 'date',
        required: true,
        description: 'Date of approval decision'
      },
      {
        id: 'approver_signature',
        key: 'signature',
        label: 'Digital Signature',
        type: 'text',
        required: true,
        description: 'Approver\'s digital signature or confirmation'
      }
    ]
  };
} 