import FormStatusChecker from "@/app/user/forms/status-checker";

export default function FormStatusPage() {
  return (
    <div className="container mx-auto py-6">
      <h1 className="text-3xl font-bold mb-6">Form Status Management</h1>
      <p className="text-gray-500 mb-8">
        Check the status of forms in the system. You can look up individual forms by ID 
        or batch check multiple forms at once.
      </p>
      
      <FormStatusChecker />
    </div>
  );
} 