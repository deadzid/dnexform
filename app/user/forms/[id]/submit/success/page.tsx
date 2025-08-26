"use client";

import { useParams } from "next/navigation";
import Link from "next/link";
import { CheckCircle } from "lucide-react";

export default function SubmissionSuccessPage() {
  const params = useParams();
  const formId = params.id;

  return (
    <div className="container mx-auto p-4">
      <div className="max-w-lg mx-auto bg-white rounded-lg shadow-md p-8 text-center">
        <div className="flex justify-center mb-4">
          <CheckCircle className="h-16 w-16 text-green-500" />
        </div>
        
        <h1 className="text-2xl font-bold mb-4">Request Submitted Successfully!</h1>
        
        <div className="bg-green-50 border border-green-100 rounded-md p-4 mb-6">
          <p className="text-green-800">
            Your service request has been submitted and is pending approval.
          </p>
          <p className="text-green-800 font-semibold mt-2">
            Reference ID: {formId}
          </p>
        </div>
        
        <p className="text-gray-600 mb-6">
          You will receive updates as your request moves through the approval process. 
          You can also check the status of your request at any time.
        </p>
        
        <div className="flex flex-col space-y-3">
          <Link 
            href={`/user/forms/${formId}`} 
            className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
          >
            View Request Details
          </Link>
          
          <Link 
            href="/user/forms" 
            className="px-4 py-2 border border-gray-300 rounded text-gray-700 hover:bg-gray-50"
          >
            Back to My Forms
          </Link>
        </div>
      </div>
    </div>
  );
} 