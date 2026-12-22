import React from 'react';

interface Props {
  mfeName: string;
  children: React.ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class MfeErrorBoundary extends React.Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, message: error.message || 'Failed to load remote module.' };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-6 text-sm text-amber-900">
          <p className="font-bold mb-1">Remote MFE unavailable: {this.props.mfeName}</p>
          <p className="text-xs text-amber-800 mb-2">{this.state.message}</p>
          <p className="text-xs text-amber-700">
            Make sure remotes are built and previewed (`npm run build:remotes` then `npm run start:mfe`).
          </p>
        </div>
      );
    }
    return this.props.children;
  }
}
