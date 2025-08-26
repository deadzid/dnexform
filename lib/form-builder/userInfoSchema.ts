/**
 * Default schema for the user information section
 * This represents the fields shown in the User Info tab
 */
export function createUserInfoSchema() {
    return {    version: 1,    fields: [
      {
        id: 'full_name_field',
        key: 'full_name',
        label: 'Full Name',
        type: 'text',
        required: true,
        description: 'User\'s full name from profile'
      },
      {
        id: 'user_id_field',
        key: 'user_id',
        label: 'User ID',
        type: 'text',
        required: true,
        description: 'Unique identifier for the user'
      },
      {
        id: 'email_field',
        key: 'email',
        label: 'Email',
        type: 'text',
        required: true,
        description: 'Primary email address'
      },
      {
        id: 'alt_email_field',
        key: 'alternative_email',
        label: 'Alternative Email',
        type: 'text',
        required: false,
        description: 'Secondary email address (optional)'
      },
      {
        id: 'company_field',
        key: 'company',
        label: 'Company',
        type: 'text',
        required: true,
        description: 'User\'s company'
      },
      {
        id: 'department_field',
        key: 'department',
        label: 'Department',
        type: 'text',
        required: true,
        description: 'User\'s department'
      },
      {
        id: 'unit_field',
        key: 'unit',
        label: 'Unit',
        type: 'text',
        required: false,
        description: 'User\'s unit or division'
      },
      {
        id: 'designation_field',
        key: 'designation',
        label: 'Designation',
        type: 'text',
        required: true,
        description: 'User\'s job title or role'
      }
    ]
  };
} 