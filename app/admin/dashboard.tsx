import React from 'react';
import PropTypes from 'prop-types';

/**
 * Admin dashboard page.
 * Shows form management and submission analytics.
 */
const AdminDashboard = () => {
  // Placeholder data
  const forms = [
    { id: '1', title: 'HR Onboarding' },
    { id: '2', title: 'Finance Request' },
  ];
  const analytics = [
    { category: 'HR', submissions: 10 },
    { category: 'Finance', submissions: 5 },
  ];
  return (
    <div className="p-8">
      <h1 className="text-2xl font-bold mb-4">Welcome, Admin</h1>
      <section className="mb-8">
        <h2 className="text-xl font-semibold mb-2">Form Management</h2>
        <ul className="list-disc pl-5">
          {forms.map(form => (
            <li key={form.id}>{form.title}</li>
          ))}
        </ul>
      </section>
      <section>
        <h2 className="text-xl font-semibold mb-2">Submission Analytics</h2>
        <ul className="list-disc pl-5">
          {analytics.map(item => (
            <li key={item.category}>{item.category}: {item.submissions} submissions</li>
          ))}
        </ul>
      </section>
    </div>
  );
};

AdminDashboard.propTypes = {};

export default AdminDashboard; 