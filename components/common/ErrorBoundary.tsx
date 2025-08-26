import React, { Component, ReactNode } from 'react';
import PropTypes from 'prop-types';

/**
 * Global error boundary for catching React errors.
 * @component
 * @param {ReactNode} children - Child components
 */
export class ErrorBoundary extends Component<{ children: ReactNode }, { hasError: boolean }> {
  static propTypes = {
    children: PropTypes.node.isRequired,
  };
  constructor(props: { children: ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    // Log error to an error reporting service
    // eslint-disable-next-line no-console
    console.error('ErrorBoundary caught an error', error, errorInfo);
  }
  render() {
    if (this.state.hasError) {
      return <div className="p-8 text-center text-red-600">Something went wrong.</div>;
    }
    return this.props.children;
  }
} 