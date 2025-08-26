'use client';
import { useParams } from 'next/navigation';
import MultistepFormPage from '../../create/page';

export default function AdminFormEditPage() {
  // This will allow MultistepFormPage to pick up the id param from the URL
  useParams(); // Ensures the param is available for the create page logic
  return <MultistepFormPage />;
} 