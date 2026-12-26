import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect } from 'vitest';
import App from '../App.jsx';

describe('App (Slice 03 — Landing & Auth UI)', () => {
  it('renders the hero heading and toggles AD/BS date', () => {
    render(<App />);
    expect(screen.getByText(/BOOK YOUR BUS/i)).toBeInTheDocument();
    expect(screen.getByText('2026-12-25 (AD)')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'BS' }));
    expect(screen.getByText('2083-09-10 (BS)')).toBeInTheDocument();
  });
});
