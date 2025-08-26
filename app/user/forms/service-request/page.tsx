"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

export default function ServiceRequestForm() {
  const router = useRouter();
  const [currentStep, setCurrentStep] = useState(1);
  const [isLoading, setIsLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  
  // Basic information
  const [requestorName, setRequestorName] = useState("");
  const [requestedDate, setRequestedDate] = useState("");
  const [requestorPosition, setRequestorPosition] = useState("");
  const [requestorCompany, setRequestorCompany] = useState("");
  const [requestorDepartment, setRequestorDepartment] = useState("");
  const [requestorUnit, setRequestorUnit] = useState("");
  
  // Project details
  const [projectServiceName, setProjectServiceName] = useState("");
  const [serviceType, setServiceType] = useState("");
  const [mandatoryDocument, setMandatoryDocument] = useState("");
  const [supportingDocument, setSupportingDocument] = useState("");
  const [projectBackground, setProjectBackground] = useState("");
  const [projectGoal, setProjectGoal] = useState("");
  const [targetLiveDate, setTargetLiveDate] = useState("");
  const [justification, setJustification] = useState("");
  
  // Financial information
  const [orderContractValue, setOrderContractValue] = useState("");
  const [internalCost, setInternalCost] = useState("");
  const [externalCost, setExternalCost] = useState("");
  const [grossProfitMargin, setGrossProfitMargin] = useState("");
  const [percentage, setPercentage] = useState("");
  const [benefitRealization, setBenefitRealization] = useState("");
  
  // Ownership information
  const [ownerCustodianName, setOwnerCustodianName] = useState("");
  const [ownerCustodianPosition, setOwnerCustodianPosition] = useState("");
  const [ownerCustodianCompany, setOwnerCustodianCompany] = useState("");
  const [ownerCustodianDepartment, setOwnerCustodianDepartment] = useState("");
  const [ownerCustodianUnit, setOwnerCustodianUnit] = useState("");
  const [systemUser, setSystemUser] = useState("");
  const [billingMethod, setBillingMethod] = useState("");
  
  // Preparer information
  const [preparerName, setPreparerName] = useState("");
  const [preparerPosition, setPreparerPosition] = useState("");
  const [preparerDepartment, setPreparerDepartment] = useState("");
  
  // Form validation
  const validateStep = (step: number) => {
    switch (step) {
      case 1: // Basic info
        return requestorName && requestedDate && requestorPosition;
      case 2: // Project details
        return projectServiceName && serviceType && projectBackground && targetLiveDate;
      case 3: // Financial info
        return orderContractValue && internalCost && externalCost;
      case 4: // Ownership info
        return ownerCustodianName && ownerCustodianPosition;
      case 5: // Final review
        return true;
      default:
        return false;
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError("");
    setMessage("");

    try {
      // In a real app, this would be an API call to submit the form
      const formData = {
        title: "Service Request Form",
        requestor_name: requestorName,
        requested_date: requestedDate,
        requestor_position: requestorPosition,
        requestor_company: requestorCompany,
        requestor_department: requestorDepartment,
        requestor_unit: requestorUnit,
        project_service_name: projectServiceName,
        service_type: serviceType,
        mandatory_document: mandatoryDocument,
        supporting_document: supportingDocument,
        project_background: projectBackground,
        project_goal: projectGoal,
        target_live_date: targetLiveDate,
        justification: justification,
        order_contract_value: parseFloat(orderContractValue),
        internal_cost: parseFloat(internalCost),
        external_cost: parseFloat(externalCost),
        gross_profit_margin: parseFloat(grossProfitMargin),
        percentage: parseFloat(percentage),
        benefit_realization: benefitRealization,
        owner_custodian_name: ownerCustodianName,
        owner_custodian_position: ownerCustodianPosition,
        owner_custodian_company: ownerCustodianCompany,
        owner_custodian_department: ownerCustodianDepartment,
        owner_custodian_unit: ownerCustodianUnit,
        system_user: systemUser,
        billing_method: billingMethod,
        preparer_name: preparerName,
        preparer_position: preparerPosition,
        preparer_department: preparerDepartment,
        approval_status: "pending",
      };

      // Simulate API call
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      // Mockup response with form ID
      const formId = "SR-" + Math.floor(Math.random() * 10000);
      
      setMessage(`Form submitted successfully! Form ID: ${formId}`);
      
      // Redirect to success page after a delay
      setTimeout(() => {
        router.push(`/user/forms/${formId}/success`);
      }, 2000);
    } catch (err: any) {
      setError(err.message || "Failed to submit form");
    } finally {
      setIsLoading(false);
    }
  };

  const nextStep = () => {
    if (currentStep < 5) {
      setCurrentStep(currentStep + 1);
    }
  };

  const prevStep = () => {
    if (currentStep > 1) {
      setCurrentStep(currentStep - 1);
    }
  };

  const renderStepIndicator = () => {
    const steps = [
      "Requestor Info",
      "Project Details",
      "Financial Info",
      "Ownership",
      "Review & Submit"
    ];
    
    return (
      <div className="mb-8">
        <div className="flex justify-between items-center">
          {steps.map((step, index) => (
            <div key={index} className="flex flex-col items-center">
              <div
                className={`w-10 h-10 rounded-full flex items-center justify-center mb-2 ${
                  index + 1 <= currentStep
                    ? "bg-blue-600 text-white"
                    : "border-2 border-gray-300 text-gray-500"
                }`}
              >
                {index + 1}
              </div>
              <span className="text-xs">{step}</span>
            </div>
          ))}
        </div>
      </div>
    );
  };

  const renderForm = () => {
    switch (currentStep) {
      case 1:
        return (
          <div className="space-y-4">
            <h2 className="text-xl font-bold">Requestor Information</h2>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="mb-4">
                <label className="block text-sm font-medium mb-1">Requestor Name*</label>
                <input
                  type="text"
                  value={requestorName}
                  onChange={(e) => setRequestorName(e.target.value)}
                  className="w-full p-2 border rounded"
                  required
                />
              </div>
              
              <div className="mb-4">
                <label className="block text-sm font-medium mb-1">Request Date*</label>
                <input
                  type="date"
                  value={requestedDate}
                  onChange={(e) => setRequestedDate(e.target.value)}
                  className="w-full p-2 border rounded"
                  required
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="mb-4">
                <label className="block text-sm font-medium mb-1">Requestor Position*</label>
                <input
                  type="text"
                  value={requestorPosition}
                  onChange={(e) => setRequestorPosition(e.target.value)}
                  className="w-full p-2 border rounded"
                  required
                />
              </div>
              
              <div className="mb-4">
                <label className="block text-sm font-medium mb-1">Company</label>
                <input
                  type="text"
                  value={requestorCompany}
                  onChange={(e) => setRequestorCompany(e.target.value)}
                  className="w-full p-2 border rounded"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="mb-4">
                <label className="block text-sm font-medium mb-1">Department</label>
                <input
                  type="text"
                  value={requestorDepartment}
                  onChange={(e) => setRequestorDepartment(e.target.value)}
                  className="w-full p-2 border rounded"
                />
              </div>
              
              <div className="mb-4">
                <label className="block text-sm font-medium mb-1">Unit</label>
                <input
                  type="text"
                  value={requestorUnit}
                  onChange={(e) => setRequestorUnit(e.target.value)}
                  className="w-full p-2 border rounded"
                />
              </div>
            </div>
          </div>
        );
      
      case 2:
        return (
          <div className="space-y-4">
            <h2 className="text-xl font-bold">Project Details</h2>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="mb-4">
                <label className="block text-sm font-medium mb-1">Project/Service Name*</label>
                <input
                  type="text"
                  value={projectServiceName}
                  onChange={(e) => setProjectServiceName(e.target.value)}
                  className="w-full p-2 border rounded"
                  required
                />
              </div>
              
              <div className="mb-4">
                <label className="block text-sm font-medium mb-1">Service Type*</label>
                <select
                  value={serviceType}
                  onChange={(e) => setServiceType(e.target.value)}
                  className="w-full p-2 border rounded"
                  required
                >
                  <option value="">Select Service Type</option>
                  <option value="development">Development</option>
                  <option value="enhancement">Enhancement</option>
                  <option value="maintenance">Maintenance</option>
                  <option value="support">Support</option>
                  <option value="other">Other</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="mb-4">
                <label className="block text-sm font-medium mb-1">Mandatory Document</label>
                <input
                  type="file"
                  onChange={(e) => setMandatoryDocument(e.target.value)}
                  className="w-full p-2 border rounded"
                />
              </div>
              
              <div className="mb-4">
                <label className="block text-sm font-medium mb-1">Supporting Document</label>
                <input
                  type="file"
                  onChange={(e) => setSupportingDocument(e.target.value)}
                  className="w-full p-2 border rounded"
                />
              </div>
            </div>

            <div className="mb-4">
              <label className="block text-sm font-medium mb-1">Project Background*</label>
              <textarea
                value={projectBackground}
                onChange={(e) => setProjectBackground(e.target.value)}
                className="w-full p-2 border rounded"
                rows={3}
                required
              />
            </div>

            <div className="mb-4">
              <label className="block text-sm font-medium mb-1">Project Goal</label>
              <textarea
                value={projectGoal}
                onChange={(e) => setProjectGoal(e.target.value)}
                className="w-full p-2 border rounded"
                rows={3}
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="mb-4">
                <label className="block text-sm font-medium mb-1">Target Live Date*</label>
                <input
                  type="date"
                  value={targetLiveDate}
                  onChange={(e) => setTargetLiveDate(e.target.value)}
                  className="w-full p-2 border rounded"
                  required
                />
              </div>
              
              <div className="mb-4">
                <label className="block text-sm font-medium mb-1">Justification</label>
                <input
                  type="text"
                  value={justification}
                  onChange={(e) => setJustification(e.target.value)}
                  className="w-full p-2 border rounded"
                  placeholder="Reason for date chosen"
                />
              </div>
            </div>
          </div>
        );
      
      case 3:
        return (
          <div className="space-y-4">
            <h2 className="text-xl font-bold">Financial Information</h2>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="mb-4">
                <label className="block text-sm font-medium mb-1">Order/Contract Value*</label>
                <input
                  type="number"
                  value={orderContractValue}
                  onChange={(e) => setOrderContractValue(e.target.value)}
                  className="w-full p-2 border rounded"
                  step="0.01"
                  required
                />
              </div>
              
              <div className="mb-4">
                <label className="block text-sm font-medium mb-1">Internal Cost*</label>
                <input
                  type="number"
                  value={internalCost}
                  onChange={(e) => setInternalCost(e.target.value)}
                  className="w-full p-2 border rounded"
                  step="0.01"
                  required
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="mb-4">
                <label className="block text-sm font-medium mb-1">External Cost*</label>
                <input
                  type="number"
                  value={externalCost}
                  onChange={(e) => setExternalCost(e.target.value)}
                  className="w-full p-2 border rounded"
                  step="0.01"
                  required
                />
              </div>
              
              <div className="mb-4">
                <label className="block text-sm font-medium mb-1">Gross Profit Margin</label>
                <input
                  type="number"
                  value={grossProfitMargin}
                  onChange={(e) => setGrossProfitMargin(e.target.value)}
                  className="w-full p-2 border rounded"
                  step="0.01"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="mb-4">
                <label className="block text-sm font-medium mb-1">Percentage</label>
                <input
                  type="number"
                  value={percentage}
                  onChange={(e) => setPercentage(e.target.value)}
                  className="w-full p-2 border rounded"
                  step="0.01"
                  min="0"
                  max="100"
                />
              </div>
              
              <div className="mb-4">
                <label className="block text-sm font-medium mb-1">Benefit Realization</label>
                <input
                  type="text"
                  value={benefitRealization}
                  onChange={(e) => setBenefitRealization(e.target.value)}
                  className="w-full p-2 border rounded"
                />
              </div>
            </div>
          </div>
        );
      
      case 4:
        return (
          <div className="space-y-4">
            <h2 className="text-xl font-bold">Ownership Information</h2>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="mb-4">
                <label className="block text-sm font-medium mb-1">Owner/Custodian Name*</label>
                <input
                  type="text"
                  value={ownerCustodianName}
                  onChange={(e) => setOwnerCustodianName(e.target.value)}
                  className="w-full p-2 border rounded"
                  required
                />
              </div>
              
              <div className="mb-4">
                <label className="block text-sm font-medium mb-1">Owner/Custodian Position*</label>
                <input
                  type="text"
                  value={ownerCustodianPosition}
                  onChange={(e) => setOwnerCustodianPosition(e.target.value)}
                  className="w-full p-2 border rounded"
                  required
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="mb-4">
                <label className="block text-sm font-medium mb-1">Owner/Custodian Company</label>
                <input
                  type="text"
                  value={ownerCustodianCompany}
                  onChange={(e) => setOwnerCustodianCompany(e.target.value)}
                  className="w-full p-2 border rounded"
                />
              </div>
              
              <div className="mb-4">
                <label className="block text-sm font-medium mb-1">Owner/Custodian Department</label>
                <input
                  type="text"
                  value={ownerCustodianDepartment}
                  onChange={(e) => setOwnerCustodianDepartment(e.target.value)}
                  className="w-full p-2 border rounded"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="mb-4">
                <label className="block text-sm font-medium mb-1">Owner/Custodian Unit</label>
                <input
                  type="text"
                  value={ownerCustodianUnit}
                  onChange={(e) => setOwnerCustodianUnit(e.target.value)}
                  className="w-full p-2 border rounded"
                />
              </div>
              
              <div className="mb-4">
                <label className="block text-sm font-medium mb-1">System User</label>
                <input
                  type="text"
                  value={systemUser}
                  onChange={(e) => setSystemUser(e.target.value)}
                  className="w-full p-2 border rounded"
                />
              </div>
            </div>

            <div className="mb-4">
              <label className="block text-sm font-medium mb-1">Billing Method</label>
              <select
                value={billingMethod}
                onChange={(e) => setBillingMethod(e.target.value)}
                className="w-full p-2 border rounded"
              >
                <option value="">Select Billing Method</option>
                <option value="monthly">Monthly</option>
                <option value="quarterly">Quarterly</option>
                <option value="yearly">Yearly</option>
                <option value="one-time">One-Time</option>
              </select>
            </div>

            <h3 className="text-lg font-semibold mt-6">Preparer Information</h3>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="mb-4">
                <label className="block text-sm font-medium mb-1">Preparer Name</label>
                <input
                  type="text"
                  value={preparerName}
                  onChange={(e) => setPreparerName(e.target.value)}
                  className="w-full p-2 border rounded"
                />
              </div>
              
              <div className="mb-4">
                <label className="block text-sm font-medium mb-1">Preparer Position</label>
                <input
                  type="text"
                  value={preparerPosition}
                  onChange={(e) => setPreparerPosition(e.target.value)}
                  className="w-full p-2 border rounded"
                />
              </div>
            </div>

            <div className="mb-4">
              <label className="block text-sm font-medium mb-1">Preparer Department</label>
              <input
                type="text"
                value={preparerDepartment}
                onChange={(e) => setPreparerDepartment(e.target.value)}
                className="w-full p-2 border rounded"
              />
            </div>
          </div>
        );
      
      case 5:
        return (
          <div className="space-y-4">
            <h2 className="text-xl font-bold">Review & Submit</h2>
            
            <div className="bg-gray-50 p-4 rounded border">
              <h3 className="text-lg font-semibold mb-4">Service Request Form Summary</h3>
              
              <div className="space-y-3">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                  <div>
                    <p className="text-sm font-semibold">Requestor Name:</p>
                    <p>{requestorName}</p>
                  </div>
                  <div>
                    <p className="text-sm font-semibold">Request Date:</p>
                    <p>{requestedDate}</p>
                  </div>
                </div>
                
                <div>
                  <p className="text-sm font-semibold">Project/Service Name:</p>
                  <p>{projectServiceName}</p>
                </div>
                
                <div>
                  <p className="text-sm font-semibold">Project Background:</p>
                  <p className="text-sm">{projectBackground}</p>
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                  <div>
                    <p className="text-sm font-semibold">Order/Contract Value:</p>
                    <p>${parseFloat(orderContractValue || "0").toFixed(2)}</p>
                  </div>
                  <div>
                    <p className="text-sm font-semibold">Target Live Date:</p>
                    <p>{targetLiveDate}</p>
                  </div>
                </div>
                
                <div>
                  <p className="text-sm font-semibold">Owner/Custodian:</p>
                  <p>{ownerCustodianName}, {ownerCustodianPosition}</p>
                </div>
              </div>
            </div>
            
            <div className="mt-4">
              <label className="flex items-center">
                <input
                  type="checkbox"
                  className="mr-2"
                  required
                />
                <span className="text-sm">
                  I confirm that all information provided is accurate and complete.
                </span>
              </label>
            </div>
          </div>
        );
      
      default:
        return null;
    }
  };

  return (
    <div className="container mx-auto p-4">
      <div className="mb-6">
        <h1 className="text-2xl font-bold mb-2">Service Request Form</h1>
        <p className="text-gray-600">Please fill out all required fields marked with *</p>
      </div>

      <div className="bg-white p-6 rounded-lg shadow-md mb-6">
        {renderStepIndicator()}
        
        <form onSubmit={handleSubmit}>
          {renderForm()}
          
          <div className="mt-6 flex justify-between">
            {currentStep > 1 && (
              <button
                type="button"
                onClick={prevStep}
                className="px-4 py-2 border rounded text-gray-700"
              >
                Previous
              </button>
            )}
            
            {currentStep < 5 ? (
              <button
                type="button"
                onClick={nextStep}
                disabled={!validateStep(currentStep)}
                className="ml-auto px-4 py-2 bg-blue-600 text-white rounded disabled:bg-blue-300"
              >
                Next
              </button>
            ) : (
              <button
                type="submit"
                disabled={isLoading}
                className="ml-auto px-4 py-2 bg-green-600 text-white rounded disabled:bg-green-300"
              >
                {isLoading ? "Submitting..." : "Submit Request"}
              </button>
            )}
          </div>
        </form>

        {error && (
          <div className="mt-4 p-3 bg-red-100 text-red-700 rounded">
            Error: {error}
          </div>
        )}

        {message && (
          <div className="mt-4 p-3 bg-green-100 text-green-700 rounded">
            {message}
          </div>
        )}
      </div>

      <div className="mt-4">
        <Link href="/user/forms" className="text-blue-600">
          &larr; Back to forms
        </Link>
      </div>
    </div>
  );
} 