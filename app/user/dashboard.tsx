import React from 'react';
import PropTypes from 'prop-types';

/**
 * User dashboard page.
 * Shows available forms and submission history.
 */
const UserDashboard = () => {
  // Placeholder data
  const forms = [
    { id: '1', title: 'HR Onboarding' },
    { id: '2', title: 'Finance Request' },
  ];
  const submissions = [
    { id: '1', form: 'HR Onboarding', status: 'pending' },
    { id: '2', form: 'Finance Request', status: 'approved' },
  ];
  return (
    <div className="p-8">
      <h1 className="text-2xl font-bold mb-4">Welcome, User</h1>
      <section className="mb-8">
        <h2 className="text-xl font-semibold mb-2">Available Forms</h2>
        <ul className="list-disc pl-5">
          {forms.map(form => (
            <li key={form.id}>{form.title}</li>
          ))}
        </ul>
      </section>
      <section>
        <h2 className="text-xl font-semibold mb-2">Submission History</h2>
        <ul className="list-disc pl-5">
          {submissions.map(sub => (
            <li key={sub.id}>{sub.form} - <span className="capitalize">{sub.status}</span></li>
          ))}
        </ul>
      </section>
    </div>
  );
};

UserDashboard.propTypes = {};

export default UserDashboard; 