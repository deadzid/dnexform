/**
 * Simple toast notification utility
 */
export interface ToastProps {
  title: string;
  description?: string;
}

export function toast(props: ToastProps) {
  console.log('Toast:', props.title, props.description);
  // In a real implementation, this would show a toast notification
} 