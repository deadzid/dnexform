import React from 'react';
import PropTypes from 'prop-types';

/**
 * Admin analytics page.
 * Shows submission analytics by category.
 */
const analytics = [
  { category: 'HR', submissions: 10 },
  { category: 'Finance', submissions: 5 },
  { category: 'Admin', submissions: 3 },
  { category: 'MIS', submissions: 2 },
];

const AdminAnalytics = () => {
  return (
    <div className="p-8">
      <h1 className="text-2xl font-bold mb-4">Submission Analytics</h1>
      <ul className="list-disc pl-5">
        {analytics.map(item => (
          <li key={item.category}>{item.category}: {item.submissions} submissions</li>
        ))}
      </ul>
    </div>
  );
};

AdminAnalytics.propTypes = {};

export default AdminAnalytics; 