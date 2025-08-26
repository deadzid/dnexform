import React, { useState } from 'react';
import PropTypes from 'prop-types';

/**
 * Admin forms page.
 * Lists forms by category and allows creating new forms.
 */
const categories = ['Admin', 'HR', 'Finance', 'MIS'] as const;
type Category = typeof categories[number];
interface FormItem { id: string; title: string; }
const formsByCategory: Record<Category, FormItem[]> = {
  Admin: [{ id: '1', title: 'Admin Request' }],
  HR: [{ id: '2', title: 'HR Onboarding' }],
  Finance: [{ id: '3', title: 'Finance Request' }],
  MIS: [{ id: '4', title: 'MIS Access' }],
};

const AdminForms = () => {
  const [active, setActive] = useState<Category>('Admin');
  return (
    <div className="p-8">
      <h1 className="text-2xl font-bold mb-4">Form Management</h1>
      <div className="flex space-x-4 mb-4">
        {categories.map(cat => (
          <button
            key={cat}
            className={`px-4 py-2 rounded ${active === cat ? 'bg-primary text-primary-foreground' : 'bg-muted'}`}
            onClick={() => setActive(cat)}
          >
            {cat}
          </button>
        ))}
      </div>
      <ul className="list-disc pl-5 mb-8">
        {formsByCategory[active].map((form: FormItem) => (
          <li key={form.id}>{form.title}</li>
        ))}
      </ul>
      <button className="bg-primary text-primary-foreground px-4 py-2 rounded">Create New Form</button>
    </div>
  );
};

AdminForms.propTypes = {};

export default AdminForms; 