"use client";
import React from 'react';
import Link from 'next/link';
import { Home, FileText, ArrowLeft, Bug } from 'lucide-react';

export default function FormsNotFound() {
  return (
    <div className="container mx-auto p-8">
      <div className="flex flex-col items-center text-center p-8 border rounded-lg bg-muted/20">
        <FileText className="h-16 w-16 text-muted-foreground mb-4" />
        <h1 className="text-2xl font-bold mb-2">Form Not Found</h1>
        <p className="text-muted-foreground mb-6">
          The form you're looking for doesn't exist or may have been moved or deleted.
        </p>
        
        <div className="flex gap-4 mb-8">
          <Link 
            href="/user/forms"
            className="inline-flex items-center px-4 py-2 border border-gray-300 text-sm font-medium rounded-md shadow-sm bg-white text-gray-700 hover:bg-gray-50"
          >
            <ArrowLeft className="mr-2 h-4 w-4" />
            Browse Forms
          </Link>
          
          <Link 
            href="/user"
            className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-primary hover:bg-primary/90"
          >
            <Home className="mr-2 h-4 w-4" />
            Dashboard
          </Link>
        </div>
        
        <div className="border border-yellow-300 bg-yellow-50 p-4 rounded-md w-full max-w-2xl text-left">
          <div className="flex items-center mb-2">
            <Bug className="h-5 w-5 text-yellow-600 mr-2" />
            <h3 className="font-medium text-yellow-800">Debugging Help</h3>
          </div>
          <ul className="text-sm space-y-2 list-disc pl-5">
            <li>Make sure you've initialized sample forms first by clicking "Initialize Sample Forms" on the main forms page</li>
            <li>Check that the form ID in the URL matches an actual form in the database</li>
            <li>Try navigating to <Link href="/user/forms" className="text-blue-500 underline">all forms</Link> and selecting one from there</li>
          </ul>
        </div>
      </div>
    </div>
  );
} 