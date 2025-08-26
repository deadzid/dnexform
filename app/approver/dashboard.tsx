import React from 'react';
import PropTypes from 'prop-types';

/**
 * Approver dashboard page.
 * Shows pending approvals and submitted forms by users.
 */
const ApproverDashboard = () => {
  // Placeholder data
  const pendingApprovals = [
    { id: '1', form: 'HR Onboarding', user: 'Alice' },
    { id: '2', form: 'Finance Request', user: 'Bob' },
  ];
  return (
    <div className="p-8">
      <h1 className="text-2xl font-bold mb-4">Welcome, Approver</h1>
      <section>
        <h2 className="text-xl font-semibold mb-2">Pending Approvals</h2>
        <ul className="list-disc pl-5">
          {pendingApprovals.map(item => (
            <li key={item.id}>{item.form} (by {item.user})</li>
          ))}
        </ul>
      </section>
    </div>
  );
};

ApproverDashboard.propTypes = {};

export default ApproverDashboard; 