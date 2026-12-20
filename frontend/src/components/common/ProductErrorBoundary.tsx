import React, { Component, ErrorInfo, ReactNode } from 'react';
import { Link } from 'react-router-dom';
import PageContainer from '../layout/PageContainer';

interface Props {
  children?: ReactNode;
  resetKey?: string;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

export class ProductErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    error: null,
  };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  public componentDidUpdate(prevProps: Props) {
    if (this.state.hasError && prevProps.resetKey !== this.props.resetKey) {
      this.setState({ hasError: false, error: null });
    }
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('ProductDetail rendering error:', error, errorInfo);
  }

  public render() {
    if (this.state.hasError) {
      return (
        <PageContainer>
          <div className="flex-1 flex flex-col items-center justify-center py-28 px-6 text-center max-w-lg mx-auto">
            <p className="font-sans text-[11px] tracking-[0.25em] uppercase text-[#8b6f5c] mb-3">
              Something Went Wrong
            </p>
            <h1 className="font-serif text-3xl text-[#1C1C1B] mb-3 font-light">
              Unable to Display Product
            </h1>
            <p className="font-sans text-sm text-[#5a4a3f] mb-8 leading-relaxed">
              {this.state.error?.message || 'An unexpected error occurred while rendering this product page.'}
            </p>
            <div className="flex flex-wrap items-center justify-center gap-4">
              <button
                type="button"
                onClick={() => {
                  const msg = this.state.error?.message || '';
                  if (msg.includes('dynamically imported module') || msg.includes('Loading chunk')) {
                    window.location.reload();
                    return;
                  }
                  this.setState({ hasError: false, error: null });
                }}
                className="bg-[#1C1C1B] text-[#FAF9F7] border border-[#1C1C1B] px-7 py-3 font-sans text-xs tracking-[0.18em] uppercase cursor-pointer hover:bg-neutral-800 transition-colors"
              >
                Try Again
              </button>
              <Link
                to="/shop"
                className="bg-white text-[#1C1C1B] border border-[#1C1C1B] px-7 py-3 font-sans text-xs tracking-[0.18em] uppercase no-underline hover:bg-neutral-100 transition-colors"
              >
                Back to Shop
              </Link>
            </div>
          </div>
        </PageContainer>
      );
    }

    return this.props.children;
  }
}

export default ProductErrorBoundary;
