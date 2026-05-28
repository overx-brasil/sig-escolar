import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import ComplianceConfrontationCard from '../ComplianceConfrontationCard';

vi.mock('sonner', () => ({
  toast: {
    success: vi.fn(),
    error: vi.fn(),
  },
}));

describe('ComplianceConfrontationCard', () => {
  const defaultProps = {
    title: 'FUNDEB Gasto',
    externalStatus: 'R$ 1.000.000',
    localStatus: 'R$ 900.000',
    onResolve: vi.fn(),
  };

  it('renders correctly with title and statuses', () => {
    render(<ComplianceConfrontationCard {...defaultProps} />);
    expect(screen.getByText('FUNDEB Gasto')).toBeDefined();
    expect(screen.getByText(/Externo: R\$ 1.000.000/i)).toBeDefined();
    expect(screen.getByText(/Local: R\$ 900.000/i)).toBeDefined();
  });

  it('shows "Abrir Relatório" when statuses do not match and autoFix is false', () => {
    render(<ComplianceConfrontationCard {...defaultProps} />);
    expect(screen.getByText(/Abrir Relatório/i)).toBeDefined();
  });

  it('shows "Corrigir Automaticamente" when statuses do not match and autoFix is true', () => {
    render(<ComplianceConfrontationCard {...defaultProps} autoFix={true} />);
    expect(screen.getByText(/Corrigir Automaticamente/i)).toBeDefined();
  });

  it('shows "Tudo OK" when statuses match', () => {
    render(<ComplianceConfrontationCard {...defaultProps} externalStatus="R$ 1M" localStatus="R$ 1M" />);
    expect(screen.getByText(/Tudo OK/i)).toBeDefined();
  });

  it('triggers onResolve when button is clicked', async () => {
    render(<ComplianceConfrontationCard {...defaultProps} />);
    const button = screen.getByText(/Abrir Relatório/i);
    fireEvent.click(button);
    expect(defaultProps.onResolve).toHaveBeenCalled();
  });
});
