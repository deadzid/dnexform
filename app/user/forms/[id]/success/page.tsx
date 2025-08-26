"use client";
import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { CheckCircle, Clock, ArrowLeft, ArrowRight } from 'lucide-react';
import { supabase } from '../../../../../lib/supabaseClient';

/**
 * Form submission success page.
 * Shown after a form has been successfully submitted.
 */
export default function FormSuccess({ params }: { params: { id: string } }) {
  const router = useRouter();
  const [formTitle, setFormTitle] = useState('');
  const [submissionDate, setSubmissionDate] = useState('');
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const fetchFormDetails = async () => {
      try {
        // Fetch the form title
        const { data: formData, error: formError } = await supabase
          .from('dnexforms.forms')
          .select('title')
          .eq('id', params.id)
          .single();

        if (formError) throw formError;
        
        if (formData) {
          setFormTitle(formData.title);
        }

        // In a real app, we would fetch the actual submission details here
        // For now, we'll just set the current date
        setSubmissionDate(new Date().toLocaleString());
      } catch (err) {
        console.error('Error fetching form details:', err);
      } finally {
        setIsLoading(false);
      }
    };

    fetchFormDetails();
  }, [params.id]);

  return (
    <div className="max-w-3xl mx-auto px-4 py-12">
      <div className="text-center mb-8">
        <div className="inline-flex h-24 w-24 items-center justify-center rounded-full bg-green-100">
          <CheckCircle className="h-12 w-12 text-green-600" />
        </div>
        <h1 className="mt-4 text-3xl font-bold">Form Submitted Successfully!</h1>
        {!isLoading && (
          <p className="mt-2 text-lg text-muted-foreground">
            Your {formTitle} form has been submitted and is pending approval.
          </p>
        )}
      </div>

      <div className="rounded-lg border bg-card p-6 shadow-sm">
        <h2 className="text-xl font-semibold mb-4">Submission Details</h2>
        
        <div className="space-y-4">
          <div className="flex items-start">
            <Clock className="h-5 w-5 text-muted-foreground mt-0.5 mr-3" />
            <div>
              <p className="font-medium">Submission Time</p>
              <p className="text-muted-foreground">{submissionDate}</p>
            </div>
          </div>
          
          <div className="flex items-start">
            <div className="h-5 w-5 rounded-full bg-amber-400 mt-0.5 mr-3 flex items-center justify-center">
              <span className="text-white text-xs font-bold">!</span>
            </div>
            <div>
              <p className="font-medium">Status: Pending Review</p>
              <p className="text-muted-foreground">Your submission will be reviewed by the appropriate approvers.</p>
            </div>
          </div>
          
          <div className="flex items-start">
            <div className="h-5 w-5 rounded-full bg-blue-500 mt-0.5 mr-3 flex items-center justify-center">
              <span className="text-white text-xs font-bold">i</span>
            </div>
            <div>
              <p className="font-medium">Next Steps</p>
              <p className="text-muted-foreground">You will be notified when there are updates to your submission. You can also check the status in your dashboard.</p>
            </div>
          </div>
        </div>
      </div>

      <div className="mt-8 flex flex-col sm:flex-row justify-between gap-4">
        <Link
          href="/user/forms"
          className="inline-flex items-center px-4 py-2 border border-gray-300 text-sm font-medium rounded-md shadow-sm bg-white text-gray-700 hover:bg-gray-50"
        >
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back to Forms
        </Link>
        
        <Link
          href="/user"
          className="inline-flex items-center justify-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-primary hover:bg-primary/90"
        >
          Go to Dashboard
          <ArrowRight className="ml-2 h-4 w-4" />
        </Link>
      </div>
    </div>
  );
} 