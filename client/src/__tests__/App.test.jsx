import { render, screen } from '@testing-library/react';
import { describe, it, expect } from 'vitest';
import App from '../App.jsx';

describe('App (Slice 01 smoke test)', () => {
  it('renders the Bus Sawari heading and brand token labels', () => {
    render(<App />);
    expect(screen.getByText(/Bus Sawari Design System Ready/i)).toBeInTheDocument();
    expect(screen.getByText('#14213D')).toBeInTheDocument();
    expect(screen.getByText('#F5A524')).toBeInTheDocument();
    expect(screen.getByText('#0E9F8E')).toBeInTheDocument();
    expect(screen.getByText('#EEF1F7')).toBeInTheDocument();
  });
});
