"use client";
import React from 'react';
import { CheckSquare, Clock, CheckCircle, XCircle, User } from 'lucide-react';

export default function ApproverDashboard() {
  return (
    <div>
      <h1 className="text-2xl font-bold mb-6">Approver Dashboard</h1>
      
      {/* Stats Overview */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
        <div className="bg-card shadow rounded-lg p-4 border border-border">
          <div className="flex items-center">
            <div className="bg-primary/10 p-3 rounded-full mr-4">
              <CheckSquare className="h-6 w-6 text-primary" />
            </div>
            <div>
              <div className="text-xl font-bold">12</div>
              <div className="text-sm text-muted-foreground">Pending Approvals</div>
            </div>
          </div>
        </div>
        
        <div className="bg-card shadow rounded-lg p-4 border border-border">
          <div className="flex items-center">
            <div className="bg-yellow-100 p-3 rounded-full mr-4">
              <Clock className="h-6 w-6 text-yellow-500" />
            </div>
            <div>
              <div className="text-xl font-bold">5</div>
              <div className="text-sm text-muted-foreground">Awaiting Information</div>
            </div>
          </div>
        </div>
        
        <div className="bg-card shadow rounded-lg p-4 border border-border">
          <div className="flex items-center">
            <div className="bg-green-100 p-3 rounded-full mr-4">
              <CheckCircle className="h-6 w-6 text-green-500" />
            </div>
            <div>
              <div className="text-xl font-bold">42</div>
              <div className="text-sm text-muted-foreground">Approved</div>
            </div>
          </div>
        </div>
        
        <div className="bg-card shadow rounded-lg p-4 border border-border">
          <div className="flex items-center">
            <div className="bg-red-100 p-3 rounded-full mr-4">
              <XCircle className="h-6 w-6 text-red-500" />
            </div>
            <div>
              <div className="text-xl font-bold">7</div>
              <div className="text-sm text-muted-foreground">Rejected</div>
            </div>
          </div>
        </div>
      </div>
      
      {/* Recent Requests */}
      <div className="bg-card shadow rounded-lg border border-border">
        <div className="p-4 border-b border-border">
          <h2 className="font-semibold">Recent Requests</h2>
        </div>
        
        <div className="p-4">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-muted">
                <tr>
                  <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">Request</th>
                  <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">Requester</th>
                  <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">Submitted</th>
                  <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">Status</th>
                  <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-muted-foreground uppercase tracking-wider">Action</th>
                </tr>
              </thead>
              <tbody className="bg-card divide-y divide-gray-200">
                {[
                  { id: 1, title: 'IT Equipment Request', requester: 'John Doe', date: '2023-08-15', status: 'pending' },
                  { id: 2, title: 'Office Supplies Order', requester: 'Jane Smith', date: '2023-08-14', status: 'pending' },
                  { id: 3, title: 'Software License Request', requester: 'Robert Johnson', date: '2023-08-12', status: 'awaiting' },
                  { id: 4, title: 'Travel Expense Claim', requester: 'Emily Davis', date: '2023-08-10', status: 'approved' },
                  { id: 5, title: 'Training Registration', requester: 'Michael Brown', date: '2023-08-08', status: 'rejected' },
                ].map((request) => (
                  <tr key={request.id} className="hover:bg-muted/50">
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-foreground">{request.title}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm">
                      <div className="flex items-center">
                        <div className="h-8 w-8 rounded-full bg-primary flex items-center justify-center text-primary-foreground mr-2">
                          <User className="h-4 w-4" />
                        </div>
                        {request.requester}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-muted-foreground">{request.date}</td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`inline-flex px-2 py-1 text-xs rounded-full ${
                        request.status === 'pending' ? 'bg-blue-100 text-blue-800' :
                        request.status === 'awaiting' ? 'bg-yellow-100 text-yellow-800' :
                        request.status === 'approved' ? 'bg-green-100 text-green-800' :
                        'bg-red-100 text-red-800'
                      }`}>
                        {request.status === 'pending' ? 'Pending' : 
                         request.status === 'awaiting' ? 'Awaiting Info' :
                         request.status === 'approved' ? 'Approved' : 'Rejected'}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm">
                      <a href={`/approver/requests/${request.id}`} className="text-primary hover:text-primary/80">
                        View
                      </a>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
} 